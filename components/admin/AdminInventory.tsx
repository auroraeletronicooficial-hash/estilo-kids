'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, History, PlusCircle, Search, X } from 'lucide-react';
import { formatDateTime } from '@/lib/defaults';
import { adjustProductStock } from '@/lib/store-service';
import {
  Category,
  Product,
  StockHold,
  StockMovement,
  StockMovementType,
} from '@/lib/types';

interface AdminInventoryProps {
  products: Product[];
  categories: Category[];
  stockHolds: StockHold[];
  movements: StockMovement[];
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminInventory({
  products,
  categories,
  stockHolds,
  movements,
  adminEmail,
  onRefresh,
}: AdminInventoryProps) {
  const [search, setSearch] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [adjModal, setAdjModal] = useState<{
    product: Product;
    variationId: string;
    variationLabel: string;
    currentStock: number;
  } | null>(null);
  const [adjType, setAdjType] = useState<StockMovementType>('Ajuste manual');
  const [adjMode, setAdjMode] = useState<'add' | 'remove'>('add');
  const [adjQty, setAdjQty] = useState('1');
  const [adjNotes, setAdjNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catMap = useMemo(() => {
    const m: Record<string, string> = {};
    categories.forEach((c) => {
      m[c.id] = c.name;
    });
    return m;
  }, [categories]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result: Array<{
      key: string;
      product: Product;
      categoryName: string;
      variationId: string;
      variationLabel: string;
      stock: number;
      reserved: number;
      available: number;
    }> = [];

    products.forEach((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) {
        return;
      }
      const cName = catMap[p.categoryId] || '—';
      if (p.variations && p.variations.length > 0) {
        p.variations.forEach((v) => {
          const reserved = stockHolds
            .filter((h) => !h.settled && h.productId === p.id && h.variationId === v.id)
            .reduce((s, h) => s + h.quantity, 0);
          const avail = Math.max(0, v.stock - reserved);
          if (onlyAlerts && avail > 3) return;
          result.push({
            key: `${p.id}-${v.id}`,
            product: p,
            categoryName: cName,
            variationId: v.id,
            variationLabel: `${v.name}: ${v.value}`,
            stock: v.stock,
            reserved,
            available: avail,
          });
        });
      } else {
        const reserved = stockHolds
          .filter((h) => !h.settled && h.productId === p.id && h.variationId === 'default')
          .reduce((s, h) => s + h.quantity, 0);
        const avail = Math.max(0, p.totalStock - reserved);
        if (onlyAlerts && avail > 3) return;
        result.push({
          key: `${p.id}-default`,
          product: p,
          categoryName: cName,
          variationId: 'default',
          variationLabel: 'Padrão',
          stock: p.totalStock,
          reserved,
          available: avail,
        });
      }
    });
    return result;
  }, [products, catMap, stockHolds, search, onlyAlerts]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjModal) return;
    setError(null);
    const qtyNum = Math.max(1, Math.floor(Number(adjQty || 0)));
    const delta = adjMode === 'add' ? qtyNum : -qtyNum;

    setSaving(true);
    try {
      await adjustProductStock({
        product: adjModal.product,
        variationId: adjModal.variationId,
        variationLabel: adjModal.variationLabel,
        delta,
        type: adjType,
        notes: adjNotes,
        adminEmail,
      });
      await onRefresh();
      setAdjModal(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao ajustar estoque.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#174B91]">Controle de Estoque</h1>
        <p className="text-sm text-[#174B91]/70">
          Gestão por variação com reservas ativas, alertas e histórico de movimentações
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#174B91]/50 absolute left-3 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar produto ou SKU..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#174B91]/15 text-sm"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#174B91] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyAlerts}
            onChange={(e) => setOnlyAlerts(e.target.checked)}
            className="accent-[#F52291]"
          />
          <AlertTriangle className="w-4 h-4 text-[#F52291]" />
          Somente estoque baixo (≤ 3) ou esgotado
        </label>
      </div>

      {/* Inventory Table */}
      <div className="bg-white rounded-2xl border border-[#174B91]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-[#174B91]/10 text-xs font-bold text-[#174B91]/70">
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Variação</th>
                <th className="py-3 px-4 text-right">Físico</th>
                <th className="py-3 px-4 text-right">Reservado</th>
                <th className="py-3 px-4 text-right">Disponível</th>
                <th className="py-3 px-4 text-right">Ajustar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174B91]/10">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#174B91]/60">
                    Nenhum item encontrado.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.key} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#174B91]">{r.product.name}</p>
                      <p className="font-mono-num text-xs text-[#174B91]/60">{r.product.sku}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">{r.categoryName}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#174B91]">
                      {r.variationLabel}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">{r.stock}</td>
                    <td className="py-3 px-4 text-right font-mono-num text-amber-600">
                      {r.reserved}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">
                      <span
                        className={
                          r.available === 0
                            ? 'text-[#F52291]'
                            : r.available <= 3
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                        }
                      >
                        {r.available}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setAdjType('Ajuste manual');
                          setAdjMode('add');
                          setAdjQty('1');
                          setAdjNotes('');
                          setAdjModal({
                            product: r.product,
                            variationId: r.variationId,
                            variationLabel: r.variationLabel,
                            currentStock: r.stock,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00BDF2]/15 text-[#174B91] text-xs font-bold"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        Movimentar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Movement Log */}
      <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-[#F52291]" />
          <h2 className="font-display text-base font-bold text-[#174B91]">
            Histórico Recente de Movimentações
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#174B91]/10 text-[#174B91]/65">
                <th className="py-2 px-3">Data</th>
                <th className="py-2 px-3">Produto / Variação</th>
                <th className="py-2 px-3">Tipo</th>
                <th className="py-2 px-3 text-right">Qtd</th>
                <th className="py-2 px-3 text-right">Saldo</th>
                <th className="py-2 px-3">Observação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174B91]/10">
              {movements.slice(0, 30).map((m) => (
                <tr key={m.id}>
                  <td className="py-2 px-3 font-mono-num text-[#174B91]/70">
                    {formatDateTime(m.createdAt)}
                  </td>
                  <td className="py-2 px-3 font-semibold text-[#174B91]">
                    {m.productName} ({m.variationLabel})
                  </td>
                  <td className="py-2 px-3">{m.type}</td>
                  <td
                    className={`py-2 px-3 text-right font-mono-num font-bold ${
                      m.quantityDelta >= 0 ? 'text-emerald-700' : 'text-[#F52291]'
                    }`}
                  >
                    {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num font-bold">{m.newStock}</td>
                  <td className="py-2 px-3 text-[#174B91]/70">{m.notes}</td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#174B91]/60">
                    Nenhuma movimentação registrada ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {adjModal && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#174B91]">
                Movimentação de Estoque
              </h3>
              <button type="button" onClick={() => setAdjModal(null)}>
                <X className="w-5 h-5 text-[#174B91]/60" />
              </button>
            </div>
            <p className="text-xs text-[#174B91]/75">
              <strong>{adjModal.product.name}</strong> ({adjModal.variationLabel}) — Atual:{' '}
              <span className="font-mono-num font-bold">{adjModal.currentStock}</span>
            </p>

            {error && (
              <div className="p-3 rounded-xl bg-[#F52291]/10 text-xs font-bold text-[#F52291]">
                {error}
              </div>
            )}

            <form onSubmit={handleAdjustSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">
                  Tipo de movimentação
                </label>
                <select
                  value={adjType}
                  onChange={(e) => {
                    const t = e.target.value as StockMovementType;
                    setAdjType(t);
                    if (t === 'Perda ou avaria') setAdjMode('remove');
                    if (t === 'Devolução') setAdjMode('add');
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                >
                  <option value="Ajuste manual">Ajuste manual</option>
                  <option value="Devolução">Devolução</option>
                  <option value="Perda ou avaria">Perda ou avaria</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">Direção</label>
                  <select
                    value={adjMode}
                    onChange={(e) => setAdjMode(e.target.value as 'add' | 'remove')}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                  >
                    <option value="add">Entrada (+)</option>
                    <option value="remove">Saída (-)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">Quantidade</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={adjQty}
                    onChange={(e) => setAdjQty(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">Motivo / Nota</label>
                <input
                  type="text"
                  required
                  value={adjNotes}
                  onChange={(e) => setAdjNotes(e.target.value)}
                  placeholder="Ex: Contagem física do estoque"
                  className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjModal(null)}
                  className="px-4 py-2 rounded-xl border border-[#174B91]/20 text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#F52291] text-white text-xs font-bold"
                >
                  {saving ? 'Registrando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
