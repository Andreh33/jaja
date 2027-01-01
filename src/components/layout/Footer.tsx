import FooterYear from '@/components/FooterYear';
import Link from 'next/link';
import Logo from './Logo';
import { Phone, MapPin, MessageCircle } from 'lucide-react';
import { whatsappLink } from '@/lib/stripe-links';
import LanguageSwitcher from '@/components/shared/LanguageSwitcher';

/** Ciudades destacadas: refuerzan el descubrimiento de las landing locales
 *  desde todas las páginas (Google apenas las encuentra desde el hub solo). */
const CIUDADES = [
  { slug: 'madrid', name: 'Madrid' },
  { slug: 'barcelona', name: 'Barcelona' },
  { slug: 'valencia', name: 'Valencia' },
  { slug: 'sevilla', name: 'Sevilla' },
  { slug: 'bilbao', name: 'Bilbao' },
  { slug: 'zaragoza', name: 'Zaragoza' },
  { slug: 'malaga', name: 'Málaga' },
  { slug: 'badajoz', name: 'Badajoz' },
  { slug: 'merida', name: 'Mérida' },
];

const cols = [
  {
    title: 'Servicios',
    links: [
      { href: '/tienda/web', label: 'Página web' },
      { href: '/tienda/online', label: 'Tienda online' },
      { href: '/tienda/seo', label: 'Posicionamiento SEO' },
      { href: '/tienda/agente-ia', label: 'Agente de IA' },
      { href: '/contacto#proyecto', label: 'Cuéntanos tu proyecto' },
    ],
  },
  {
    title: 'Empresa',
    links: [
      { href: '/sobre-nosotros', label: 'Sobre nosotros' },
      { href: '/proyectos', label: 'Proyectos' },
      { href: '/blog', label: 'Blog' },
      { href: '/distrito', label: 'Distrito Latech' },
      { href: '/lab', label: 'Laboratorio' },
      { href: '/briefing', label: 'Prepara tu proyecto' },
      { href: '/cobertura', label: 'Cobertura nacional' },
      { href: '/contacto', label: 'Contacto' },
      { href: '/empleo', label: 'Trabaja con nosotros' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/terminos', label: 'Términos y condiciones' },
      { href: '/privacidad', label: 'Política de privacidad' },
    ],
  },
];

export default function Footer() {
  return (
    <footer id="remote-contact" className="relative z-10 border-t" style={{ borderColor: 'var(--border-subtle)', background: 'var(--palette-charcoal)' }}>
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <Logo size="lg" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--palette-ice)]/80">
              Webs que representan tu marca, tiendas que invitan a comprar y asistentes que te devuelven tiempo.
              Diseño con carácter. Un equipo a tu lado. Sin permanencia.
            </p>
            <div className="mt-6 flex items-start gap-3 text-sm text-[var(--palette-ice)]/80">
              <MapPin size={16} className="mt-0.5 shrink-0" style={{ color: 'var(--brand-300)' }} />
              <span>Calle Puente 3<br />06490 Puebla de la Calzada · Badajoz</span>
            </div>
          </div>

          {cols.map((c) => (
            <div key={c.title} className="md:col-span-2">
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-[var(--palette-ice)]/75">{c.title}</h2>
              <ul className="space-y-3">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link prefetch={false} href={l.href} className="link-underline text-sm text-[var(--palette-ice)]/85 transition-colors hover:text-[var(--palette-ice)]">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="md:col-span-2">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-[var(--palette-ice)]/75">Contacto</h2>
            <ul className="space-y-3 text-sm text-[var(--palette-ice)]/85">
              <li>
                <a className="inline-flex items-center gap-2 hover:text-[var(--palette-ice)]" href={whatsappLink('Hola, quiero saber más sobre Latech')} target="_blank" rel="noreferrer">
                  <MessageCircle size={14} style={{ color: 'var(--success)' }} /> WhatsApp
                </a>
              </li>
              <li>
                <a className="inline-flex items-center gap-2 hover:text-[var(--palette-ice)]" href="tel:+34684739091">
                  <Phone size={14} style={{ color: 'var(--brand-300)' }} /> +34 684 73 90 91
                </a>
              </li>
              {/* Redes sociales: restaurar los iconos cuando existan los
                  perfiles reales (y añadirlos como sameAs en lib/seo.ts).
                  Un href="#" es un enlace muerto para usuarios y crawlers. */}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t pt-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--palette-ice)]/80">
            Diseño web en tu ciudad
          </p>
          <p className="mt-3 text-xs leading-relaxed text-[var(--palette-ice)]/80">
            {CIUDADES.map((c, i) => (
              <span key={c.slug}>
                {i > 0 && ' · '}
                <Link href={`/diseno-web/${c.slug}`} className="transition-colors hover:text-[var(--palette-ice)]">
                  Diseño web en {c.name}
                </Link>
              </span>
            ))}
            {' · '}
            <Link href="/cobertura" className="underline transition-colors hover:text-[var(--palette-ice)]">
              ver las 45 zonas
            </Link>
          </p>
        </div>

        <div className="mt-8 border-t pt-6"><LanguageSwitcher /></div>
        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t pt-6 text-xs text-[var(--palette-ice)]/80 md:flex-row md:items-center" style={{ borderColor: 'var(--border-subtle)' }}>
          <p>© <FooterYear initial={new Date().toLocaleDateString('es-ES', { year: 'numeric', timeZone: 'Europe/Madrid' })} /> Latech · Hecho en Badajoz con cariño.</p>
          <p className="font-mono">Menos plantillas. Más Latech.</p>
        </div>
      </div>
      <div className="footer-wordmark" aria-hidden="true">LATECH</div>
      {/* Hueco para que la MobileCtaBar fija no tape el final del footer en móvil. */}
      <div aria-hidden className="h-16 md:hidden" />
    </footer>
  );
}
