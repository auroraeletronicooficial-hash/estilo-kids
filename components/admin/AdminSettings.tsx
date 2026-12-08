'use client';

import React, { useState } from 'react';
import { Plus, Save, Trash2, Upload } from 'lucide-react';
import { compressImageFile } from '@/lib/media-utils';
import { saveStoreSettings } from '@/lib/store-service';
import { generateId } from '@/lib/defaults';
import { StoreSettings } from '@/lib/types';

interface AdminSettingsProps {
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
}

export function AdminSettings({ settings, onRefresh }: AdminSettingsProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleImageUpload = async (
    field: 'logoUrl' | 'bannerUrl' | 'sideBannerUrl' | 'promoBannerUrl',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await compressImageFile(file, 1280, 0.82);
    setForm((prev) => ({ ...prev, [field]: url }));
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await saveStoreSettings(form);
      await onRefresh();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#174B91]">
            Configurações da Loja
          </h1>
          <p className="text-sm text-[#174B91]/70">
            Personalize perfil, banners, entregas, meios de pagamento e modelos de mensagens
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Salvando...' : 'Salvar Configurações'}
        </button>
      </div>

      {savedNotice && (
        <div className="p-3 rounded-xl bg-[#8BE51B]/25 text-[#174B91] text-xs font-bold">
          Configurações atualizadas e publicadas na loja virtual!
        </div>
      )}

      {/* Store Profile & Banners */}
      <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
        <h2 className="font-display text-base font-bold text-[#174B91]">
          Perfil da Loja & Identidade Visual
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">Nome da loja</label>
            <input
              required
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">
              WhatsApp oficial (com DDI/DDD)
            </label>
            <input
              required
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">Telefone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">E-mail</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#174B91] mb-1">
              Endereço da loja (opcional)
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">Instagram</label>
            <input
              type="text"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">Facebook</label>
            <input
              type="text"
              value={form.facebook}
              onChange={(e) => setForm({ ...form, facebook: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">TikTok</label>
            <input
              type="text"
              value={form.tiktok}
              onChange={(e) => setForm({ ...form, tiktok: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">Outras redes</label>
            <input
              type="text"
              value={form.otherSocial}
              onChange={(e) => setForm({ ...form, otherSocial: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
        </div>

        {/* Visual Assets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#174B91]/10">
          {(
            [
              { key: 'logoUrl', label: 'Logo Oficial' },
              { key: 'bannerUrl', label: 'Banner Principal' },
              { key: 'sideBannerUrl', label: 'Banner Lateral' },
              { key: 'promoBannerUrl', label: 'Banner Promocional' },
            ] as const
          ).map((item) => (
            <div key={item.key} className="space-y-1.5">
              <label className="block text-xs font-bold text-[#174B91]">{item.label}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={form[item.key]}
                  onChange={(e) => setForm({ ...form, [item.key]: e.target.value })}
                  className="flex-1 h-9 px-3 rounded-xl border border-[#174B91]/20 text-xs"
                />
                <label className="inline-flex items-center gap-1 px-3 rounded-xl bg-[#00BDF2] text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Trocar
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(item.key, e)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shipping Methods */}
      <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-[#174B91]">
            Modalidades de Entrega e Frete
          </h2>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                shippingMethods: [
                  ...prev.shippingMethods,
                  {
                    id: generateId('ship'),
                    name: 'Nova Modalidade',
                    description: '',
                    price: 0,
                    freeAbove: null,
                    estimatedDays: '3 dias úteis',
                    active: true,
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-xs font-bold text-[#00BDF2]"
          >
            <Plus className="w-4 h-4" />
            Adicionar Entrega
          </button>
        </div>

        <div className="space-y-3">
          {form.shippingMethods.map((sm, idx) => (
            <div
              key={sm.id}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center bg-slate-50 p-3 rounded-xl"
            >
              <input
                type="text"
                value={sm.name}
                onChange={(e) => {
                  const copy = [...form.shippingMethods];
                  copy[idx] = { ...sm, name: e.target.value };
                  setForm({ ...form, shippingMethods: copy });
                }}
                placeholder="Nome"
                className="sm:col-span-2 h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs font-bold"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                value={sm.price}
                onChange={(e) => {
                  const copy = [...form.shippingMethods];
                  copy[idx] = { ...sm, price: Number(e.target.value || 0) };
                  setForm({ ...form, shippingMethods: copy });
                }}
                placeholder="Frete R$"
                className="h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs font-mono-num"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                value={sm.freeAbove ?? ''}
                onChange={(e) => {
                  const copy = [...form.shippingMethods];
                  copy[idx] = {
                    ...sm,
                    freeAbove: e.target.value ? Number(e.target.value) : null,
                  };
                  setForm({ ...form, shippingMethods: copy });
                }}
                placeholder="Grátis acima R$"
                className="h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs font-mono-num"
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={sm.active}
                  onChange={(e) => {
                    const copy = [...form.shippingMethods];
                    copy[idx] = { ...sm, active: e.target.checked };
                    setForm({ ...form, shippingMethods: copy });
                  }}
                  className="accent-[#F52291]"
                />
                Ativa
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    shippingMethods: form.shippingMethods.filter((_, i) => i !== idx),
                  })
                }
                className="text-[#F52291] justify-self-end"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Methods */}
      <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
        <h2 className="font-display text-base font-bold text-[#174B91]">
          Meios de Pagamento e Taxas
        </h2>
        <div className="space-y-3">
          {form.paymentMethods.map((pm, idx) => (
            <div
              key={pm.id}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center bg-slate-50 p-3 rounded-xl"
            >
              <input
                type="text"
                value={pm.name}
                onChange={(e) => {
                  const copy = [...form.paymentMethods];
                  copy[idx] = { ...pm, name: e.target.value };
                  setForm({ ...form, paymentMethods: copy });
                }}
                className="sm:col-span-2 h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs font-bold"
              />
              <input
                type="text"
                value={pm.instructions}
                onChange={(e) => {
                  const copy = [...form.paymentMethods];
                  copy[idx] = { ...pm, instructions: e.target.value };
                  setForm({ ...form, paymentMethods: copy });
                }}
                className="sm:col-span-2 h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                value={pm.feePercent}
                onChange={(e) => {
                  const copy = [...form.paymentMethods];
                  copy[idx] = { ...pm, feePercent: Number(e.target.value || 0) };
                  setForm({ ...form, paymentMethods: copy });
                }}
                placeholder="Taxa %"
                className="h-9 px-2.5 rounded-lg border border-[#174B91]/15 bg-white text-xs font-mono-num"
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={pm.active}
                  onChange={(e) => {
                    const copy = [...form.paymentMethods];
                    copy[idx] = { ...pm, active: e.target.checked };
                    setForm({ ...form, paymentMethods: copy });
                  }}
                  className="accent-[#F52291]"
                />
                Ativo
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Editable WhatsApp/Email Templates */}
      <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
        <h2 className="font-display text-base font-bold text-[#174B91]">
          Modelos Editáveis de Atualização ao Cliente
        </h2>
        <p className="text-xs text-[#174B91]/65">
          Variáveis disponíveis: {'{nome}'}, {'{pedido}'}, {'{total}'}, {'{rastreio}'}
        </p>
        <div className="space-y-3">
          {form.messageTemplates.map((tpl, idx) => (
            <div key={tpl.id} className="space-y-1">
              <label className="block text-xs font-bold text-[#174B91]">{tpl.title}</label>
              <textarea
                rows={2}
                value={tpl.template}
                onChange={(e) => {
                  const copy = [...form.messageTemplates];
                  copy[idx] = { ...tpl, template: e.target.value };
                  setForm({ ...form, messageTemplates: copy });
                }}
                className="w-full p-2.5 rounded-xl border border-[#174B91]/15 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
