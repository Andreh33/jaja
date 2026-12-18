import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Check, RotateCcw, ChevronDown, CircleAlert } from 'lucide-react';
import { getCommercialId } from '@/lib/curso-auth';
import { getReview } from '@/lib/curso';
import { customRound, questionFocus } from '@/lib/curso-focus';
import { RECALL } from '@/lib/curso-recall';
import { FILMS } from '@/lib/curso-films';
import { COURSE_VERSION, LESSONS } from '@/lib/curso-content';
import { DEMO_ATTEMPT } from '@/lib/curso-fixture';
import { practicalCase } from '@/lib/curso-practical';
import ReportChart from '../ReportChart';
import Recap, { PrintReview } from '../Recap';
import css from '../../classroom.module.css';
import styles from '../../examen/exam.module.css';

export const dynamic = 'force-dynamic';
const fmt = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  dateStyle: 'long',
  timeStyle: 'short',
});
export default async function ReviewPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const id = await getCommercialId();
  if (!id) redirect('/cursos');
  const { attemptId } = await params;
  const attempt = await getReview(id, attemptId);
  if (!attempt) notFound();
  const current = attempt.version === COURSE_VERSION;
  const training = customRound(attempt);
  const improvements = attempt.review.filter((r) => !r.isCorrect);
  const demo = attemptId === DEMO_ATTEMPT;
  const record = attempt.practiceReview ? practicalCase(attempt.practiceReview[0]?.caseId) : undefined;
  const drill = improvements.map((r, i) => {
    const rotate = (i * 3 + 1) % r.options.length;
    return {
      prompt: r.prompt,
      options: [...r.options.slice(rotate), ...r.options.slice(0, rotate)],
      correct: (r.correctIndex + r.options.length - rotate) % r.options.length,
      explanation: r.explanation,
    };
  });
  const targets = LESSONS.map((l, i) => ({
    moduleId: 'modulo-' + i,
    title: l.title,
    count: improvements.filter((r) => r.moduleId === 'modulo-' + i).length,
  }))
    .filter((m) => m.count)
    .sort((a, b) => b.count - a.count)
    .slice(0, 2);
  const duration =
    attempt.finished && attempt.started
      ? Math.floor((attempt.finished.getTime() - attempt.started.getTime()) / 1000)
      : null;
  return (
    <article className={styles.history}>
      <Link href="/cursos#historial" className={css.textLink}>
        <ArrowLeft size={16} /> Mis resultados
      </Link>
      <div className={styles.report}>
        <p className={css.indexLine}>
          {fmt.format(attempt.finished!)} · {current ? 'Edición actual' : 'Edición anterior'}
          {duration && duration > 0
            ? ' · ' + Math.floor(duration / 60) + ' min ' + (duration % 60) + ' s'
            : ''}
        </p>
        {demo && (
          <p className={css.warning}>
            Ejemplo ficticio para probar la corrección. Puedes practicar estos fallos o hacer un examen nuevo.
          </p>
        )}
        <h1>{attempt.passed ? '¡Aprobado!' : 'Aún puedes mejorar'}</h1>
        <div className={styles.grades}>
          <div>
            <small>Test</small>
            <strong>
              {attempt.score}
              <span>/{attempt.total}</span>
            </strong>
          </div>
          {attempt.practice !== null && (
            <div>
              <small>Caso práctico</small>
              <strong>
                {attempt.practice}
                <span>/10</span>
              </strong>
            </div>
          )}
        </div>
        {current ? (
          <p>
            {attempt.passed
              ? 'Has superado el test y resuelto el caso práctico. Puedes consultar esta revisión desde tu historial.'
              : 'Objetivos para aprobar · 17 aciertos en el test y 8 puntos en el caso, sin comprometer entregas ni conexiones sin validar.'}
          </p>
        ) : (
          <p>Este resultado se conserva con los criterios que tenía tu examen cuando lo realizaste.</p>
        )}
        {attempt.practiceReview?.some((r) => r.critical) && (
          <p className={css.warning}>Una promesa sin validar impide aprobar el caso incluso con 8 puntos.</p>
        )}
        <div className={css.actions}>
          {current && attempt.passed && attempt.practicePassed && (
            <Link
              prefetch={false}
              href={'/cursos/historial/' + attemptId + '/certificado'}
              className={css.cta}
            >
              Ver certificado
            </Link>
          )}
          <Link
            prefetch={false}
            href="/cursos/examen"
            className={current && attempt.passed ? css.textLink : css.cta}
          >
            <RotateCcw size={16} /> {demo ? 'Hacer el examen' : 'Repetir examen'}
          </Link>
          <Link href="/cursos" className={css.textLink}>
            Volver al curso
          </Link>
          {attempt.practiceReview && (
            <a href="#decisiones" className={css.textLink}>
              Ver mis decisiones
            </a>
          )}
          <PrintReview />
        </div>
      </div>
      {current && attempt.practice !== null && (
        <ReportChart
          marks={attempt.review}
          score={attempt.score ?? 0}
          practice={attempt.practice}
          critical={attempt.practiceReview?.some((r) => r.critical) ?? false}
        />
      )}
      {training.length > 0 && (
        <section className={styles.remedy}>
          <div>
            <h2>De la corrección a la reunión</h2>
            <p>
              Practica{' '}
              {training.length === 1
                ? 'la idea que se te ha escapado'
                : 'las ' + training.length + ' ideas que conviene reforzar'}
              . Tendrás una pregunta en voz alta y una respuesta de ejemplo para cada una.
            </p>
          </div>
          <Link prefetch={false} href={'/cursos/repaso?intento=' + attemptId} className={css.cta}>
            Ensayar mis fallos
          </Link>
        </section>
      )}
      {current && !!drill.length && <Recap questions={drill} />}
      {current && !!targets.length && (
        <div className={styles.targets}>
          <strong>Clases para reforzar</strong>
          {targets.map((target) => (
            <Link
              className={css.textLink}
              key={target.moduleId}
              href={'/cursos/' + target.moduleId + '#guia'}
            >
              {target.title} · {target.count === 1 ? '1 fallo' : target.count + ' fallos'}
            </Link>
          ))}
        </div>
      )}
      {attempt.practiceReview && (
        <section id="decisiones" className={styles.review}>
          <h2>Tus cinco decisiones</h2>
          {record && (
            <p>
              {record.name} · {record.business} · Simulación
            </p>
          )}
          {attempt.practiceReview.map((d, i) => (
            <details key={d.title} open={d.points < 2}>
              <summary>
                <b className={d.points === 2 ? css.success : css.warning}>{d.points}/2</b>
                {i + 1}. {d.title}
                <ChevronDown size={17} />
              </summary>
              {d.critical && (
                <p className={css.warning}>
                  <strong>Compromiso sin validar</strong> Esta respuesta impide aprobar el caso con
                  independencia de la suma.
                </p>
              )}
              <p>«{d.client}»</p>
              <p>
                <strong>Tu elección</strong> {d.choice}
              </p>
              {d.points < 2 && (
                <p>
                  <strong>Mejor respuesta</strong> {d.suggested}
                </p>
              )}
              <p className={d.critical ? css.warning : d.points === 2 ? css.success : undefined}>
                {d.explanation}
              </p>
            </details>
          ))}
        </section>
      )}
      <section className={styles.review}>
        <h2>Repaso del test</h2>
        <p>
          {improvements.length
            ? (improvements.length === 1
                ? 'Una pregunta para revisar. '
                : improvements.length + ' preguntas para revisar. ') +
              'Las respuestas correctas aparecen después.'
            : attempt.review.length
              ? 'Has respondido correctamente todas las preguntas.'
              : 'Este intento solo conserva la nota global.'}
        </p>
        {[...improvements, ...attempt.review.filter((r) => r.isCorrect)].map((r) => {
          const moduleNumber = Number(r.moduleId.split('-').at(-1));
          const focus = questionFocus(r.questionId);
          const line = focus
            ? FILMS[focus.order].slice(0, focus.chapter).reduce((sum, shot) => sum + shot.lines.length, 0) +
              RECALL[focus.order][focus.chapter].line +
              1
            : null;
          return (
            <details key={r.questionId}>
              <summary>
                {r.isCorrect ? (
                  <Check className={css.success} size={19} />
                ) : (
                  <CircleAlert className={css.warning} size={19} />
                )}{' '}
                {r.prompt} <ChevronDown size={17} />
              </summary>
              {!r.isCorrect && (
                <p>
                  <strong>Tu respuesta</strong> {r.options[r.chosenIndex]}
                </p>
              )}
              <p>
                <strong>Respuesta correcta</strong> {r.options[r.correctIndex]}
              </p>
              <p>{r.explanation}</p>
              {focus && line ? (
                <Link
                  prefetch={false}
                  className={css.textLink}
                  href={'/cursos/modulo-' + focus.order + '?frase=' + line + '#clase'}
                >
                  {RECALL[focus.order][focus.chapter].skill} · Clase 0{focus.order + 1}
                </Link>
              ) : (
                current &&
                LESSONS[moduleNumber] && (
                  <Link className={css.textLink} href={'/cursos/' + r.moduleId + '#guia'}>
                    Repasar «{LESSONS[moduleNumber].title}»
                  </Link>
                )
              )}
            </details>
          );
        })}
      </section>
    </article>
  );
}
