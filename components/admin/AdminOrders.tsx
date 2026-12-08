'use client';

import React, { useMemo, useState } from 'react';
import {
  Mail,
  MessageCircle,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  formatCurrency,
  formatDateTime,
  ORDER_STATUS_LIST,
  sanitizeWhatsappPhone,
} from '@/lib/defaults';
import {
  listOrderNotifications,
  logOrderNotification,
  updateOrderStatusAdmin,
} from '@/lib/store-service';
import {
  Order,
  OrderNotification,
  OrderStatus,
  PaymentStatus,
  StoreSettings,
} from '@/lib/types';

interface AdminOrdersProps {
  orders: Order[];
  settings: StoreSettings;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

const PAYMENT_STATUS_LIST: PaymentStatus[] = [
  'Aguardando confirmação',
  'Pagamento aprovado',
  'Recusado',
  'Estornado',
];

export function AdminOrders({ orders, settings, adminEmail, onRefresh }: AdminOrdersProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [payFilter, setPayFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [notifications, setNotifications] = useState<OrderNotification[]>([]);

  // Detail modal edit states
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Pedido recebido');
  const [nextPaymentStatus, setNextPaymentStatus] = useState<PaymentStatus>('Aguardando confirmação');
  const [trackingCode, setTrackingCode] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Messaging states
  const [selectedTemplateKey, setSelectedTemplateKey] = useState('');
  const [messageBody, setMessageBody] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (payFilter !== 'all' && o.paymentStatus !== payFilter) return false;
      if (q) {
        const fullName = `${o.customerFirstName} ${o.customerLastName}`.toLowerCase();
        if (!o.orderNumber.toLowerCase().includes(q) && !fullName.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter, payFilter]);

  const applyTemplate = (tplKey: string, order: Order, trackingOverride?: string) => {
    setSelectedTemplateKey(tplKey);
    const tpl = settings.messageTemplates.find((t) => t.key === tplKey);
    const raw =
      tpl?.template ||
      `Olá, ${order.customerFirstName}! Atualização do seu pedido #${order.orderNumber} na Estilo Kids: status ${order.status}.`;
    const hydrated = raw
      .replace(/\{nome\}/g, order.customerFirstName)
      .replace(/\{pedido\}/g, order.orderNumber)
      .replace(/\{total\}/g, formatCurrency(order.totalAmount))
      .replace(/\{rastreio\}/g, trackingOverride ?? (order.trackingCode || 'Em processamento'));
    setMessageBody(hydrated);
  };

  const openDetail = async (order: Order) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setNextPaymentStatus(order.paymentStatus);
    setTrackingCode(order.trackingCode || '');
    setNotes(order.notes || '');
    const firstTpl = settings.messageTemplates[0]?.key || 'Pedido recebido';
    applyTemplate(firstTpl, order, order.trackingCode);
    try {
      const notifs = await listOrderNotifications(order.id);
      setNotifications(notifs);
    } catch {
      setNotifications([]);
    }
  };

  const handleSaveStatus = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await updateOrderStatusAdmin(
        selectedOrder,
        {
          status: nextStatus,
          paymentStatus: nextPaymentStatus,
          trackingCode,
          notes,
        },
        adminEmail
      );
      await onRefresh();
      setSelectedOrder((prev) =>
        prev
          ? {
              ...prev,
              status: nextStatus,
              paymentStatus: nextPaymentStatus,
              trackingCode,
              notes,
            }
          : null
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendUpdate = async (channel: 'whatsapp' | 'email') => {
    if (!selectedOrder || !messageBody.trim()) return;
    await logOrderNotification(selectedOrder.id, {
      channel,
      templateKey: selectedTemplateKey || 'Personalizado',
      message: messageBody,
      sentBy: adminEmail,
    });
    const updatedNotifs = await listOrderNotifications(selectedOrder.id);
    setNotifications(updatedNotifs);

    if (channel === 'whatsapp') {
      const url = `https://wa.me/${sanitizeWhatsappPhone(
        selectedOrder.customerPhone
      )}?text=${encodeURIComponent(messageBody)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      const subject = `Estilo Kids - Atualização do Pedido #${selectedOrder.orderNumber}`;
      window.location.href = `mailto:${encodeURIComponent(
        selectedOrder.customerEmail
      )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(messageBody)}`;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#174B91]">Pedidos</h1>
        <p className="text-sm text-[#174B91]/70">
          Gerencie status logísticos, pagamentos, rastreamento e comunicações com os clientes
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-[#174B91]/10 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#174B91]/50 absolute left-3 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nº do pedido ou cliente..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[#174B91]/15 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#174B91]/15 text-sm"
        >
          <option value="all">Todas as situações do pedido</option>
          {ORDER_STATUS_LIST.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={payFilter}
          onChange={(e) => setPayFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#174B91]/15 text-sm"
        >
          <option value="all">Todos os pagamentos</option>
          {PAYMENT_STATUS_LIST.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-[#174B91]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-[#174B91]/10 text-xs font-bold text-[#174B91]/70">
                <th className="py-3 px-4">Pedido</th>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-4">Cliente</th>
                <th className="py-3 px-4">Pagamento</th>
                <th className="py-3 px-4">Situação</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#174B91]/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[#174B91]/60">
                    Nenhum pedido encontrado.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-num font-bold text-[#174B91]">
                      #{order.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#174B91]/70 font-mono-num">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#174B91]">
                        {order.customerFirstName} {order.customerLastName}
                      </p>
                      <p className="text-xs text-[#174B91]/60">{order.customerPhone}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          order.paymentStatus === 'Pagamento aprovado'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-bold text-[#174B91]">
                      {order.status}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold text-[#174B91]">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(order)}
                        className="px-3 py-1.5 rounded-lg bg-[#00BDF2]/15 text-[#174B91] text-xs font-bold hover:bg-[#00BDF2]/25"
                      >
                        Gerenciar
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#174B91]/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-[#174B91]/10 pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#174B91]">
                  Pedido #{selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#174B91]/65">
                  Realizado em {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5 text-[#174B91]/60" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Customer & Address */}
              <div className="p-4 rounded-2xl bg-slate-50 space-y-2 text-sm">
                <h3 className="font-display font-bold text-[#174B91]">Cliente & Entrega</h3>
                <p className="font-semibold">
                  {selectedOrder.customerFirstName} {selectedOrder.customerLastName}
                </p>
                <p className="text-xs text-[#174B91]/75">{selectedOrder.customerEmail}</p>
                <p className="text-xs text-[#174B91]/75">{selectedOrder.customerPhone}</p>
                <div className="pt-2 border-t border-[#174B91]/10 text-xs text-[#174B91]/80">
                  <p>
                    {selectedOrder.address.street}, {selectedOrder.address.number}{' '}
                    {selectedOrder.address.complement}
                  </p>
                  <p>
                    {selectedOrder.address.neighborhood} — CEP {selectedOrder.address.cep}
                  </p>
                  {selectedOrder.address.city && (
                    <p>
                      {selectedOrder.address.city} / {selectedOrder.address.state}
                    </p>
                  )}
                  <p className="mt-1 font-bold">Modalidade: {selectedOrder.shippingMethod}</p>
                </div>
              </div>

              {/* Status Controls */}
              <div className="p-4 rounded-2xl bg-[#FFD6E9]/20 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#174B91]">
                  Atualizar Status & Rastreamento
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#174B91] mb-1">
                      Status do Pedido
                    </label>
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#174B91]/20 bg-white text-xs font-semibold"
                    >
                      {ORDER_STATUS_LIST.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#174B91] mb-1">
                      Pagamento ({selectedOrder.paymentMethod})
                    </label>
                    <select
                      value={nextPaymentStatus}
                      onChange={(e) => setNextPaymentStatus(e.target.value as PaymentStatus)}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#174B91]/20 bg-white text-xs font-semibold"
                    >
                      {PAYMENT_STATUS_LIST.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#174B91] mb-1">
                    Código de rastreamento
                  </label>
                  <input
                    type="text"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="Ex: BR123456789BR"
                    className="w-full h-9 px-2.5 rounded-lg border border-[#174B91]/20 bg-white text-xs font-mono-num"
                  />
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveStatus}
                  className="w-full py-2 rounded-xl bg-[#F52291] text-white text-xs font-bold hover:brightness-95"
                >
                  {saving ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </div>

            {/* Items */}
            <div className="border rounded-2xl border-[#174B91]/10 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-[#174B91]/10">
                  <tr>
                    <th className="py-2.5 px-4">Item</th>
                    <th className="py-2.5 px-4">Variação</th>
                    <th className="py-2.5 px-4 text-right">Qtd</th>
                    <th className="py-2.5 px-4 text-right">Unit.</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#174B91]/10">
                  {selectedOrder.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-4 font-bold text-[#174B91]">{item.productName}</td>
                      <td className="py-2.5 px-4 text-[#174B91]/70">{item.variationLabel}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num">{item.quantity}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num">
                        {formatCurrency(item.unitPrice)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-num font-bold">
                        {formatCurrency(item.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="bg-slate-50 p-4 flex flex-wrap justify-end gap-6 text-xs font-bold text-[#174B91]">
                <span>Subtotal: {formatCurrency(selectedOrder.subtotal)}</span>
                <span>Frete: {formatCurrency(selectedOrder.shippingCost)}</span>
                <span className="text-sm text-[#F52291]">
                  Total: {formatCurrency(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>

            {/* WhatsApp & Email Customer Notification */}
            <div className="p-4 rounded-2xl border border-[#174B91]/15 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#174B91]">
                  Enviar Atualização ao Cliente
                </h3>
                <select
                  value={selectedTemplateKey}
                  onChange={(e) => applyTemplate(e.target.value, selectedOrder, trackingCode)}
                  className="h-9 px-3 rounded-lg border border-[#174B91]/20 text-xs font-semibold"
                >
                  {settings.messageTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.key}>
                      Modelo: {tpl.title}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={3}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                className="w-full p-3 rounded-xl border border-[#174B91]/20 text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSendUpdate('whatsapp')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8BE51B] text-[#174B91] text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar atualização pelo WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => handleSendUpdate('email')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00BDF2] text-white text-xs font-bold"
                >
                  <Mail className="w-4 h-4" />
                  Enviar atualização por E-mail
                </button>
              </div>

              {notifications.length > 0 && (
                <div className="pt-3 border-t border-[#174B91]/10 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#174B91]/65">
                    Histórico de notificações enviadas:
                  </p>
                  {notifications.map((n) => (
                    <div key={n.id} className="text-xs text-[#174B91]/80 flex items-center gap-2">
                      <Send className="w-3 h-3 text-[#00BDF2]" />
                      <span className="font-bold uppercase">{n.channel}</span>
                      <span>· {n.templateKey}</span>
                      <span>· {formatDateTime(n.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
