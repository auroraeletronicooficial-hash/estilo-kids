'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import { DEFAULT_STORE_SETTINGS, generateId } from './defaults';
import {
  Category,
  Customer,
  Expense,
  Order,
  OrderNotification,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductPrivate,
  Purchase,
  StockHold,
  StockMovement,
  StockMovementType,
  StoreSettings,
  Supplier,
} from './types';

// --- Store Settings ---
export async function getStoreSettings(): Promise<StoreSettings> {
  const path = 'storeSettings/main';
  try {
    const snap = await getDoc(doc(db, 'storeSettings', 'main'));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...(snap.data() as StoreSettings),
      id: snap.id,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'storeSettings/main';
  try {
    await setDoc(doc(db, 'storeSettings', 'main'), {
      storeName: settings.storeName.slice(0, 120),
      logoUrl: (settings.logoUrl || '').slice(0, 300000),
      bannerUrl: (settings.bannerUrl || '').slice(0, 300000),
      sideBannerUrl: (settings.sideBannerUrl || '').slice(0, 300000),
      promoBannerUrl: (settings.promoBannerUrl || '').slice(0, 300000),
      phone: (settings.phone || '').slice(0, 30),
      whatsapp: (settings.whatsapp || '5511999999999').slice(0, 30),
      email: (settings.email || '').slice(0, 160),
      address: (settings.address || '').slice(0, 300),
      instagram: (settings.instagram || '').slice(0, 200),
      facebook: (settings.facebook || '').slice(0, 200),
      tiktok: (settings.tiktok || '').slice(0, 200),
      otherSocial: (settings.otherSocial || '').slice(0, 200),
      shippingMethods: (settings.shippingMethods || []).slice(0, 10),
      paymentMethods: (settings.paymentMethods || []).slice(0, 10),
      messageTemplates: (settings.messageTemplates || []).slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Categories ---
export async function listActiveCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }))
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCategory(
  category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = category.id || generateId('cat');
  const path = `categories/${id}`;
  try {
    const ref = doc(db, 'categories', id);
    const existing = category.id ? await getDoc(ref) : null;
    const payload = {
      name: category.name.trim().slice(0, 80),
      slug: category.slug.trim().slice(0, 100),
      description: (category.description || '').slice(0, 500),
      imageUrl: (category.imageUrl || '').slice(0, 300000),
      active: Boolean(category.active),
      displayOrder: Number(category.displayOrder || 0),
      updatedAt: serverTimestamp(),
    };
    if (existing && existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  const path = `categories/${id}`;
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Products & Private Costs ---
export async function listActiveProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getProductById(id: string): Promise<Product | null> {
  const path = `products/${id}`;
  try {
    const snap = await getDoc(doc(db, 'products', id));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Product, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listAllProductPrivate(): Promise<Record<string, ProductPrivate>> {
  const path = 'productPrivate';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    const map: Record<string, ProductPrivate> = {};
    snap.docs.forEach((d) => {
      map[d.id] = d.data() as ProductPrivate;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProductWithPrivate(
  product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  privateData: { costPrice: number; supplierId: string; internalNotes: string }
): Promise<string> {
  const id = product.id || generateId('prod');
  const path = `products/${id}`;
  try {
    const salePrice = Number(product.salePrice || 0);
    const promoPrice = Math.min(Number(product.promoPrice || 0), salePrice);
    const variations = (product.variations || []).slice(0, 30);
    const totalStock =
      variations.length > 0
        ? variations.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0)
        : Math.max(0, Number(product.totalStock || 0));

    const prodRef = doc(db, 'products', id);
    const privRef = doc(db, 'productPrivate', id);
    const existing = product.id ? await getDoc(prodRef) : null;

    const publicPayload = {
      name: product.name.trim().slice(0, 160),
      sku: product.sku.trim().slice(0, 60),
      categoryId: product.categoryId,
      description: (product.description || '').slice(0, 4000),
      characteristics: (product.characteristics || []).slice(0, 20),
      images: (product.images || []).slice(0, 8),
      videoUrl: (product.videoUrl || '').slice(0, 450000),
      salePrice,
      promoPrice,
      showPromo: Boolean(product.showPromo),
      variations,
      totalStock,
      active: Boolean(product.active),
      featured: Boolean(product.featured),
      isNew: Boolean(product.isNew),
      updatedAt: serverTimestamp(),
    };

    const batch = writeBatch(db);
    if (existing && existing.exists()) {
      batch.update(prodRef, publicPayload);
    } else {
      batch.set(prodRef, { ...publicPayload, createdAt: serverTimestamp() });
    }

    batch.set(privRef, {
      productId: id,
      costPrice: Math.max(0, Number(privateData.costPrice || 0)),
      supplierId: (privateData.supplierId || '').slice(0, 128),
      internalNotes: (privateData.internalNotes || '').slice(0, 1000),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'products', id));
    batch.delete(doc(db, 'productPrivate', id));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Stock Holds (Public Checkout Reservation) ---
export async function listUnsettledStockHolds(): Promise<StockHold[]> {
  const path = 'stockHolds';
  try {
    const q = query(collection(db, path), where('settled', '==', false), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StockHold, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Public Order Creation ---
export async function createPublicOrder(
  orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'syncedToBackoffice' | 'status' | 'paymentStatus'>
): Promise<string> {
  const orderId = generateId('ord');
  const path = `orders/${orderId}`;
  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);
    batch.set(orderRef, {
      orderNumber: orderData.orderNumber.slice(0, 40),
      customerFirstName: orderData.customerFirstName.trim().slice(0, 80),
      customerLastName: orderData.customerLastName.trim().slice(0, 80),
      customerEmail: orderData.customerEmail.trim().toLowerCase().slice(0, 160),
      customerPhone: orderData.customerPhone.trim().slice(0, 30),
      address: {
        street: orderData.address.street.trim().slice(0, 160),
        neighborhood: orderData.address.neighborhood.trim().slice(0, 100),
        number: orderData.address.number.trim().slice(0, 30),
        complement: (orderData.address.complement || '').trim().slice(0, 120),
        cep: orderData.address.cep.trim().slice(0, 20),
        city: (orderData.address.city || '').trim().slice(0, 100),
        state: (orderData.address.state || '').trim().slice(0, 40),
      },
      items: orderData.items.slice(0, 50),
      subtotal: Number(orderData.subtotal),
      discount: Number(orderData.discount || 0),
      shippingCost: Number(orderData.shippingCost || 0),
      totalAmount: Number(orderData.totalAmount),
      shippingMethod: orderData.shippingMethod.slice(0, 120),
      paymentMethod: orderData.paymentMethod.slice(0, 120),
      paymentStatus: 'Aguardando confirmação',
      status: 'Pedido recebido',
      trackingCode: '',
      notes: (orderData.notes || '').slice(0, 1000),
      statusHistory: [
        {
          status: 'Pedido recebido',
          paymentStatus: 'Aguardando confirmação',
          timestamp: new Date().toISOString(),
          note: 'Pedido registrado na loja virtual',
        },
      ],
      syncedToBackoffice: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const item of orderData.items.slice(0, 50)) {
      const holdId = generateId('hold');
      batch.set(doc(db, 'stockHolds', holdId), {
        orderId,
        productId: item.productId,
        variationId: item.variationId || 'default',
        quantity: Math.max(1, Math.min(50, Number(item.quantity))),
        settled: false,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return orderId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin Orders & Notifications ---
export async function listAllOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusAdmin(
  order: Order,
  updates: {
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    trackingCode: string;
    notes: string;
    noteEntry?: string;
  },
  adminEmail: string
): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const newHistory = [
      ...(order.statusHistory || []).slice(-28),
      {
        status: updates.status,
        paymentStatus: updates.paymentStatus,
        timestamp: new Date().toISOString(),
        note: updates.noteEntry || `Atualizado por ${adminEmail}`,
      },
    ];

    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      trackingCode: updates.trackingCode.slice(0, 120),
      notes: updates.notes.slice(0, 1000),
      statusHistory: newHistory,
      updatedAt: serverTimestamp(),
    });

    // If transitioning into 'Cancelado' from a non-cancelled status, restore stock idempotently
    if (updates.status === 'Cancelado' && order.status !== 'Cancelado' && order.syncedToBackoffice) {
      for (const item of order.items) {
        const prodRef = doc(db, 'products', item.productId);
        const prodSnap = await getDoc(prodRef);
        if (!prodSnap.exists()) continue;
        const prodData = prodSnap.data() as Product;
        const variations = [...(prodData.variations || [])];
        let prevStock = prodData.totalStock || 0;
        let newStock = prevStock + item.quantity;

        if (variations.length > 0) {
          const idx = variations.findIndex((v) => v.id === item.variationId);
          if (idx >= 0) {
            prevStock = variations[idx].stock;
            newStock = prevStock + item.quantity;
            variations[idx] = { ...variations[idx], stock: newStock };
          }
        }
        const computedTotal =
          variations.length > 0
            ? variations.reduce((s, v) => s + Math.max(0, v.stock), 0)
            : newStock;

        batch.update(prodRef, {
          variations,
          totalStock: computedTotal,
          updatedAt: serverTimestamp(),
        });

        const movId = generateId('mov');
        batch.set(doc(db, 'stockMovements', movId), {
          productId: item.productId,
          productName: item.productName.slice(0, 160),
          sku: (item.sku || '').slice(0, 60),
          variationId: item.variationId || 'default',
          variationLabel: (item.variationLabel || '').slice(0, 120),
          type: 'Devolução' as StockMovementType,
          quantityDelta: item.quantity,
          previousStock: prevStock,
          newStock,
          referenceType: 'order_cancel',
          referenceId: order.id,
          notes: `Devolução automática pelo cancelamento do pedido #${order.orderNumber}`,
          createdBy: adminEmail.slice(0, 160),
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listOrderNotifications(orderId: string): Promise<OrderNotification[]> {
  const path = `orders/${orderId}/notifications`;
  try {
    const q = query(collection(db, 'orders', orderId, 'notifications'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderNotification, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logOrderNotification(
  orderId: string,
  payload: { channel: 'whatsapp' | 'email'; templateKey: string; message: string; sentBy: string }
): Promise<void> {
  const id = generateId('notif');
  const path = `orders/${orderId}/notifications/${id}`;
  try {
    await setDoc(doc(db, 'orders', orderId, 'notifications', id), {
      orderId,
      channel: payload.channel,
      templateKey: payload.templateKey.slice(0, 80),
      message: payload.message.slice(0, 2000),
      sentBy: payload.sentBy.slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Customers ---
export async function listAllCustomers(): Promise<Customer[]> {
  const path = 'customers';
  try {
    const q = query(collection(db, path), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Customer, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Suppliers ---
export async function listAllSuppliers(): Promise<Supplier[]> {
  const path = 'suppliers';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Supplier, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSupplier(
  supplier: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = supplier.id || generateId('sup');
  const path = `suppliers/${id}`;
  try {
    const ref = doc(db, 'suppliers', id);
    const existing = supplier.id ? await getDoc(ref) : null;
    const payload = {
      name: supplier.name.trim().slice(0, 120),
      companyName: (supplier.companyName || '').trim().slice(0, 160),
      phone: (supplier.phone || '').trim().slice(0, 30),
      whatsapp: (supplier.whatsapp || '').trim().slice(0, 30),
      email: (supplier.email || '').trim().slice(0, 160),
      address: (supplier.address || '').trim().slice(0, 300),
      notes: (supplier.notes || '').trim().slice(0, 1000),
      status: supplier.status || 'Ativo',
      updatedAt: serverTimestamp(),
    };
    if (existing && existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSupplier(id: string): Promise<void> {
  const path = `suppliers/${id}`;
  try {
    await deleteDoc(doc(db, 'suppliers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Purchases ---
export async function listAllPurchases(): Promise<Purchase[]> {
  const path = 'purchases';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Purchase, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePurchase(
  purchase: Omit<Purchase, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = purchase.id || generateId('pur');
  const path = `purchases/${id}`;
  try {
    const ref = doc(db, 'purchases', id);
    const existing = purchase.id ? await getDoc(ref) : null;
    const payload = {
      supplierId: purchase.supplierId,
      supplierName: purchase.supplierName.slice(0, 160),
      purchaseDate: purchase.purchaseDate.slice(0, 40),
      invoiceNumber: (purchase.invoiceNumber || '').slice(0, 80),
      items: purchase.items.slice(0, 50),
      additionalExpenses: Math.max(0, Number(purchase.additionalExpenses || 0)),
      totalAmount: Math.max(0, Number(purchase.totalAmount || 0)),
      paymentMethod: purchase.paymentMethod.slice(0, 80),
      paymentStatus: purchase.paymentStatus,
      status: purchase.status,
      notes: (purchase.notes || '').slice(0, 1000),
      stockUpdated: Boolean(purchase.stockUpdated),
      updatedAt: serverTimestamp(),
    };
    if (existing && existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function confirmPurchaseReceipt(
  purchase: Purchase,
  adminEmail: string
): Promise<void> {
  if (purchase.stockUpdated) return;
  const path = `purchases/${purchase.id}`;
  try {
    const batch = writeBatch(db);
    for (const item of purchase.items) {
      const qtyToAdd = Math.max(0, Number(item.receivedQuantity || item.quantity || 0));
      if (qtyToAdd <= 0) continue;

      const prodRef = doc(db, 'products', item.productId);
      const prodSnap = await getDoc(prodRef);
      if (!prodSnap.exists()) continue;
      const prodData = prodSnap.data() as Product;
      const variations = [...(prodData.variations || [])];
      let prevStock = prodData.totalStock || 0;
      let newStock = prevStock + qtyToAdd;

      if (variations.length > 0 && item.variationId !== 'default') {
        const idx = variations.findIndex((v) => v.id === item.variationId);
        if (idx >= 0) {
          prevStock = variations[idx].stock;
          newStock = prevStock + qtyToAdd;
          variations[idx] = { ...variations[idx], stock: newStock, active: true };
        }
      }

      const computedTotal =
        variations.length > 0
          ? variations.reduce((s, v) => s + Math.max(0, v.stock), 0)
          : newStock;

      batch.update(prodRef, {
        variations,
        totalStock: computedTotal,
        updatedAt: serverTimestamp(),
      });

      // Update productPrivate acquisition cost and supplier link
      const privRef = doc(db, 'productPrivate', item.productId);
      batch.set(
        privRef,
        {
          productId: item.productId,
          costPrice: Math.max(0, Number(item.unitCost || 0)),
          supplierId: purchase.supplierId,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      const movId = generateId('mov');
      batch.set(doc(db, 'stockMovements', movId), {
        productId: item.productId,
        productName: item.productName.slice(0, 160),
        sku: (prodData.sku || '').slice(0, 60),
        variationId: item.variationId || 'default',
        variationLabel: (item.variationLabel || 'Padrão').slice(0, 120),
        type: 'Entrada por compra' as StockMovementType,
        quantityDelta: qtyToAdd,
        previousStock: prevStock,
        newStock,
        referenceType: 'purchase',
        referenceId: purchase.id,
        notes: `Recebimento de compra #${purchase.invoiceNumber || purchase.id} (${purchase.supplierName})`,
        createdBy: adminEmail.slice(0, 160),
        createdAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'purchases', purchase.id), {
      status: 'Recebida',
      stockUpdated: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Stock Movements & Adjustments ---
export async function listStockMovements(): Promise<StockMovement[]> {
  const path = 'stockMovements';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StockMovement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adjustProductStock(params: {
  product: Product;
  variationId: string;
  variationLabel: string;
  delta: number;
  type: StockMovementType;
  notes: string;
  adminEmail: string;
}): Promise<void> {
  const { product, variationId, variationLabel, delta, type, notes, adminEmail } = params;
  const path = `products/${product.id}`;
  try {
    const variations = [...(product.variations || [])];
    let prevStock = product.totalStock || 0;
    let newStock = prevStock + delta;

    if (variations.length > 0 && variationId !== 'default') {
      const idx = variations.findIndex((v) => v.id === variationId);
      if (idx < 0) throw new Error('Variação não encontrada.');
      prevStock = variations[idx].stock;
      newStock = prevStock + delta;
      if (newStock < 0) {
        throw new Error('Operação bloqueada: o estoque não pode ficar negativo.');
      }
      variations[idx] = { ...variations[idx], stock: newStock };
    } else if (newStock < 0) {
      throw new Error('Operação bloqueada: o estoque não pode ficar negativo.');
    }

    const totalStock =
      variations.length > 0
        ? variations.reduce((sum, v) => sum + Math.max(0, v.stock), 0)
        : newStock;

    const batch = writeBatch(db);
    batch.update(doc(db, 'products', product.id), {
      variations,
      totalStock,
      updatedAt: serverTimestamp(),
    });

    const movId = generateId('mov');
    batch.set(doc(db, 'stockMovements', movId), {
      productId: product.id,
      productName: product.name.slice(0, 160),
      sku: product.sku.slice(0, 60),
      variationId: variationId || 'default',
      variationLabel: (variationLabel || 'Padrão').slice(0, 120),
      type,
      quantityDelta: delta,
      previousStock: prevStock,
      newStock,
      referenceType: 'manual',
      referenceId: movId,
      notes: (notes || '').slice(0, 500),
      createdBy: adminEmail.slice(0, 160),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    if (error instanceof Error && error.message.includes('estoque não pode ficar negativo')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Expenses ---
export async function listAllExpenses(): Promise<Expense[]> {
  const path = 'expenses';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Expense, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveExpense(
  expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<string> {
  const id = expense.id || generateId('exp');
  const path = `expenses/${id}`;
  try {
    const ref = doc(db, 'expenses', id);
    const existing = expense.id ? await getDoc(ref) : null;
    const payload = {
      description: expense.description.trim().slice(0, 200),
      category: expense.category,
      amount: Math.max(0, Number(expense.amount || 0)),
      date: expense.date.slice(0, 40),
      notes: (expense.notes || '').slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (existing && existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExpense(id: string): Promise<void> {
  const path = `expenses/${id}`;
  try {
    await deleteDoc(doc(db, 'expenses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
