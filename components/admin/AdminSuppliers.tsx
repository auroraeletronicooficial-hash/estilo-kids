'use client';

import React, { useState } from 'react';
import { Edit3, Plus, Trash2, Truck, X } from 'lucide-react';
import { formatCurrency } from '@/lib/defaults';
import { deleteSupplier, saveSupplier } from '@/lib/store-service';
import { Purchase, Supplier } from '@/lib/types';

interface AdminSuppliersProps {
  suppliers: Supplier[];
  purchases: Purchase[];
  onRefresh: () => Promise<void>;
}

export function AdminSuppliers({ suppliers, purchases, onRefresh }: AdminSuppliersProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [historySupplier, setHistorySupplier] = useState<Supplier | null>(null);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'Ativo' | 'Inativo'>('Ativo');
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditingId(undefined);
    setName('');
    setCompanyName('');
    setPhone('');
    setWhatsapp('');
    setEmail('');
    setAddress('');
    setNotes('');
    setStatus('Ativo');
    setModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditingId(s.id);
    setName(s.name);
    setCompanyName(s.companyName || '');
    setPhone(s.phone || '');
    setWhatsapp(s.whatsapp || '');
    setEmail(s.email || '');
    setAddress(s.address || '');
    setNotes(s.notes || '');
    setStatus(s.status || 'Ativo');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await saveSupplier({
        id: editingId,
        name,
        companyName,
        phone,
        whatsapp,
        email,
        address,
        notes,
        status,
      });
      await onRefresh();
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#174B91]">Fornecedores</h1>
          <p className="text-sm text-[#174B91]/70">
            Cadastre parceiros e consulte o histórico de compras realizadas
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold"
        >
          <Plus className="w-4 h-4" />
          Novo Fornecedor
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl p-10 text-center border border-[#174B91]/10 text-sm text-[#174B91]/60">
            Nenhum fornecedor cadastrado.
          </div>
        ) : (
          suppliers.map((s) => {
            const supPurchases = purchases.filter((p) => p.supplierId === s.id);
            const totalPaid = supPurchases.reduce((sum, p) => sum + (p.totalAmount || 0), 0);
            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl p-5 border border-[#174B91]/10 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#174B91] truncate">
                      {s.name}
                    </h3>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                        s.status === 'Ativo'
                          ? 'bg-[#8BE51B]/25 text-[#174B91]'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  {s.companyName && (
                    <p className="text-xs font-semibold text-[#174B91]/75">{s.companyName}</p>
                  )}
                  <p className="text-xs text-[#174B91]/65">{s.whatsapp || s.phone || 'Sem telefone'}</p>
                  <p className="text-xs text-[#174B91]/65">{s.email || 'Sem e-mail'}</p>
                  <p className="text-xs pt-2 font-semibold text-[#174B91]">
                    {supPurchases.length} compra(s) ·{' '}
                    <span className="font-mono-num text-[#F52291]">
                      {formatCurrency(totalPaid)}
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#174B91]/10">
                  <button
                    type="button"
                    onClick={() => setHistorySupplier(s)}
                    className="text-xs font-bold text-[#00BDF2] hover:underline"
                  >
                    Histórico
                  </button>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg text-[#00BDF2] hover:bg-[#00BDF2]/10"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSupplier(s.id);
                        await onRefresh();
                      }}
                      className="p-1.5 rounded-lg text-[#F52291] hover:bg-[#FFD6E9]/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Form Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#174B91]">
                {editingId ? 'Editar Fornecedor' : 'Novo Fornecedor'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-[#174B91]/60" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Nome do fornecedor *
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Nome da empresa
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">Telefone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">Situação</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'Ativo' | 'Inativo')}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Inativo">Inativo</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">Endereço</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">Observações</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#174B91]/20 text-sm"
                />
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
                  {saving ? 'Salvando...' : 'Salvar Fornecedor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historySupplier && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#174B91]/10 pb-3">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#F52291]" />
                <h3 className="font-display text-lg font-bold text-[#174B91]">
                  Compras de {historySupplier.name}
                </h3>
              </div>
              <button type="button" onClick={() => setHistorySupplier(null)}>
                <X className="w-5 h-5 text-[#174B91]/60" />
              </button>
            </div>
            <div className="space-y-3">
              {purchases
                .filter((p) => p.supplierId === historySupplier.id)
                .map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl border border-[#174B91]/10 space-y-2 text-xs"
                  >
                    <div className="flex justify-between font-bold text-[#174B91]">
                      <span>
                        Nota: {p.invoiceNumber || 'S/N'} · Data: {p.purchaseDate}
                      </span>
                      <span className="font-mono-num text-[#F52291]">
                        {formatCurrency(p.totalAmount)}
                      </span>
                    </div>
                    <p className="text-[#174B91]/70">
                      Status: {p.status} · Pagamento: {p.paymentStatus}
                    </p>
                    <ul className="list-disc pl-4 text-[#174B91]/80">
                      {p.items.map((item, idx) => (
                        <li key={idx}>
                          {item.productName} ({item.variationLabel}) — {item.quantity} un. ×{' '}
                          {formatCurrency(item.unitCost)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              {purchases.filter((p) => p.supplierId === historySupplier.id).length === 0 && (
                <p className="text-center text-xs text-[#174B91]/60 py-6">
                  Nenhuma compra registrada para este fornecedor.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
