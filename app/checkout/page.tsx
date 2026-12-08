'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
} from 'lucide-react';
import { StoreBackground } from '@/components/storefront/StoreBackground';
import { StoreHeader } from '@/components/storefront/StoreHeader';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { StoreFooter } from '@/components/storefront/StoreFooter';
import { useStore } from '@/components/providers/StoreProvider';
import { createPublicOrder } from '@/lib/store-service';
import {
  formatCurrency,
  generateOrderNumber,
  sanitizeWhatsappPhone,
} from '@/lib/defaults';
import { OrderItem } from '@/lib/types';

interface ConfirmedOrderSummary {
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  paymentMethod: string;
  shippingMethod: string;
  items: OrderItem[];
}

export default function CheckoutPage() {
  const { settings, cart, cartSubtotal, cartDiscountTotal, clearCart, refreshStore } = useStore();

  const activeShippingMethods = useMemo(
    () => (settings.shippingMethods || []).filter((m) => m.active),
    [settings.shippingMethods]
  );
  const activePaymentMethods = useMemo(
    () => (settings.paymentMethods || []).filter((m) => m.active),
    [settings.paymentMethods]
  );

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [cep, setCep] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('');
  const [notes, setNotes] = useState('');

  const [shippingId, setShippingId] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedOrderSummary | null>(null);

  const selectedShipping =
    activeShippingMethods.find((m) => m.id === shippingId) || activeShippingMethods[0];
  const selectedPayment =
    activePaymentMethods.find((m) => m.id === paymentId) || activePaymentMethods[0];
  const activeShippingId = selectedShipping?.id || '';
  const activePaymentId = selectedPayment?.id || '';

  const shippingCost = useMemo(() => {
    if (!selectedShipping) return 0;
    if (
      selectedShipping.freeAbove !== null &&
      selectedShipping.freeAbove !== undefined &&
      cartSubtotal >= selectedShipping.freeAbove
    ) {
      return 0;
    }
    return Number(selectedShipping.price || 0);
  }, [selectedShipping, cartSubtotal]);

  const totalAmount = Number((cartSubtotal + shippingCost).toFixed(2));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (cart.length === 0) {
      setErrorMsg('Sua sacola está vazia.');
      return;
    }

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !street.trim() ||
      !neighborhood.trim() ||
      !number.trim() ||
      !cep.trim()
    ) {
      setErrorMsg('Preencha todos os campos obrigatórios de identificação e entrega.');
      return;
    }

    setSubmitting(true);
    try {
      // 1. Server-side validation of products, active status, stock, and prices
      const res = await fetch('/api/checkout/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({
            productId: c.productId,
            variationId: c.variationId,
            quantity: c.quantity,
          })),
          shippingMethodId: selectedShipping?.id || '',
          discount: 0,
        }),
      });

      const validation = await res.json();
      if (!res.ok || !validation.valid) {
        setErrorMsg(validation.error || 'Não foi possível validar seu pedido.');
        setSubmitting(false);
        return;
      }

      // 2. Generate unique order number & save official record in Firestore BEFORE any external link
      const orderNumber = generateOrderNumber();
      await createPublicOrder({
        orderNumber,
        customerFirstName: firstName,
        customerLastName: lastName,
        customerEmail: email,
        customerPhone: phone,
        address: {
          street,
          neighborhood,
          number,
          complement,
          cep,
          city,
          state: stateUf,
        },
        items: validation.items as OrderItem[],
        subtotal: validation.subtotal,
        discount: validation.discount || 0,
        shippingCost: validation.shippingCost,
        totalAmount: validation.totalAmount,
        shippingMethod: validation.shippingMethod,
        paymentMethod: selectedPayment?.name || 'Pix',
        trackingCode: '',
        notes,
        statusHistory: [],
      });

      clearCart();
      await refreshStore();
      setConfirmed({
        orderNumber,
        customerName: `${firstName} ${lastName}`.trim(),
        totalAmount: validation.totalAmount,
        paymentMethod: selectedPayment?.name || 'Pix',
        shippingMethod: validation.shippingMethod,
        items: validation.items as OrderItem[],
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Erro ao registrar seu pedido. Tente novamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    const whatsappTrackingMsg = `Olá! Acabei de realizar o pedido #${confirmed.orderNumber} na Estilo Kids e gostaria de acompanhar as atualizações da minha compra.`;
    const whatsappUrl = `https://wa.me/${sanitizeWhatsappPhone(
      settings.whatsapp
    )}?text=${encodeURIComponent(whatsappTrackingMsg)}`;

    return (
      <StoreBackground>
        <StoreHeader />
        <CartDrawer />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
          <div className="bg-white/95 rounded-3xl p-8 sm:p-10 border border-[#174B91]/10 shadow-sm text-center space-y-6">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#8BE51B]/25 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9 text-[#174B91]" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#F52291]">Pedido Registrado com Sucesso</p>
              <h1 className="font-display text-3xl font-extrabold text-[#174B91]">
                Pedido #{confirmed.orderNumber}
              </h1>
              <p className="text-sm text-[#174B91]/75 max-w-md mx-auto">
                Obrigado, {confirmed.customerName}! Seu pedido já foi gravado no sistema da Estilo Kids com status{' '}
                <strong>Aguardando confirmação</strong>.
              </p>
            </div>

            <div className="rounded-2xl bg-[#FFD6E9]/25 border border-[#174B91]/10 p-5 text-left space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-[#174B91]/70">Entrega selecionada</span>
                <span className="font-bold text-[#174B91]">{confirmed.shippingMethod}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#174B91]/70">Forma de pagamento</span>
                <span className="font-bold text-[#174B91]">{confirmed.paymentMethod}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#174B91]/70">Situação do pagamento</span>
                <span className="font-bold text-[#F52291]">Aguardando confirmação</span>
              </div>
              <div className="flex justify-between text-base pt-2 border-t border-[#174B91]/10">
                <span className="font-bold text-[#174B91]">Valor Total</span>
                <span className="font-mono-num font-extrabold text-[#174B91]">
                  {formatCurrency(confirmed.totalAmount)}
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#8BE51B] text-[#174B91] text-sm font-extrabold hover:brightness-95 transition-all"
              >
                <MessageCircle className="w-5 h-5" />
                Acompanhar Pedido no WhatsApp
              </a>
              <p className="text-xs text-[#174B91]/60">
                Seu pedido já está salvo em nosso painel administrativo. O WhatsApp serve apenas para acompanhar as atualizações.
              </p>
              <div>
                <Link
                  href="/"
                  className="inline-block text-sm font-bold text-[#F52291] hover:underline mt-2"
                >
                  Voltar à página inicial da loja
                </Link>
              </div>
            </div>
          </div>
        </main>
        <StoreFooter />
      </StoreBackground>
    );
  }

  return (
    <StoreBackground>
      <StoreHeader />
      <CartDrawer />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#174B91] hover:text-[#F52291] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Continuar comprando
        </Link>

        {cart.length === 0 ? (
          <div className="bg-white/95 rounded-3xl p-12 text-center border border-[#174B91]/10 space-y-4">
            <ShoppingBag className="w-10 h-10 text-[#F52291] mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#174B91]">
              Sua sacola está vazia
            </h1>
            <p className="text-sm text-[#174B91]/70">
              Adicione produtos antes de finalizar sua compra.
            </p>
            <Link
              href="/"
              className="inline-block px-6 py-3 rounded-xl bg-[#F52291] text-white text-sm font-bold"
            >
              Ver produtos
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Form Column */}
            <div className="lg:col-span-7 space-y-6">
              {/* Customer Data */}
              <div className="bg-white/95 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#174B91]/10">
                  <User className="w-5 h-5 text-[#F52291]" />
                  <h2 className="font-display text-lg font-bold text-[#174B91]">
                    Identificação do Cliente
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Primeiro nome *
                    </label>
                    <input
                      required
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="Ex: Maria"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Segundo nome *
                    </label>
                    <input
                      required
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="Ex: Silva"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      E-mail *
                    </label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="maria@email.com"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Telefone / WhatsApp *
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              <div className="bg-white/95 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#174B91]/10">
                  <MapPin className="w-5 h-5 text-[#00BDF2]" />
                  <h2 className="font-display text-lg font-bold text-[#174B91]">
                    Endereço de Entrega
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#174B91] mb-1">CEP *</label>
                    <input
                      required
                      type="text"
                      value={cep}
                      onChange={(e) => setCep(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="00000-000"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-bold text-[#174B91] mb-1">Rua *</label>
                    <input
                      required
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="Nome da rua ou avenida"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#174B91] mb-1">Número *</label>
                    <input
                      required
                      type="text"
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="Ex: 120"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-bold text-[#174B91] mb-1">Bairro *</label>
                    <input
                      required
                      type="text"
                      value={neighborhood}
                      onChange={(e) => setNeighborhood(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="Seu bairro"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-bold text-[#174B91] mb-1">
                      Complemento (opcional)
                    </label>
                    <input
                      type="text"
                      value={complement}
                      onChange={(e) => setComplement(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="Apto, bloco, casa..."
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#174B91] mb-1">Cidade</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-bold text-[#174B91] mb-1">UF</label>
                    <input
                      type="text"
                      maxLength={2}
                      value={stateUf}
                      onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                      className="w-full h-11 px-3 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                      placeholder="SP"
                    />
                  </div>
                </div>
              </div>

              {/* Shipping & Payment Selection */}
              <div className="bg-white/95 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-[#174B91]/10">
                    <Truck className="w-5 h-5 text-[#F52291]" />
                    <h2 className="font-display text-lg font-bold text-[#174B91]">
                      Modalidade de Entrega
                    </h2>
                  </div>
                  <div className="space-y-2">
                    {activeShippingMethods.map((method) => {
                      const isFree =
                        method.freeAbove !== null &&
                        method.freeAbove !== undefined &&
                        cartSubtotal >= method.freeAbove;
                      const priceToShow = isFree ? 0 : method.price;
                      return (
                        <label
                          key={method.id}
                          className={`flex items-start justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                            activeShippingId === method.id
                              ? 'border-[#F52291] bg-[#FFD6E9]/25'
                              : 'border-[#174B91]/15 hover:bg-[#FFD6E9]/10'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="shippingMethod"
                              checked={activeShippingId === method.id}
                              onChange={() => setShippingId(method.id)}
                              className="mt-1 accent-[#F52291]"
                            />
                            <div>
                              <p className="text-sm font-bold text-[#174B91]">{method.name}</p>
                              <p className="text-xs text-[#174B91]/70">
                                {method.description} ({method.estimatedDays})
                              </p>
                            </div>
                          </div>
                          <span className="font-mono-num text-sm font-bold text-[#174B91] shrink-0">
                            {priceToShow === 0 ? 'Grátis' : formatCurrency(priceToShow)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-[#174B91]/10">
                    <CreditCard className="w-5 h-5 text-[#00BDF2]" />
                    <h2 className="font-display text-lg font-bold text-[#174B91]">
                      Forma de Pagamento
                    </h2>
                  </div>
                  <div className="space-y-2">
                    {activePaymentMethods.map((pm) => (
                      <label
                        key={pm.id}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                          activePaymentId === pm.id
                            ? 'border-[#00BDF2] bg-[#00BDF2]/10'
                            : 'border-[#174B91]/15 hover:bg-[#FFD6E9]/10'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={activePaymentId === pm.id}
                          onChange={() => setPaymentId(pm.id)}
                          className="mt-1 accent-[#00BDF2]"
                        />
                        <div>
                          <p className="text-sm font-bold text-[#174B91]">{pm.name}</p>
                          <p className="text-xs text-[#174B91]/70">{pm.instructions}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-[#174B91]/65 bg-[#FFD6E9]/25 p-3 rounded-xl">
                    Observação: O pedido será registrado inicialmente como <strong>Aguardando confirmação</strong> até a validação do pagamento pela equipe Estilo Kids.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#174B91] mb-1">
                    Observações do pedido (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Alguma preferência de entrega ou recado..."
                    className="w-full p-3 rounded-xl border border-[#174B91]/20 text-sm text-[#174B91]"
                  />
                </div>
              </div>
            </div>

            {/* Right Summary Column */}
            <div className="lg:col-span-5 bg-white/95 rounded-3xl p-6 sm:p-8 border border-[#174B91]/10 shadow-xs space-y-5 lg:sticky lg:top-24">
              <h2 className="font-display text-xl font-bold text-[#174B91] pb-3 border-b border-[#174B91]/10">
                Resumo do Pedido
              </h2>

              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.variationId}`}
                    className="flex items-center gap-3 pb-3 border-b border-[#174B91]/8"
                  >
                    <div className="w-14 h-14 rounded-xl bg-[#FFD6E9]/30 overflow-hidden shrink-0">
                      {item.imageUrl && (
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#174B91] truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-[#174B91]/65">
                        {item.variationLabel} · Qtd: {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-[#174B91]">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm pt-2">
                <div className="flex justify-between text-[#174B91]/75">
                  <span>Subtotal dos itens</span>
                  <span className="font-mono-num">{formatCurrency(cartSubtotal)}</span>
                </div>
                {cartDiscountTotal > 0 && (
                  <div className="flex justify-between text-[#F52291] font-semibold">
                    <span>Economia em promoções</span>
                    <span className="font-mono-num">-{formatCurrency(cartDiscountTotal)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#174B91]/75">
                  <span>Frete ({selectedShipping?.name || 'Padrão'})</span>
                  <span className="font-mono-num">
                    {shippingCost === 0 ? 'Grátis' : formatCurrency(shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-[#174B91] pt-3 border-t border-[#174B91]/10">
                  <span>Valor Total</span>
                  <span className="font-mono-num">{formatCurrency(totalAmount)}</span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-[#F52291]/12 border border-[#F52291]/30 text-xs font-bold text-[#F52291]">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 rounded-xl bg-[#F52291] text-white text-sm font-extrabold uppercase tracking-wide hover:brightness-95 disabled:opacity-50 transition-all"
              >
                {submitting ? 'Validando e registrando...' : 'FINALIZAR PEDIDO'}
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-[#174B91]/65">
                <ShieldCheck className="w-4 h-4 text-[#00BDF2]" />
                <span>Dados salvos com segurança antes de qualquer redirecionamento.</span>
              </div>
            </div>
          </form>
        )}
      </main>

      <StoreFooter />
    </StoreBackground>
  );
}
