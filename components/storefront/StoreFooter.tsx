'use client';

import React from 'react';
import Link from 'next/link';
import {
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';
import { sanitizeExternalHttpUrl, sanitizeWhatsappPhone } from '@/lib/defaults';

export function StoreFooter() {
  const { settings, categories } = useStore();
  const whatsappUrl = `https://wa.me/${sanitizeWhatsappPhone(settings.whatsapp)}`;
  const instagramUrl = sanitizeExternalHttpUrl(settings.instagram);
  const facebookUrl = sanitizeExternalHttpUrl(settings.facebook);
  const tiktokUrl = sanitizeExternalHttpUrl(settings.tiktok);

  return (
    <footer className="mt-16 bg-white/95 border-t border-[#174B91]/10 text-[#174B91]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={settings.logoUrl || '/images/estilo_kids_logo.jpg'}
                alt={settings.storeName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl object-cover border border-[#FFD6E9]"
              />
              <div>
                <h3 className="font-display text-lg font-bold text-[#174B91]">
                  {settings.storeName}
                </h3>
                <p className="text-xs text-[#174B91]/65">Moda infantil com carinho e estilo</p>
              </div>
            </div>
            <p className="text-sm text-[#174B91]/75 leading-relaxed">
              Peças pensadas para acompanhar cada descoberta da infância com conforto, qualidade e alegria.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-[#174B91] mb-3">Navegação</h4>
            <ul className="space-y-2 text-sm text-[#174B91]/75">
              <li>
                <Link href="/" className="hover:text-[#F52291] transition-colors">
                  Página Inicial
                </Link>
              </li>
              <li>
                <Link href="/#destaques" className="hover:text-[#F52291] transition-colors">
                  Destaques
                </Link>
              </li>
              <li>
                <Link href="/#novidades" className="hover:text-[#F52291] transition-colors">
                  Novidades
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-[#F52291] transition-colors">
                  Finalizar Pedido
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#F52291] transition-colors">
                  Área Administrativa
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-[#174B91] mb-3">Categorias</h4>
            <ul className="space-y-2 text-sm text-[#174B91]/75">
              {categories.length === 0 ? (
                <li className="text-xs text-[#174B91]/55">Categorias em atualização</li>
              ) : (
                categories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/categoria/${cat.slug}`}
                      className="hover:text-[#F52291] transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-display text-sm font-bold text-[#174B91] mb-3">Atendimento</h4>
            <div className="space-y-2 text-sm text-[#174B91]/80">
              {settings.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#00BDF2]" />
                  <span>{settings.phone}</span>
                </p>
              )}
              {settings.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#F52291]" />
                  <span className="truncate">{settings.email}</span>
                </p>
              )}
              {settings.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#F52291] shrink-0 mt-0.5" />
                  <span>{settings.address}</span>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#8BE51B] text-[#174B91] text-xs font-bold hover:brightness-95"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFD6E9] text-[#174B91] text-xs font-bold hover:brightness-95"
                >
                  <Instagram className="w-4 h-4 text-[#F52291]" />
                  Instagram
                </a>
              )}
              {facebookUrl && (
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#00BDF2]/15 text-[#174B91] text-xs font-bold hover:brightness-95"
                >
                  Facebook
                </a>
              )}
              {tiktokUrl && (
                <a
                  href={tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFD500]/25 text-[#174B91] text-xs font-bold hover:brightness-95"
                >
                  TikTok
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#174B91]/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#174B91]/65">
          <p>© {new Date().getFullYear()} {settings.storeName}. Todos os direitos reservados.</p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-[#00BDF2]" /> Compra segura
            </span>
            <span className="inline-flex items-center gap-1">
              <Truck className="w-4 h-4 text-[#F52291]" /> Entrega combinada
            </span>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-[#FFD500]" /> Qualidade infantil
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
