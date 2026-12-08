'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Search } from 'lucide-react';
import { StoreBackground } from '@/components/storefront/StoreBackground';
import { StoreHeader } from '@/components/storefront/StoreHeader';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { ProductCard } from '@/components/storefront/ProductCard';
import { StoreFooter } from '@/components/storefront/StoreFooter';
import { useStore } from '@/components/providers/StoreProvider';

type SortOption = 'novidades' | 'menor-preco' | 'maior-preco';

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug || '');
  const { categories, products, loadingStore, getAvailableStock } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('novidades');

  const category = useMemo(
    () => categories.find((c) => c.slug === slug),
    [categories, slug]
  );

  const filteredProducts = useMemo(() => {
    if (!category) return [];
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (p.categoryId !== category.id) return false;
      if (q) {
        const match =
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (onlyAvailable) {
        const stock =
          p.variations && p.variations.length > 0
            ? p.variations.reduce((s, v) => s + getAvailableStock(p.id, v.id), 0)
            : getAvailableStock(p.id, 'default');
        if (stock <= 0) return false;
      }
      return true;
    });

    const effectivePrice = (p: (typeof list)[number]) =>
      p.showPromo && p.promoPrice > 0 && p.promoPrice < p.salePrice ? p.promoPrice : p.salePrice;

    return [...list].sort((a, b) => {
      if (sortBy === 'menor-preco') return effectivePrice(a) - effectivePrice(b);
      if (sortBy === 'maior-preco') return effectivePrice(b) - effectivePrice(a);
      return Number(b.isNew) - Number(a.isNew);
    });
  }, [category, products, searchQuery, onlyAvailable, sortBy, getAvailableStock]);

  return (
    <StoreBackground>
      <StoreHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <CartDrawer />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#174B91] hover:text-[#F52291]"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para a loja
        </Link>

        <div className="bg-white/95 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#174B91]/10 pb-6">
            <div className="flex items-center gap-4">
              {category?.imageUrl && (
                <img
                  src={category.imageUrl}
                  alt={category.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover border border-[#FFD6E9]"
                />
              )}
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#174B91]">
                  {category ? category.name : 'Categoria não encontrada'}
                </h1>
                {category?.description && (
                  <p className="text-sm text-[#174B91]/75 mt-1">{category.description}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#174B91]/50 absolute left-3 top-3" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar na categoria..."
                  className="h-10 pl-9 pr-3 rounded-xl bg-[#FFD6E9]/25 border border-[#174B91]/15 text-sm text-[#174B91]"
                />
              </div>

              <select
                aria-label="Ordenar produtos"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-10 px-3 rounded-xl bg-[#FFD6E9]/25 border border-[#174B91]/15 text-sm font-medium text-[#174B91]"
              >
                <option value="novidades">Ordenar: Novidades</option>
                <option value="menor-preco">Menor preço</option>
                <option value="maior-preco">Maior preço</option>
              </select>

              <label className="inline-flex items-center gap-2 h-10 px-3 rounded-xl bg-[#00BDF2]/12 border border-[#174B91]/10 text-xs font-bold text-[#174B91] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="accent-[#F52291]"
                />
                Disponíveis
              </label>
            </div>
          </div>

          {loadingStore ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-72 rounded-2xl bg-[#FFD6E9]/25 animate-pulse" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="font-display text-lg font-bold text-[#174B91]">
                Nenhum produto disponível nesta categoria no momento.
              </p>
              <Link
                href="/"
                className="inline-block px-5 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold"
              >
                Explorar outras categorias
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} categoryName={category?.name} />
              ))}
            </div>
          )}
        </div>
      </main>

      <StoreFooter />
    </StoreBackground>
  );
}
