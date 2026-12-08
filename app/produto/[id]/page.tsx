'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Maximize2,
  Minus,
  Play,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { StoreBackground } from '@/components/storefront/StoreBackground';
import { StoreHeader } from '@/components/storefront/StoreHeader';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { StoreFooter } from '@/components/storefront/StoreFooter';
import { useStore } from '@/components/providers/StoreProvider';
import { getProductById } from '@/lib/store-service';
import { formatCurrency } from '@/lib/defaults';
import { Product } from '@/lib/types';

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = String(params?.id || '');
  const router = useRouter();
  const { categories, products, addToCart, getAvailableStock, setCartOpen } = useStore();

  const storeProduct = useMemo(
    () => products.find((p) => p.id === productId) || null,
    [products, productId]
  );

  const [fetchedProduct, setFetchedProduct] = useState<Product | null>(null);
  const [fetchDone, setFetchDone] = useState(false);
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedVariationId, setSelectedVariationId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (storeProduct || !productId) return;
    let mounted = true;
    getProductById(productId)
      .then((doc) => {
        if (mounted) {
          setFetchedProduct(doc);
          setFetchDone(true);
        }
      })
      .catch(() => {
        if (mounted) setFetchDone(true);
      });
    return () => {
      mounted = false;
    };
  }, [productId, storeProduct]);

  const product = storeProduct || fetchedProduct;
  const loading = !storeProduct && !fetchDone;

  const activeVariationId = useMemo(() => {
    if (selectedVariationId) return selectedVariationId;
    if (!product?.variations || product.variations.length === 0) return 'default';
    const firstAvail = product.variations.find(
      (v) => v.active && getAvailableStock(product.id, v.id) > 0
    );
    return firstAvail?.id || product.variations[0].id;
  }, [selectedVariationId, product, getAvailableStock]);

  const sortedImages = useMemo(() => {
    if (!product?.images) return [];
    return [...product.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.order - b.order);
  }, [product]);

  const categoryName = useMemo(() => {
    if (!product) return '';
    return categories.find((c) => c.id === product.categoryId)?.name || 'Moda Infantil';
  }, [categories, product]);

  const availableStock = useMemo(() => {
    if (!product) return 0;
    return getAvailableStock(product.id, activeVariationId || 'default');
  }, [product, activeVariationId, getAvailableStock]);

  const hasPromo =
    Boolean(product?.showPromo) &&
    Number(product?.promoPrice || 0) > 0 &&
    Number(product?.promoPrice || 0) < Number(product?.salePrice || 0);

  const handleAdd = (goCheckout: boolean) => {
    if (!product) return;
    if (availableStock <= 0) {
      setFeedback('Esta variação está indisponível no momento.');
      return;
    }
    const res = addToCart(product, activeVariationId || 'default', quantity);
    if (!res.ok) {
      setFeedback(res.error || 'Não foi possível adicionar ao carrinho.');
      return;
    }
    if (goCheckout) {
      setCartOpen(false);
      router.push('/checkout');
    }
  };

  return (
    <StoreBackground>
      <StoreHeader />
      <CartDrawer />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#174B91] hover:text-[#F52291] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para a vitrine
        </Link>

        {loading ? (
          <div className="bg-white/95 rounded-3xl p-8 h-[520px] animate-pulse border border-[#174B91]/10" />
        ) : !product || !product.active ? (
          <div className="bg-white/95 rounded-3xl p-12 text-center border border-[#174B91]/10 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#174B91]">Produto não encontrado</h1>
            <p className="text-sm text-[#174B91]/70">
              Este item pode ter sido desativado ou removido do catálogo.
            </p>
            <Link
              href="/"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold"
            >
              Voltar à loja
            </Link>
          </div>
        ) : (
          <div className="bg-white/95 rounded-3xl p-6 sm:p-8 lg:p-10 border border-[#174B91]/10 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Gallery Column */}
            <div className="lg:col-span-6 space-y-4">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#FFD6E9]/25 border border-[#174B91]/10">
                {showVideo && product.videoUrl ? (
                  <video
                    src={product.videoUrl}
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : sortedImages[selectedMediaIdx]?.url ? (
                  <>
                    <img
                      src={sortedImages[selectedMediaIdx].url}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      onClick={() => setZoomOpen(true)}
                      className="w-full h-full object-cover cursor-zoom-in"
                    />
                    <button
                      type="button"
                      onClick={() => setZoomOpen(true)}
                      aria-label="Ampliar imagem"
                      className="absolute bottom-3 right-3 p-2.5 rounded-xl bg-white/90 text-[#174B91] shadow-sm hover:bg-white"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[#174B91]/45">
                    <Sparkles className="w-10 h-10 mb-2 text-[#F52291]/60" />
                    <span className="text-sm">{product.name}</span>
                  </div>
                )}
              </div>

              {/* Thumbnails + Video toggle */}
              {(sortedImages.length > 1 || product.videoUrl) && (
                <div className="flex flex-wrap items-center gap-3">
                  {sortedImages.map((img, idx) => (
                    <button
                      key={`${img.url.slice(0, 24)}-${idx}`}
                      type="button"
                      onClick={() => {
                        setShowVideo(false);
                        setSelectedMediaIdx(idx);
                      }}
                      className={`w-20 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                        !showVideo && selectedMediaIdx === idx
                          ? 'border-[#F52291] ring-2 ring-[#F52291]/25'
                          : 'border-[#174B91]/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={`${product.name} miniatura ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}

                  {product.videoUrl && (
                    <button
                      type="button"
                      onClick={() => setShowVideo(true)}
                      className={`w-24 h-16 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${
                        showVideo
                          ? 'border-[#F52291] bg-[#FFD6E9]/40 text-[#F52291]'
                          : 'border-[#174B91]/15 bg-[#00BDF2]/10 text-[#174B91]'
                      }`}
                    >
                      <Play className="w-4 h-4" />
                      Vídeo
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Purchase Details Column */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-semibold text-[#174B91]/65">
                    {categoryName} · Ref. <span className="font-mono-num">{product.sku}</span>
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#174B91] mt-1">
                    {product.name}
                  </h1>
                </div>

                {/* Prices */}
                <div className="p-4 rounded-2xl bg-[#FFD6E9]/25 border border-[#174B91]/10 flex items-baseline gap-3 flex-wrap">
                  {hasPromo ? (
                    <>
                      <span className="font-mono-num text-3xl font-extrabold text-[#F52291]">
                        {formatCurrency(product.promoPrice)}
                      </span>
                      <span className="font-mono-num text-base text-[#174B91]/50 line-through">
                        {formatCurrency(product.salePrice)}
                      </span>
                      <span className="text-xs font-bold text-[#F52291]">Oferta especial</span>
                    </>
                  ) : (
                    <span className="font-mono-num text-3xl font-extrabold text-[#174B91]">
                      {formatCurrency(product.salePrice)}
                    </span>
                  )}
                </div>

                {/* Variations */}
                {product.variations && product.variations.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#174B91]">
                        Selecione uma opção
                      </span>
                      <span className="text-xs font-medium text-[#174B91]/65">
                        {availableStock > 0
                          ? `${availableStock} disponível(is)`
                          : 'Opção esgotada'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {product.variations.map((v) => {
                        const vStock = getAvailableStock(product.id, v.id);
                        const isAvail = v.active && vStock > 0;
                        const isSelected = activeVariationId === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            disabled={!isAvail}
                            onClick={() => {
                              setSelectedVariationId(v.id);
                              setQuantity(1);
                              setFeedback(null);
                            }}
                            className={`px-4 py-2.5 rounded-xl border text-sm font-bold transition-all ${
                              !isAvail
                                ? 'border-[#174B91]/10 bg-slate-100 text-[#174B91]/35 line-through cursor-not-allowed'
                                : isSelected
                                  ? 'border-[#F52291] bg-[#F52291] text-white shadow-xs'
                                  : 'border-[#174B91]/20 bg-white text-[#174B91] hover:border-[#F52291]'
                            }`}
                          >
                            {v.name}: {v.value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Availability & Quantity */}
                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-xl border border-[#174B91]/15 bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Diminuir quantidade"
                      className="p-3 text-[#174B91] hover:text-[#F52291]"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono-num px-4 text-sm font-bold text-[#174B91]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      disabled={quantity >= availableStock}
                      onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                      aria-label="Aumentar quantidade"
                      className="p-3 text-[#174B91] hover:text-[#F52291] disabled:opacity-35"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="text-xs font-semibold text-[#174B91]/70">
                    {availableStock > 0
                      ? `Em estoque (${availableStock} un.)`
                      : 'Indisponível no momento'}
                  </span>
                </div>

                {feedback && (
                  <p className="text-sm font-semibold text-[#F52291]">{feedback}</p>
                )}

                {/* Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    disabled={availableStock <= 0}
                    onClick={() => handleAdd(false)}
                    className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#00BDF2] text-white text-sm font-bold hover:brightness-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Adicionar ao Carrinho
                  </button>
                  <button
                    type="button"
                    disabled={availableStock <= 0}
                    onClick={() => handleAdd(true)}
                    className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
                  >
                    <Check className="w-4 h-4" />
                    Finalizar Pedido
                  </button>
                </div>

                {/* Description & Characteristics */}
                {product.description && (
                  <div className="pt-4 border-t border-[#174B91]/10 space-y-2">
                    <h2 className="font-display text-base font-bold text-[#174B91]">
                      Descrição do Produto
                    </h2>
                    <p className="text-sm text-[#174B91]/80 whitespace-pre-line leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                )}

                {product.characteristics && product.characteristics.length > 0 && (
                  <div className="pt-4 border-t border-[#174B91]/10 space-y-2">
                    <h2 className="font-display text-base font-bold text-[#174B91]">
                      Características
                    </h2>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#174B91]/80">
                      {product.characteristics.map((char, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-[#8BE51B] shrink-0" />
                          <span>{char}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#174B91]/10 flex items-center gap-2 text-xs text-[#174B91]/65">
                <ShieldCheck className="w-4 h-4 text-[#00BDF2]" />
                <span>Pedido registrado oficialmente com atendimento personalizado Estilo Kids.</span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Image Zoom Modal */}
      {zoomOpen && sortedImages[selectedMediaIdx]?.url && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-[#174B91]/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Fechar ampliação"
            className="absolute top-5 right-5 p-3 rounded-full bg-white text-[#174B91]"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={sortedImages[selectedMediaIdx].url}
            alt={product?.name || 'Ampliação'}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[88vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      <StoreFooter />
    </StoreBackground>
  );
}
