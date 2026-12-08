'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { formatCurrency, generateId } from '@/lib/defaults';
import { compressImageFile, validateAndReadVideoFile } from '@/lib/media-utils';
import { deleteProduct, saveProductWithPrivate } from '@/lib/store-service';
import {
  Category,
  Product,
  ProductImage,
  ProductPrivate,
  ProductVariation,
  Supplier,
} from '@/lib/types';

interface AdminProductsProps {
  products: Product[];
  productPrivate: Record<string, ProductPrivate>;
  categories: Category[];
  suppliers: Supplier[];
  onRefresh: () => Promise<void>;
}

export function AdminProducts({
  products,
  productPrivate,
  categories,
  suppliers,
  onRefresh,
}: AdminProductsProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [editingOpen, setEditingOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [charInput, setCharInput] = useState('');
  const [characteristics, setCharacteristics] = useState<string[]>([]);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [imgUrlInput, setImgUrlInput] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [costPrice, setCostPrice] = useState('0');
  const [salePrice, setSalePrice] = useState('0');
  const [promoPrice, setPromoPrice] = useState('0');
  const [showPromo, setShowPromo] = useState(false);
  const [variations, setVariations] = useState<ProductVariation[]>([]);
  const [standaloneStock, setStandaloneStock] = useState('0');
  const [supplierId, setSupplierId] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [active, setActive] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [isNew, setIsNew] = useState(true);

  const catMap = useMemo(() => {
    const m: Record<string, string> = {};
    categories.forEach((c) => {
      m[c.id] = c.name;
    });
    return m;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, search, catFilter]);

  const openNewModal = () => {
    setEditingId(undefined);
    setName('');
    setSku(`EK-${String(products.length + 1).padStart(3, '0')}`);
    setCategoryId(categories[0]?.id || '');
    setDescription('');
    setCharacteristics([]);
    setImages([]);
    setImgUrlInput('');
    setVideoUrl('');
    setCostPrice('0');
    setSalePrice('0');
    setPromoPrice('0');
    setShowPromo(false);
    setVariations([
      { id: generateId('var'), name: 'Tamanho', value: '4', type: 'Tamanho', code: '', stock: 0, active: true },
      { id: generateId('var'), name: 'Tamanho', value: '6', type: 'Tamanho', code: '', stock: 0, active: true },
      { id: generateId('var'), name: 'Tamanho', value: '8', type: 'Tamanho', code: '', stock: 0, active: true },
      { id: generateId('var'), name: 'Tamanho', value: '10', type: 'Tamanho', code: '', stock: 0, active: true },
    ]);
    setStandaloneStock('0');
    setSupplierId('');
    setInternalNotes('');
    setActive(true);
    setFeatured(false);
    setIsNew(true);
    setError(null);
    setEditingOpen(true);
  };

  const openEditModal = (p: Product, asDuplicate = false) => {
    const priv = productPrivate[p.id];
    setEditingId(asDuplicate ? undefined : p.id);
    setName(asDuplicate ? `${p.name} (Cópia)` : p.name);
    setSku(asDuplicate ? `${p.sku}-COPIA` : p.sku);
    setCategoryId(p.categoryId || categories[0]?.id || '');
    setDescription(p.description || '');
    setCharacteristics([...(p.characteristics || [])]);
    setImages([...(p.images || [])]);
    setImgUrlInput('');
    setVideoUrl(p.videoUrl || '');
    setCostPrice(String(priv?.costPrice ?? 0));
    setSalePrice(String(p.salePrice ?? 0));
    setPromoPrice(String(p.promoPrice ?? 0));
    setShowPromo(Boolean(p.showPromo));
    setVariations(
      (p.variations || []).map((v) => ({
        ...v,
        id: asDuplicate ? generateId('var') : v.id,
      }))
    );
    setStandaloneStock(String(p.totalStock || 0));
    setSupplierId(priv?.supplierId || '');
    setInternalNotes(priv?.internalNotes || '');
    setActive(p.active);
    setFeatured(p.featured);
    setIsNew(p.isNew);
    setError(null);
    setEditingOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    try {
      const next = [...images];
      for (const file of Array.from(files)) {
        if (next.length >= 8) break;
        const compressed = await compressImageFile(file);
        next.push({
          url: compressed,
          order: next.length,
          isPrimary: next.length === 0,
        });
      }
      setImages(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar imagem.');
    }
    e.target.value = '';
  };

  const handleAddImageUrl = () => {
    if (!imgUrlInput.trim()) return;
    if (images.length >= 8) {
      setError('Máximo de 8 imagens por produto.');
      return;
    }
    setImages((prev) => [
      ...prev,
      { url: imgUrlInput.trim(), order: prev.length, isPrimary: prev.length === 0 },
    ]);
    setImgUrlInput('');
  };

  const handleSetPrimary = (idx: number) => {
    setImages((prev) => prev.map((img, i) => ({ ...img, isPrimary: i === idx })));
  };

  const handleMoveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setImages(copy.map((img, i) => ({ ...img, order: i })));
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const res = await validateAndReadVideoFile(file);
      setVideoUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao validar vídeo.');
    }
    e.target.value = '';
  };

  const addVariationRow = () => {
    setVariations((prev) => [
      ...prev,
      {
        id: generateId('var'),
        name: 'Tamanho',
        type: 'Tamanho',
        value: '',
        code: '',
        stock: 0,
        active: true,
      },
    ]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!categoryId) {
      setError('Cadastre e selecione uma categoria antes de salvar o produto.');
      return;
    }
    const saleNum = Number(salePrice || 0);
    const promoNum = Number(promoPrice || 0);
    const costNum = Number(costPrice || 0);

    if (saleNum <= 0) {
      setError('O preço de venda deve ser maior que zero.');
      return;
    }
    if (promoNum > saleNum) {
      setError('O preço promocional não pode ser superior ao preço normal de venda.');
      return;
    }

    const cleanVariations = variations.filter((v) => v.value.trim().length > 0);
    const totalStock =
      cleanVariations.length > 0
        ? cleanVariations.reduce((s, v) => s + Math.max(0, Number(v.stock || 0)), 0)
        : Math.max(0, Number(standaloneStock || 0));

    setSaving(true);
    try {
      await saveProductWithPrivate(
        {
          id: editingId,
          name: name.trim(),
          sku: sku.trim(),
          categoryId,
          description: description.trim(),
          characteristics,
          images: images.map((img, idx) => ({ ...img, order: idx })),
          videoUrl: videoUrl.trim(),
          salePrice: saleNum,
          promoPrice: promoNum,
          showPromo,
          variations: cleanVariations,
          totalStock,
          active,
          featured,
          isNew,
        },
        {
          costPrice: costNum,
          supplierId,
          internalNotes,
        }
      );
      await onRefresh();
      setEditingOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar produto.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (p: Product) => {
    const priv = productPrivate[p.id];
    await saveProductWithPrivate(
      { ...p, active: !p.active },
      {
        costPrice: priv?.costPrice ?? 0,
        supplierId: priv?.supplierId || '',
        internalNotes: priv?.internalNotes || '',
      }
    );
    await onRefresh();
  };

  const handleDelete = async (p: Product) => {
    await deleteProduct(p.id);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#174B91]">
            Gerenciamento de Produtos
          </h1>
          <p className="text-sm text-[#174B91]/70">
            {products.length} produto(s) cadastrado(s) — catálogo ilimitado
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95"
        >
          <Plus className="w-4 h-4" />
          Novo Produto
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#174B91]/50 absolute left-3 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por nome ou código SKU..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#174B91]/15 text-sm text-[#174B91]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#174B91]/15 text-sm text-[#174B91]"
        >
          <option value="all">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#174B91]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-[#174B91]/10 text-xs font-bold text-[#174B91]/70">
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4 text-right">Custo</th>
                <th className="py-3 px-4 text-right">Venda</th>
                <th className="py-3 px-4 text-right">Estoque</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174B91]/10">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#174B91]/60">
                    Nenhum produto cadastrado ainda. Clique em <strong>Novo Produto</strong> para iniciar o catálogo.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const thumb =
                    p.images?.find((i) => i.isPrimary)?.url || p.images?.[0]?.url || '';
                  const cost = productPrivate[p.id]?.costPrice ?? 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-[#FFD6E9]/30 overflow-hidden shrink-0">
                            {thumb && (
                              <img
                                src={thumb}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-[#174B91]">{p.name}</p>
                            <p className="font-mono-num text-xs text-[#174B91]/60">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#174B91]/80">
                        {catMap[p.categoryId] || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs text-[#174B91]/70">
                        {formatCurrency(cost)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold text-[#174B91]">
                        {formatCurrency(p.salePrice)}
                        {p.showPromo && (
                          <span className="block text-[11px] text-[#F52291]">
                            Promo: {formatCurrency(p.promoPrice)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold">
                        <span
                          className={
                            p.totalStock <= 0
                              ? 'text-[#F52291]'
                              : p.totalStock <= 3
                                ? 'text-amber-600'
                                : 'text-[#174B91]'
                          }
                        >
                          {p.totalStock}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            p.active
                              ? 'bg-[#8BE51B]/25 text-[#174B91]'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {p.active ? 'Ativo' : 'Inativo'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/produto/${p.id}`}
                            target="_blank"
                            title="Visualizar na loja"
                            className="p-2 rounded-lg text-[#174B91]/70 hover:bg-slate-100"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(p, false)}
                            title="Editar"
                            className="p-2 rounded-lg text-[#00BDF2] hover:bg-[#00BDF2]/10"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(p, true)}
                            title="Duplicar"
                            className="p-2 rounded-lg text-[#174B91]/70 hover:bg-slate-100"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            title="Excluir"
                            className="p-2 rounded-lg text-[#F52291] hover:bg-[#FFD6E9]/40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Modal */}
      {editingOpen && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-[#174B91]/10 space-y-6">
            <div className="flex items-center justify-between border-b border-[#174B91]/10 pb-4">
              <h2 className="font-display text-xl font-bold text-[#174B91]">
                {editingId ? 'Editar Produto' : 'Cadastrar Novo Produto'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingOpen(false)}
                className="p-2 rounded-xl text-[#174B91]/60 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#F52291]/12 border border-[#F52291]/30 text-xs font-bold text-[#F52291]">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Nome do produto *
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                    placeholder="Ex: Vestido Floral Verão"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Código de referência (SKU) *
                  </label>
                  <input
                    required
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Categoria *
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  >
                    <option value="">Selecione...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Fornecedor principal (privado)
                  </label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  >
                    <option value="">Nenhum / Selecionar</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.companyName ? `(${s.companyName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#174B91]">
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => setActive(e.target.checked)}
                      className="accent-[#F52291]"
                    />
                    Ativo
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#174B91]">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                      className="accent-[#F52291]"
                    />
                    Destaque
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#174B91]">
                    <input
                      type="checkbox"
                      checked={isNew}
                      onChange={(e) => setIsNew(e.target.checked)}
                      className="accent-[#F52291]"
                    />
                    Novidade
                  </label>
                </div>
              </div>

              {/* Independent Pricing */}
              <div className="p-4 rounded-2xl bg-[#FFD6E9]/20 border border-[#174B91]/10 space-y-4">
                <h3 className="font-display text-sm font-bold text-[#174B91]">
                  Preços e Margem (Custo é exclusivo do Painel Administrativo)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Custo de aquisição (Fornecedor) R$
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 bg-white text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Preço de venda R$ *
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={salePrice}
                      onChange={(e) => setSalePrice(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 bg-white text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Preço promocional R$
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={promoPrice}
                      onChange={(e) => setPromoPrice(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 bg-white text-sm font-mono-num"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-sm font-bold text-[#174B91] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPromo}
                    onChange={(e) => setShowPromo(e.target.checked)}
                    className="accent-[#F52291]"
                  />
                  Exibir preço promocional na loja
                </label>
              </div>

              {/* Description & Characteristics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Descrição completa
                  </label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#174B91]">
                    Características do produto
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={charInput}
                      onChange={(e) => setCharInput(e.target.value)}
                      placeholder="Ex: 100% Algodão macio"
                      className="flex-1 h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!charInput.trim()) return;
                        setCharacteristics((prev) => [...prev, charInput.trim()]);
                        setCharInput('');
                      }}
                      className="px-4 rounded-xl bg-[#00BDF2] text-white text-xs font-bold"
                    >
                      Adicionar
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {characteristics.map((c, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-medium text-[#174B91]"
                      >
                        {c}
                        <button
                          type="button"
                          onClick={() =>
                            setCharacteristics((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Images & Video */}
              <div className="space-y-3 border-t border-[#174B91]/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#174B91]">
                    Galeria de Imagens (máx. 8) e Vídeo (até 30s)
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#00BDF2] text-white text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Fotos
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFD500] text-[#174B91] text-xs font-bold cursor-pointer">
                      <Video className="w-3.5 h-3.5" />
                      Upload Vídeo (≤30s)
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleVideoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imgUrlInput}
                    onChange={(e) => setImgUrlInput(e.target.value)}
                    placeholder="Ou cole a URL da imagem..."
                    className="flex-1 h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-4 rounded-xl border border-[#174B91]/20 text-xs font-bold text-[#174B91]"
                  >
                    Inserir URL
                  </button>
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((img, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border p-2 space-y-2 ${
                          img.isPrimary ? 'border-[#F52291] bg-[#FFD6E9]/20' : 'border-[#174B91]/15'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={`Foto ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveImage(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-[#174B91]/70 disabled:opacity-30"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetPrimary(idx)}
                            className={`text-[11px] font-bold flex items-center gap-1 ${
                              img.isPrimary ? 'text-[#F52291]' : 'text-[#174B91]/60'
                            }`}
                          >
                            <Star className="w-3 h-3" />
                            {img.isPrimary ? 'Principal' : 'Definir'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveImage(idx, 1)}
                            disabled={idx === images.length - 1}
                            className="p-1 text-[#174B91]/70 disabled:opacity-30"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-[#F52291]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    URL do Vídeo demonstrativo (opcional, até 30 segundos)
                  </label>
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://... (MP4/WebM) ou envie pelo botão acima"
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
              </div>

              {/* Variations */}
              <div className="space-y-3 border-t border-[#174B91]/10 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#174B91]">
                    Variações e Estoque Individual
                  </h3>
                  <button
                    type="button"
                    onClick={addVariationRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-xs font-bold text-[#174B91]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar Variação
                  </button>
                </div>

                {variations.length === 0 ? (
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Quantidade em estoque (sem variações)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={standaloneStock}
                      onChange={(e) => setStandaloneStock(e.target.value)}
                      className="w-40 h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm font-mono-num"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {variations.map((v, idx) => (
                      <div
                        key={v.id}
                        className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center bg-slate-50 p-2.5 rounded-xl"
                      >
                        <input
                          type="text"
                          value={v.name}
                          onChange={(e) => {
                            const copy = [...variations];
                            copy[idx] = { ...v, name: e.target.value };
                            setVariations(copy);
                          }}
                          placeholder="Nome (ex: Tamanho)"
                          className="h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={v.value}
                          onChange={(e) => {
                            const copy = [...variations];
                            copy[idx] = { ...v, value: e.target.value };
                            setVariations(copy);
                          }}
                          placeholder="Valor (ex: 4, 6, Rosa)"
                          className="h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={v.code}
                          onChange={(e) => {
                            const copy = [...variations];
                            copy[idx] = { ...v, code: e.target.value };
                            setVariations(copy);
                          }}
                          placeholder="Cód. opcional"
                          className="h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs font-mono-num"
                        />
                        <input
                          type="number"
                          min="0"
                          value={v.stock}
                          onChange={(e) => {
                            const copy = [...variations];
                            copy[idx] = { ...v, stock: Math.max(0, Number(e.target.value || 0)) };
                            setVariations(copy);
                          }}
                          placeholder="Qtd"
                          className="h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs font-mono-num"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174B91]">
                          <input
                            type="checkbox"
                            checked={v.active}
                            onChange={(e) => {
                              const copy = [...variations];
                              copy[idx] = { ...v, active: e.target.checked };
                              setVariations(copy);
                            }}
                            className="accent-[#F52291]"
                          />
                          Disponível
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setVariations((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1.5 text-[#F52291] justify-self-end"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#174B91]/10">
                <button
                  type="button"
                  onClick={() => setEditingOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-[#174B91]/20 text-sm font-bold text-[#174B91]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95 disabled:opacity-50"
                >
                  {saving ? 'Salvando...' : 'Salvar Produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
