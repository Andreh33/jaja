import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import { internationalMetadata } from '@/lib/international';
import { whatsappLink } from '@/lib/stripe-links';
import { projectDestination } from '@/lib/commercial-navigation';
import { serviceJsonLd, breadcrumbJsonLd, SITE_URL, ORG_ID } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Reveal } from '@/components/effects/Reveal';
import AudioPlayer from '@/components/shared/AudioPlayer';
import { conversation } from './edition';
import Scenarios from './Scenarios';
import styles from './voice.module.css';

const path = '/tienda/agente-ia';
const title = 'Agentes de IA con voz para llamadas y reservas · Latech';
const description =
  'Escucha cómo un agente telefónico de IA gestiona una reserva. Diseñamos asistentes de voz para la web y el teléfono, conectados a la agenda de tu empresa.';
const international = internationalMetadata('es', { key: 'ai' });

// Next supplies the route's own share image. Keep distinct locales from the site metadata.
const alternateLocale =
  international.openGraph && 'alternateLocale' in international.openGraph
    ? international.openGraph.alternateLocale
    : undefined;
export const metadata: Metadata = {
  ...international,
  title: { absolute: title },
  description,
  openGraph: {
    title,
    description,
    type: 'website',
    url: SITE_URL + path,
    siteName: 'Latech',
    locale: 'es_ES',
    alternateLocale,
  },
  twitter: { title, description, card: 'summary_large_image' },
};

const breadcrumbs = [
  { name: 'Inicio', path: '/' },
  { name: 'Servicios', path: '/tienda' },
  { name: 'Agentes de IA', path },
];

const guides = [
  { href: '/blog/agentes-ia-n8n-pymes', label: 'Agentes de IA con n8n para pymes' },
  {
    href: '/blog/automatizaciones-n8n-pymes-12-procesos',
    label: '12 procesos que puedes automatizar con n8n',
  },
  {
    href: '/blog/whatsapp-business-api-automatizacion',
    label: 'Cómo automatizar respuestas con WhatsApp Business API',
  },
];

const cities = [
  ['madrid', 'Madrid'],
  ['barcelona', 'Barcelona'],
  ['valencia', 'Valencia'],
  ['sevilla', 'Sevilla'],
  ['malaga', 'Málaga'],
  ['alicante', 'Alicante'],
  ['granada', 'Granada'],
  ['badajoz', 'Badajoz'],
];

const steps = [
  {
    title: 'Partimos de tus llamadas',
    copy: 'Elegimos un primer caso, como cambiar una cita. Nos cuentas cómo lo resolvéis, qué información hace falta y en qué momento debe intervenir una persona.',
  },
  {
    title: 'Conectamos tus herramientas',
    copy: 'Revisamos la telefonía, el calendario y el CRM. Si ofrecen una integración compatible, podemos usar n8n para consultar huecos o registrar una solicitud. Tú decides qué puede leer o cambiar el agente.',
  },
  {
    title: 'Probamos los casos difíciles',
    copy: 'Ensayamos qué pasa si alguien se corrige, pide hablar con tu equipo o la agenda deja de responder. Antes de activar la voz en tu web o teléfono, acordamos cómo transferir la llamada o dejar un aviso.',
  },
];

function Enquiry() {
  const whatsapp = whatsappLink('Hola, me interesa una demo de un agente de voz para mi negocio.');
  return (
    <div className={styles.buttons}>
      <Link href={projectDestination(path)} className={styles.primary}>
        Quiero una demo a medida <ArrowRight size={18} aria-hidden />
      </Link>
      <a href={whatsapp} target="_blank" rel="noreferrer" className={styles.secondary}>
        <MessageCircle size={18} aria-hidden />
        WhatsApp
      </a>
    </div>
  );
}

export default function AgenteIaPage() {
  return (
    <>
      <JsonLd data={serviceJsonLd({ name: 'Agentes de IA con voz para empresas', description, path })} />
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AudioObject',
          '@id': SITE_URL + path + '#demo',
          name: 'Reserva para cuatro en un restaurante',
          description: 'Llamada de demostración editada entre un cliente y una asistente de voz de IA.',
          inLanguage: 'es-ES',
          encodingFormat: 'audio/mp4',
          contentUrl: SITE_URL + conversation.src,
          duration: 'PT' + conversation.duration + 'S',
          publisher: { '@id': ORG_ID },
          transcript: conversation.cues.map((cue) => cue.who + ' · ' + cue.line).join('\n'),
        }}
      />
      <Navbar />
      <main id="main-content" tabIndex={-1} className={styles.page}>
        <section className={styles.hero} aria-labelledby="voice-title">
          <div className={styles.space}>
            <Breadcrumbs items={breadcrumbs} />
            <div className={styles.composition}>
              <div className={styles.intro}>
                <p className={styles.kicker}>Atención telefónica y web</p>
                <h1 id="voice-title">
                  Agentes de IA <span>con voz.</span>
                </h1>
                <p>
                  Un cliente pide mesa para cuatro y pregunta por las croquetas. Escucha cómo la asistente
                  retoma la reserva.
                </p>
              </div>
              <AudioPlayer {...conversation}>
                <Enquiry />
              </AudioPlayer>
            </div>
          </div>
        </section>
        <section className={styles.story} aria-labelledby="decision">
          <div className={styles.space}>
            <Reveal className={styles.sectionHead}>
              <div>
                <p className={styles.kicker}>Prueba otro escenario</p>
                <h2 id="decision">
                  ¿Cuándo te pasa <span>la llamada?</span>
                </h2>
              </div>
              <p>
                Elige un negocio y cambia la información que recibe el agente. Verás qué puede resolver en el
                momento y qué necesita confirmar tu equipo.
              </p>
            </Reveal>
            <Scenarios />
          </div>
        </section>
        <Reveal className={styles.space}>
          <section className={styles.process} aria-labelledby="how">
            <div>
              <p className={styles.kicker}>Puesta en marcha</p>
              <h2 id="how">Tu manera de atender.</h2>
            </div>
            <ol className={styles.steps}>
              {steps.map(({ title, copy }, i) => (
                <li key={title}>
                  <h3>
                    <small aria-hidden>0{i + 1}</small> {title}
                  </h3>
                  <p>{copy}</p>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>
        <Reveal>
          <section className={styles.outro} aria-labelledby="proposal">
            <div className={styles.space}>
              <h2 id="proposal">
                ¿Qué te preguntan <span>cada día?</span>
              </h2>
              <p>
                Cuéntanos qué llamadas recibes y cómo las atiendes. Con esos ejemplos, los minutos de voz
                previstos y las herramientas que usas, podemos prepararte un presupuesto.
              </p>
              <Enquiry />
            </div>
          </section>
        </Reveal>
        <div className={styles.space}>
          <div className={styles.learn}>
            <section aria-labelledby="guides">
              <p className={styles.kicker}>Guías relacionadas</p>
              <h2 id="guides">IA y atención al cliente</h2>
              <ul>
                {guides.map((guide) => (
                  <li key={guide.href}>
                    <Link href={guide.href}>
                      {guide.label}
                      <ArrowUpRight size={17} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="coverage">
              <p className={styles.kicker}>Cobertura en España</p>
              <h2 id="coverage">Agentes de IA por ciudad</h2>
              <div className={styles.cities}>
                {cities.map(([slug, label]) => (
                  <Link key={slug} href={'/agente-ia/' + slug}>
                    {label}
                  </Link>
                ))}
                <Link href="/cobertura">
                  Ver todas <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
