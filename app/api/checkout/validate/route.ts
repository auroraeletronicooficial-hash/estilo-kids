import { NextRequest, NextResponse } from 'next/server';
import firebaseConfig from '@/firebase-applet-config.json';
import { DEFAULT_STORE_SETTINGS } from '@/lib/defaults';
import { ShippingMethod } from '@/lib/types';

interface CheckoutRequestItem {
  productId: string;
  variationId: string;
  quantity: number;
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } }
  | { nullValue: null };

function decodeFsValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((v) => decodeFsValue(v));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue.fields || {};
    for (const key of Object.keys(fields)) {
      out[key] = decodeFsValue(fields[key]);
    }
    return out;
  }
  return undefined;
}

function decodeFsDoc(docJson: { fields?: Record<string, FirestoreValue> }): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const fields = docJson.fields || {};
  for (const k of Object.keys(fields)) {
    out[k] = decodeFsValue(fields[k]);
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const items = Array.isArray(body?.items) ? (body.items as CheckoutRequestItem[]) : [];
    const shippingMethodId = String(body?.shippingMethodId || '');
    const discount = Math.max(0, Number(body?.discount || 0));

    if (items.length === 0 || items.length > 50) {
      return NextResponse.json(
        { valid: false, error: 'O carrinho deve conter entre 1 e 50 itens.' },
        { status: 400 }
      );
    }

    const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

    // Fetch store settings for authoritative shipping calculation
    let shippingMethods: ShippingMethod[] = DEFAULT_STORE_SETTINGS.shippingMethods;
    try {
      const cfgRes = await fetch(`${baseUrl}/storeSettings/main`, { cache: 'no-store' });
      if (cfgRes.ok) {
        const cfgJson = await cfgRes.json();
        const decodedCfg = decodeFsDoc(cfgJson);
        if (Array.isArray(decodedCfg.shippingMethods)) {
          shippingMethods = decodedCfg.shippingMethods as ShippingMethod[];
        }
      }
    } catch {
      // Fallback to default shipping config if doc not yet written
    }

    const validatedItems = [];
    let subtotal = 0;

    for (const reqItem of items) {
      const productId = String(reqItem.productId || '').trim();
      const variationId = String(reqItem.variationId || 'default').trim();
      const qty = Math.floor(Number(reqItem.quantity || 0));

      if (!/^[a-zA-Z0-9_-]+$/.test(productId) || qty < 1 || qty > 50) {
        return NextResponse.json(
          { valid: false, error: 'Item ou quantidade inválida no carrinho.' },
          { status: 400 }
        );
      }

      const prodRes = await fetch(`${baseUrl}/products/${encodeURIComponent(productId)}`, {
        cache: 'no-store',
      });
      if (!prodRes.ok) {
        return NextResponse.json(
          { valid: false, error: `Produto não encontrado no catálogo (${productId}).` },
          { status: 404 }
        );
      }
      const prodDoc = decodeFsDoc(await prodRes.json());

      if (!prodDoc.active) {
        return NextResponse.json(
          { valid: false, error: `O produto "${String(prodDoc.name || '')}" não está mais disponível.` },
          { status: 400 }
        );
      }

      const variations = Array.isArray(prodDoc.variations)
        ? (prodDoc.variations as Array<{
            id: string;
            name: string;
            value: string;
            stock: number;
            active: boolean;
          }>)
        : [];

      let availableStock = Number(prodDoc.totalStock || 0);
      let variationLabel = 'Padrão';

      if (variations.length > 0) {
        const matched = variations.find((v) => v.id === variationId);
        if (!matched || !matched.active) {
          return NextResponse.json(
            {
              valid: false,
              error: `A variação selecionada para "${String(prodDoc.name || '')}" está indisponível.`,
            },
            { status: 400 }
          );
        }
        availableStock = Number(matched.stock || 0);
        variationLabel = `${matched.name}: ${matched.value}`;
      }

      if (qty > availableStock) {
        return NextResponse.json(
          {
            valid: false,
            error: `Estoque insuficiente para "${String(prodDoc.name || '')}" (${variationLabel}). Disponível: ${availableStock}.`,
          },
          { status: 400 }
        );
      }

      const salePrice = Number(prodDoc.salePrice || 0);
      const promoPrice = Number(prodDoc.promoPrice || 0);
      const showPromo = Boolean(prodDoc.showPromo) && promoPrice > 0 && promoPrice < salePrice;
      const unitPrice = showPromo ? promoPrice : salePrice;
      const lineTotal = Number((unitPrice * qty).toFixed(2));
      subtotal = Number((subtotal + lineTotal).toFixed(2));

      const images = Array.isArray(prodDoc.images)
        ? (prodDoc.images as Array<{ url: string; isPrimary?: boolean }>)
        : [];
      const primaryImg = images.find((i) => i.isPrimary)?.url || images[0]?.url || '';

      validatedItems.push({
        productId,
        productName: String(prodDoc.name || ''),
        sku: String(prodDoc.sku || ''),
        imageUrl: primaryImg,
        variationId,
        variationLabel,
        quantity: qty,
        unitPrice,
        promoApplied: showPromo,
        totalPrice: lineTotal,
      });
    }

    const activeShipping = shippingMethods.find((m) => m.id === shippingMethodId && m.active);
    let shippingCost = activeShipping ? Number(activeShipping.price || 0) : 0;
    if (
      activeShipping &&
      activeShipping.freeAbove !== null &&
      activeShipping.freeAbove !== undefined &&
      subtotal >= Number(activeShipping.freeAbove)
    ) {
      shippingCost = 0;
    }

    const safeDiscount = Math.min(discount, subtotal);
    const totalAmount = Number(Math.max(0, subtotal - safeDiscount + shippingCost).toFixed(2));

    return NextResponse.json({
      valid: true,
      items: validatedItems,
      subtotal,
      discount: safeDiscount,
      shippingCost,
      shippingMethod: activeShipping?.name || 'Retirada no local',
      totalAmount,
    });
  } catch (error) {
    console.error('Erro na validação do checkout:', error);
    return NextResponse.json(
      { valid: false, error: 'Não foi possível validar os itens do pedido no servidor.' },
      { status: 500 }
    );
  }
}
