import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, MapPin } from 'lucide-react';
import { internationalMetadata } from '@/lib/international';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, FOUNDERS_PROFILE_JSONLD } from '@/lib/seo';
import { whatsappLink } from '@/lib/stripe-links';
import EquipoSection from './_components/EquipoSection';
import Portraits from './_components/Portraits';
import { equipo } from './_data/equipo';
import s from './estudio.module.css';

const title = 'El equipo de Latech · Diseño web y SEO en Badajoz';
const description =
  'Conoce a Andrés Rubio y Luis Grondona, fundadores de Latech, y a su equipo de diseño web, marca y SEO en Puebla de la Calzada, Badajoz.';
const basic = internationalMetadata('es', { key: 'about' });
export const metadata: Metadata = {
  ...basic,
  title: { absolute: title },
  description,
  openGraph: { ...basic.openGraph, title, description },
  twitter: { ...basic.twitter, title, description },
};

export default function SobreNosotrosPage() {
  const portraits = equipo.map(({ nombre, slug, foto }) => ({ nombre, slug, foto }));
  const chat = whatsappLink('Hola, Latech. Me gustaría hablar con el equipo sobre un proyecto.');
  return (
    <>
      <JsonLd data={FOUNDERS_PROFILE_JSONLD} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'El estudio', path: '/sobre-nosotros' },
        ])}
      />
      <Navbar />
      <main id="main-content" tabIndex={-1} className={s.page}>
        <section className={s.cover} aria-labelledby="estudio-title">
          <div className={s.intro}>
            <p className="eyebrow">
              <span className="status-dot" /> El estudio de Latech
            </p>
            <h1 id="estudio-title">
              Todo empezó
              <br />
              entre amigos<span>.</span>
            </h1>
            <p className={s.story}>
              Somos Andrés y Luis. Empezamos echando una mano a familiares y amigos con sus negocios. Hoy
              hacemos diseño web y SEO desde Puebla de la Calzada, en Badajoz.
            </p>
            <div className={s.actions}>
              <a href="#equipo" className={s.meet}>
                Conoce al equipo <ArrowDown size={18} />
              </a>
              <Link href="/proyectos" className="text-button">
                Ver proyectos <ArrowUpRight size={17} />
              </Link>
            </div>
          </div>
          <Portraits entries={portraits} />
        </section>
        <EquipoSection />
        <section className={s.office}>
          <div className={s.location}>
            <p className="eyebrow">
              <MapPin size={14} /> Aquí nos encuentras
            </p>
            <h2>
              Calle Puente<span>,</span> 3
            </h2>
            <p>Puebla de la Calzada, Badajoz</p>
          </div>
          <div>
            <p>
              Si estás cerca, escríbenos y quedamos en el estudio. Si estás lejos, podemos abrir tu web
              juntos en una videollamada.
            </p>
            <div className={s.actions}>
              <a href={chat} target="_blank" rel="noopener noreferrer" className="blue-button">
                Hablar por WhatsApp <ArrowUpRight size={18} />
              </a>
              <Link href="/contacto#visita" className="text-button">
                Ver el mapa <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
