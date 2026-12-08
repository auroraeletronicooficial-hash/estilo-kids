'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  Lock,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { sanitizeWhatsappPhone } from '@/lib/defaults';

interface StoreHeaderProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export function StoreHeader({ searchQuery = '', onSearchChange }: StoreHeaderProps) {
  const { settings, categories, cartCount, setCartOpen } = useStore();
  const router = useRouter();
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(localSearch);
      const el = document.getElementById('catalogo');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      router.push(`/?busca=${encodeURIComponent(localSearch)}#catalogo`);
    }
    setMobileMenuOpen(false);
  };

  const whatsappUrl = `https://wa.me/${sanitizeWhatsappPhone(
    settings.whatsapp
  )}?text=${encodeURIComponent('Olá! Gostaria de falar com o atendimento da Estilo Kids.')}`;

  return (
    <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md border-b border-[#174B91]/10 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Mark + Title */}
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#FFD6E9] bg-white shrink-0">
            <img
              src={settings.logoUrl || '/images/estilo_kids_logo.jpg'}
              alt={settings.storeName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#174B91] whitespace-nowrap">
            Estilo Kids
          </span>
        </Link>

        {/* Zone 2: Clean Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#174B91]/85">
          <Link
            href="/"
            className="hover:text-[#F52291] transition-colors whitespace-nowrap shrink-0"
          >
            Início
          </Link>
          <div className="relative">
            <button
              type="button"
              onClick={() => setCatsOpen((v) => !v)}
              className="flex items-center gap-1 hover:text-[#F52291] transition-colors whitespace-nowrap shrink-0"
            >
              Categorias
              <ChevronDown className="w-4 h-4" />
            </button>
            {catsOpen && (
              <div
                onMouseLeave={() => setCatsOpen(false)}
                className="absolute left-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-lg border border-[#174B91]/10 py-2 z-50"
              >
                {categories.length === 0 ? (
                  <span className="block px-4 py-2 text-xs text-[#174B91]/60">
                    Nenhuma categoria cadastrada
                  </span>
                ) : (
                  categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categoria/${cat.slug}`}
                      onClick={() => setCatsOpen(false)}
                      className="block px-4 py-2 text-sm text-[#174B91] hover:bg-[#FFD6E9]/40 hover:text-[#F52291] transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>
          <Link
            href="/#destaques"
            className="hover:text-[#F52291] transition-colors whitespace-nowrap shrink-0"
          >
            Destaques
          </Link>
          <Link
            href="/#novidades"
            className="hover:text-[#F52291] transition-colors whitespace-nowrap shrink-0"
          >
            Novidades
          </Link>
          <Link
            href="/#catalogo"
            className="hover:text-[#F52291] transition-colors whitespace-nowrap shrink-0"
          >
            Catálogo
          </Link>
        </nav>

        {/* Search Input (Desktop) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex items-center flex-1 max-w-xs relative"
        >
          <input
            type="search"
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              if (onSearchChange) onSearchChange(e.target.value);
            }}
            placeholder="Buscar roupinhas, tamanhos..."
            aria-label="Pesquisar produtos"
            className="w-full h-10 pl-4 pr-10 rounded-xl bg-[#FFD6E9]/35 border border-[#174B91]/12 text-sm text-[#174B91] placeholder:text-[#174B91]/55 focus:outline-none focus:ring-2 focus:ring-[#F52291]/40"
          />
          <button
            type="submit"
            aria-label="Pesquisar"
            className="absolute right-2.5 text-[#174B91]/70 hover:text-[#F52291]"
          >
            <Search className="w-4 h-4" />
          </button>
        </form>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#8BE51B] text-[#174B91] text-xs font-bold hover:brightness-95 transition-all whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp
          </a>

          <Link
            href="/admin"
            title="Área Administrativa"
            className="hidden sm:inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#174B91]/15 text-[#174B91] text-xs font-semibold hover:bg-[#FFD6E9]/40 transition-colors whitespace-nowrap shrink-0"
          >
            <Lock className="w-3.5 h-3.5" />
            Painel
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Abrir carrinho"
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F52291] text-white text-xs sm:text-sm font-bold hover:brightness-95 transition-all whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Sacola</span>
            <span className="font-mono-num inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-white text-[#F52291] text-xs font-bold">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menu"
            className="lg:hidden p-2 rounded-xl border border-[#174B91]/15 text-[#174B91]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-[#174B91]/10 px-4 py-4 space-y-4">
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="search"
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                if (onSearchChange) onSearchChange(e.target.value);
              }}
              placeholder="Buscar produtos na Estilo Kids..."
              className="w-full h-11 pl-4 pr-10 rounded-xl bg-[#FFD6E9]/35 border border-[#174B91]/15 text-sm text-[#174B91]"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="absolute right-3 top-3 text-[#174B91]/70"
            >
              <Search className="w-5 h-5" />
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-[#FFD6E9]/30 text-[#174B91]"
            >
              Início
            </Link>
            <Link
              href="/#catalogo"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-[#FFD6E9]/30 text-[#174B91]"
            >
              Catálogo
            </Link>
            <Link
              href="/#destaques"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-[#FFD6E9]/30 text-[#174B91]"
            >
              Destaques
            </Link>
            <Link
              href="/#novidades"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2.5 rounded-xl bg-[#FFD6E9]/30 text-[#174B91]"
            >
              Novidades
            </Link>
          </div>

          {categories.length > 0 && (
            <div>
              <p className="text-xs font-bold text-[#174B91]/60 mb-2">Categorias</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categoria/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#00BDF2]/15 text-xs font-semibold text-[#174B91]"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-2 border-t border-[#174B91]/10">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8BE51B] text-[#174B91] text-sm font-bold"
            >
              <MessageCircle className="w-4 h-4" />
              Atendimento WhatsApp
            </a>
            <Link
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#174B91]/20 text-sm font-semibold text-[#174B91]"
            >
              <Lock className="w-4 h-4" />
              Painel
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
