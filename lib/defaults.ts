import { OrderStatus, StoreSettings } from './types';

export const ADMIN_BOOTSTRAP_EMAIL = 'auroraeletronicooficial@gmail.com';

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'Pedido recebido',
  'Aguardando confirmação',
  'Pagamento aprovado',
  'Em preparação',
  'Pronto para envio',
  'Enviado',
  'Entregue',
  'Cancelado',
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Estilo Kids – Moda Infantil',
  logoUrl: '/images/estilo_kids_logo.jpg',
  bannerUrl: '/images/estilo_kids_banner.jpg',
  sideBannerUrl: '/images/estilo_kids_cat_girl.jpg',
  promoBannerUrl: '/images/estilo_kids_promo.jpg',
  phone: '(11) 99999-9999',
  whatsapp: '5511999999999',
  email: 'contato@estilokids.com.br',
  address: '',
  instagram: 'https://instagram.com/estilokids',
  facebook: 'https://facebook.com/estilokids',
  tiktok: 'https://tiktok.com/@estilokids',
  otherSocial: '',
  shippingMethods: [
    {
      id: 'pickup',
      name: 'Retirada no local',
      description: 'Retire gratuitamente combinando o horário pelo WhatsApp',
      price: 0,
      freeAbove: null,
      estimatedDays: '1 dia útil',
      active: true,
    },
    {
      id: 'local',
      name: 'Entrega local',
      description: 'Entrega expressa na cidade e região',
      price: 12,
      freeAbove: 200,
      estimatedDays: '1 a 2 dias úteis',
      active: true,
    },
    {
      id: 'correios',
      name: 'Envio pelos Correios',
      description: 'Envio nacional com código de rastreamento',
      price: 24.9,
      freeAbove: 300,
      estimatedDays: '3 a 8 dias úteis',
      active: true,
    },
  ],
  paymentMethods: [
    {
      id: 'pix',
      name: 'Pix',
      type: 'pix',
      instructions: 'A chave Pix será enviada após a confirmação do pedido pela equipe.',
      feePercent: 0,
      active: true,
    },
    {
      id: 'credit_card',
      name: 'Cartão de crédito',
      type: 'credit_card',
      instructions: 'Link de pagamento seguro enviado após conferência do estoque.',
      feePercent: 3.5,
      active: true,
    },
    {
      id: 'on_delivery',
      name: 'Combinar no atendimento',
      type: 'other',
      instructions: 'Combine a forma de pagamento diretamente no atendimento.',
      feePercent: 0,
      active: true,
    },
  ],
  messageTemplates: [
    {
      id: 'tpl_received',
      key: 'Pedido recebido',
      title: 'Pedido recebido',
      template:
        'Olá, {nome}! Recebemos o seu pedido #{pedido} na Estilo Kids no valor de {total}. Em breve confirmaremos os próximos passos!',
    },
    {
      id: 'tpl_confirmed',
      key: 'Pedido confirmado',
      title: 'Pedido confirmado',
      template:
        'Oi, {nome}! Seu pedido #{pedido} foi confirmado com sucesso pela equipe Estilo Kids.',
    },
    {
      id: 'tpl_preparing',
      key: 'Em preparação',
      title: 'Pedido em preparação',
      template:
        'Olá, {nome}! Estamos preparando e embalando com carinho os itens do seu pedido #{pedido} na Estilo Kids.',
    },
    {
      id: 'tpl_shipped',
      key: 'Enviado',
      title: 'Pedido enviado',
      template:
        'Novidade, {nome}! O seu pedido #{pedido} foi enviado. Código de rastreamento: {rastreio}.',
    },
    {
      id: 'tpl_delivered',
      key: 'Entregue',
      title: 'Pedido entregue',
      template:
        'Oi, {nome}! Confirmamos a entrega do seu pedido #{pedido}. Esperamos que as peças façam sucesso!',
    },
  ],
};

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDateTime(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'object' && value !== null && 'toDate' in value) {
    date = (value as { toDate: () => Date }).toDate();
  } else if (typeof value === 'object' && value !== null && 'seconds' in value) {
    date = new Date(((value as { seconds: number }).seconds || 0) * 1000);
  } else if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function toJsDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'object' && value !== null && 'seconds' in value) {
    return new Date(((value as { seconds: number }).seconds || 0) * 1000);
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || 'categoria';
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateOrderNumber(): string {
  const now = new Date();
  const tail = String(now.getTime()).slice(-4);
  const rand = String(Math.floor(10 + Math.random() * 89));
  return `EK-${tail}${rand}`;
}

export function sanitizeWhatsappPhone(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '5511999999999';
  if (digits.startsWith('55')) return digits;
  return `55${digits}`;
}

export function customerDocIdFromEmail(email: string): string {
  const clean = email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
  return `cust_${clean}`.slice(0, 120);
}

export function isValidSafeUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/images/')) return true;
  if (url.startsWith('data:image/') || url.startsWith('data:video/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeExternalHttpUrl(url: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
