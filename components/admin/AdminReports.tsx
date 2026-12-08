'use client';

import React, { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/defaults';
import { Order, Product, ProductPrivate } from '@/lib/types';

interface AdminReportsProps {
  orders: Order[];
  products: Product[];
  productPrivate: Record<string, ProductPrivate>;
}

export function AdminReports({ orders, products, productPrivate }: AdminReportsProps) {
  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Cancelado'),
    [orders]
  );

  const exportOrdersCsv = () => {
    const header = ['Pedido', 'Data', 'Cliente', 'Status', 'Pagamento', 'Total'];
    const rows = validOrders.map((o) => [
      o.orderNumber,
      formatDateTime(o.createdAt),
      `${o.customerFirstName} ${o.customerLastName}`,
      o.status,
      o.paymentStatus,
      o.totalAmount.toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estilo-kids-vendas-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportStockCsv = () => {
    const header = ['SKU', 'Produto', 'Estoque Total', 'Custo', 'Venda', 'Margem Unit'];
    const rows = products.map((p) => {
      const cost = productPrivate[p.id]?.costPrice || 0;
      const margin = p.salePrice - cost;
      return [
        p.sku,
        p.name,
        String(p.totalStock),
        cost.toFixed(2),
        p.salePrice.toFixed(2),
        margin.toFixed(2),
      ];
    });
    const csv = [header, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `estilo-kids-estoque-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#174B91]">Relatórios</h1>
          <p className="text-sm text-[#174B91]/70">
            Exporte dados comerciais e financeiros reais em CSV ou imprima relatórios gerenciais
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#174B91]/20 bg-white text-xs font-bold text-[#174B91]"
        >
          <Printer className="w-4 h-4" />
          Imprimir Relatório
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#174B91]">Relatório de Vendas</h2>
          <p className="text-xs text-[#174B91]/70">
            {validOrders.length} pedido(s) válido(s) totalizando{' '}
            <strong className="font-mono-num">
              {formatCurrency(validOrders.reduce((s, o) => s + o.totalAmount, 0))}
            </strong>
          </p>
          <button
            type="button"
            onClick={exportOrdersCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F52291] text-white text-xs font-bold"
          >
            <Download className="w-4 h-4" />
            Exportar Vendas (CSV)
          </button>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#174B91]">
            Relatório de Estoque & Margens
          </h2>
          <p className="text-xs text-[#174B91]/70">
            {products.length} produto(s) cadastrado(s) com custo de aquisição e preço de venda
          </p>
          <button
            type="button"
            onClick={exportStockCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00BDF2] text-white text-xs font-bold"
          >
            <Download className="w-4 h-4" />
            Exportar Estoque & Margens (CSV)
          </button>
        </div>
      </div>
    </div>
  );
}
