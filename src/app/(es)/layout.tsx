import type { Metadata } from 'next';
import { INTRO_BOOTSTRAP } from '@/components/effects/intro-bootstrap';
import { Geist, Geist_Mono } from 'next/font/google';
import PublicAnalytics from '@/components/shared/PublicAnalytics';
import '../globals.css';
import '../syne.css';
import '../blue-experience.css';
import { Toaster } from 'sonner';
import ScrollProgress from '@/components/effects/ScrollProgress';
import WhatsAppFloat from '@/components/shared/WhatsAppFloat';
import MobileCtaBar from '@/components/shared/MobileCtaBar';
import ContactClickTracker from '@/components/shared/ContactClickTracker';
import JsonLd from '@/components/seo/JsonLd';
import { SITE_GRAPH_JSONLD } from '@/lib/seo';

const geist = Geist({
  variable: '--font-geist',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://serviciosonlineweb.com'),
  title: {
    // ≤60 caracteres para que no se corte en la SERP.
    default: 'Latech · Diseño web, tiendas online y agentes IA en España',
    template: '%s · Latech',
  },
  description:
    'Diseño web profesional, tiendas online y agentes de IA con n8n para empresas de toda España. Entrega en 24-48h, reuniones por videollamada, sin permanencia.',
  keywords: [
    'diseño web',
    'diseño web profesional',
    'tienda online',
    'tienda online profesional',
    'agencia desarrollo web',
    'agente IA',
    'recepcionista virtual',
    'automatización n8n',
    'e-commerce España',
    'Latech',
  ],
  authors: [{ name: 'Latech' }],
  creator: 'Latech',
  openGraph: {
    title: 'Latech · Diseño web, tiendas online y agentes IA',
    description:
      'Webs, tiendas online y agentes de IA para empresas de toda España. Proyectos a medida. Sin permanencia.',
    url: 'https://serviciosonlineweb.com',
    siteName: 'Latech',
    locale: 'es_ES',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Latech · Diseño web, tiendas online y agentes IA',
    description: 'Webs, tiendas online y agentes de IA a medida para toda España.',
  },
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  verification: {
    google: 'WDbrVKr2CeTxz4pUSWpoNn604_T1z6nXKSJlcJkZtlc',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es-ES"
      className={`${geist.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head><script dangerouslySetInnerHTML={{ __html: INTRO_BOOTSTRAP }} /><noscript><style>{`[aria-label="Presentación de Latech"]{display:none!important}`}</style></noscript><link rel="preload" href="/fonts/syne/latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" /></head>
      <body className="min-h-screen antialiased">
        <JsonLd data={SITE_GRAPH_JSONLD} />
        <ScrollProgress />
        <a href="#main-content" className="skip-link">Saltar al contenido</a>
        {children}
        <WhatsAppFloat />
        <MobileCtaBar />
        <ContactClickTracker />
        <Toaster
          dir="ltr"
          position="bottom-center"
          theme="dark"
          richColors
          toastOptions={{
            style: {
              background: 'var(--bg-glass-strong)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
              backdropFilter: 'blur(24px)',
            },
          }}
        />
        <PublicAnalytics />
      </body>
    </html>
  );
}

