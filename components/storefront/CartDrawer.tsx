'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { formatCurrency } from '@/lib/defaults';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartOriginalTotal,
    cartDiscountTotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    getAvailableStock,
  } = useStore();
  const [stockNotice, setStockNotice] = useState<string | null>(null);

  if (!cartOpen) return null;

  const handleQty = (productId: string, variationId: string, nextQty: number) => {
    const res = updateCartQty(productId, variationId, nextQty);
    if (!res.ok && res.error) {
      setStockNotice(res.error);
      setTimeout(() => setStockNotice(null), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#174B91]/35 backdrop-blur-xs">
      <div
        className="absolute inset-0"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#174B91]/10">
        <div className="px-6 py-4 border-b border-[#174B91]/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#F52291]" />
            <h2 className="font-display text-lg font-bold text-[#174B91]">
              Sua Sacola ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Fechar sacola"
            className="p-2 rounded-xl text-[#174B91]/70 hover:bg-[#FFD6E9]/40 hover:text-[#174B91]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {stockNotice && (
          <div className="mx-6 mt-3 px-3 py-2 rounded-xl bg-[#FFD500]/30 text-[#174B91] text-xs font-semibold">
            {stockNotice}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-[#FFD6E9]/50 flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7 text-[#F52291]" />
              </div>
              <p className="font-display text-base font-bold text-[#174B91]">
                Sua sacola está vazia
              </p>
              <p className="text-sm text-[#174B91]/65 mt-1 max-w-xs">
                Explore nossa vitrine e escolha as peças favoritas para os pequenos.
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#00BDF2] text-white text-sm font-bold hover:brightness-95 transition-all"
              >
                Continuar comprando
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const available = getAvailableStock(item.productId, item.variationId);
              return (
                <div
                  key={`${item.productId}-${item.variationId}`}
                  className="flex gap-3 pb-4 border-b border-[#174B91]/10"
                >
                  <div className="w-20 h-20 rounded-xl bg-[#FFD6E9]/30 overflow-hidden shrink-0">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#174B91]/40">
                        Foto
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/produto/${item.productId}`}
                        onClick={() => setCartOpen(false)}
                        className="font-display text-sm font-bold text-[#174B91] hover:text-[#F52291] line-clamp-1"
                      >
                        {item.productName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variationId)}
                        aria-label="Remover item"
                        className="text-[#174B91]/45 hover:text-[#F52291] p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#174B91]/65 mt-0.5">{item.variationLabel}</p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center rounded-xl border border-[#174B91]/15 bg-[#FFD6E9]/20">
                        <button
                          type="button"
                          onClick={() =>
                            handleQty(item.productId, item.variationId, item.quantity - 1)
                          }
                          aria-label="Diminuir quantidade"
                          className="p-1.5 text-[#174B91] hover:text-[#F52291]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-num px-2.5 text-xs font-bold text-[#174B91]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= available}
                          onClick={() =>
                            handleQty(item.productId, item.variationId, item.quantity + 1)
                          }
                          aria-label="Aumentar quantidade"
                          className="p-1.5 text-[#174B91] hover:text-[#F52291] disabled:opacity-35"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-right">
                        <span className="font-mono-num text-sm font-bold text-[#174B91]">
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </span>
                        {item.promoApplied && (
                          <span className="block font-mono-num text-[11px] text-[#174B91]/50 line-through">
                            {formatCurrency(item.originalPrice * item.quantity)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-[#174B91]/10 bg-[#FFD6E9]/20 space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#174B91]/75">
                <span>Subtotal</span>
                <span className="font-mono-num">{formatCurrency(cartOriginalTotal)}</span>
              </div>
              {cartDiscountTotal > 0 && (
                <div className="flex justify-between text-[#F52291] font-semibold">
                  <span>Descontos promocionais</span>
                  <span className="font-mono-num">-{formatCurrency(cartDiscountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#174B91] pt-2 border-t border-[#174B91]/10">
                <span>Total estimado</span>
                <span className="font-mono-num">{formatCurrency(cartSubtotal)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="w-full py-3 rounded-xl bg-[#F52291] text-white text-center text-sm font-bold hover:brightness-95 transition-all"
              >
                Finalizar Pedido
              </Link>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="w-full py-2.5 rounded-xl bg-white border border-[#174B91]/15 text-[#174B91] text-sm font-semibold hover:bg-[#FFD6E9]/30 transition-colors"
              >
                Continuar comprando
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
