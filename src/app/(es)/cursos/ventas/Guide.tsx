'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Printer,
  RotateCcw,
} from 'lucide-react';
import { QUOTE_CATALOG, formatEUR, QUOTE_TAX_LABEL } from '@/lib/quotes/catalog';
import type { Waves } from '@/lib/ventas/grabaciones';
import { type CaseKey, caseIds, salesUrl, recap } from '@/lib/ventas/routing';
import { type Memory, readAll, memoryKey } from '@/lib/ventas/memoria';
import type { Sample } from '@/lib/ventas/muestras';
import Portfolio from './Portfolio';
import Tape from './Tape';
import Track from './Track';
import s from './guide.module.css';

type Props = {
  items: Sample[];
  starters: { title: string; sample: string }[];
  scope: string;
  clips: Waves;
  scenes: { id: CaseKey; title: string; lead: string; client: string }[];
};
const intros = ['Primera visita', 'Tiene agencia', 'Algo a medida', 'Hay prisa'];
const tips = [
  'Haz una pausa real. Deja que el cliente elija qué dato le ahorraría una llamada.',
  'Si todo va bien, despídete. No hay motivo para forzar un cambio de proveedor.',
  'Pide un ejemplo sin datos reales y localiza a la persona que ejecuta ese paso.',
  'Abre la demostración directamente en el resultado. Deja que el cliente toque la pantalla.',
];

function Deck({ starters, clips }: Pick<Props, 'starters' | 'clips'>) {
  const [track, setTrack] = useState(0);
  const change = (offset: number) => setTrack((i) => (i + offset + starters.length) % starters.length);
  const line = starters[track];
  const id = 'inicio-' + track;
  return (
    <div id="presentacion" data-tape="" className={s.deck}>
      <div className={s.panel}>
        <div className={s.bar}>
          <span>Presentar Latech</span>
          <span>
            0{track + 1} / 0{starters.length}
          </span>
        </div>
        <div className={s.cassette}>
          <button type="button" aria-label="Presentación anterior" onClick={() => change(-1)}>
            <ChevronLeft size={19} />
          </button>
          <div key={id}>
            <Tape index={track} />
          </div>
          <button type="button" aria-label="Siguiente presentación" onClick={() => change(1)}>
            <ChevronRight size={19} />
          </button>
        </div>
        <div className={s.control}>
          <Track id={id} key={id} clip={clips[id]} label="el ejemplo" />
        </div>
      </div>
      <div className={s.script}>
        <div className={s.topic}>
          {intros.map((name, i) => (
            <button type="button" key={i} aria-pressed={i === track} onClick={() => setTrack(i)}>
              {name}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <div key={track} className={s.quote}>
            <h3>{line.title}</h3>
            <blockquote>«{line.sample}»</blockquote>
            <p>{tips[track]}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Prices() {
  const [shop, setShop] = useState(false);
  const [months, setMonths] = useState(1);
  const { creation, maintenance, shop: extra } = QUOTE_CATALOG;
  const sum = maintenance.amount + (shop ? extra.amount : 0);
  return (
    <section id="precios" className={s.money}>
      <div>
        <p className={s.eyebrow}>Cuando preguntan cuánto cuesta</p>
        <h2>¿Qué pago al empezar y qué pago al mes?</h2>
        <p>
          Separa el trabajo inicial de lo que se repite. Pregunta por productos, idiomas y herramientas que
          ya usan. Confirma por escrito qué incluye la propuesta.
        </p>
        <p>
          Un TPV, un programa de gestión o una conexión a medida requieren revisar el alcance y el equipo.
          Se presupuestan por separado.
        </p>
        <a className={s.text} target="_blank" rel="noreferrer" href="/propuesta">
          Abrir el calculador de propuestas <ArrowUpRight size={16} />
        </a>
      </div>
      <div className={s.ticket}>
        <div className={s.select}>
          {['Web', 'Web con tienda'].map((l, i) => (
            <button type="button" onClick={() => setShop(!!i)} aria-pressed={!!i === shop} key={l}>
              {l}
            </button>
          ))}
        </div>
        <dl>
          <div>
            <dt>Creación · una vez</dt>
            <dd>{formatEUR(creation.amount)}</dd>
          </div>
          <div>
            <dt>Alojamiento y mantenimiento</dt>
            <dd>{formatEUR(maintenance.amount)}/mes</dd>
          </div>
          {shop && (
            <div>
              <dt>Tienda online</dt>
              <dd>+{formatEUR(extra.amount)}/mes</dd>
            </div>
          )}
          <div>
            <dt>Cuota mensual</dt>
            <dd>{formatEUR(sum)}</dd>
          </div>
        </dl>
        <div className={s.months}>
          <label htmlFor="estimate">Comparar durante</label>
          <select id="estimate" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
            {[1, 3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'mes' : 'meses'}
              </option>
            ))}
          </select>
        </div>
        <div className={s.total}>
          <span>
            Creación y {months} {months === 1 ? 'cuota' : 'cuotas'}
          </span>
          <output aria-live="polite">{formatEUR(creation.amount + sum * months)}</output>
        </div>
        <p>
          Estimación · {QUOTE_TAX_LABEL}. El periodo sirve para comparar costes. Sin permanencia mínima.
        </p>
      </div>
    </section>
  );
}

function Cases({ scope, scenes }: Pick<Props, 'scope' | 'scenes'>) {
  const [saved, setSaved] = useState<Memory[]>([]);
  const [locked, setLocked] = useState(false);
  const [remove, setRemove] = useState(false);
  useEffect(() => {
    function sync() {
      try {
        setSaved(readAll(scope));
      } catch {
        setLocked(true);
      }
    }
    const frame = requestAnimationFrame(sync);
    window.addEventListener('pageshow', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('storage', sync);
      cancelAnimationFrame(frame);
    };
  }, [scope]);
  function reset() {
    try {
      for (const id of caseIds) localStorage.removeItem(memoryKey(scope, id));
      setSaved(readAll(scope));
    } catch {
      setLocked(true);
    }
    setRemove(false);
  }
  return (
    <section className={s.cases} id="escenas">
      <div className={s.heading}>
        <h2>¿Con quién vas a hablar?</h2>
        <p>Cuatro negocios · Cinco decisiones por visita</p>
      </div>
      {scenes.map(({ id, title, client, lead }, i) => {
        const memory = saved[i];
        const report = memory && recap(memory.current, 5);
        const started = memory && memory.first.length > 0;
        const complete = started && memory.turn >= memory.queue.length;
        return (
          <article key={id} className={s.case}>
            <div>
              <b>0{i + 1}</b>
              <h3>
                {title}
                <span>{client}</span>
              </h3>
            </div>
            <div className={s.issue}>
              {lead}
              {started && (
                <small>
                  {complete
                    ? report.wrong.length
                      ? report.wrong.length + ' para repasar'
                      : 'Completado'
                    : 'Decisión ' + (memory.turn + 1) + ' de ' + memory.queue.length}
                  <span aria-hidden="true">
                    {Array.from({ length: 5 }, (_, k) => (
                      <i key={k} data-state={memory.current[k]?.score ?? -1} />
                    ))}
                  </span>
                </small>
              )}
            </div>
            <div className={s.links}>
              <Link prefetch={false} href={salesUrl('ensayo', id)}>
                {complete ? 'Repasar' : started ? 'Continuar' : 'Conversar'} <ArrowRight size={16} />
              </Link>
              <Link prefetch={false} href={salesUrl('prueba', id)}>
                Ver prueba <ArrowUpRight size={16} />
              </Link>
            </div>
          </article>
        );
      })}
      <div className={s.history}>
        <p>
          {locked
            ? 'El navegador ha bloqueado el guardado. Puedes practicar igualmente.'
            : 'Tus decisiones se guardan en este navegador para tu perfil. El taller no afecta a la nota.'}
        </p>
        {saved.some((m) => m.first.length > 0) &&
          (remove ? (
            <div>
              <span>¿Borrar los cuatro ensayos?</span>
              <button type="button" onClick={reset}>
                Sí, borrar
              </button>
              <button type="button" onClick={() => setRemove(false)}>
                Cancelar
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setRemove(true)}>
              <RotateCcw size={14} /> Borrar mis ensayos
            </button>
          ))}
      </div>
    </section>
  );
}
export default function Guide({ starters, scope, clips, scenes, items }: Props) {
  return (
    <article className={s.guide}>
      <header className={s.intro}>
        <div>
          <p className={s.eyebrow}>Taller de ventas · Latech</p>
          <h2>
            La primera visita<span>.</span>
          </h2>
        </div>
        <div>
          <p>
            Te conceden medio minuto en el mostrador. ¿Cómo explicarías lo que hacemos para que quieran ver
            más?
          </p>
          <div className={s.links}>
            <Link href={salesUrl('prospeccion')} prefetch={false}>
              Preparar la visita <ArrowRight size={16} />
            </Link>
            <a href="#escenas">
              Elegir negocio <ArrowDown size={16} />
            </a>
          </div>
        </div>
      </header>
      <Deck starters={starters} clips={clips} />
      <Cases scope={scope} scenes={scenes} />
      <section className={s.proof}>
        <p className={s.eyebrow}>Cómo defender el trabajo de Latech</p>
        <h2>«Mira lo que recibe tu equipo».</h2>
        <p>
          Abre un proyecto de un sector parecido. Dale el móvil y deja que encuentre lo que vino a buscar.
          Después, usa una demostración para enseñarle qué pasaría en su negocio.
        </p>
        <div>
          {[
            [
              'Diseño',
              'Que encuentre el producto, entienda la diferencia entre dos opciones y sepa qué hacer después.',
            ],
            [
              'SEO',
              'Parte de una búsqueda concreta. Enséñale la página que responde y cómo distinguirías una consulta útil de una visita.',
            ],
            [
              'Desarrollo a medida',
              'Repite un encargo real con datos inventados. Cambia una condición delante del cliente y comprueba quién la recibe.',
            ],
          ].map(([h, t]) => (
            <div key={h}>
              <h3>
                <Check size={17} />
                {h}
              </h3>
              <p>{t}</p>
            </div>
          ))}
        </div>
        <div className={s.links}>
          <a href="/proyectos" target="_blank" rel="noreferrer">
            Ver trabajos de Latech <ArrowUpRight size={16} />
          </a>
          <Link href={salesUrl('dudas')} prefetch={false}>
            Practicar objeciones <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <Portfolio items={items} />
      <Prices />
      <footer className={s.handout}>
        <Printer size={21} />
        <p>Para llevar a una reunión</p>
        <Link href="/cursos/ventas/manual" prefetch={false}>
          Abrir la guía para imprimir <ArrowRight size={17} />
        </Link>
      </footer>
    </article>
  );
}
