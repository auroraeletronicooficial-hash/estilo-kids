export type OrderStatus =
  | 'Pedido recebido'
  | 'Aguardando confirmação'
  | 'Pagamento aprovado'
  | 'Em preparação'
  | 'Pronto para envio'
  | 'Enviado'
  | 'Entregue'
  | 'Cancelado';

export type PaymentStatus =
  | 'Aguardando confirmação'
  | 'Pagamento aprovado'
  | 'Recusado'
  | 'Estornado';

export interface ShippingMethod {
  id: string;
  name: string;
  description: string;
  price: number;
  freeAbove: number | null;
  estimatedDays: string;
  active: boolean;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'pix' | 'credit_card' | 'other';
  instructions: string;
  feePercent: number;
  active: boolean;
}

export interface MessageTemplate {
  id: string;
  key: string;
  title: string;
  template: string;
}

export interface StoreSettings {
  id?: string;
  storeName: string;
  logoUrl: string;
  bannerUrl: string;
  sideBannerUrl: string;
  promoBannerUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  instagram: string;
  facebook: string;
  tiktok: string;
  otherSocial: string;
  shippingMethods: ShippingMethod[];
  paymentMethods: PaymentMethod[];
  messageTemplates: MessageTemplate[];
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  active: boolean;
  displayOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductImage {
  url: string;
  order: number;
  isPrimary: boolean;
}

export interface ProductVariation {
  id: string;
  name: string;
  type: string;
  value: string;
  code: string;
  stock: number;
  active: boolean;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  categoryId: string;
  description: string;
  characteristics: string[];
  images: ProductImage[];
  videoUrl: string;
  salePrice: number;
  promoPrice: number;
  showPromo: boolean;
  variations: ProductVariation[];
  totalStock: number;
  active: boolean;
  featured: boolean;
  isNew: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductPrivate {
  productId: string;
  costPrice: number;
  supplierId: string;
  internalNotes: string;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  productName: string;
  sku: string;
  imageUrl: string;
  variationId: string;
  variationLabel: string;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  promoApplied: boolean;
}

export interface OrderAddress {
  street: string;
  neighborhood: string;
  number: string;
  complement?: string;
  cep: string;
  city?: string;
  state?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  imageUrl: string;
  variationId: string;
  variationLabel: string;
  quantity: number;
  unitPrice: number;
  promoApplied: boolean;
  totalPrice: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerFirstName: string;
  customerLastName: string;
  customerEmail: string;
  customerPhone: string;
  address: OrderAddress;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shippingCost: number;
  totalAmount: number;
  shippingMethod: string;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  trackingCode: string;
  notes: string;
  statusHistory: OrderStatusEvent[];
  syncedToBackoffice: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderNotification {
  id: string;
  orderId: string;
  channel: 'whatsapp' | 'email';
  templateKey: string;
  message: string;
  sentBy: string;
  createdAt?: unknown;
}

export interface StockHold {
  id: string;
  orderId: string;
  productId: string;
  variationId: string;
  quantity: number;
  settled: boolean;
  createdAt?: unknown;
}

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  lastAddress?: OrderAddress;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Supplier {
  id: string;
  name: string;
  companyName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  notes: string;
  status: 'Ativo' | 'Inativo';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  variationId: string;
  variationLabel: string;
  quantity: number;
  receivedQuantity: number;
  unitCost: number;
  totalCost: number;
}

export interface Purchase {
  id: string;
  supplierId: string;
  supplierName: string;
  purchaseDate: string;
  invoiceNumber: string;
  items: PurchaseItem[];
  additionalExpenses: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: 'Pendente' | 'Pago' | 'Parcial';
  status: 'Pendente' | 'Parcialmente recebida' | 'Recebida';
  notes: string;
  stockUpdated: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type StockMovementType =
  | 'Entrada por compra'
  | 'Saída por pedido'
  | 'Devolução'
  | 'Ajuste manual'
  | 'Perda ou avaria';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  variationId: string;
  variationLabel: string;
  type: StockMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  referenceType: string;
  referenceId: string;
  notes: string;
  createdBy: string;
  createdAt?: unknown;
}

export type ExpenseCategory =
  | 'Frete'
  | 'Embalagens'
  | 'Taxas'
  | 'Publicidade'
  | 'Outras despesas';

export interface Expense {
  id: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
