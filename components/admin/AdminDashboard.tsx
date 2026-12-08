'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Banknote,
  Box,
  Clock,
  DollarSign,
  PackageCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { formatCurrency, toJsDate } from '@/lib/defaults';
import { Category, Expense, Order, Product, ProductPrivate, Purchase } from '@/lib/types';

interface AdminDashboardProps {
  products: Product[];
  productPrivate: Record<string, ProductPrivate>;
  categories: Category[];
  orders: Order[];
  purchases: Purchase[];
  expenses: Expense[];
}

export function AdminDashboard({
  products,
  productPrivate,
  categories,
  orders,
  purchases,
  expenses,
}: AdminDashboardProps) {
  const metrics = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const validOrders = orders.filter((o) => o.status !== 'Cancelado');
    let salesToday = 0;
    let salesMonth = 0;
    let cmvTotal = 0;
    let grossRevenue = 0;

    validOrders.forEach((o) => {
      grossRevenue += o.totalAmount || 0;
      const d = toJsDate(o.createdAt);
      if (d) {
        if (d >= startOfToday) salesToday += o.totalAmount || 0;
        if (d >= startOfMonth) salesMonth += o.totalAmount || 0;
      }
      o.items.forEach((item) => {
        const cost = productPrivate[item.productId]?.costPrice || 0;
        cmvTotal += cost * item.quantity;
      });
    });

    const receivedCount = orders.filter((o) => o.status === 'Pedido recebido').length;
    const pendingCount = orders.filter(
      (o) => o.status === 'Aguardando confirmação' || o.status === 'Pedido recebido'
    ).length;
    const preparingCount = orders.filter(
      (o) => o.status === 'Em preparação' || o.status === 'Pronto para envio'
    ).length;
    const shippedCount = orders.filter(
      (o) => o.status === 'Enviado' || o.status === 'Entregue'
    ).length;

    const lowStockCount = products.filter((p) => p.totalStock > 0 && p.totalStock <= 3).length;
    const outOfStockCount = products.filter((p) => p.totalStock <= 0).length;

    const totalInvested = purchases
      .filter((p) => p.status === 'Recebida' || p.paymentStatus === 'Pago')
      .reduce((s, p) => s + (p.totalAmount || 0), 0);

    const totalExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const estimatedProfit = grossRevenue - cmvTotal - totalExpenses;

    return {
      salesToday,
      salesMonth,
      receivedCount,
      pendingCount,
      preparingCount,
      shippedCount,
      totalProducts: products.length,
      lowStockCount,
      outOfStockCount,
      totalInvested,
      estimatedProfit,
      grossRevenue,
    };
  }, [products, productPrivate, orders, purchases, expenses]);

  // Last 7 days revenue bars
  const dailyChart = useMemo(() => {
    const days: { label: string; total: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const total = orders
        .filter((o) => {
          if (o.status === 'Cancelado') return false;
          const od = toJsDate(o.createdAt);
          return (
            od &&
            od.getFullYear() === d.getFullYear() &&
            od.getMonth() === d.getMonth() &&
            od.getDate() === d.getDate()
          );
        })
        .reduce((s, o) => s + (o.totalAmount || 0), 0);
      days.push({ label, total });
    }
    const max = Math.max(1, ...days.map((d) => d.total));
    return { days, max };
  }, [orders]);

  // Top products
  const topProducts = useMemo(() => {
    const counts: Record<string, { name: string; qty: number; revenue: number }> = {};
    orders
      .filter((o) => o.status !== 'Cancelado')
      .forEach((o) => {
        o.items.forEach((item) => {
          if (!counts[item.productId]) {
            counts[item.productId] = { name: item.productName, qty: 0, revenue: 0 };
          }
          counts[item.productId].qty += item.quantity;
          counts[item.productId].revenue += item.totalPrice;
        });
      });
    return Object.values(counts)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [orders]);

  // Top categories
  const topCategories = useMemo(() => {
    const prodToCat: Record<string, string> = {};
    products.forEach((p) => {
      prodToCat[p.id] = p.categoryId;
    });
    const catNames: Record<string, string> = {};
    categories.forEach((c) => {
      catNames[c.id] = c.name;
    });
    const counts: Record<string, { name: string; qty: number; revenue: number }> = {};
    orders
      .filter((o) => o.status !== 'Cancelado')
      .forEach((o) => {
        o.items.forEach((item) => {
          const cid = prodToCat[item.productId] || 'outros';
          const cname = catNames[cid] || 'Sem categoria';
          if (!counts[cid]) counts[cid] = { name: cname, qty: 0, revenue: 0 };
          counts[cid].qty += item.quantity;
          counts[cid].revenue += item.totalPrice;
        });
      });
    return Object.values(counts)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [orders, products, categories]);

  const kpis = [
    {
      label: 'Vendas de Hoje',
      value: formatCurrency(metrics.salesToday),
      icon: DollarSign,
      color: 'text-[#F52291] bg-[#FFD6E9]/45',
    },
    {
      label: 'Vendas do Mês',
      value: formatCurrency(metrics.salesMonth),
      icon: TrendingUp,
      color: 'text-[#00BDF2] bg-[#00BDF2]/15',
    },
    {
      label: 'Pedidos Recebidos',
      value: String(metrics.receivedCount),
      icon: ShoppingCart,
      color: 'text-[#174B91] bg-slate-100',
    },
    {
      label: 'Pedidos Pendentes',
      value: String(metrics.pendingCount),
      icon: Clock,
      color: 'text-[#174B91] bg-[#FFD500]/35',
    },
    {
      label: 'Em Preparação',
      value: String(metrics.preparingCount),
      icon: PackageCheck,
      color: 'text-[#00BDF2] bg-[#00BDF2]/15',
    },
    {
      label: 'Pedidos Enviados',
      value: String(metrics.shippedCount),
      icon: Truck,
      color: 'text-[#174B91] bg-[#8BE51B]/25',
    },
    {
      label: 'Produtos Cadastrados',
      value: String(metrics.totalProducts),
      icon: Box,
      color: 'text-[#174B91] bg-slate-100',
    },
    {
      label: 'Estoque Baixo / Esgotado',
      value: `${metrics.lowStockCount} / ${metrics.outOfStockCount}`,
      icon: AlertTriangle,
      color: 'text-[#F52291] bg-[#FFD6E9]/45',
    },
    {
      label: 'Investido em Mercadorias',
      value: formatCurrency(metrics.totalInvested),
      icon: Banknote,
      color: 'text-[#174B91] bg-slate-100',
    },
    {
      label: 'Lucro Líquido Estimado',
      value: formatCurrency(metrics.estimatedProfit),
      icon: TrendingUp,
      color:
        metrics.estimatedProfit >= 0
          ? 'text-[#174B91] bg-[#8BE51B]/25'
          : 'text-[#F52291] bg-[#FFD6E9]/45',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#174B91]">Dashboard Geral</h1>
        <p className="text-sm text-[#174B91]/70">
          Indicadores reais calculados diretamente dos registros do banco de dados
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="bg-white rounded-2xl p-4 border border-[#174B91]/10 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#174B91]/65 truncate">{k.label}</p>
                <p className="font-mono-num text-xl font-bold text-[#174B91] mt-1.5">
                  {k.value}
                </p>
              </div>
              <div className={`p-2 rounded-xl shrink-0 ${k.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-day Revenue Chart */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#174B91]">
              Evolução do Faturamento (Últimos 7 dias)
            </h2>
            <p className="text-xs text-[#174B91]/60">Exclui pedidos cancelados</p>
          </div>
          <div className="h-52 flex items-end gap-3 pt-4">
            {dailyChart.days.map((d) => {
              const heightPct = Math.round((d.total / dailyChart.max) * 100);
              return (
                <div key={d.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono-num text-[10px] text-[#174B91]/70">
                    {d.total > 0 ? formatCurrency(d.total) : 'R$ 0'}
                  </span>
                  <div className="w-full bg-[#FFD6E9]/35 rounded-t-xl h-36 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-[#F52291] rounded-t-xl transition-all duration-300"
                      style={{ height: `${Math.max(d.total > 0 ? 8 : 2, heightPct)}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-[#174B91]/75">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Products & Categories */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
            <h2 className="font-display text-base font-bold text-[#174B91]">
              Produtos Mais Vendidos
            </h2>
            {topProducts.length === 0 ? (
              <p className="text-xs text-[#174B91]/60 py-8 text-center">
                Nenhuma venda registrada ainda.
              </p>
            ) : (
              <div className="space-y-3">
                {topProducts.map((tp, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#174B91] truncate">
                      {idx + 1}. {tp.name}
                    </span>
                    <span className="font-mono-num font-bold text-[#F52291] shrink-0">
                      {tp.qty} un.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#174B91]/10 space-y-4">
            <h2 className="font-display text-base font-bold text-[#174B91]">
              Categorias Mais Vendidas
            </h2>
            {topCategories.length === 0 ? (
              <p className="text-xs text-[#174B91]/60 py-8 text-center">
                Nenhuma venda por categoria registrada ainda.
              </p>
            ) : (
              <div className="space-y-3">
                {topCategories.map((tc, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#174B91] truncate">
                      {idx + 1}. {tc.name}
                    </span>
                    <span className="font-mono-num font-bold text-[#00BDF2] shrink-0">
                      {formatCurrency(tc.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
