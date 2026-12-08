'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Boxes,
  DollarSign,
  FileText,
  FolderTree,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useFirebase } from '@/components/providers/FirebaseProvider';
import { useStore } from '@/components/providers/StoreProvider';
import { reconcilePendingOrders } from '@/lib/admin-reconcile';
import {
  listAllCategories,
  listAllCustomers,
  listAllExpenses,
  listAllOrders,
  listAllProductPrivate,
  listAllProducts,
  listAllPurchases,
  listAllSuppliers,
  listStockMovements,
  listUnsettledStockHolds,
} from '@/lib/store-service';
import {
  Category,
  Customer,
  Expense,
  Order,
  Product,
  ProductPrivate,
  Purchase,
  StockHold,
  StockMovement,
  Supplier,
} from '@/lib/types';
import { AdminDashboard } from '@/components/admin/AdminDashboard';
import { AdminProducts } from '@/components/admin/AdminProducts';
import { AdminCategories } from '@/components/admin/AdminCategories';
import { AdminOrders } from '@/components/admin/AdminOrders';
import { AdminCustomers } from '@/components/admin/AdminCustomers';
import { AdminInventory } from '@/components/admin/AdminInventory';
import { AdminSuppliers } from '@/components/admin/AdminSuppliers';
import { AdminPurchases } from '@/components/admin/AdminPurchases';
import { AdminFinance } from '@/components/admin/AdminFinance';
import { AdminReports } from '@/components/admin/AdminReports';
import { AdminSettings } from '@/components/admin/AdminSettings';

type AdminTab =
  | 'dashboard'
  | 'produtos'
  | 'categorias'
  | 'pedidos'
  | 'clientes'
  | 'estoque'
  | 'fornecedores'
  | 'compras'
  | 'financeiro'
  | 'relatorios'
  | 'configuracoes';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'produtos', label: 'Produtos', icon: Package },
  { id: 'categorias', label: 'Categorias', icon: FolderTree },
  { id: 'pedidos', label: 'Pedidos', icon: ShoppingBag },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'estoque', label: 'Estoque', icon: Boxes },
  { id: 'fornecedores', label: 'Fornecedores', icon: Truck },
  { id: 'compras', label: 'Compras', icon: FileText },
  { id: 'financeiro', label: 'Financeiro', icon: DollarSign },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
  { id: 'configuracoes', label: 'Configurações da loja', icon: Settings },
];

export default function AdminPage() {
  const { user, authReady, isAdmin, signInWithGoogle, signInWithEmail, logout } = useFirebase();
  const { settings, refreshStore } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Login form states
  const [loginMode, setLoginMode] = useState<'google' | 'email'>('google');
  const [emailInput, setEmailInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Admin Data States
  const [loadingAdmin, setLoadingAdmin] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [productPrivate, setProductPrivate] = useState<Record<string, ProductPrivate>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [stockHolds, setStockHolds] = useState<StockHold[]>([]);

  const loadAdminData = useCallback(async () => {
    if (!authReady || !isAdmin || !user) return;
    try {
      await reconcilePendingOrders(user.email || 'admin');
      const [prods, privs, cats, ords, custs, sups, purs, movs, exps, holds] =
        await Promise.all([
          listAllProducts(),
          listAllProductPrivate(),
          listAllCategories(),
          listAllOrders(),
          listAllCustomers(),
          listAllSuppliers(),
          listAllPurchases(),
          listStockMovements(),
          listAllExpenses(),
          listUnsettledStockHolds(),
        ]);
      setProducts(prods);
      setProductPrivate(privs);
      setCategories(cats);
      setOrders(ords);
      setCustomers(custs);
      setSuppliers(sups);
      setPurchases(purs);
      setMovements(movs);
      setExpenses(exps);
      setStockHolds(holds);
      await refreshStore();
    } catch (err) {
      console.error('Erro ao carregar painel administrativo:', err);
    } finally {
      setLoadingAdmin(false);
    }
  }, [authReady, isAdmin, user, refreshStore]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadAdminData();
    });
    return () => {
      active = false;
    };
  }, [authReady, isAdmin, loadAdminData]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Falha ao entrar com Google.');
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      await signInWithEmail(emailInput, passInput);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Credenciais inválidas.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Login por E-mail/Senha não habilitado no Firebase Console. Utilize o botão "Entrar com Google" ou habilite Email/Password em Authentication -> Sign-in method.'
        );
      } else {
        setAuthError(msg);
      }
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-[#174B91]">
        <p className="text-sm font-bold">Verificando autenticação administrativa...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#FFD6E9]/45 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-xl border border-[#174B91]/10 space-y-6">
          <div className="flex items-center gap-3">
            <img
              src={settings.logoUrl || '/images/estilo_kids_logo.jpg'}
              alt="Estilo Kids"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border border-[#FFD6E9]"
            />
            <div>
              <h1 className="font-display text-xl font-extrabold text-[#174B91]">
                Painel Estilo Kids
              </h1>
              <p className="text-xs text-[#174B91]/65">Acesso restrito à administração</p>
            </div>
          </div>

          {user && !isAdmin && (
            <div className="p-3 rounded-xl bg-[#F52291]/10 border border-[#F52291]/25 text-xs font-semibold text-[#F52291] space-y-2">
              <p>
                A conta conectada ({user.email}) não possui permissão de administrador.
              </p>
              <button
                type="button"
                onClick={logout}
                className="underline font-bold"
              >
                Sair e trocar de conta
              </button>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-[#F52291]/10 text-xs font-semibold text-[#F52291]">
              {authError}
            </div>
          )}

          <div className="flex gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setLoginMode('google')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${
                loginMode === 'google' ? 'bg-white text-[#174B91] shadow-xs' : 'text-[#174B91]/65'
              }`}
            >
              Conta Google
            </button>
            <button
              type="button"
              onClick={() => setLoginMode('email')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-colors ${
                loginMode === 'email' ? 'bg-white text-[#174B91] shadow-xs' : 'text-[#174B91]/65'
              }`}
            >
              E-mail e Senha
            </button>
          </div>

          {loginMode === 'google' ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full py-3 rounded-xl bg-[#F52291] text-white text-sm font-bold hover:brightness-95 transition-all flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                Entrar como Administrador (Google)
              </button>
              <p className="text-[11px] text-[#174B91]/60 text-center">
                Utilize o e-mail proprietário autorizado para gerenciar produtos, pedidos e financeiro.
              </p>
            </div>
          ) : (
            <form onSubmit={handleEmailLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">E-mail</label>
                <input
                  required
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#174B91] mb-1">Senha</label>
                <input
                  required
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#174B91]/20 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#174B91] text-white text-sm font-bold"
              >
                Entrar
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-[#174B91]/10 text-center">
            <Link href="/" className="text-xs font-bold text-[#00BDF2] hover:underline">
              ← Voltar para a loja virtual
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-[#174B91] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#174B91]/10">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[#174B91]/10">
          <img
            src={settings.logoUrl || '/images/estilo_kids_logo.jpg'}
            alt="Estilo Kids"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-xl object-cover border border-[#FFD6E9]"
          />
          <div className="min-w-0">
            <p className="font-display text-sm font-extrabold text-[#174B91] truncate">
              Estilo Kids
            </p>
            <p className="text-[11px] text-[#F52291] font-bold">Painel Admin</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  isActive
                    ? 'bg-[#F52291] text-white'
                    : 'text-[#174B91]/80 hover:bg-[#FFD6E9]/35 hover:text-[#174B91]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#174B91]/10 space-y-2">
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#174B91]/15 text-xs font-bold text-[#174B91] hover:bg-[#FFD6E9]/30"
          >
            <Store className="w-4 h-4" />
            Ver Loja Pública
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold text-[#F52291] hover:bg-[#FFD6E9]/30"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#174B91]/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col z-10 shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#174B91]/10">
              <span className="font-display font-bold text-[#174B91]">Estilo Kids Admin</span>
              <button type="button" onClick={() => setSidebarOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold ${
                      isActive ? 'bg-[#F52291] text-white' : 'text-[#174B91]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#174B91]/10 space-y-2">
              <Link
                href="/"
                className="block text-center py-2 rounded-xl border border-[#174B91]/15 text-xs font-bold"
              >
                Ver Loja Pública
              </Link>
              <button
                type="button"
                onClick={logout}
                className="w-full py-2 text-xs font-bold text-[#F52291]"
              >
                Sair
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#174B91]/10 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 rounded-xl border border-[#174B91]/15"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-semibold text-[#174B91]/65">
              Painel Administrativo ·{' '}
              <strong className="text-[#174B91]">
                {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-[#174B91]/70">{user.email}</span>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg bg-[#FFD6E9]/45 text-xs font-bold text-[#174B91] hover:bg-[#FFD6E9]"
            >
              Loja
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {loadingAdmin ? (
            <div className="space-y-4">
              <div className="h-24 rounded-2xl bg-white animate-pulse border border-[#174B91]/10" />
              <div className="h-72 rounded-2xl bg-white animate-pulse border border-[#174B91]/10" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <AdminDashboard
                  products={products}
                  productPrivate={productPrivate}
                  categories={categories}
                  orders={orders}
                  purchases={purchases}
                  expenses={expenses}
                />
              )}
              {activeTab === 'produtos' && (
                <AdminProducts
                  products={products}
                  productPrivate={productPrivate}
                  categories={categories}
                  suppliers={suppliers}
                  onRefresh={loadAdminData}
                />
              )}
              {activeTab === 'categorias' && (
                <AdminCategories
                  categories={categories}
                  products={products}
                  onRefresh={loadAdminData}
                />
              )}
              {activeTab === 'pedidos' && (
                <AdminOrders
                  orders={orders}
                  settings={settings}
                  adminEmail={user.email || 'admin'}
                  onRefresh={loadAdminData}
                />
              )}
              {activeTab === 'clientes' && (
                <AdminCustomers customers={customers} orders={orders} />
              )}
              {activeTab === 'estoque' && (
                <AdminInventory
                  products={products}
                  categories={categories}
                  stockHolds={stockHolds}
                  movements={movements}
                  adminEmail={user.email || 'admin'}
                  onRefresh={loadAdminData}
                />
              )}
              {activeTab === 'fornecedores' && (
                <AdminSuppliers
                  suppliers={suppliers}
                  purchases={purchases}
                  onRefresh={loadAdminData}
                />
              )}
              {activeTab === 'compras' && (
                <AdminPurchases
                  purchases={purchases}
                  suppliers={suppliers}
                  products={products}
                  adminEmail={user.email || 'admin'}
                  onRefresh={loadAdminData}
                />
              )}
              {activeTab === 'financeiro' && (
                <AdminFinance
                  orders={orders}
                  purchases={purchases}
                  expenses={expenses}
                  productPrivate={productPrivate}
                  settings={settings}
                  onRefresh={loadAdminData}
                />
              )}
              {activeTab === 'relatorios' && (
                <AdminReports
                  orders={orders}
                  products={products}
                  productPrivate={productPrivate}
                />
              )}
              {activeTab === 'configuracoes' && (
                <AdminSettings settings={settings} onRefresh={loadAdminData} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
