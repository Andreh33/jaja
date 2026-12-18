import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, Plus } from 'lucide-react';
import { getCity, getLanding } from '@/content/local';
import { dictionaries, articlePath, internationalMetadata } from '@/lib/international';
import { selectGuides } from '@/components/international/related-guides';
import { projects } from '@/lib/projects';
import { whatsappLink } from '@/lib/stripe-links';
import { breadcrumbJsonLd, faqJsonLd, serviceJsonLd } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ProjectInquiryForm from '@/components/shared/ProjectInquiryForm';
import Breadcrumbs from '@/components/seo/Breadcrumbs';
import { services, type ServiceKey } from './service-copy';
import DemoCounter from './DemoCounter';
import s from './service.module.css';

export function offerMetadata(key: ServiceKey): Metadata {
  const basic = internationalMetadata('es', { key });
  const { title, description } = services[key];
  return {
    ...basic,
    title: { absolute: title },
    description,
    openGraph: { ...basic.openGraph, title, description },
    twitter: { ...basic.twitter, title, description },
  };
}

export default function ServicePage({ kind }: { kind: ServiceKey }) {
  const service = services[kind],
    shop = kind === 'shop';
  const { name, path, description } = service;
  const crumbs = [
    { name: 'Inicio', path: '/' },
    { name: 'Servicios', path: '/tienda' },
    { name, path },
  ];
  const guides = selectGuides(dictionaries.es.articles, kind);
  return (
    <>
      <JsonLd data={serviceJsonLd({ name, description, path })} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={faqJsonLd(service.faq)} />
      <Navbar />
      <main className={s.page} id="main-content" tabIndex={-1} data-kind={kind}>
        <section className={s.opening} aria-label={name}>
          <Breadcrumbs items={crumbs} />
          <div className={s.top}>
            <div className={s.lead}>
              <h1>
                {service.heading[0]}
                <br />
                <span>{service.heading[1]}</span>
              </h1>
              <p>{service.lead}</p>
              <div className={s.actions}>
                <a href="#proyecto" className="blue-button">
                  Pedir propuesta <ArrowDown size={18} />
                </a>
                <a
                  href={whatsappLink(service.message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-button"
                >
                  WhatsApp <ArrowUpRight size={17} />
                </a>
              </div>
            </div>
            <DemoCounter kind={kind} />
          </div>
        </section>
        <section className={s.portfolio} aria-labelledby="casos-title">
          <div className={s.tag}>
            <h2 id="casos-title">
              {shop ? 'Del catálogo al pedido' : 'De la web al negocio'}
              <span>.</span>
            </h2>
            <Link href="/proyectos#indice" className="text-button">
              Todos los proyectos <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className={s.examples}>
            {service.projects.map(([id, note]) => {
              const project = projects.find((p) => p.id === id)!;
              return (
                <Link key={id} href={'/proyectos/' + id} className={s.case}>
                  <div className={s.poster}>
                    <Image
                      src={project.image}
                      alt={'Web de ' + project.name}
                      fill
                      sizes="(max-width:740px) 96vw, (max-width:1440px) 32vw, 460px"
                    />
                  </div>
                  <h3>
                    {project.name}
                    <ArrowUpRight size={20} />
                  </h3>
                  <p>{note}</p>
                </Link>
              );
            })}
          </div>
        </section>
        <section className={s.rows} aria-labelledby="pasos-title">
          <div className={s.pinned}>
            <p className="eyebrow">
              <span className="status-dot" /> Cómo trabajamos
            </p>
            <h2 id="pasos-title">
              {shop ? 'Cada paso de la compra' : 'El plan para tu web'}
              <span>.</span>
            </h2>
            <Link href="/propuesta" className="text-button">
              Calcular un presupuesto <ArrowUpRight size={17} />
            </Link>
          </div>
          <ol className={s.steps}>
            {service.methods.map(([title, text], i) => (
              <li key={title}>
                <span>0{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className={s.rows} aria-labelledby="dudas-title">
          <div className={s.pinned}>
            <h2 id="dudas-title">
              Preguntas frecuentes<span>.</span>
            </h2>
            <Link className="text-button" href="/tienda/seo">
              Cómo trabajamos el SEO <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className={s.faq}>
            {service.faq.map(({ q, a }) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={19} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className={s.rows} id="proyecto" aria-labelledby="encargo-title">
          <div className={s.pinned}>
            <p className="eyebrow">
              <span className="status-dot" /> Tu proyecto
            </p>
            <h2 id="encargo-title">{service.question}</h2>
            <p>{service.contact}</p>
            <a
              href={whatsappLink(service.message)}
              className="text-button"
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir WhatsApp directamente <ArrowUpRight size={17} />
            </a>
          </div>
          <ProjectInquiryForm initialType={service.type} />
        </section>
        <section className={s.notes}>
          <div>
            <h2>Guías para empezar</h2>
            {guides.map((guide) => (
              <Link className={s.guide} key={guide.id} href={articlePath('es', guide.id)}>
                {guide.title}
                <ArrowUpRight size={16} />
              </Link>
            ))}
          </div>
          <div>
            <h2>{name} en tu zona</h2>
            <nav className={s.places} aria-label={name + ' por ciudad'}>
              {service.places.map((place) => {
                const city = getCity(place);
                return city && getLanding(service.area, place) ? (
                  <Link key={place} href={'/' + service.area + '/' + place}>
                    {city.name}
                  </Link>
                ) : null;
              })}
            </nav>
            <Link className="text-button" href="/cobertura">
              Ver todas las ciudades <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
