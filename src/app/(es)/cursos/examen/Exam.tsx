'use client';
import { useRouter } from 'next/navigation';
import AttemptClock from './AttemptClock';
import { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  Save,
  Send,
  ChevronDown,
  Flag,
  AlertTriangle,
  ListChecks,
  Circle,
  MessageSquare,
  RefreshCw,
  CornerDownRight,
} from 'lucide-react';
import type { ExamQuestion } from '@/lib/curso-exam';
import type { Scene } from '@/lib/curso-practical';
import type { ExamDraft } from '@/lib/curso-tables';
import css from '../classroom.module.css';
import styles from './exam.module.css';
import lesson from '../lesson.module.css';

type Props = {
  contact: { name: string; business: string; project: string };
  questions: ExamQuestion[];
  scenes: Scene[];
  ticket: string;
  initial: ExamDraft;
  expires: number;
  revision: number;
  originalRubric: boolean;
};

export default function Exam({
  contact, questions, scenes, ticket, initial, expires, revision, originalRubric,
}: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(!!revision);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);
  const [conflict, setConflict] = useState(false);
  const expire = useCallback(() => setExpired(true), []);
  const [started, setStarted] = useState(!!revision);
  const seq = useRef(0);
  const rev = useRef(revision);
  const queue = useRef(Promise.resolve(true));
  const content = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const tablet = window.matchMedia('(max-width:860px)');
    const update = () => {
      if (panel.current) panel.current.open = !tablet.matches;
    };
    update();
    tablet.addEventListener('change', update);
    return () => tablet.removeEventListener('change', update);
  }, []);
  const prompt = questions[draft.step];
  const scene = scenes[draft.step - questions.length];
  const practical = !!scene;
  const item = prompt || scene;
  const total = questions.length + scenes.length;
  const done = Object.keys(draft.answers).length + Object.keys(draft.decisions).length;
  const selected = item ? (practical ? draft.decisions : draft.answers)[item.id] : undefined;
  const firstEmpty = [...questions, ...scenes].findIndex(
    (q, i) => (i < questions.length ? draft.answers : draft.decisions)[q.id] === undefined,
  );

  const flags = draft.flagged ?? [];
  const flagged = flags.includes(draft.step);
  const frozen = busy || expired || conflict;
  const entries = [...questions, ...scenes];
  const empty = entries
    .map((q, i) => ((i < questions.length ? draft.answers : draft.decisions)[q.id] === undefined ? i : -1))
    .filter((i) => i >= 0);
  const caption = (k: number) =>
    k < questions.length ? 'Pregunta ' + (k + 1) : 'Decisión ' + (k - questions.length + 1);

  function save(next: ExamDraft) {
    if (frozen) return;
    setDraft(next);
    setSaved(false);
    setStarted(true);
    setError('');
    const requestId = ++seq.current;
    queue.current = queue.current.then(async () => {
      try {
        const response = await fetch('/api/cursos/borrador', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ ticket, revision: rev.current, data: next }),
        });
        const result = await response.json();
        if (response.status === 410) setExpired(true);
        if (response.status === 409) setConflict(true);
        if (!response.ok) throw Error(result.error || 'No se pudo guardar.');
        rev.current = result.revision;
        if (requestId === seq.current) setSaved(true);
        return true;
      } catch (e) {
        if (requestId === seq.current)
          setError(
            e instanceof Error ? e.message : 'No se pudo guardar. Conservamos las respuestas en esta página.',
          );
        return false;
      }
    });
  }
  function choose(index: number) {
    const key = practical ? 'decisions' : 'answers';
    save({ ...draft, [key]: { ...draft[key], [item.id]: index } });
  }
  function jump(step: number) {
    if (step < 0 || step > total || frozen) return;
    if (panel.current && window.matchMedia('(max-width:860px)').matches) panel.current.open = false;
    save({ ...draft, step });
    requestAnimationFrame(() => {
      if (content.current && content.current.getBoundingClientRect().top < 0)
        content.current.scrollIntoView({ block: 'start' });
      content.current?.focus({ preventScroll: true });
    });
  }
  async function leave() {
    setBusy(true);
    if (conflict || expired || (await queue.current)) {
      router.push('/cursos');
      router.refresh();
    } else setBusy(false);
  }
  async function submit() {
    if (firstEmpty !== -1 || frozen) return;
    setBusy(true);
    if (!(await queue.current)) {
      setBusy(false);
      return;
    }
    setError('');
    try {
      const payload = {
        ticket,
        revision: rev.current,
        decisions: draft.decisions,
        answers: Object.entries(draft.answers).map(([questionId, chosenIndex]) => ({
          questionId,
          chosenIndex,
        })),
      };
      const response = await fetch('/api/cursos/examen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (response.status === 409) setConflict(true);
      if (!response.ok) throw Error(result.error || 'No se pudo entregar el examen.');
      // A new document prevents an old server payload from resurfacing on retry.
      window.location.replace('/cursos/historial/' + result.attemptId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo entregar el examen. Conservamos tus respuestas.');
      setBusy(false);
    }
  }

  function toggleFlag() {
    const next = flagged
      ? flags.filter((n) => n !== draft.step)
      : [...flags, draft.step].sort((a, b) => a - b);
    save({ ...draft, flagged: next });
  }
  return (
    <div className={styles.exam}>
      <div className={css.bar}>
        <button type="button" className={css.textLink} onClick={leave} disabled={busy}>
          <ArrowLeft size={16} /> Volver al curso
        </button>
        <span className={styles.state} role="status">
          {saved ? <CheckCircle size={15} /> : <Save size={15} />}
          {saved ? 'Guardado' : error ? 'Pendiente' : started ? 'Guardando…' : 'Guardado automático'}
        </span>
      </div>
      <div className={styles.banner}>
        <div>
          <h1>Examen final</h1>
          <small>24 preguntas y 5 decisiones con un cliente ficticio</small>
        </div>
        <AttemptClock expires={expires} expire={expire} />
      </div>
      <div className={styles.track}>
        <progress value={done} max={total} aria-label="Respuestas en este intento" />
        <span>
          {done}/{total}
        </span>
      </div>
      {(expired || conflict || error) && (
        <div role="alert" className={styles.error}>
          <p className={css.warning}>
            <AlertTriangle size={18} />
            {expired
              ? 'Se han cumplido las dos horas. El intento ha caducado sin modificar tus notas.'
              : conflict
                ? 'Hay otra versión guardada o la entrega ya se completó. Vuelve al curso para recuperar el último registro.'
                : error}
          </p>
          {!expired && !conflict && (
            <button type="button" className={css.textLink} disabled={busy} onClick={() => save(draft)}>
              Reintentar guardado
            </button>
          )}
          <button
            type="button"
            className={css.textLink}
            onClick={() => {
              router.push('/cursos');
              router.refresh();
            }}
          >
            Volver al curso
          </button>
          {expired && (
            <button type="button" className={css.textLink} onClick={() => window.location.reload()}>
              <RefreshCw size={15} /> Abrir otro examen
            </button>
          )}
        </div>
      )}
      <div ref={content} tabIndex={-1} className={styles.body}>
        <aside className={styles.map}>
          <details ref={panel} open>
            <summary>
              Mapa y criterios del examen <ChevronDown size={16} />
            </summary>
            <div className={styles.parts}>
              {[questions, scenes].map((rows, j) => (
                <div key={j}>
                  <h2>
                    {j === 0 ? 'Test' : 'Caso práctico'}
                    <span>
                      {Object.keys(j === 0 ? draft.answers : draft.decisions).length}/{rows.length}
                    </span>
                  </h2>
                  <div>
                    {rows.map((entry, i) => {
                      const at = i + (j === 0 ? 0 : questions.length);
                      const isDone = (j === 0 ? draft.answers : draft.decisions)[entry.id] !== undefined;
                      const marked = flags.includes(at);
                      return (
                        <button
                          type="button"
                          key={entry.id}
                          disabled={frozen}
                          onClick={() => jump(at)}
                          aria-current={draft.step === at ? 'step' : undefined}
                          aria-label={
                            caption(at) + (isDone ? ', respondida' : '') + (marked ? ', marcada' : '')
                          }
                          data-answered={isDone}
                          data-marked={marked}
                        >
                          {i + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {flags.length > 0 && (
                <button
                  className={styles.listFlags}
                  type="button"
                  onClick={() => jump(flags[0])}
                  disabled={frozen}
                >
                  <Flag size={14} fill="currentColor" />
                  {flags.length} {flags.length === 1 ? 'marca' : 'marcas'} para revisar
                </button>
              )}
              <button type="button" className={css.textLink} onClick={() => jump(total)} disabled={frozen}>
                <ListChecks size={16} /> Revisar entrega <ArrowRight size={15} />
              </button>
            </div>
            <p>
              Necesitas <strong>17/24</strong> en el test y <strong>8/10</strong> en el caso, sin errores críticos.{' '}
              {originalRubric
                ? 'Este intento conserva sus criterios iniciales. Evita prometer resultados, entregas o conexiones pendientes de validar.'
                : 'Exponer datos privados, inventar aprobaciones o prometer entregas, conexiones o resultados sin verificar impide aprobar el caso.'}
            </p>
          </details>
        </aside>
        {item ? (
          <div className={styles.card}>
            <div className={styles.heading}>
              <div>
                <p className={css.indexLine}>
                  {caption(draft.step)} de {practical ? scenes.length : questions.length}
                </p>
                <span>{practical ? scene.title : prompt.moduleTitle}</span>
              </div>
              <button
                type="button"
                onClick={toggleFlag}
                aria-pressed={flagged}
                className={styles.bookmark}
                disabled={frozen}
              >
                <Flag size={15} fill={flagged ? 'currentColor' : 'none'} />
                {flagged ? 'Quitar marca' : 'Marcar para repasar'}
              </button>
            </div>
            {practical && (
              <div className={styles.message} key={'message-' + scene.id}>
                <div className={styles.identity}>
                  <b style={{ backgroundImage: 'url(/district/backdrops/' + contact.project + '.webp)' }} />
                  <div>
                    <strong>{contact.name}</strong>
                    <span>{contact.business}</span>
                  </div>
                  <small>
                    <MessageSquare size={14} /> Caso ficticio
                  </small>
                </div>
                <p>{scene.client}</p>
                {draft.step > questions.length && (
                  <details>
                    <summary>Repasar la conversación</summary>
                    {scenes.slice(0, draft.step - questions.length).map((s) => (
                      <div key={s.id}>
                        <p>{s.client}</p>
                        <p>
                          <strong>Tú</strong> ·{' '}
                          {s.options.find((o) => o.oi === draft.decisions[s.id])?.text ?? 'Pendiente'}
                        </p>
                      </div>
                    ))}
                  </details>
                )}
              </div>
            )}
            <fieldset key={item.id} className={lesson.answers} disabled={frozen}>
              <legend>{practical ? scene.task : prompt.prompt}</legend>
              {item.options.map((o, i) => (
                <button
                  type="button"
                  key={o.oi}
                  aria-pressed={selected === o.oi}
                  onClick={() => choose(o.oi)}
                >
                  <span>{selected === o.oi ? <Check size={16} /> : String.fromCharCode(i + 65)}</span>
                  {o.text}
                </button>
              ))}
            </fieldset>
            <div className={styles.pager}>
              <button
                type="button"
                className={css.textLink}
                disabled={draft.step === 0 || frozen}
                onClick={() => jump(draft.step - 1)}
              >
                <ArrowLeft size={16} /> Atrás
              </button>
              <button
                type="button"
                className={css.cta}
                disabled={frozen}
                onClick={() => jump(draft.step + 1)}
              >
                {draft.step === total - 1
                  ? 'Revisar entrega'
                  : draft.step === questions.length - 1
                    ? 'Ir al caso práctico'
                    : 'Siguiente'}
                <ArrowRight size={17} />
              </button>
            </div>
            <small className={styles.tip}>
              {flagged
                ? 'La marca queda guardada para volver a esta decisión antes de entregar.'
                : selected === undefined
                  ? 'Puedes saltar esta pregunta y volver desde el mapa.'
                  : 'Puedes cambiar tu respuesta hasta entregar el examen.'}
            </small>
          </div>
        ) : (
          <section className={styles.card}>
            <h2>Última revisión</h2>
            <p>
              Necesitas 17 aciertos y 8 puntos en el caso, sin errores críticos. Comprueba qué autorizó el
              cliente, qué información puedes usar y qué sigue pendiente de validar.
            </p>
            <div className={styles.summary}>
              {[
                ['Preguntas', Object.keys(draft.answers).length, questions.length],
                ['Decisiones', Object.keys(draft.decisions).length, scenes.length],
              ].map(([label, n, count]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>
                    {n}/{count}
                    {n === count ? <CheckCircle size={18} /> : <Circle size={18} />}
                  </strong>
                </div>
              ))}
            </div>
            {flags.length > 0 && (
              <div className={styles.flagReview}>
                <strong>
                  <Flag size={14} /> Tus marcas para repasar
                </strong>
                {flags.map((i) => (
                  <button type="button" key={i} onClick={() => jump(i)} disabled={frozen}>
                    <CornerDownRight size={16} />
                    <span>
                      <small>{caption(i)}</small>
                      {i < questions.length ? questions[i].prompt : scenes[i - questions.length].task}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {firstEmpty < 0 ? (
              <p>
                Al entregar, este intento quedará cerrado. Podrás repasar tus respuestas manteniendo la nota
                obtenida.
              </p>
            ) : (
              <p>
                {empty.length === 1
                  ? 'Queda una respuesta pendiente'
                  : 'Quedan ' + empty.length + ' respuestas pendientes'}
                . Puedes volver a ellas desde el mapa.
              </p>
            )}
            <div className={css.actions}>
              {firstEmpty < 0 ? (
                <button type="button" className={css.cta} onClick={submit} disabled={frozen}>
                  {busy ? 'Entregando…' : 'Entregar examen'}
                  <Send size={16} />
                </button>
              ) : (
                <button type="button" className={css.cta} onClick={() => jump(firstEmpty)} disabled={frozen}>
                  Ir a la pendiente <ArrowRight size={17} />
                </button>
              )}
              <button
                type="button"
                className={css.textLink}
                disabled={frozen}
                onClick={() => jump(total - 1)}
              >
                Última decisión
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
