'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  Instagram,
  MessageCircle,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { StoreBackground } from '@/components/storefront/StoreBackground';
import { StoreHeader } from '@/components/storefront/StoreHeader';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { ProductCard } from '@/components/storefront/ProductCard';
import { StoreFooter } from '@/components/storefront/StoreFooter';
import { useStore } from '@/components/providers/StoreProvider';
import { sanitizeWhatsappPhone } from '@/lib/defaults';

type SortOption = 'novidades' | 'menor-preco' | 'maior-preco';

export default function HomePage() {
  const { settings, categories, products, loadingStore, getAvailableStock } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('novidades');

  const categoryMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 8),
    [products]
  );

  const newProducts = useMemo(
    () => products.filter((p) => p.isNew).slice(0, 8),
    [products]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) {
        return false;
      }
      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchSku = p.sku.toLowerCase().includes(q);
        const matchDesc = (p.description || '').toLowerCase().includes(q);
        if (!matchName && !matchSku && !matchDesc) return false;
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
  }, [products, selectedCategoryId, searchQuery, onlyAvailable, sortBy, getAvailableStock]);

  const isDefaultBanner =
    !settings.bannerUrl || settings.bannerUrl === '/images/estilo_kids_banner.jpg';

  const whatsappUrl = `https://wa.me/${sanitizeWhatsappPhone(
    settings.whatsapp
  )}?text=${encodeURIComponent('Olá! Gostaria de conhecer os looks disponíveis na Estilo Kids.')}`;

  return (
    <StoreBackground>
      <StoreHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <CartDrawer />

      <main className="flex-1">
        {/* 1. Hero Banner Principal */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#FFD6E9] via-[#ffe6f2] to-white border border-[#174B91]/10 shadow-sm">
            {isDefaultBanner ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[380px] lg:min-h-[440px]">
                <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center gap-5 bg-gradient-to-r from-[#FFD6E9] via-[#FFD6E9]/95 to-[#FFD6E9]/85 z-10">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-[#F52291]">
                    <Star className="w-4 h-4 fill-[#FFD500] text-[#FFD500]" />
                    <span>Moda Infantil Moderna e Confortável</span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#174B91] leading-[1.1] text-balance">
                    Alegria e estilo para cada fase da infância
                  </h1>
                  <p className="text-sm sm:text-base text-[#174B91]/80 max-w-lg leading-relaxed">
                    Na Estilo Kids você encontra peças selecionadas com carinho, tecidos confortáveis e atendimento próximo pelo WhatsApp.
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href="#catalogo"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95 transition-all"
                    >
                      Explorar Coleção
                      <ArrowRight className="w-4 h-4" />
                    </a>
                    <a
                      href="#novidades"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#174B91] border border-[#174B91]/15 text-sm font-bold hover:bg-[#00BDF2]/10 transition-colors"
                    >
                      Ver Novidades
                    </a>
                  </div>
                </div>
                <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-full bg-[#FFD6E9]">
                  <img
                    src="/images/estilo_kids_banner.jpg"
                    alt="Estilo Kids – Moda Infantil"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-right lg:object-[85%_center]"
                  />
                  <div
                    aria-hidden="true"
                    className="hidden lg:block absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#FFD6E9] to-transparent"
                  />
                </div>
              </div>
            ) : (
              <div className="relative min-h-[340px] sm:min-h-[420px]">
                <img
                  src={settings.bannerUrl}
                  alt={settings.storeName}
                  referrerPolicy="no-referrer"
                  className="w-full h-[340px] sm:h-[420px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#174B91]/75 via-[#174B91]/30 to-transparent flex items-center">
                  <div className="p-8 sm:p-12 max-w-xl text-white space-y-4">
                    <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight text-balance">
                      {settings.storeName}
                    </h1>
                    <p className="text-sm sm:text-base text-white/90">
                      Moda infantil com conforto, cores alegres e qualidade em cada detalhe.
                    </p>
                    <a
                      href="#catalogo"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95"
                    >
                      Explorar Catálogo
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 2. Barra de Pesquisa Rápida + Categorias */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
          <div className="bg-white/95 rounded-2xl p-5 sm:p-6 border border-[#174B91]/10 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#174B91]">
                  Navegue por Categorias
                </h2>
                <p className="text-sm text-[#174B91]/70">
                  Encontre peças por estilo, ocasião ou faixa etária
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#174B91]/50 absolute left-3.5 top-3.5" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar nome ou código..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#FFD6E9]/25 border border-[#174B91]/15 text-sm text-[#174B91] placeholder:text-[#174B91]/55 focus:outline-none focus:ring-2 focus:ring-[#00BDF2]/40"
                />
              </div>
            </div>

            {categories.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#FFD6E9]/25 border border-[#174B91]/10">
                  <img
                    src="/images/estilo_kids_cat_girl.jpg"
                    alt="Moda Menina"
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <h3 className="font-display font-bold text-[#174B91]">Categorias em preparação</h3>
                    <p className="text-xs text-[#174B91]/70 mt-1">
                      Cadastre categorias no painel administrativo para organizar a vitrine automaticamente.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#00BDF2]/10 border border-[#174B91]/10">
                  <img
                    src="/images/estilo_kids_cat_boy.jpg"
                    alt="Moda Menino"
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <h3 className="font-display font-bold text-[#174B91]">Catálogo sob medida</h3>
                    <p className="text-xs text-[#174B91]/70 mt-1">
                      Estrutura pronta para os 20 produtos iniciais e expansão contínua da loja.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categoria/${cat.slug}`}
                    className="group rounded-2xl bg-[#FFD6E9]/20 hover:bg-[#FFD6E9]/45 border border-[#174B91]/10 p-3 text-center transition-all"
                  >
                    <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white mb-2.5">
                      {cat.imageUrl ? (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FFD6E9]/40 to-[#00BDF2]/20">
                          <Heart className="w-6 h-6 text-[#F52291]/60" />
                        </div>
                      )}
                    </div>
                    <span className="font-display text-sm font-bold text-[#174B91] group-hover:text-[#F52291] line-clamp-1">
                      {cat.name}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. Produtos em Destaque */}
        {featuredProducts.length > 0 && (
          <section id="destaques" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="bg-white/90 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 shadow-xs">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#174B91]">
                    Produtos em Destaque
                  </h2>
                  <p className="text-sm text-[#174B91]/70">
                    Os favoritos escolhidos com carinho para a coleção atual
                  </p>
                </div>
                <a
                  href="#catalogo"
                  className="text-sm font-bold text-[#F52291] hover:underline whitespace-nowrap"
                >
                  Ver todos
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryMap[product.categoryId]}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 4. Novidades */}
        {newProducts.length > 0 && (
          <section id="novidades" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="bg-white/90 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 shadow-xs">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#174B91]">
                    Novidades na Loja
                  </h2>
                  <p className="text-sm text-[#174B91]/70">
                    Lançamentos recém-chegados no nosso estoque
                  </p>
                </div>
                <Sparkles className="w-6 h-6 text-[#FFD500]" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {newProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryMap[product.categoryId]}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. Vitrine Completa de Produtos */}
        <section id="catalogo" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="bg-white/95 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 shadow-xs space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#174B91]">
                  Vitrine Estilo Kids
                </h2>
                <p className="text-sm text-[#174B91]/70">
                  {filteredCatalog.length} produto(s) encontrado(s)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filtrar por categoria"
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#FFD6E9]/25 border border-[#174B91]/15 text-sm font-medium text-[#174B91]"
                >
                  <option value="all">Todas as categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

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
                  Somente disponíveis
                </label>
              </div>
            </div>

            {loadingStore ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-80 rounded-2xl bg-[#FFD6E9]/25 animate-pulse border border-[#174B91]/5"
                  />
                ))}
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="rounded-2xl bg-[#FFD6E9]/25 border border-[#174B91]/10 p-8 sm:p-12 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-white flex items-center justify-center shadow-xs">
                  <Package className="w-7 h-7 text-[#F52291]" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#174B91]">
                  {products.length === 0
                    ? 'Catálogo inicial em cadastro'
                    : 'Nenhum produto encontrado para este filtro'}
                </h3>
                <p className="text-sm text-[#174B91]/75 max-w-lg mx-auto leading-relaxed">
                  {products.length === 0
                    ? 'A loja iniciará com os 20 produtos cadastrados manualmente pelo administrador. Acesse o painel para cadastrar as categorias e os produtos reais da Estilo Kids.'
                    : 'Tente limpar a busca ou selecionar outra categoria para visualizar mais opções.'}
                </p>
                {products.length === 0 ? (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95"
                  >
                    Acessar Painel Administrativo
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategoryId('all');
                      setOnlyAvailable(false);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#00BDF2] text-white text-sm font-bold"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredCatalog.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryMap[product.categoryId]}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 6. Banner Promocional */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="rounded-3xl overflow-hidden bg-white/95 border border-[#174B91]/10 shadow-xs grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 relative min-h-[240px]">
              <img
                src={settings.promoBannerUrl || '/images/estilo_kids_promo.jpg'}
                alt="Curadoria Estilo Kids"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 p-8 flex flex-col justify-center gap-4 bg-gradient-to-br from-white to-[#FFD6E9]/35">
              <span className="text-xs font-bold text-[#F52291]">Atendimento Personalizado</span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#174B91] text-balance">
                Dúvidas sobre tamanhos ou combinações?
              </h2>
              <p className="text-sm text-[#174B91]/80 leading-relaxed">
                Fale diretamente com nossa equipe pelo WhatsApp para tirar medidas, conferir disponibilidade e combinar a melhor entrega.
              </p>
              <div>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#8BE51B] text-[#174B91] text-sm font-bold hover:brightness-95 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  Falar no WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Informações de Confiança & Redes Sociais */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/95 rounded-2xl p-5 border border-[#174B91]/10 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#FFD6E9]/50 text-[#F52291]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#174B91]">Compra Segura</h3>
                <p className="text-xs text-[#174B91]/70 mt-1">
                  Pedido registrado com código exclusivo e conferência real de estoque.
                </p>
              </div>
            </div>
            <div className="bg-white/95 rounded-2xl p-5 border border-[#174B91]/10 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#00BDF2]/15 text-[#00BDF2]">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#174B91]">Entrega Flexível</h3>
                <p className="text-xs text-[#174B91]/70 mt-1">
                  Retirada no local, entrega expressa local ou envio pelos Correios.
                </p>
              </div>
            </div>
            <div className="bg-white/95 rounded-2xl p-5 border border-[#174B91]/10 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#8BE51B]/25 text-[#174B91]">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#174B91]">Qualidade Infantil</h3>
                <p className="text-xs text-[#174B91]/70 mt-1">
                  Tecidos selecionados para o conforto das crianças no dia a dia.
                </p>
              </div>
            </div>
            <div className="bg-white/95 rounded-2xl p-5 border border-[#174B91]/10 flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-[#FFD500]/30 text-[#174B91]">
                <Instagram className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#174B91]">Redes Sociais</h3>
                <p className="text-xs text-[#174B91]/70 mt-1">
                  Acompanhe novidades e lançamentos no Instagram, Facebook e TikTok.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <StoreFooter />
    </StoreBackground>
  );
}
