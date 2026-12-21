'use client';
import Link from 'next/link';
import Assignment from './_components/Assignment';
import CoachVoice from './_components/CoachVoice';
import CaseBoard from './_components/CaseBoard';
import type { Board } from '@/lib/curso-charts';
import type { Chapter } from '@/lib/curso-series';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleCheck,
  CircleAlert,
  ArrowUpRight,
  Lightbulb,
} from 'lucide-react';
import type { Lesson } from '@/lib/curso-content';
import type { WORKSHOPS } from '@/lib/curso-workshop';
import type { LessonDraft } from '@/lib/curso-tables';
import styles from './lesson.module.css';
import LessonLab from './LessonLab';
import css from './classroom.module.css';

type Props = {
  order: number;
  lesson: Lesson;
  board: Board;
  chapter: Chapter;
  workshop: (typeof WORKSHOPS)[number];
  references: { id: string; name: string; image: string }[];
  moduleId: string;
  stamp: string;
  solved: boolean;
  audio: boolean;
  previous: boolean;
  localDemo: boolean;
  initial: LessonDraft;
  nextPath: string;
};
export default function LessonActivity({
  order,
  lesson,
  board,
  chapter,
  workshop,
  references,
  moduleId,
  stamp,
  solved,
  previous,
  localDemo,
  audio,
  initial,
  nextPath,
}: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(solved);

  const [activity, setActivity] = useState(() => {
    const next = lesson.practice.findIndex((q, i) => initial.choices[i] !== q.correctIndex);
    return next < 0 ? 0 : next;
  });
  const sequence = useRef(0);
  const queue = useRef(Promise.resolve());
  const item = lesson.practice[activity];
  const selected = draft.choices[activity];
  const correct = lesson.practice.filter((q, i) => draft.choices[i] === q.correctIndex).length;

  function persist(data: LessonDraft, finish = false) {
    const id = ++sequence.current;
    setDraft(data);
    setSaved(false);
    setError('');
    if (finish) setBusy(true);
    queue.current = queue.current.then(async () => {
      try {
        const response = await fetch('/api/cursos/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Latech-Lesson': stamp },
          keepalive: true,
          body: JSON.stringify({
            moduleId,
            draft: data,
            ...(finish ? { learningAnswers: lesson.practice.map((_, i) => data.choices[i]) } : {}),
          }),
        });
        const payload = await response.json();
        if (!response.ok) throw Error(payload.error || 'No se pudo guardar.');
        if (id === sequence.current) setSaved(true);
        if (finish && payload.solved) {
          setCompleted(true);
          router.refresh();
        }
      } catch (e) {
        if (id === sequence.current) setError(e instanceof Error ? e.message : 'No se pudo guardar.');
      } finally {
        if (finish) setBusy(false);
      }
    });
  }
  function changeCase(next: number) {
    setActivity(next);
    requestAnimationFrame(() => {
      const area = document.getElementById('practica');
      if (area && area.getBoundingClientRect().top < 40) area.scrollIntoView({ block: 'start' });
    });
  }
  const action =
    nextPath === '/cursos/examen'
      ? 'Ir al examen'
      : nextPath === '/cursos'
        ? 'Volver al curso'
        : 'Siguiente clase';
  return (
    <>
      <section id="guia" className={styles.chapter}>
        <div>
          <p className={css.indexLine}>Guía de trabajo · {chapter.skill}</p>
          <h2>{lesson.objective}</h2>
          <p>El proyecto es una referencia del estudio. Los personajes y las conversaciones son ficticios.</p>
          <Link
            href={'/proyectos/' + chapter.project}
            className={styles.referencePhoto}
            style={{ backgroundImage: 'url(' + chapter.backdrop + ')' }}
            target="_blank"
            rel="noreferrer"
          >
            <small>
              {chapter.credit}
              <ArrowUpRight size={17} />
            </small>
          </Link>
          <blockquote className={styles.takeaway}>«{lesson.takeaway}»</blockquote>
        </div>
        <ol className={styles.points}>
          {lesson.points.map((text, i) => (
            <li key={i} id={'idea-' + (i + 1)}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <div>
                <strong>{lesson.cues[i]}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      {(order === 0 || order === 1) && <Assignment order={order} />}
      <CaseBoard sheet={board} />
      <CoachVoice workshop={workshop} order={order} available={audio} />
      <LessonLab order={order} audio={audio} />
      <section className={styles.chapter}>
        <div>
          <p className={css.indexLine}>Para la reunión</p>
          <h2>{workshop.tool}</h2>
          <p>Marca las comprobaciones a medida que preparas tu ejemplo.</p>
        </div>
        <div className={styles.checklist}>
          {workshop.checklist.map((t, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={draft.checks.includes(i)}
                disabled={busy}
                onChange={(e) =>
                  persist({
                    ...draft,
                    checks: e.target.checked ? [...draft.checks, i] : draft.checks.filter((k) => k !== i),
                  })
                }
              />
              <span>{t}</span>
            </label>
          ))}
          <small role="status">
            {draft.checks.length} de {workshop.checklist.length} listas ·{' '}
            {error ? 'Pendiente de guardar' : saved ? 'Guardado' : 'Guardando…'}
          </small>
        </div>
      </section>
      <section className={styles.chapter}>
        <div>
          <p className={css.indexLine}>Archivo del estudio</p>
          <h2>Casos para enseñar</h2>
        </div>
        <div>
          <p>{workshop.connection}</p>
          {order === 3 && (
            <p>
              <Link href="/demo/moda-0-1-compare-0" className={css.textLink} target="_blank" rel="noreferrer">
                Elegir prendas en la demo <ArrowUpRight size={16} />
              </Link>{' '}
              <Link href="/tienda/online" className={css.textLink} target="_blank" rel="noreferrer">
                Probar otra talla en la tienda <ArrowUpRight size={16} />
              </Link>
            </p>
          )}
          <div className={styles.references}>
            {references.map((p) => (
              <Link key={p.id} href={'/proyectos/' + p.id} target="_blank" rel="noreferrer">
                <span style={{ backgroundImage: 'url(' + p.image + ')' }} />
                {p.name}
                <ChevronRight size={17} />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section id="practica" className={styles.chapter}>
        <div>
          <p className={css.indexLine}>Práctica</p>
          <h2>¿Qué harías tú?</h2>
          <p>Resuelve los cuatro casos. Puedes cambiar de respuesta y repetir lo que necesites.</p>
          <Link href={'/cursos/repaso?clase=' + (order + 1)} prefetch={false} className={css.textLink}>
            Repasar en voz alta <ArrowRight size={16} />
          </Link>
          {previous && !localDemo && !completed && (
            <p>Tu progreso anterior está a salvo. Esta actividad corresponde a la guía actual.</p>
          )}
          <div className={styles.dots}>
            {lesson.practice.map((q, i) => (
              <button
                key={i}
                aria-label={'Caso ' + (i + 1)}
                type="button"
                aria-current={activity === i ? 'step' : undefined}
                data-solved={draft.choices[i] === q.correctIndex}
                onClick={() => changeCase(i)}
              >
                {draft.choices[i] === q.correctIndex ? <Check size={18} /> : i + 1}
              </button>
            ))}
          </div>
        </div>
        <div>
          <fieldset key={activity} className={styles.answers} disabled={busy}>
            <legend>{item.prompt}</legend>
            {item.options.map((o, i) => (
              <button
                type="button"
                key={o}
                aria-pressed={i === selected}
                data-right={i === selected ? i === item.correctIndex : undefined}
                onClick={() => persist({ ...draft, choices: { ...draft.choices, [activity]: i } })}
              >
                <span>{String.fromCharCode(i + 65)}</span>
                {o}
              </button>
            ))}
          </fieldset>
          {selected !== undefined && (
            <p className={styles.feedback} role="status">
              <strong className={selected === item.correctIndex ? css.success : css.warning}>
                {selected === item.correctIndex ? (
                  <>
                    <CircleCheck size={17} /> Buen criterio
                  </>
                ) : (
                  <>
                    <CircleAlert size={17} /> Revisa la decisión
                  </>
                )}
              </strong>
              {item.feedback[selected]}
              <br />
              <a href={'#idea-' + (item.guide + 1)} className={css.textLink}>
                <Lightbulb size={15} /> {lesson.cues[item.guide]}
              </a>
            </p>
          )}
          <div className={css.actions}>
            {correct === lesson.practice.length ? (
              completed ? (
                <Link className={css.cta} prefetch={false} href={nextPath}>
                  {action} <ArrowRight size={17} />
                </Link>
              ) : (
                <button
                  type="button"
                  className={css.cta}
                  disabled={busy}
                  onClick={() => persist(draft, true)}
                >
                  {busy ? 'Guardando…' : 'Completar guía'} <Check size={17} />
                </button>
              )
            ) : (
              <button
                type="button"
                className={css.textLink}
                onClick={() =>
                  changeCase(
                    activity < 3
                      ? activity + 1
                      : lesson.practice.findIndex((q, i) => draft.choices[i] !== q.correctIndex),
                  )
                }
              >
                {activity < 3 ? 'Siguiente caso' : 'Ir al caso pendiente'} <ArrowRight size={17} />
              </button>
            )}
            <small>
              {correct}/4 bien ·{' '}
              {saved
                ? completed
                  ? 'Guía completada'
                  : 'Guardado'
                : error
                  ? 'Guardar de nuevo'
                  : 'Guardando…'}
            </small>
          </div>
          {error && (
            <p role="alert" className={css.warning}>
              {error}{' '}
              <button type="button" onClick={() => persist(draft)} className={css.textLink}>
                Reintentar
              </button>
            </p>
          )}
        </div>
      </section>
    </>
  );
}
