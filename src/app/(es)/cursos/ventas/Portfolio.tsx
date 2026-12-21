'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { Sample } from '@/lib/ventas/muestras';
import { matching, salesUrl } from '@/lib/ventas/routing';
import s from './portfolio.module.css';

const names = {
  web: 'web corporativa',
  shop: 'tienda online',
  tpv: 'TPV y cobros',
  ops: 'gestión a medida',
};
export default function Portfolio({ items }: { items: Sample[] }) {
  const [query, setQuery] = useState('');
  const [id, setId] = useState('05-maquinaria');
  const results = items.filter((o) => matching(query, o.name, o.sector, o.terms, names[o.service]));
  const chosen = results.find((o) => o.id === id) ?? results[0];
  const index = results.indexOf(chosen);
  const change = (by: number) => setId(results[(index + by + results.length) % results.length].id);
  return (
    <section id="proyectos" className={s.show}>
      <h2>Qué proyecto enseñar</h2>
      <p>
        Busca entre {items.length} trabajos de Latech y elige una tarea que puedas mostrar en menos de un
        minuto.
      </p>
      <div className={s.search}>
        <label>
          <Search size={18} />
          <input
            aria-label="Buscar por sector o proyecto"
            maxLength={70}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Taller, moda, coches…"
          />
        </label>
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Quitar filtro de proyectos">
            <X size={18} />
          </button>
        )}
      </div>
      {chosen ? (
        <>
          <div className={s.picker}>
            <select
              aria-label="Proyecto para la visita"
              value={chosen.id}
              onChange={(e) => setId(e.target.value)}
            >
              {results.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <div>
              <button
                type="button"
                aria-label="Proyecto anterior"
                disabled={results.length === 1}
                onClick={() => change(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              <span aria-live="polite">
                {index + 1} / {results.length}
              </span>
              <button
                type="button"
                aria-label="Proyecto siguiente"
                disabled={results.length === 1}
                onClick={() => change(1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
          <div className={s.example} key={chosen.id}>
            <div className={s.left}>
              <div className={s.image}>
                <Image
                  src={chosen.image}
                  alt={'Portada de ' + chosen.name}
                  fill
                  sizes="(max-width:740px) 91vw, 440px"
                />
              </div>
              <h3>{chosen.name}</h3>
              <p>{chosen.sector}</p>
              <a target="_blank" rel="noreferrer" href={chosen.href}>
                Abrir el caso real <ArrowUpRight size={17} />
              </a>
            </div>
            <div className={s.right}>
              <span>Para iniciar la conversación</span>
              <blockquote>«{chosen.question}»</blockquote>
              <h4>Enséñalo en directo</h4>
              <p>{chosen.task}</p>
              <h4>Ahora, en su negocio</h4>
              <p>{chosen.check}</p>
              <Link href={salesUrl('prueba', chosen.service)} prefetch={false}>
                Simular {names[chosen.service]} <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <small>
            Las preguntas son ejemplos de venta. Las simulaciones son ficticias y no acreditan integraciones
            en los proyectos publicados.
          </small>
        </>
      ) : (
        <p role="status">No hay coincidencias. Prueba «taller», «tienda» o «agricultura».</p>
      )}
    </section>
  );
}
