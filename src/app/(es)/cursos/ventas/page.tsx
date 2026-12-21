import { createHmac } from 'node:crypto';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getCommercialId } from '@/lib/curso-auth';
import {
  channels,
  caseFrom,
  cases,
  caseIds,
  selectedChannel,
  salesUrl,
  fieldGuide,
} from '@/lib/ventas/escenarios';
import { samples } from '@/lib/ventas/muestras';
import { wavesFor } from '@/lib/ventas/grabaciones';
import Prospeccion from './prospeccion/Prospeccion';
import Practice from './Practice';
import Reference from './Reference';
import Simulador from './pruebas/Simulador';
import Guide from './Guide';
import s from './sales.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Ventas en la calle · Escuela Latech',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};
const tabs = {
  guia: 'Guía de venta',
  prospeccion: 'Prospección',
  ensayo: 'Conversaciones',
  prueba: 'Demostraciones',
  dudas: 'Dudas y objeciones',
};

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ via?: string; caso?: string; buscar?: string }>;
}) {
  const commercial = await getCommercialId();
  if (!commercial) redirect('/cursos');
  const { via, caso, buscar } = await searchParams;
  const mode = selectedChannel(via),
    choice = caseFrom(caso);
  // Practice data never includes the commercial name, phone, marks, audio or typed text.
  const scope = createHmac('sha256', (process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET)!)
    .update('practice-sales-1/' + commercial)
    .digest('hex')
    .slice(0, 20);
  const hasCase = mode === 'ensayo' || mode === 'prueba';
  return (
    <section className={s.shell} data-section={mode}>
      <header className={s.nav}>
        <div>
          <Link prefetch={false} href="/cursos">
            <ArrowLeft size={16} /> Mi formación
          </Link>
          <span>Práctica libre · Sin nota</span>
        </div>
        <h1 className="sr-only">Ventas en la calle · {tabs[mode]}</h1>
        <nav aria-label="Taller de ventas">
          {channels.map((key) => (
            <Link
              prefetch={false}
              key={key}
              href={salesUrl(key, key === 'ensayo' || key === 'prueba' ? choice : undefined)}
              aria-current={key === mode ? 'page' : undefined}
            >
              {tabs[key]}
            </Link>
          ))}
        </nav>
      </header>
      {hasCase && (
        <nav aria-label="Elige el tipo de encargo" className={s.picker}>
          {caseIds.map((id, i) => (
            <Link
              key={id}
              prefetch={false}
              href={salesUrl(mode, id)}
              aria-current={choice === id ? 'page' : undefined}
            >
              <b>0{i + 1}</b>
              {cases[id].title}
            </Link>
          ))}
        </nav>
      )}
      <div className={s.content}>
        {mode === 'guia' && (
          <Guide
            items={samples()}
            scope={scope}
            starters={fieldGuide.openers}
            scenes={caseIds.map((id) => ({
              id,
              title: cases[id].title,
              lead: cases[id].lead,
              client: cases[id].client,
            }))}
            clips={wavesFor('inicio')}
          />
        )}
        {mode === 'prospeccion' && <Prospeccion />}
        {mode === 'ensayo' && (
          <Practice key={choice} data={cases[choice]} clips={wavesFor(choice)} scope={scope} />
        )}
        {mode === 'prueba' && <Simulador key={choice} caso={choice} />}
        {mode === 'dudas' && (
          <Reference
            faq={fieldGuide.faq}
            objections={fieldGuide.objections}
            clips={wavesFor('freno', 'duda')}
            initial={typeof buscar === 'string' ? buscar.slice(0, 72) : ''}
          />
        )}
      </div>
      <footer className={s.credits}>
        <span>Ejercicios con empresas y situaciones ficticias.</span>
        <details>
          <summary>Créditos de voz</summary>
          <p>
            Diálogos originales de formación. Voces sintéticas locales con Piper. Formador con{' '}
            <a
              href="https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/davefx/medium/MODEL_CARD"
              target="_blank"
              rel="noreferrer"
            >
              DaveFX
            </a>
            . Para los personajes se han sintetizado, editado y mezclado nuevas frases con{' '}
            <a
              href="https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/sharvard/medium/MODEL_CARD"
              target="_blank"
              rel="noreferrer"
            >
              Sharvard
            </a>
            , a partir de{' '}
            <a href="https://doi.org/10.7488/ds/75" target="_blank" rel="noreferrer">
              Sharvard_IJA
            </a>{' '}
            de Vincent Aubanel, Maria Luisa Garcia Lecumberri y Martin Cooke, LISTA Consortium, 2014,{' '}
            <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
              CC BY 3.0
            </a>
            . No se graba al alumno.
          </p>
        </details>
      </footer>
    </section>
  );
}
