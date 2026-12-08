'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_STORE_SETTINGS } from '@/lib/defaults';
import {
  getStoreSettings,
  listActiveCategories,
  listActiveProducts,
  listUnsettledStockHolds,
} from '@/lib/store-service';
import { CartItem, Category, Product, StockHold, StoreSettings } from '@/lib/types';

const CART_STORAGE_KEY = 'estilo_kids_cart_v1';

interface StoreContextValue {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  stockHolds: StockHold[];
  loadingStore: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOriginalTotal: number;
  cartDiscountTotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  getAvailableStock: (productId: string, variationId: string) => number;
  addToCart: (product: Product, variationId: string, quantity?: number) => { ok: boolean; error?: string };
  updateCartQty: (productId: string, variationId: string, qty: number) => { ok: boolean; error?: string };
  removeFromCart: (productId: string, variationId: string) => void;
  clearCart: () => void;
  refreshStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue>({
  settings: DEFAULT_STORE_SETTINGS,
  categories: [],
  products: [],
  stockHolds: [],
  loadingStore: true,
  cart: [],
  cartCount: 0,
  cartSubtotal: 0,
  cartOriginalTotal: 0,
  cartDiscountTotal: 0,
  cartOpen: false,
  setCartOpen: () => {},
  getAvailableStock: () => 0,
  addToCart: () => ({ ok: false }),
  updateCartQty: () => ({ ok: false }),
  removeFromCart: () => {},
  clearCart: () => {},
  refreshStore: async () => {},
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stockHolds, setStockHolds] = useState<StockHold[]>([]);
  const [loadingStore, setLoadingStore] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const refreshStore = useCallback(async () => {
    try {
      const [cfg, cats, prods, holds] = await Promise.all([
        getStoreSettings(),
        listActiveCategories(),
        listActiveProducts(),
        listUnsettledStockHolds(),
      ]);
      setSettings(cfg);
      setCategories(cats);
      setProducts(prods);
      setStockHolds(holds);
    } catch (err) {
      console.error('Erro ao carregar dados da loja:', err);
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (typeof window !== 'undefined') {
          const raw = window.localStorage.getItem(CART_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && active) setCart(parsed);
          }
        }
      } catch {
        // ignore corrupted storage
      }
      if (active) {
        await refreshStore();
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshStore]);

  const persistCart = (next: CartItem[]) => {
    setCart(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
    }
  };

  const getAvailableStock = useCallback(
    (productId: string, variationId: string): number => {
      const product = products.find((p) => p.id === productId);
      if (!product || !product.active) return 0;

      let baseStock = product.totalStock || 0;
      if (product.variations && product.variations.length > 0) {
        const v = product.variations.find((item) => item.id === variationId);
        if (!v || !v.active) return 0;
        baseStock = v.stock || 0;
      }

      const held = stockHolds
        .filter((h) => h.productId === productId && (h.variationId || 'default') === (variationId || 'default'))
        .reduce((sum, h) => sum + (h.quantity || 0), 0);

      return Math.max(0, baseStock - held);
    },
    [products, stockHolds]
  );

  const addToCart = (
    product: Product,
    variationId: string,
    quantity = 1
  ): { ok: boolean; error?: string } => {
    const vId = variationId || 'default';
    const available = getAvailableStock(product.id, vId);
    if (available <= 0) {
      return { ok: false, error: 'Esta variação está esgotada no momento.' };
    }

    const existingIdx = cart.findIndex(
      (c) => c.productId === product.id && c.variationId === vId
    );
    const currentQty = existingIdx >= 0 ? cart[existingIdx].quantity : 0;
    if (currentQty + quantity > available) {
      return {
        ok: false,
        error: `Quantidade máxima disponível em estoque: ${available} unidade(s).`,
      };
    }

    const hasPromo =
      Boolean(product.showPromo) && product.promoPrice > 0 && product.promoPrice < product.salePrice;
    const unitPrice = hasPromo ? product.promoPrice : product.salePrice;
    const primaryImg =
      product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url || '';
    const variationObj = product.variations?.find((v) => v.id === vId);
    const variationLabel = variationObj
      ? `${variationObj.name}: ${variationObj.value}`
      : 'Tamanho Único';

    const next = [...cart];
    if (existingIdx >= 0) {
      next[existingIdx] = {
        ...next[existingIdx],
        quantity: currentQty + quantity,
        unitPrice,
        originalPrice: product.salePrice,
        promoApplied: hasPromo,
      };
    } else {
      next.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        imageUrl: primaryImg,
        variationId: vId,
        variationLabel,
        quantity,
        unitPrice,
        originalPrice: product.salePrice,
        promoApplied: hasPromo,
      });
    }

    persistCart(next);
    setCartOpen(true);
    return { ok: true };
  };

  const updateCartQty = (
    productId: string,
    variationId: string,
    qty: number
  ): { ok: boolean; error?: string } => {
    if (qty <= 0) {
      removeFromCart(productId, variationId);
      return { ok: true };
    }
    const available = getAvailableStock(productId, variationId);
    if (qty > available) {
      return {
        ok: false,
        error: `Estoque disponível limitado a ${available} unidade(s).`,
      };
    }
    const next = cart.map((item) =>
      item.productId === productId && item.variationId === variationId
        ? { ...item, quantity: qty }
        : item
    );
    persistCart(next);
    return { ok: true };
  };

  const removeFromCart = (productId: string, variationId: string) => {
    const next = cart.filter(
      (item) => !(item.productId === productId && item.variationId === variationId)
    );
    persistCart(next);
  };

  const clearCart = () => {
    persistCart([]);
  };

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = Number(
    cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2)
  );
  const cartOriginalTotal = Number(
    cart.reduce((sum, i) => sum + i.originalPrice * i.quantity, 0).toFixed(2)
  );
  const cartDiscountTotal = Number(Math.max(0, cartOriginalTotal - cartSubtotal).toFixed(2));

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        products,
        stockHolds,
        loadingStore,
        cart,
        cartCount,
        cartSubtotal,
        cartOriginalTotal,
        cartDiscountTotal,
        cartOpen,
        setCartOpen,
        getAvailableStock,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        refreshStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
