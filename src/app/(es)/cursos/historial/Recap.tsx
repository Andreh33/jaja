'use client';
import { useState } from 'react';
import { ArrowRight, Check, CircleCheck, Printer, RotateCcw } from 'lucide-react';
import css from '../classroom.module.css';
import styles from '../examen/exam.module.css';
import lesson from '../lesson.module.css';

type Recall = { prompt: string; options: string[]; correct: number; explanation: string | null };
export default function Recap({ questions }: { questions: Recall[] }) {
  const [index, setIndex] = useState(-1);
  const [retry, setRetry] = useState<number[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [mastered, setMastered] = useState(0);
  const total = questions.length;
  const item = questions[index];
  const next = () => {
    if (index < 0) {
      setIndex(0);
      setRetry(questions.slice(1).map((_, i) => i + 1));
      setMastered(0);
    } else {
      const success = item.correct === chosen;
      const queue = success ? retry : [...retry, index];
      if (success) setMastered((c) => c + 1);
      setRetry(queue.slice(1));
      setIndex(queue[0] ?? -2);
    }
    setChosen(null);
  };
  return (
    <section id="recuperacion" className={styles.recap}>
      <h2>Vuelve a intentarlo</h2>
      <p>
        {total === 1
          ? 'Repasa el fallo del test.'
          : 'Repasa los ' +
            total +
            ' fallos del test. Si vuelves a fallar, verás esa pregunta al final.'}{' '}
        Este entrenamiento se reinicia al salir y conserva tu nota original.
      </p>
      {index === -2 && (
        <p className={css.success} role="status">
          <CircleCheck size={17} /> Has corregido{' '}
          {total === 1 ? 'la respuesta' : 'las ' + total + ' respuestas'}.
        </p>
      )}
      {index < 0 ? (
        <button type="button" className={css.cta} onClick={next}>
          {index === -1 ? 'Practicar mis fallos' : 'Volver a practicar'} <RotateCcw size={16} />
        </button>
      ) : (
        <>
          <div className={styles.track}>
            <progress value={mastered} max={total} aria-label="Preguntas corregidas" />
            <span>
              {mastered}/{total}
            </span>
          </div>
          <fieldset key={index} className={lesson.answers} disabled={chosen !== null}>
            <legend>{item.prompt}</legend>
            {item.options.map((o, i) => (
              <button type="button" key={o} aria-pressed={i === chosen} onClick={() => setChosen(i)}>
                <span>{chosen === i ? <Check size={15} /> : String.fromCharCode(i + 65)}</span>
                {o}
              </button>
            ))}
          </fieldset>
          {chosen !== null && (
            <div role="status">
              <p className={chosen === item.correct ? css.success : css.warning}>
                {chosen === item.correct
                  ? 'Bien resuelto.'
                  : 'La respuesta correcta es «' + item.options[item.correct] + '».'}
              </p>
              <p>{item.explanation}</p>
              <button type="button" className={css.textLink} onClick={next}>
                {retry.length
                  ? 'Seguir practicando'
                  : chosen !== item.correct
                    ? 'Intentarlo de nuevo'
                    : 'Terminar el repaso'}{' '}
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export function PrintReview() {
  return (
    <button
      type="button"
      className={css.textLink}
      onClick={() => {
        const collapsed = Array.from(
          document.querySelectorAll<HTMLDetailsElement>('article details:not([open])'),
        );
        collapsed.forEach((detail) => {
          detail.open = true;
        });
        window.addEventListener(
          'afterprint',
          () =>
            collapsed.forEach((detail) => {
              detail.open = false;
            }),
          { once: true },
        );
        window.print();
      }}
    >
      <Printer size={16} /> Imprimir revisión
    </button>
  );
}
