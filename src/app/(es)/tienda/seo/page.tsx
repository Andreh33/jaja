import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Reveal } from '@/components/effects/Reveal';
import JsonLd from '@/components/seo/JsonLd';
import { serviceJsonLd, breadcrumbJsonLd } from '@/lib/seo';
import ProjectInquiryForm from '@/components/shared/ProjectInquiryForm';
import { whatsappLink } from '@/lib/stripe-links';
import Example from './Example';
import css from './seo.module.css';

const title = 'Posicionamiento SEO local y técnico para empresas';
const description = 'Auditoría de rastreo e indexación, búsquedas locales y contenido para tu catálogo. Medimos qué consultas llevan a una ficha, una llamada o un clic en WhatsApp.';
const path = '/tienda/seo';
export const metadata: Metadata = {
  title, description, alternates:{canonical:path},
  openGraph:{title, description, url:path, locale:'es_ES', siteName:'Latech'},
};

const work = [
  ['Qué puede leer el buscador', 'Revisamos las páginas que Google y Bing pueden recorrer. Contrastamos el mapa del sitio con las direcciones que devuelven errores, las que se duplican y las que quedan fuera del índice. Te entregamos una lista ordenada de correcciones.'],
  ['Qué busca el cliente', 'Partimos de las palabras que usas cuando atiendes el teléfono. Las cruzamos con consultas reales de tu web si nos das acceso. De ahí sale un mapa de búsquedas, con una página responsable de cada tema y ejemplos de qué conviene explicar en ella.'],
  ['Qué ocurre tras el clic', 'Separamos las búsquedas de marca del resto y medimos la llegada a las fichas y los clics en contacto. Para saber cuántas conversaciones acaban en venta, contrastamos esos datos con tu equipo. Un clic en WhatsApp por sí solo no cuenta como contrato.'],
];

export default function SeoPage() {
  return <><Navbar/>
    <JsonLd data={serviceJsonLd({name:title, description, path})}/>
    <JsonLd data={breadcrumbJsonLd([{name:'Inicio',path:'/'},{name:'Servicios',path:'/tienda'},{name:'SEO',path}])}/>
    <main id="main-content" tabIndex={-1} className={'public-interior '+css.seo}>
      <section className={'site-container '+css.head}>
        <Reveal>
          <p className="eyebrow">Posicionamiento SEO</p>
          <h1>Antes del clic<span>.</span></h1>
          <p>En el mostrador lo tienes claro. Si alguien pregunta por un coche automático, le enseñas los automáticos. ¿A dónde llega esa misma persona cuando busca en Google?</p>
          <a className="text-button" href={whatsappLink('Hola, Latech. Quiero revisar qué páginas de mi negocio aparecen en Google y Bing y cómo conseguir más consultas. ¿Por dónde empezamos?')} target="_blank" rel="noopener noreferrer">Revisar mi web por WhatsApp ↗</a>
        </Reveal>
        <Example/>
      </section>
      <section className={'site-container '+css.work}>
        <p className="eyebrow">Auditoría, contenidos y medición</p>
        <h2>Qué hacemos con tu web.</h2>
        {work.map(([heading,body],index)=><Reveal className={css.line} key={heading}><span>0{index+1}</span><h3>{heading}</h3><p>{body}</p></Reveal>)}
        <div className={css.links}><Link href="/proyectos#indice">Recorrer los proyectos ↗</Link><Link href="/blog">Leer nuestras guías ↗</Link></div>
      </section>
      <section id="proyecto" className="site-container pb-20">
        <Reveal className="project-statement">
          <div><p className="eyebrow">Tu primera consulta</p><h2>¿Qué escribiría<br/>tu cliente?</h2><p>Cuéntanos qué vendes, dónde trabajas y la dirección de tu web. Si ya sabes qué palabras te interesan, inclúyelas.</p></div>
          <ProjectInquiryForm initialType="seo"/>
        </Reveal>
      </section>
    </main><Footer/></>;
}
