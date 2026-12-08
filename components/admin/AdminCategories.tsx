'use client';

import React, { useState } from 'react';
import { Copy, Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import { compressImageFile } from '@/lib/media-utils';
import { deleteCategory, saveCategory } from '@/lib/store-service';
import { slugify } from '@/lib/defaults';
import { Category, Product } from '@/lib/types';

interface AdminCategoriesProps {
  categories: Category[];
  products: Product[];
  onRefresh: () => Promise<void>;
}

export function AdminCategories({ categories, products, onRefresh }: AdminCategoriesProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [active, setActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState('0');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ cat: Category; linkedCount: number } | null>(
    null
  );

  const openNew = () => {
    setEditingId(undefined);
    setName('');
    setSlug('');
    setDescription('');
    setImageUrl('');
    setActive(true);
    setDisplayOrder(String(categories.length));
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');
    setImageUrl(cat.imageUrl || '');
    setActive(cat.active);
    setDisplayOrder(String(cat.displayOrder ?? 0));
    setError(null);
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao processar imagem.');
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await saveCategory({
        id: editingId,
        name: name.trim(),
        slug: slugify(slug || name),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        active,
        displayOrder: Number(displayOrder || 0),
      });
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar categoria.');
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (cat: Category) => {
    const linkedCount = products.filter((p) => p.categoryId === cat.id).length;
    setDeleteConfirm({ cat, linkedCount });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    await deleteCategory(deleteConfirm.cat.id);
    setDeleteConfirm(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#174B91]">Categorias</h1>
          <p className="text-sm text-[#174B91]/70">
            Organize os produtos da Estilo Kids por coleções e faixas
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95"
        >
          <Plus className="w-4 h-4" />
          Nova Categoria
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl p-10 text-center border border-[#174B91]/10 text-sm text-[#174B91]/65">
            Nenhuma categoria cadastrada. Clique em <strong>Nova Categoria</strong> para começar.
          </div>
        ) : (
          categories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <div
                key={cat.id}
                className="bg-white rounded-2xl p-4 border border-[#174B91]/10 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-xl bg-[#FFD6E9]/30 overflow-hidden shrink-0">
                    {cat.imageUrl && (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-bold text-[#174B91] truncate">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#174B91]/60">
                      {count} produto(s) · {cat.active ? 'Ativa' : 'Inativa'}
                    </p>
                    {cat.description && (
                      <p className="text-xs text-[#174B91]/75 mt-1 line-clamp-2">
                        {cat.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#174B91]/10">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00BDF2]/15 text-[#174B91] text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDelete(cat)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFD6E9]/50 text-[#F52291] text-xs font-bold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Category Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-[#174B91]/10 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#174B91]">
                {editingId ? 'Editar Categoria' : 'Nova Categoria'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-[#174B91]/60" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#F52291]/10 text-xs font-bold text-[#F52291]">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">Nome *</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingId) setSlug(slugify(e.target.value));
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#174B91]/20 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#174B91]">
                  Imagem (Upload ou Cole uma URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... ou /images/..."
                    className="flex-1 h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(imageUrl)}
                    title="Copiar URL"
                    className="px-3 rounded-xl border border-[#174B91]/20 text-[#174B91]"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#00BDF2] text-white text-xs font-bold cursor-pointer">
                    <Upload className="w-4 h-4" />
                    Enviar
                    <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#174B91]">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="accent-[#F52291]"
                  />
                  Categoria ativa na loja
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#174B91]">Ordem:</span>
                  <input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(e.target.value)}
                    className="w-16 h-9 px-2 rounded-lg border border-[#174B91]/20 text-xs font-mono-num"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#174B91]/20 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#F52291] text-white text-xs font-bold"
                >
                  {saving ? 'Salvando...' : 'Salvar Categoria'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safeguard Delete Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-[#174B91]">
              Confirmar exclusão da categoria
            </h3>
            <p className="text-sm text-[#174B91]/80">
              {deleteConfirm.linkedCount > 0
                ? `Atenção: existem ${deleteConfirm.linkedCount} produto(s) associado(s) à categoria "${deleteConfirm.cat.name}". Reatribua-os depois caso prossiga com a exclusão.`
                : `Deseja excluir a categoria "${deleteConfirm.cat.name}"?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl border border-[#174B91]/20 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl bg-[#F52291] text-white text-xs font-bold"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
