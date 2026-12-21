'use client';
import { useState, useRef } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  Shuffle,
  X,
} from 'lucide-react';
import type { fieldGuide } from '@/lib/ventas/escenarios';
import type { Waves } from '@/lib/ventas/grabaciones';
import { matching } from '@/lib/ventas/routing';
import Track from './Track';
import Rehearse from './Rehearse';
import s from './reference.module.css';

type Props = {
  faq: typeof fieldGuide.faq;
  objections: typeof fieldGuide.objections;
  initial: string;
  clips: Waves;
};
const labels: Record<string, string> = {
  precio: 'Precio',
  confianza: 'Confianza',
  tiempo: 'Falta de tiempo',
  necesidad: 'Redes sociales',
  garantias: 'Garantías SEO',
  proveedor: 'Otra agencia',
  competencia: 'Hacerlo con IA',
  estilo: 'Estilo',
  cobertura: 'Velocidad',
  control: 'Dominio',
  cierre: 'Seguimiento',
  decision: 'Socios',
  retorno: 'Rentabilidad',
  inventario: 'Stock',
  urgencia: 'Plazo',
  documentacion: 'Privacidad',
};
function resource(href: string) {
  if (href.startsWith('/blog/')) return 'Leer la guía de Latech';
  if (href.startsWith('/proyectos')) return 'Abrir el portfolio';
  if (href.startsWith('/documentos/')) return 'Consultar las condiciones (PDF)';
  if (href === '/propuesta') return 'Comparar costes';
  if (href.startsWith('/briefing')) return 'Ver el formulario de proyecto';
  if (href.startsWith('/tienda')) return 'Ver la ficha del servicio';
  if (href.startsWith('/contacto')) return 'Ver las opciones de visita';
  return 'Ver Latech';
}
function More({ href }: { href: string }) {
  return (
    <a target="_blank" rel="noreferrer" className={s.more} href={href}>
      {resource(href)} <ArrowUpRight size={16} />
    </a>
  );
}
function Dialogue({
  row,
  i,
  clips,
  onNext,
}: {
  row: Props['objections'][number];
  i: number;
  clips: Waves;
  onNext?: () => void;
}) {
  const id = 'freno-' + i + '-';
  const [shown, setShown] = useState(false);
  const play = (code: string, label: string) => (
    <Track key={id + code} id={id + code} clip={clips[id + code]} label={label} />
  );
  return (
    <article className={s.card}>
      <div className={s.paper}>
        <h3>
          {String(i + 1).padStart(2, '0')} &nbsp; / &nbsp;{labels[row.tag] ?? row.tag}
        </h3>
        <blockquote>«{row.client}»</blockquote>
        {play('q', 'al cliente')}
      </div>
      {!shown ? (
        <div className={s.prompt}>
          <p>¿Qué le preguntarías antes de defender tu propuesta?</p>
          <Rehearse compact seconds={15} onDone={() => setShown(true)} />
          <button className={s.action} type="button" onClick={() => setShown(true)}>
            Comparar mi respuesta <ArrowDown size={16} />
          </button>
        </div>
      ) : (
        <div className={s.comparison}>
          <div>
            <h4>Primero, aclara la duda</h4>
            <p>«{row.ask}»</p>
            {play('p', 'la pregunta')}
          </div>
          <div>
            <h4>Una posible respuesta</h4>
            <p>«{row.sample}»</p>
            {play('m', 'el ejemplo')}
          </div>
          <div className={s.check}>
            <h4>Qué puedes enseñar</h4>
            <p>{row.evidence}</p>
            <More href={row.href} />
          </div>
          <p className={s.limit}>{row.stop}</p>
          <div className={s.actions}>
            {onNext && (
              <button type="button" className={s.action} onClick={onNext}>
                Siguiente objeción <ArrowRight size={17} />
              </button>
            )}
            <button type="button" className={s.repeat} onClick={() => setShown(false)}>
              <RotateCcw size={15} /> Practicar otra vez
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function Answers({ rows, clips }: { rows: { row: Props['faq'][number]; i: number }[]; clips: Waves }) {
  const [active, setActive] = useState(-1);
  return (
    <section id="frecuentes" className={s.faq}>
      <header>
        <BookOpen size={24} />
        <h2>Preguntas frecuentes</h2>
        <span>{rows.length}</span>
      </header>
      <p>
        Usa la frase como punto de partida. Comprueba los detalles de la propuesta antes de comprometerte.
      </p>
      {rows.map(({ row, i }) => {
        const id = 'duda-' + i + '-';
        return (
          <article key={i}>
            <h3>
              <button
                type="button"
                aria-controls={id + 'body'}
                aria-expanded={active === i}
                onClick={() => setActive(active === i ? -1 : i)}
              >
                <span>{String(i + 1).padStart(2, '0')}</span>
                {row.q}
                {active === i ? <ChevronUp size={19} /> : <ChevronDown size={19} />}
              </button>
            </h3>
            <div id={id + 'body'} hidden={active !== i}>
              {active === i && (
                <div className={s.answer}>
                  <div>
                    <Track id={id + 'q'} clip={clips[id + 'q']} label="la pregunta" short />
                    <blockquote>«{row.a}»</blockquote>
                    <Track id={id + 'm'} clip={clips[id + 'm']} label="la respuesta" />
                  </div>
                  <div>
                    <h4>Antes de confirmarlo</h4>
                    <p>{row.proof}</p>
                    <More href={row.href} />
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default function Reference({ faq, objections, initial, clips }: Props) {
  const [text, setText] = useState(initial);
  const [selected, setSelected] = useState(-1);
  const [mode, setMode] = useState<'all' | 'clients' | 'answers'>('all');
  const card = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const a = objections
    .map((row, i) => ({ row, i }))
    .filter(({ row: r }) =>
      matching(text, r.tag, labels[r.tag] ?? '', r.client, r.ask, r.sample, r.terms, r.evidence, r.stop),
    );
  const b = faq
    .map((row, i) => ({ row, i }))
    .filter(({ row: r }) => matching(text, r.q, r.a, r.proof, r.terms));
  const current = a.find((item) => item.i === selected) ?? a[0];
  const position = a.indexOf(current);
  const showClients = mode !== 'answers' && a.length > 0;
  const showAnswers = mode !== 'clients' && b.length > 0;
  function choose(i: number) {
    setSelected(i);
    const target = card.current;
    if (!target) return;
    target.focus({ preventScroll: true });
    if (target.getBoundingClientRect().top < 0 || target.getBoundingClientRect().top > innerHeight * 0.28)
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function search(term: string) {
    setText(term);
    setSelected(-1);
    setMode('all');
  }
  return (
    <div className={s.reference}>
      <header className={s.head}>
        <div>
          <h2>Dudas y objeciones</h2>
          <p>Busca lo que te acaba de decir el cliente.</p>
        </div>
        <div>
          <div className={s.input}>
            <Search size={20} />
            <input
              aria-label="Buscar dudas y objeciones"
              ref={field}
              value={text}
              maxLength={72}
              placeholder="Dominio, cuotas, TPV…"
              onChange={(e) => search(e.target.value)}
            />
            {text && (
              <button
                type="button"
                aria-label="Borrar búsqueda"
                onClick={() => {
                  search('');
                  field.current?.focus();
                }}
              >
                <X size={19} />
              </button>
            )}
          </div>
          <div className={s.suggestions}>
            {['mitad', 'dominio', 'permanencia', 'tienda', 'TPV', 'SEO'].map((t) => (
              <button type="button" onClick={() => search(t)} key={t}>
                {t}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className={s.filters}>
        <div role="group" aria-label="Filtrar resultados">
          {(
            [
              ['all', 'Todo', a.length + b.length],
              ['clients', 'Objeciones', a.length],
              ['answers', 'Preguntas', b.length],
            ] as const
          ).map(([m, name, count]) => (
            <button type="button" key={m} onClick={() => setMode(m)} aria-pressed={mode === m}>
              {name}
              <span>{count}</span>
            </button>
          ))}
        </div>
        {showClients && showAnswers && (
          <a href="#frecuentes">
            Ir a las preguntas <ArrowDown size={15} />
          </a>
        )}
        <span role="status" className="sr-only">
          {a.length} objeciones y {b.length} preguntas
        </span>
      </div>
      {!showClients && !showAnswers && (
        <div className={s.empty}>
          <h3>No hay coincidencias en esta selección.</h3>
          <p>Prueba con una palabra, como «correo» o «precio».</p>
          <button
            className={s.action}
            type="button"
            onClick={() => {
              search('');
              field.current?.focus();
            }}
          >
            Ver todo <RotateCcw size={15} />
          </button>
        </div>
      )}
      {showClients && (
        <section aria-label="Practicar objeciones" className={s.training}>
          <div className={s.choose}>
            <div className={s.wheel}>
              <h3>Elige una objeción</h3>
              {a.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    choose(a[(position + 1 + Math.floor(Math.random() * (a.length - 1))) % a.length].i)
                  }
                >
                  <Shuffle size={16} /> Al azar
                </button>
              )}
            </div>
            <div className={s.indices}>
              {a.map(({ i, row }) => (
                <button key={i} type="button" aria-pressed={i === current.i} onClick={() => choose(i)}>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {labels[row.tag]}
                </button>
              ))}
            </div>
            <select
              aria-label="Elegir objeción"
              className={s.dropdown}
              value={current.i}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {a.map(({ i, row }) => (
                <option key={i} value={i}>
                  {String(i + 1).padStart(2, '0')} · {labels[row.tag]}
                </option>
              ))}
            </select>
          </div>
          <div
            ref={card}
            tabIndex={-1}
            className={s.board}
            role="group"
            aria-label={labels[current.row.tag]}
          >
            <Dialogue
              row={current.row}
              key={current.i}
              i={current.i}
              clips={clips}
              onNext={a.length > 1 ? () => choose(a[(position + 1) % a.length].i) : undefined}
            />
          </div>
        </section>
      )}
      {showAnswers && <Answers rows={b} clips={clips} />}
      {text !== '' && (
        <button
          type="button"
          onClick={() => {
            search('');
            field.current?.focus();
          }}
          className={s.repeat}
        >
          <RotateCcw size={15} /> Quitar filtros
        </button>
      )}
    </div>
  );
}
