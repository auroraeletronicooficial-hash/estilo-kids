'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Eye, ShoppingBag, Sparkles } from 'lucide-react';
import { formatCurrency } from '@/lib/defaults';
import { Product } from '@/lib/types';
import { useStore } from '@/components/providers/StoreProvider';

interface ProductCardProps {
  product: Product;
  categoryName?: string;
}

export function ProductCard({ product, categoryName }: ProductCardProps) {
  const { addToCart, getAvailableStock } = useStore();
  const [feedback, setFeedback] = useState<string | null>(null);

  const primaryImg =
    product.images?.find((i) => i.isPrimary)?.url || product.images?.[0]?.url || '';
  const hasPromo =
    Boolean(product.showPromo) && product.promoPrice > 0 && product.promoPrice < product.salePrice;

  const activeVariations = (product.variations || []).filter(
    (v) => v.active && getAvailableStock(product.id, v.id) > 0
  );
  const totalAvailable =
    product.variations && product.variations.length > 0
      ? product.variations.reduce((s, v) => s + getAvailableStock(product.id, v.id), 0)
      : getAvailableStock(product.id, 'default');

  const handleQuickAdd = () => {
    const targetVar =
      activeVariations.length > 0
        ? activeVariations[0].id
        : product.variations && product.variations.length > 0
          ? ''
          : 'default';

    if (!targetVar) {
      setFeedback('Produto esgotado no momento.');
      setTimeout(() => setFeedback(null), 2500);
      return;
    }

    const res = addToCart(product, targetVar, 1);
    if (!res.ok && res.error) {
      setFeedback(res.error);
      setTimeout(() => setFeedback(null), 2500);
    }
  };

  return (
    <article className="group bg-white/95 rounded-2xl border border-[#174B91]/10 overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col">
      <Link href={`/produto/${product.id}`} className="relative aspect-[4/3] bg-[#FFD6E9]/25 overflow-hidden block">
        {primaryImg ? (
          <img
            src={primaryImg}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#FFD6E9]/50 to-[#00BDF2]/15 text-[#174B91]/50 p-4 text-center">
            <Sparkles className="w-8 h-8 mb-2 text-[#F52291]/60" />
            <span className="text-xs font-medium">{product.name}</span>
          </div>
        )}

        {(hasPromo || product.isNew || totalAvailable === 0) && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-tight ${
              totalAvailable === 0
                ? 'bg-[#174B91] text-white'
                : hasPromo
                  ? 'bg-[#F52291] text-white'
                  : 'bg-[#FFD500] text-[#174B91]'
            }`}
          >
            {totalAvailable === 0 ? 'Esgotado' : hasPromo ? 'Promoção' : 'Novidade'}
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="text-xs text-[#174B91]/60 truncate">
            {categoryName || 'Moda Infantil'} · Cód. {product.sku}
          </p>
          <Link href={`/produto/${product.id}`}>
            <h3 className="font-display text-base font-bold text-[#174B91] mt-1 line-clamp-2 group-hover:text-[#F52291] transition-colors">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="space-y-3">
          <div className="flex items-baseline gap-2 flex-wrap">
            {hasPromo ? (
              <>
                <span className="font-mono-num text-lg font-bold text-[#F52291]">
                  {formatCurrency(product.promoPrice)}
                </span>
                <span className="font-mono-num text-xs text-[#174B91]/50 line-through">
                  {formatCurrency(product.salePrice)}
                </span>
              </>
            ) : (
              <span className="font-mono-num text-lg font-bold text-[#174B91]">
                {formatCurrency(product.salePrice)}
              </span>
            )}
          </div>

          {feedback && (
            <p className="text-xs font-medium text-[#F52291]">{feedback}</p>
          )}

          <div className="flex items-center gap-2">
            <Link
              href={`/produto/${product.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#174B91]/18 text-[#174B91] text-xs font-bold hover:bg-[#FFD6E9]/35 transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              Ver produto
            </Link>
            <button
              type="button"
              disabled={totalAvailable === 0}
              onClick={handleQuickAdd}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#F52291] text-white text-xs font-bold hover:brightness-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Adicionar
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
