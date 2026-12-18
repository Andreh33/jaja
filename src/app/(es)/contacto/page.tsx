import { STUDIO_DIRECTIONS } from '@/lib/studio-location';
import type { Metadata } from 'next';
import { ArrowDown, ArrowUpRight, MapPin, Phone } from 'lucide-react';
import { inquiryLabels, inquiryType } from '@/lib/project-inquiry';
import { equivalents, internationalMetadata } from '@/lib/international';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ContactForm from './ContactForm';
import MapWrapper from '@/components/shared/MapWrapper';
import { whatsappLink } from '@/lib/stripe-links';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';
import Switchboard from './Switchboard';
import css from './contact.module.css';

const title = 'Contacto con Latech · Estudio de diseño web y SEO en Badajoz';
const description =
  'Consulta tu proyecto web por WhatsApp o llama al 684 73 90 91. Atendemos por videollamada y con cita en Puebla de la Calzada, Badajoz.';
export const metadata: Metadata = {
  ...internationalMetadata('es', { key: 'contact' }),
  title: { absolute: title },
  description,
  alternates: { canonical: '/contacto', languages: equivalents('contact') },
  openGraph: { title, description, url: '/contacto', locale: 'es_ES', siteName: 'Latech' },
};

export default async function ContactoPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string | string[] }>;
}) {
  const { tipo } = await searchParams;
  const selected = inquiryType(tipo);
  const whatsapp = whatsappLink(
    typeof tipo === 'string' && Object.hasOwn(inquiryLabels, tipo)
      ? 'Hola, Latech. Quería consultaros un proyecto. Me interesa esta opción: ' +
          inquiryLabels[selected] +
          '.'
      : 'Hola, Latech. Me gustaría hablar con vosotros sobre un proyecto.',
  );
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Inicio', path: '/' },
          { name: 'Contacto', path: '/contacto' },
        ])}
      />
      <Navbar />
      <main className={css.page} id="main-content" tabIndex={-1}>
        <section className={css.lead}>
          <div className={css.intro}>
            <p className="eyebrow">
              <span className="status-dot" />
              Contacto
            </p>
            <h1>
              ¿Qué tienes
              <br /> en mente<span>?</span>
            </h1>
            <p className={css.summary}>
              Una idea, una web que se ha quedado pequeña o una duda. Cuéntanos por dónde quieres empezar.
            </p>
            <div className={css.contact}>
              <a className="blue-button" href={whatsapp} target="_blank" rel="noopener noreferrer">
                Abrir WhatsApp <ArrowUpRight size={19} />
              </a>
              <a className={css.call} href="tel:+34684739091">
                <Phone size={17} /> +34 684 73 90 91
              </a>
            </div>
            <a className={css.jump} href="#proyecto">
              Preparar mi consulta <ArrowDown size={16} />
            </a>
          </div>
          <Switchboard />
        </section>
        <section id="proyecto" className={css.brief} aria-labelledby="create-title">
          <div className={css.sticky}>
            <h2 id="create-title">
              Tu mensaje<span>.</span>
            </h2>
            <p>
              Elige lo que necesitas y escribe tu idea. Podrás revisar el mensaje en WhatsApp antes de
              enviarlo.
            </p>
            <a className={css.direct} href={whatsapp} target="_blank" rel="noopener noreferrer">
              Ir directamente a WhatsApp <ArrowUpRight size={17} />
            </a>
          </div>
          <ContactForm key={selected} initialType={selected} />
        </section>
        <section id="visita" className={css.studio} aria-labelledby="visit-title">
          <div className={css.address}>
            <h2 id="visit-title">
              En persona<span>.</span>
            </h2>
            <p>Recibimos con cita previa. Si estás lejos, también podemos vernos por videollamada.</p>
            <address>
              Calle Puente 3<br />
              06490 Puebla de la Calzada, Badajoz
            </address>
            <a href={STUDIO_DIRECTIONS} target="_blank" rel="noopener noreferrer" className={css.direct}>
              <MapPin size={16} /> Cómo llegar <ArrowUpRight size={16} />
            </a>
            <dl>
              <div>
                <dt>Lunes a viernes</dt>
                <dd>9:00 – 14:00 · 16:00 – 19:00</dd>
              </div>
              <div>
                <dt>Sábados</dt>
                <dd>10:00 – 14:00</dd>
              </div>
              <div>
                <dt>Domingos</dt>
                <dd>Cerrado</dd>
              </div>
            </dl>
            <small>Horario peninsular habitual, salvo festivos.</small>
          </div>
          <MapWrapper />
        </section>
      </main>
      <Footer />
    </>
  );
}
