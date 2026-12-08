'use client';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { customerDocIdFromEmail, generateId } from './defaults';
import { Customer, Order, Product, StockMovementType } from './types';

/**
 * Reconciles new public orders (syncedToBackoffice === false) when an authorized
 * admin enters the backoffice:
 * 1. Deduplicates & updates customer profile by email.
 * 2. Deducts confirmed stock from product/variation (clamped >= 0).
 * 3. Writes StockMovement audit trail ('Saída por pedido').
 * 4. Marks associated stockHolds as settled.
 * 5. Marks order.syncedToBackoffice = true so it never runs twice.
 */
export async function reconcilePendingOrders(adminEmail: string): Promise<number> {
  try {
    const pendingOrdersSnap = await getDocs(
      query(collection(db, 'orders'), where('syncedToBackoffice', '==', false), limit(30))
    );
    if (pendingOrdersSnap.empty) return 0;

    let count = 0;
    for (const orderDoc of pendingOrdersSnap.docs) {
      const order = { id: orderDoc.id, ...(orderDoc.data() as Omit<Order, 'id'>) };
      const batch = writeBatch(db);

      // 1. Upsert Customer deduplicated by email
      const custId = customerDocIdFromEmail(order.customerEmail);
      const custRef = doc(db, 'customers', custId);
      const custSnap = await getDoc(custRef);
      if (custSnap.exists()) {
        const prev = custSnap.data() as Customer;
        batch.update(custRef, {
          firstName: order.customerFirstName.slice(0, 80),
          lastName: order.customerLastName.slice(0, 80),
          fullName: `${order.customerFirstName} ${order.customerLastName}`.trim().slice(0, 160),
          phone: order.customerPhone.slice(0, 30),
          lastAddress: order.address,
          totalOrders: (prev.totalOrders || 0) + 1,
          totalSpent: Number(((prev.totalSpent || 0) + (order.totalAmount || 0)).toFixed(2)),
          lastOrderAt: order.createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(custRef, {
          firstName: order.customerFirstName.slice(0, 80),
          lastName: order.customerLastName.slice(0, 80),
          fullName: `${order.customerFirstName} ${order.customerLastName}`.trim().slice(0, 160),
          email: order.customerEmail.toLowerCase().slice(0, 160),
          phone: order.customerPhone.slice(0, 30),
          lastAddress: order.address,
          totalOrders: 1,
          totalSpent: Number((order.totalAmount || 0).toFixed(2)),
          lastOrderAt: order.createdAt || serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // 2. Deduct product/variation stock & log stockMovements
      for (const item of order.items) {
        const prodRef = doc(db, 'products', item.productId);
        const prodSnap = await getDoc(prodRef);
        if (!prodSnap.exists()) continue;
        const prodData = prodSnap.data() as Product;
        const variations = [...(prodData.variations || [])];
        let prevStock = prodData.totalStock || 0;
        let newStock = Math.max(0, prevStock - item.quantity);

        if (variations.length > 0 && item.variationId !== 'default') {
          const idx = variations.findIndex((v) => v.id === item.variationId);
          if (idx >= 0) {
            prevStock = variations[idx].stock;
            newStock = Math.max(0, prevStock - item.quantity);
            variations[idx] = { ...variations[idx], stock: newStock };
          }
        }

        const totalStock =
          variations.length > 0
            ? variations.reduce((sum, v) => sum + Math.max(0, v.stock), 0)
            : newStock;

        batch.update(prodRef, {
          variations,
          totalStock,
          updatedAt: serverTimestamp(),
        });

        const movId = generateId('mov');
        batch.set(doc(db, 'stockMovements', movId), {
          productId: item.productId,
          productName: item.productName.slice(0, 160),
          sku: (item.sku || '').slice(0, 60),
          variationId: item.variationId || 'default',
          variationLabel: (item.variationLabel || 'Padrão').slice(0, 120),
          type: 'Saída por pedido' as StockMovementType,
          quantityDelta: -item.quantity,
          previousStock: prevStock,
          newStock,
          referenceType: 'order',
          referenceId: order.id,
          notes: `Saída pelo pedido #${order.orderNumber}`,
          createdBy: adminEmail.slice(0, 160),
          createdAt: serverTimestamp(),
        });
      }

      // 3. Settle stockHolds for this order
      const holdsSnap = await getDocs(
        query(collection(db, 'stockHolds'), where('orderId', '==', order.id), limit(50))
      );
      holdsSnap.docs.forEach((h) => {
        batch.update(h.ref, { settled: true });
      });

      // 4. Mark order synced
      batch.update(orderDoc.ref, {
        syncedToBackoffice: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      count++;
    }
    return count;
  } catch (err) {
    console.error('Erro na reconciliação de pedidos:', err);
    return 0;
  }
}
