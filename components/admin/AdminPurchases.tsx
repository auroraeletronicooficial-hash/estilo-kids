'use client';

import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { formatCurrency } from '@/lib/defaults';
import { confirmPurchaseReceipt, savePurchase } from '@/lib/store-service';
import { Product, Purchase, PurchaseItem, Supplier } from '@/lib/types';

interface AdminPurchasesProps {
  purchases: Purchase[];
  suppliers: Supplier[];
  products: Product[];
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminPurchases({
  purchases,
  suppliers,
  products,
  adminEmail,
  onRefresh,
}: AdminPurchasesProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [items, setItems] = useState<PurchaseItem[]>([]);
  const [additionalExpenses, setAdditionalExpenses] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('Pix / Transferência');
  const [paymentStatus, setPaymentStatus] = useState<'Pendente' | 'Pago' | 'Parcial'>('Pendente');
  const [status, setStatus] = useState<'Pendente' | 'Parcialmente recebida' | 'Recebida'>('Pendente');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openNew = () => {
    setSupplierId(suppliers[0]?.id || '');
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setInvoiceNumber('');
    const firstProd = products[0];
    const firstVar = firstProd?.variations?.[0];
    setItems(
      firstProd
        ? [
            {
              productId: firstProd.id,
              productName: firstProd.name,
              variationId: firstVar?.id || 'default',
              variationLabel: firstVar ? `${firstVar.name}: ${firstVar.value}` : 'Padrão',
              quantity: 1,
              receivedQuantity: 1,
              unitCost: 0,
              totalCost: 0,
            },
          ]
        : []
    );
    setAdditionalExpenses('0');
    setPaymentMethod('Pix / Transferência');
    setPaymentStatus('Pendente');
    setStatus('Pendente');
    setNotes('');
    setError(null);
    setModalOpen(true);
  };

  const addItemRow = () => {
    const firstProd = products[0];
    if (!firstProd) return;
    const firstVar = firstProd.variations?.[0];
    setItems((prev) => [
      ...prev,
      {
        productId: firstProd.id,
        productName: firstProd.name,
        variationId: firstVar?.id || 'default',
        variationLabel: firstVar ? `${firstVar.name}: ${firstVar.value}` : 'Padrão',
        quantity: 1,
        receivedQuantity: 1,
        unitCost: 0,
        totalCost: 0,
      },
    ]);
  };

  const itemsTotal = items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const grandTotal = itemsTotal + Math.max(0, Number(additionalExpenses || 0));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const sup = suppliers.find((s) => s.id === supplierId);
    if (!sup) {
      setError('Cadastre e selecione um fornecedor.');
      return;
    }
    if (items.length === 0) {
      setError('Adicione ao menos um item na compra.');
      return;
    }
    setSaving(true);
    try {
      const cleanItems = items.map((i) => ({
        ...i,
        totalCost: Number((i.quantity * i.unitCost).toFixed(2)),
      }));
      const purchaseId = await savePurchase({
        supplierId: sup.id,
        supplierName: sup.name,
        purchaseDate,
        invoiceNumber,
        items: cleanItems,
        additionalExpenses: Math.max(0, Number(additionalExpenses || 0)),
        totalAmount: Number(grandTotal.toFixed(2)),
        paymentMethod,
        paymentStatus,
        status,
        notes,
        stockUpdated: false,
      });

      if (status === 'Recebida') {
        await confirmPurchaseReceipt(
          {
            id: purchaseId,
            supplierId: sup.id,
            supplierName: sup.name,
            purchaseDate,
            invoiceNumber,
            items: cleanItems,
            additionalExpenses: Math.max(0, Number(additionalExpenses || 0)),
            totalAmount: Number(grandTotal.toFixed(2)),
            paymentMethod,
            paymentStatus,
            status: 'Recebida',
            notes,
            stockUpdated: false,
          },
          adminEmail
        );
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar compra.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReceive = async (purchase: Purchase) => {
    await confirmPurchaseReceipt(purchase, adminEmail);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#174B91]">
            Compras de Mercadorias
          </h1>
          <p className="text-sm text-[#174B91]/70">
            O estoque só é incrementado quando o recebimento das mercadorias é confirmado
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F52291] text-white text-sm font-bold"
        >
          <Plus className="w-4 h-4" />
          Nova Compra
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#174B91]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-[#174B91]/10 text-xs font-bold text-[#174B91]/70">
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Fornecedor</th>
                <th className="py-3 px-4">Nota / Ref</th>
                <th className="py-3 px-4">Recebimento</th>
                <th className="py-3 px-4">Pagamento</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Estoque</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174B91]/10">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#174B91]/60">
                    Nenhuma compra registrada ainda.
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-num text-xs">{p.purchaseDate}</td>
                    <td className="py-3 px-4 font-bold text-[#174B91]">{p.supplierName}</td>
                    <td className="py-3 px-4 font-mono-num text-xs">{p.invoiceNumber || '—'}</td>
                    <td className="py-3 px-4 text-xs font-semibold">{p.status}</td>
                    <td className="py-3 px-4 text-xs">{p.paymentStatus}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">
                      {formatCurrency(p.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {p.stockUpdated ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Atualizado
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConfirmReceive(p)}
                          className="px-3 py-1.5 rounded-lg bg-[#8BE51B] text-[#174B91] text-xs font-bold"
                        >
                          Confirmar Recebimento
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#174B91]/10 pb-3">
              <h2 className="font-display text-lg font-bold text-[#174B91]">
                Registrar Compra de Mercadorias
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Fornecedor *
                  </label>
                  <select
                    required
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  >
                    <option value="">Selecione...</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Data da compra
                  </label>
                  <input
                    type="date"
                    required
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Nº da nota / referência
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#174B91]">Produtos Adquiridos</span>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="text-xs font-bold text-[#00BDF2] hover:underline"
                  >
                    + Adicionar item
                  </button>
                </div>
                {items.map((item, idx) => {
                  const prodObj = products.find((p) => p.id === item.productId);
                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl"
                    >
                      <select
                        value={item.productId}
                        onChange={(e) => {
                          const p = products.find((pr) => pr.id === e.target.value);
                          if (!p) return;
                          const v = p.variations?.[0];
                          const copy = [...items];
                          copy[idx] = {
                            ...item,
                            productId: p.id,
                            productName: p.name,
                            variationId: v?.id || 'default',
                            variationLabel: v ? `${v.name}: ${v.value}` : 'Padrão',
                          };
                          setItems(copy);
                        }}
                        className="sm:col-span-4 h-9 px-2 rounded-lg border border-[#174B91]/15 bg-white text-xs"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={item.variationId}
                        onChange={(e) => {
                          const v = prodObj?.variations?.find((vr) => vr.id === e.target.value);
                          const copy = [...items];
                          copy[idx] = {
                            ...item,
                            variationId: e.target.value,
                            variationLabel: v ? `${v.name}: ${v.value}` : 'Padrão',
                          };
                          setItems(copy);
                        }}
                        className="sm:col-span-3 h-9 px-2 rounded-lg border border-[#174B91]/15 bg-white text-xs"
                      >
                        {prodObj?.variations && prodObj.variations.length > 0 ? (
                          prodObj.variations.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name}: {v.value}
                            </option>
                          ))
                        ) : (
                          <option value="default">Padrão</option>
                        )}
                      </select>

                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => {
                          const q = Math.max(1, Number(e.target.value || 1));
                          const copy = [...items];
                          copy[idx] = { ...item, quantity: q, receivedQuantity: q };
                          setItems(copy);
                        }}
                        placeholder="Qtd"
                        className="sm:col-span-2 h-9 px-2 rounded-lg border border-[#174B91]/15 bg-white text-xs font-mono-num"
                      />

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitCost}
                        onChange={(e) => {
                          const c = Math.max(0, Number(e.target.value || 0));
                          const copy = [...items];
                          copy[idx] = { ...item, unitCost: c };
                          setItems(copy);
                        }}
                        placeholder="Custo unit."
                        className="sm:col-span-2 h-9 px-2 rounded-lg border border-[#174B91]/15 bg-white text-xs font-mono-num"
                      />

                      <button
                        type="button"
                        onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="sm:col-span-1 text-[#F52291] justify-self-end"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Despesas adicionais R$
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={additionalExpenses}
                    onChange={(e) => setAdditionalExpenses(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Forma de pagamento
                  </label>
                  <input
                    type="text"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Situação pagamento
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) =>
                      setPaymentStatus(e.target.value as 'Pendente' | 'Pago' | 'Parcial')
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Parcial">Parcial</option>
                    <option value="Pago">Pago</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Status recebimento
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(
                        e.target.value as 'Pendente' | 'Parcialmente recebida' | 'Recebida'
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Parcialmente recebida">Parcialmente recebida</option>
                    <option value="Recebida">Recebida (atualizar estoque)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#174B91]/10">
                <span className="text-sm font-bold text-[#174B91]">
                  Valor Total da Compra:{' '}
                  <span className="font-mono-num text-[#F52291]">
                    {formatCurrency(grandTotal)}
                  </span>
                </span>
                <div className="flex gap-2">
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
                    {saving ? 'Salvando...' : 'Registrar Compra'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
