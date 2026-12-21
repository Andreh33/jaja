'use client';
import { useState } from 'react';
import { ArrowRight, CheckCircle, RotateCcw } from 'lucide-react';
import { FIRST_BRIEF, FOLLOW_UP } from '@/lib/curso-assignments';
import { PRACTICE_AFTER_VIDEO } from '@/lib/curso-guidance';
import css from '../classroom.module.css';
import styles from './assignment.module.css';

export default function Assignment({ order }: { order: 0 | 1 }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<Record<number, number>>({});
  const [review, setReview] = useState(false);
  const scenario = order === 0 ? FIRST_BRIEF[index] : FOLLOW_UP;
  const { fields } = scenario;
  const count = fields.filter((_, k) => choice[k] !== undefined).length;
  const passed = fields.every((field, k) => field.correct === choice[k]);
  function reset(next: number) {
    setIndex(next);
    setChoice({});
    setReview(false);
  }
  return (
    <section id="pizarra" className={styles.board}>
      <div>
        <p className={css.indexLine}>Pizarra del vídeo</p>
        <h2>{PRACTICE_AFTER_VIDEO['modulo-' + order]}</h2>
        <p>
          {order === 0
            ? 'Elige una de las situaciones del vídeo. Completa los tres huecos pensando en la persona que visita la web.'
            : 'Vuelve al mensaje de la empresa de toldos. Decide qué enviar y cómo dejar constancia del acuerdo en el CRM.'}
        </p>
        {order === 0 && (
          <div className={styles.choices}>
            {FIRST_BRIEF.map((brief, i) => (
              <button type="button" aria-pressed={i === index} key={brief.label} onClick={() => reset(i)}>
                {brief.label}
              </button>
            ))}
          </div>
        )}
        <blockquote key={index}>«{scenario.message}»</blockquote>
      </div>
      <div className={styles.frame} key={scenario.label}>
        {fields.map((field, k) => (
          <div className={styles.field} key={k}>
            <label htmlFor={'blank-' + k}>
              <span>0{k + 1}</span> {field.label}
            </label>
            <select
              id={'blank-' + k}
              value={choice[k] ?? ''}
              onChange={(event) => {
                setChoice({ ...choice, [k]: Number(event.currentTarget.value) });
                setReview(false);
              }}
            >
              <option value="" disabled>
                Elige una opción
              </option>
              {field.answers.map((row, i) => (
                <option value={i} key={row}>
                  {row}
                </option>
              ))}
            </select>
            {choice[k] !== undefined && (
              <p className={styles.answer} data-long={field.answers[choice[k]].length > 54}>
                {field.answers[choice[k]]}
              </p>
            )}
            {review && (
              <p className={choice[k] === field.correct ? css.success : css.warning}>
                {field.feedback[choice[k]]}
              </p>
            )}
          </div>
        ))}
        <div className={css.actions}>
          <button
            type="button"
            onClick={() => setReview(true)}
            disabled={count !== fields.length}
            className={css.cta}
          >
            Comprobar <ArrowRight size={16} />
          </button>
          <button type="button" onClick={() => reset(index)} className={css.textLink}>
            <RotateCcw size={14} /> Borrar
          </button>
        </div>
        {review && (
          <div className={styles.feedback} role="status">
            <strong className={passed ? css.success : css.warning}>
              {passed ? (
                <>
                  <CheckCircle size={16} /> Objetivo conseguido
                </>
              ) : (
                'Revisa las opciones señaladas'
              )}
            </strong>
            {passed && <p>{scenario.recap}</p>}
          </div>
        )}
        <small>Simulación opcional sin envíos ni cambios en el CRM.</small>
      </div>
    </section>
  );
}
