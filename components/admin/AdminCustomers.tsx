'use client';

import React, { useMemo, useState } from 'react';
import { Search, User, X } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/defaults';
import { Customer, Order } from '@/lib/types';

interface AdminCustomersProps {
  customers: Customer[];
  orders: Order[];
}

export function AdminCustomers({ customers, orders }: AdminCustomersProps) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Customer | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone || '').includes(q)
    );
  }, [customers, search]);

  const customerOrders = useMemo(() => {
    if (!selected) return [];
    const em = selected.email.toLowerCase();
    return orders.filter((o) => o.customerEmail.toLowerCase() === em);
  }, [selected, orders]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#174B91]">Clientes</h1>
        <p className="text-sm text-[#174B91]/70">
          Cadastro consolidado automaticamente a partir dos pedidos (sem duplicidade por e-mail)
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#174B91]/50 absolute left-3 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente por nome, e-mail ou telefone..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#174B91]/15 text-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#174B91]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-[#174B91]/10 text-xs font-bold text-[#174B91]/70">
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">Contato</th>
                <th className="py-3 px-4 text-right">Pedidos</th>
                <th className="py-3 px-4 text-right">Total Comprado</th>
                <th className="py-3 px-4">Última Compra</th>
                <th className="py-3 px-4 text-right">Histórico</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174B91]/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#174B91]/60">
                    Nenhum cliente registrado ainda. Os cadastros surgem automaticamente com os pedidos.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-[#174B91]">{c.fullName}</td>
                    <td className="py-3 px-4 text-xs text-[#174B91]/75">
                      <p>{c.email}</p>
                      <p>{c.phone}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">
                      {c.totalOrders}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#F52291]">
                      {formatCurrency(c.totalSpent)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-num text-[#174B91]/70">
                      {formatDateTime(c.lastOrderAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
                        className="px-3 py-1.5 rounded-lg bg-[#00BDF2]/15 text-[#174B91] text-xs font-bold"
                      >
                        Consultar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#174B91]/10 pb-3">
              <div className="flex items-center gap-2.5">
                <User className="w-5 h-5 text-[#F52291]" />
                <h2 className="font-display text-lg font-bold text-[#174B91]">
                  {selected.fullName}
                </h2>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5 text-[#174B91]/60" />
              </button>
            </div>

            <div className="text-xs space-y-1 text-[#174B91]/80 bg-slate-50 p-4 rounded-2xl">
              <p><strong>E-mail:</strong> {selected.email}</p>
              <p><strong>Telefone/WhatsApp:</strong> {selected.phone}</p>
              {selected.lastAddress && (
                <p>
                  <strong>Último endereço:</strong> {selected.lastAddress.street},{' '}
                  {selected.lastAddress.number} — {selected.lastAddress.neighborhood}, CEP{' '}
                  {selected.lastAddress.cep}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold text-[#174B91]">
                Histórico de Pedidos ({customerOrders.length})
              </h3>
              {customerOrders.map((o) => (
                <div
                  key={o.id}
                  className="p-3 rounded-xl border border-[#174B91]/10 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-mono-num font-bold text-[#174B91]">#{o.orderNumber}</p>
                    <p className="text-[#174B91]/65">{formatDateTime(o.createdAt)} · {o.status}</p>
                  </div>
                  <span className="font-mono-num font-bold text-[#F52291]">
                    {formatCurrency(o.totalAmount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
