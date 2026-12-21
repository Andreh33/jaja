'use client';
import { useState, useRef, useEffect } from 'react';
import { ArrowRight, ArrowUpRight, CornerDownRight, Info, MapPin, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import type { Scene } from '@/lib/ventas/escenarios';
import type { Waves } from '@/lib/ventas/grabaciones';
import { caseFrom, caseIds, orderedChoices, recap, salesUrl } from '@/lib/ventas/routing';
import {
  emptyMemory,
  parseMemory,
  memoryKey,
  choose,
  proceed,
  retry,
  type Memory,
} from '@/lib/ventas/memoria';
import Track from './Track';
import Visit from './Visit';
import Sketch from './Sketch';
import Rehearse from './Rehearse';
import s from './practice.module.css';

type Props = { data: Scene; scope: string; clips: Waves };
const grades = ['Hay que rectificar', 'Falta concretar', 'Buen paso'];
const stage = ['Abrir', 'Investigar', 'Demostrar', 'Comprobar', 'Acordar'];
const projectNames: Record<string, string> = {
  'toldos-noa': 'Toldos Noa',
  'jdc-gallery': 'JDC Gallery',
  'gonzalez-del-viejo': 'González del Viejo',
  panelex: 'Panelex',
};
const speaker = {
  web: 'La dueña',
  tpv: 'La encargada',
  ops: 'El operario',
  shop: 'La responsable del obrador',
};
const names = { web: 'la instaladora', tpv: 'la tienda', ops: 'el taller', shop: 'el obrador' };
const handoffs = {
  web: 'Con una lista de pueblos y dos encargos de ejemplo, comprobaríamos qué avisos puede atender Rosa sin devolver la llamada.',
  tpv: 'Comprobaríamos la última unidad en los dos canales y contrastaríamos un cobro de resultado incierto con quien tiene acceso al banco.',
  shop: 'Repetiríamos una venta, una recogida y un intento de pago fallido con las mismas existencias.',
  ops: 'Pediríamos a dos personas que trabajen con la misma orden y cambien una medida cuando ya se ha empezado a cortar.',
};
const colors = ['#ffa892', '#f9bd74', '#79ebc4'];
function scoreLabel(score: number) {
  return <span style={{ color: colors[score] }}>{grades[score]}</span>;
}

function Report({
  memory,
  data,
  onChange,
}: {
  memory: Memory;
  data: Scene;
  onChange: (m: Memory) => void;
}) {
  const total = data.turns.length;
  const first = recap(memory.first, total),
    last = recap(memory.current, total);
  const key = caseFrom(data.id);
  const next = caseIds[(caseIds.indexOf(key) + 1) % caseIds.length];
  const [again, setAgain] = useState(false);
  const changed = memory.first.some(({ step, score }) => memory.current[step]?.score !== score);
  return (
    <section className={s.feedback}>
      <p className={s.kicker}>Fin de la conversación · {data.title}</p>
      <h2>
        {last.critical
          ? 'Antes de volver al cliente'
          : last.wrong.length
            ? 'Quedan detalles por concretar'
            : 'Ya puedes enseñar la prueba'}
      </h2>
      <p>
        {last.critical
          ? 'Revisa lo que has prometido. Formula una alternativa que puedas comprobar con el cliente.'
          : data.next}
      </p>
      <div className={s.metrics}>
        <div>
          <b>
            {total - first.wrong.length} / {total}
          </b>
          <span>Resueltas a la primera</span>
        </div>
        <div>
          <b>
            {total - last.wrong.length} / {total}
          </b>
          <span>Resueltas ahora</span>
        </div>
        <div>
          <b>{last.critical}</b>
          <span>Por rectificar</span>
        </div>
      </div>
      <div className={s.list}>
        {data.turns.map((t, i) => {
          const choice = t.options.find((o) => o.score === memory.current[i].score)!;
          const original = t.options.find((o) => o.score === memory.first[i].score)!;
          return (
            <details key={i}>
              <summary>
                <b>
                  0{i + 1} · {stage[i]}
                </b>
                {scoreLabel(choice.score)}
              </summary>
              <p>«{t.line}»</p>
              {choice !== original && (
                <p>
                  <b>Primera respuesta</b> {original.said}
                </p>
              )}
              <p>
                <b>Tu respuesta</b> {choice.said}
              </p>
              <p>{choice.why}</p>
              {choice.score !== 2 && (
                <p>
                  <b>Prueba así</b> «{t.options[0].said}»
                </p>
              )}
            </details>
          );
        })}
      </div>
      <p className={s.memo}>
        {changed ? 'Se conserva tu primera respuesta junto a la última. ' : ''}Este balance es de práctica.
        No cuenta en el examen.
      </p>
      <div className={s.actions}>
        {last.wrong.length > 0 ? (
          <button className={s.primary} type="button" onClick={() => onChange(retry(memory, Date.now()))}>
            Repetir solo las pendientes ({last.wrong.length}) <RotateCcw size={17} />
          </button>
        ) : (
          <Link href={salesUrl('prueba', key)} className={s.primary} prefetch={false}>
            Hacer la demostración <ArrowRight size={17} />
          </Link>
        )}
        <Link href={salesUrl('ensayo', next)} prefetch={false}>
          Visitar {names[next]} <ArrowRight size={16} />
        </Link>
        {again ? (
          <>
            <button type="button" onClick={() => onChange(emptyMemory(total, memory.round + 1))}>
              Borrar este intento y reiniciar
            </button>
            <button type="button" onClick={() => setAgain(false)}>
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setAgain(true)}>
            Empezar de cero
          </button>
        )}
      </div>
    </section>
  );
}

export default function Practice({ data, scope, clips }: Props) {
  const n = data.turns.length;
  const key = caseFrom(data.id),
    storeKey = memoryKey(scope, key);
  const [voice, setVoice] = useState<{ step: number; role: 'cliente' | 'latech' | 'reaccion' }>({
    step: 0,
    role: 'cliente',
  });
  const [listen, setListen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [locked, setLocked] = useState(false);
  const [m, setM] = useState(() => emptyMemory(n));
  const [reveal, setReveal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const shouldFocus = useRef(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setM(parseMemory(window.localStorage.getItem(storeKey), n));
      } catch {
        setLocked(true);
      }
      setLoaded(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [storeKey, n]);
  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    const target = panel.current;
    if (!target) return;
    target.focus({ preventScroll: true });
    const rect = target.getBoundingClientRect();
    if (rect.top < 0 || rect.top > innerHeight * 0.26 || rect.bottom > innerHeight + 40)
      target.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [m]);
  function change(next: Memory) {
    document.querySelectorAll<HTMLAudioElement>('#main-content audio').forEach((el) => {
      if (!el.paused) el.pause();
    });
    if (next === m) return;
    try {
      window.localStorage.setItem(storeKey, JSON.stringify(next));
      setLocked(false);
    } catch {
      setLocked(true);
    }
    shouldFocus.current = true;
    setM(next);
    setReveal(false);
    setConfirm(false);
  }
  const done = m.turn >= m.queue.length;
  const step = m.queue[m.turn] ?? 0;
  const t = data.turns[step];
  const clipId = key + '-' + step + '-';
  const current = m.reviewed ? t.options.find((o) => o.score === m.current[step]?.score) : null;
  const replay = m.replay;
  const finishLabel = m.turn + 1 === m.queue.length ? 'Ver el balance' : 'Siguiente decisión';
  const play = (tag: string, label: string, short = false) => (
    <Track key={clipId + tag} id={clipId + tag} clip={clips[clipId + tag]} label={label} short={short} />
  );
  return (
    <article className={s.scene}>
      <div className={s.location}>
        <div>
          <p className={s.kicker}>
            <MapPin size={14} />
            {data.place} · {data.client}
          </p>
          <h2>{data.lead}</h2>
        </div>
        <p>{data.context}</p>
      </div>
      <div className={s.mode} role="group" aria-label="Modo de conversación">
        <button type="button" aria-pressed={!listen} onClick={() => setListen(false)}>
          Practicar
        </button>
        <button
          type="button"
          aria-pressed={listen}
          onClick={() => {
            if (!listen) {
              setVoice({ step: 0, role: 'cliente' });
              setListen(true);
            }
          }}
        >
          Escuchar visita completa
        </button>
      </div>
      <div className={s.workspace}>
        <div
          ref={panel}
          tabIndex={-1}
          role="group"
          aria-label={
            done
              ? 'Balance de la conversación'
              : current
                ? 'Reacción del cliente'
                : 'Decisión ' + (step + 1) + ' de ' + n
          }
          className={s.board}
          aria-busy={!loaded}
        >
          {listen ? (
            <Visit data={data} clips={clips} onLine={setVoice} />
          ) : !loaded ? (
            <div role="status">Abriendo la visita…</div>
          ) : done ? (
            <Report memory={m} data={data} onChange={change} />
          ) : (
            <div key={clipId} className={s.turn}>
              <div className={s.stage}>
                <span>
                  {replay ? 'Repaso' : 'Visita'} · {m.turn + 1} de {m.queue.length}
                </span>
                <span>{stage[step]}</span>
                <div aria-hidden="true">
                  {m.queue.map((q, i) => (
                    <i key={q} data-past={i < m.turn} data-active={m.turn === i} />
                  ))}
                </div>
              </div>
              <section className={s.customer}>
                <h3>{speaker[key]}</h3>
                <blockquote>«{t.line}»</blockquote>
                {play('q', 'al cliente')}
              </section>
              {!current ? (
                <div className={s.question}>
                  <h3>¿Cómo le contestarías?</h3>
                  <p>{t.objective}</p>
                  {!reveal && (
                    <>
                      <Rehearse onDone={() => setReveal(true)} />
                      <button type="button" className={s.primary} onClick={() => setReveal(true)}>
                        Ver las tres respuestas <ArrowRight size={17} />
                      </button>
                    </>
                  )}
                  {reveal && (
                    <div className={s.options}>
                      {orderedChoices(t, step, m.round).map((o, i) => (
                        <button
                          type="button"
                          key={o.score}
                          onClick={() => change(choose(m, o.score, Date.now()))}
                        >
                          <b>{String.fromCharCode(65 + i)}</b>
                          <span>{o.label}</span>
                          <ArrowRight size={17} />
                        </button>
                      ))}
                      <small>Elige una idea para escuchar la reacción. Podrás repasar al terminar.</small>
                    </div>
                  )}
                </div>
              ) : (
                <div className={s.response} aria-live="polite">
                  <div>
                    <h3>Tu intervención</h3>
                    <p>«{current.said}»</p>
                  </div>
                  <div className={s.reaction}>
                    <h3>
                      <CornerDownRight size={16} /> {speaker[key]}
                    </h3>
                    <blockquote>«{current.answer}»</blockquote>
                    {play(String(current.score), 'la reacción')}
                  </div>
                  <div className={s.coach}>
                    <h3>{scoreLabel(current.score)}</h3>
                    <p>{current.why}</p>
                    {current.score !== 2 && (
                      <>
                        <h4>Otra forma de decirlo</h4>
                        <p>«{t.options[0].said}»</p>
                      </>
                    )}
                    {play('m', current.score === 2 ? 'cómo decirlo' : 'otra respuesta')}
                  </div>
                  <button
                    type="button"
                    className={s.primary}
                    onClick={() => change(proceed(m, Date.now()))}
                  >
                    {finishLabel} <ArrowRight size={17} />
                  </button>
                </div>
              )}
            </div>
          )}
          {locked && (
            <p className={s.memo}>
              Este navegador impide guardar el repaso. Puedes terminar sin salir de la página.
            </p>
          )}
        </div>
        <aside className={s.notes}>
          {listen && (
            <div className={s.cue}>
              <Sketch id={key} step={voice.step} role={voice.role} />
            </div>
          )}
          <div className={s.sheet}>
            <p>En el mostrador</p>
            <h3>{data.summary}</h3>
            <p>
              {done
                ? handoffs[key]
                : 'Si te pide verlo, abre una prueba con datos de ejemplo. Tu conversación se queda en este paso.'}
            </p>
            <Link prefetch={false} href={salesUrl('prueba', key)}>
              Abrir la demostración <ArrowRight size={16} />
            </Link>
          </div>
          <h3>Un trabajo para enseñar</h3>
          <a className={s.example} href={'/proyectos/' + data.project} target="_blank" rel="noreferrer">
            {projectNames[data.project]} <ArrowUpRight size={16} />
          </a>
          <p>{data.proof}. El proyecto sirve de referencia visual. El caso de la visita es ficticio.</p>
          <details>
            <summary>
              <Info size={15} /> Cómo se practica
            </summary>
            <p>
              Cada elección cambia la reacción que oyes. Las cinco escenas se pueden ensayar por separado.
              Tras cada reacción, retomamos un momento de la visita con una nueva pista.
            </p>
            <p>Se guardan tus elecciones en este navegador. No se guarda voz ni se modifica tu examen.</p>
          </details>
          {!listen &&
            !done &&
            m.first.length > 0 &&
            (confirm ? (
              <div className={s.reset}>
                <p>Se perderá este ensayo de {data.title.toLowerCase()}.</p>
                <button type="button" onClick={() => change(emptyMemory(n, m.round + 1))}>
                  Borrar y empezar
                </button>
                <button type="button" onClick={() => setConfirm(false)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirm(true)}>
                Reiniciar este ensayo
              </button>
            ))}
        </aside>
      </div>
    </article>
  );
}
