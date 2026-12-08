'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatCurrency, toJsDate } from '@/lib/defaults';
import { deleteExpense, saveExpense } from '@/lib/store-service';
import {
  Expense,
  ExpenseCategory,
  Order,
  ProductPrivate,
  Purchase,
  StoreSettings,
} from '@/lib/types';

interface AdminFinanceProps {
  orders: Order[];
  purchases: Purchase[];
  expenses: Expense[];
  productPrivate: Record<string, ProductPrivate>;
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Frete',
  'Embalagens',
  'Taxas',
  'Publicidade',
  'Outras despesas',
];

export function AdminFinance({
  orders,
  purchases,
  expenses,
  productPrivate,
  settings,
  onRefresh,
}: AdminFinanceProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Expense form
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState<ExpenseCategory>('Embalagens');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const summary = useMemo(() => {
    const inPeriod = (d: Date | null) => {
      if (!startDate && !endDate) return true;
      if (!d) return false;
      const iso = d.toISOString().slice(0, 10);
      if (startDate && iso < startDate) return false;
      if (endDate && iso > endDate) return false;
      return true;
    };

    const validOrders = orders.filter((o) => {
      if (o.status === 'Cancelado') return false;
      return inPeriod(toJsDate(o.createdAt));
    });

    const approvedOrders = validOrders.filter((o) => o.paymentStatus === 'Pagamento aprovado');
    const grossRevenue = validOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const approvedRevenue = approvedOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);

    let cmv = 0;
    let paymentFees = 0;

    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const unitCost = productPrivate[item.productId]?.costPrice || 0;
        cmv += unitCost * item.quantity;
      });
      const pm = settings.paymentMethods.find((m) => m.name === o.paymentMethod);
      if (pm && pm.feePercent > 0) {
        paymentFees += (o.totalAmount * pm.feePercent) / 100;
      }
    });

    const periodPurchases = purchases.filter((p) => {
      if (!startDate && !endDate) return true;
      if (startDate && p.purchaseDate < startDate) return false;
      if (endDate && p.purchaseDate > endDate) return false;
      return true;
    });
    const invested = periodPurchases.reduce((s, p) => s + (p.totalAmount || 0), 0);

    const periodExpenses = expenses.filter((e) => {
      if (!startDate && !endDate) return true;
      if (startDate && e.date < startDate) return false;
      if (endDate && e.date > endDate) return false;
      return true;
    });
    const operationalExpenses = periodExpenses.reduce((s, e) => s + (e.amount || 0), 0);

    const grossProfit = grossRevenue - cmv;
    const netResult = grossProfit - operationalExpenses - paymentFees;

    return {
      totalOrders: validOrders.length,
      approvedCount: approvedOrders.length,
      grossRevenue,
      approvedRevenue,
      invested,
      operationalExpenses,
      paymentFees,
      cmv,
      grossProfit,
      netResult,
      periodExpenses,
    };
  }, [orders, purchases, expenses, productPrivate, settings.paymentMethods, startDate, endDate]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim() || Number(amount) <= 0) return;
    setSaving(true);
    try {
      await saveExpense({
        description: desc,
        category: cat,
        amount: Number(amount),
        date,
        notes: '',
      });
      setDesc('');
      setAmount('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#174B91]">
            Financeiro e Controle de Lucro
          </h1>
          <p className="text-sm text-[#174B91]/70">
            Faturamento bruto, CMV, despesas e resultado líquido excluindo pedidos cancelados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-9 px-3 rounded-xl border border-[#174B91]/20 bg-white text-xs"
          />
          <span className="text-xs text-[#174B91]/60">até</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-9 px-3 rounded-xl border border-[#174B91]/20 bg-white text-xs"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="text-xs font-bold text-[#F52291]"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Faturamento Bruto ({summary.totalOrders} ped.)</p>
          <p className="font-mono-num text-xl font-bold text-[#174B91] mt-1">
            {formatCurrency(summary.grossRevenue)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Vendas Aprovadas ({summary.approvedCount} ped.)</p>
          <p className="font-mono-num text-xl font-bold text-[#00BDF2] mt-1">
            {formatCurrency(summary.approvedRevenue)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Custo Mercadorias Vendidas (CMV)</p>
          <p className="font-mono-num text-xl font-bold text-[#174B91] mt-1">
            {formatCurrency(summary.cmv)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Lucro Bruto Estimado</p>
          <p className="font-mono-num text-xl font-bold text-emerald-700 mt-1">
            {formatCurrency(summary.grossProfit)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Investido em Mercadorias</p>
          <p className="font-mono-num text-xl font-bold text-[#174B91] mt-1">
            {formatCurrency(summary.invested)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Despesas Operacionais</p>
          <p className="font-mono-num text-xl font-bold text-[#F52291] mt-1">
            {formatCurrency(summary.operationalExpenses)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Taxas de Pagamento</p>
          <p className="font-mono-num text-xl font-bold text-[#174B91] mt-1">
            {formatCurrency(summary.paymentFees)}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
          <p className="text-xs font-semibold text-[#174B91]/65">Resultado Líquido Estimado</p>
          <p
            className={`font-mono-num text-xl font-bold mt-1 ${
              summary.netResult >= 0 ? 'text-emerald-700' : 'text-[#F52291]'
            }`}
          >
            {formatCurrency(summary.netResult)}
          </p>
        </div>
      </div>

      {/* Add Operational Expense */}
      <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
        <h2 className="font-display text-base font-bold text-[#174B91]">
          Registrar Despesa Operacional
        </h2>
        <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-[#174B91] mb-1">Descrição</label>
            <input
              required
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Ex: Caixas e sacolas personalizadas"
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">Categoria</label>
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value as ExpenseCategory)}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#174B91] mb-1">Valor R$</label>
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm font-mono-num"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="flex-1 h-10 px-2 rounded-xl border border-[#174B91]/20 text-xs"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 h-10 rounded-xl bg-[#F52291] text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Lançar
            </button>
          </div>
        </form>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#174B91]/10 text-[#174B91]/65">
                <th className="py-2 px-3">Data</th>
                <th className="py-2 px-3">Descrição</th>
                <th className="py-2 px-3">Categoria</th>
                <th className="py-2 px-3 text-right">Valor</th>
                <th className="py-2 px-3 text-right">Excluir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174B91]/10">
              {summary.periodExpenses.map((ex) => (
                <tr key={ex.id}>
                  <td className="py-2 px-3 font-mono-num">{ex.date}</td>
                  <td className="py-2 px-3 font-semibold text-[#174B91]">{ex.description}</td>
                  <td className="py-2 px-3">{ex.category}</td>
                  <td className="py-2 px-3 text-right font-mono-num font-bold text-[#F52291]">
                    {formatCurrency(ex.amount)}
                  </td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteExpense(ex.id);
                        await onRefresh();
                      }}
                      className="text-[#F52291]"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
              {summary.periodExpenses.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#174B91]/60">
                    Nenhuma despesa registrada neste período.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
