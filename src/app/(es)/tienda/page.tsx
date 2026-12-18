import { equivalents, internationalMetadata } from '@/lib/international';
import type { Metadata } from 'next';
import Link from 'next/link';
import ServicesGrid from '@/components/home/ServicesGrid';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Reveal } from '@/components/effects/Reveal';
import PricingBand from '@/components/home/PricingBand';

export const metadata: Metadata = {
  title: 'Páginas web y tiendas online a medida',
  description: 'Diseño web, tiendas, SEO, asistentes de IA y desarrollo a medida. Cuéntanos tu idea y prepara tu consulta para hablar directamente con LATECH por WhatsApp.',
  alternates: { canonical: '/tienda', languages: equivalents('services'), },
  ...internationalMetadata('es', { key: 'services' }),
};
export default function TiendaPage() {
  return <><Navbar /><main id="main-content" tabIndex={-1} className="public-interior relative">
    <section className="site-container pt-36 pb-2 md:pt-44"><Reveal><p className="eyebrow">LO QUE PODEMOS CREAR JUNTOS</p><h1 className="mt-6 font-display text-[clamp(36px,8.5vw,76px)] leading-tight tracking-tight" style={{ fontWeight: 700 }}>Servicios de Latech.</h1><p className="mt-7 max-w-xl text-base leading-8 text-[var(--text-secondary)]">Elige un servicio, recorre nuestros proyectos o consulta una estimación con las opciones que necesitas.</p></Reveal></section>
    <section className="site-container flex flex-wrap gap-6 pt-5" aria-label="Ejemplos y presupuesto"><Link className="text-button" href="/propuesta">Prepara tu presupuesto ↗</Link><Link href="/proyectos#indice" className="text-button">Explorar proyectos ↗</Link></section>
    <ServicesGrid/>
    <div id="proyecto"><PricingBand/></div>
  </main><Footer /></>;
}
