import type { Metadata } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { FirebaseProvider } from '@/components/providers/FirebaseProvider';
import { StoreProvider } from '@/components/providers/StoreProvider';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Estilo Kids – Moda Infantil',
  description:
    'Plataforma completa de e-commerce de moda infantil com loja virtual e painel administrativo integrado para a Estilo Kids.',
  openGraph: {
    title: 'Estilo Kids – Moda Infantil',
    description:
      'Moda infantil moderna, alegre e confortável. Conheça nossa coleção exclusiva na Estilo Kids.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Estilo Kids – Moda Infantil',
    description:
      'Moda infantil moderna, alegre e confortável. Conheça nossa coleção exclusiva na Estilo Kids.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen antialiased selection:bg-[#F52291] selection:text-white">
        <FirebaseProvider>
          <StoreProvider>{children}</StoreProvider>
        </FirebaseProvider>
      </body>
    </html>
  );
}
