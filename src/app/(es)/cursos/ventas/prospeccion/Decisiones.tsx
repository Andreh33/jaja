'use client';

import { useReducer, useRef } from 'react';
import { ArrowRight, Check, RotateCcw, Undo2 } from 'lucide-react';
import {
  advanceRound,
  areasToReview,
  beginRound,
  choiceOrder,
  exercises,
  misses,
  type RoundAction,
} from '@/lib/ventas/prospeccion';
import s from './prospeccion.module.css';

export default function Decisiones() {
  const [round, dispatch] = useReducer(advanceRound, undefined, () => beginRound());
  const board = useRef<HTMLDivElement>(null);
  const index = round.order[round.cursor];
  const scenario = exercises[index];
  const picked = round.decisions[round.cursor]?.choice;
  const wrong = misses(round);
  const options = choiceOrder(round.pass);
  const total = round.order.length;
  const solved = round.decisions.length - wrong.length;

  function select(action: RoundAction) {
    dispatch(action);
    requestAnimationFrame(() => {
      const heading = board.current?.querySelector<HTMLElement>('[tabindex="-1"]');
      if (!heading) return;
      heading.focus({ preventScroll: true });
      const boardBox = board.current?.getBoundingClientRect();
      if (!boardBox || (boardBox.top >= 0 && boardBox.bottom <= window.innerHeight)) return;
      // The public site's 100px scroll padding leaves unnecessary space in the classroom.
      const phoneAnswer = action.type === 'answer' && window.matchMedia('(max-width:760px)').matches;
      const top = phoneAnswer ? heading.getBoundingClientRect().top - 32 : boardBox.top;
      window.scrollBy({ top: top - 16, behavior: 'smooth' });
    });
  }
  return (
    <section id="decisiones" className={s.part} aria-labelledby="decisions-title">
      <h2 id="decisions-title">¿Llamas, vas o esperas?</h2>
      <p>
        Elige tu siguiente paso en doce situaciones. Explica por qué en voz alta. Podrás repetir solo las
        que se te resistan. Esta práctica no se guarda en tu expediente.
      </p>
      <div ref={board} className={s.board}>
        <div className={s.level}>
          <span>
            {round.pass ? 'Repaso' : 'Práctica'} · {Math.min(round.cursor + 1, total)} de {total}
          </span>
          <span>
            {solved} {solved === 1 ? 'acierto' : 'aciertos'}
          </span>
        </div>
        <div className={s.progress} aria-hidden>
          {round.order.map((n, i) => {
            const choice = round.decisions[i]?.choice;
            return (
              <i
                key={n}
                data-state={
                  choice !== undefined
                    ? choice === exercises[n].answer
                      ? 'yes'
                      : 'no'
                    : i === round.cursor
                      ? 'current'
                      : undefined
                }
              />
            );
          })}
        </div>
        {scenario ? (
          <div key={index} className={s.task}>
            <div>
              <h3 tabIndex={picked === undefined ? -1 : undefined}>{scenario.title}</h3>
              <p>{scenario.cue}</p>
              {picked !== undefined && (
                <p className={s.selected}>
                  <span>Tu elección · {'ABC'[options.indexOf(picked)]}</span>
                  {scenario.choices[picked].action}
                </p>
              )}
            </div>
            {picked === undefined ? (
              <div className={s.answers} role="group" aria-label="¿Qué haces ahora?">
                {options.map((n, i) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => select({ type: 'answer', exercise: index, choice: n })}
                  >
                    <span>{'ABC'[i]}</span>
                    {scenario.choices[n].action}
                  </button>
                ))}
              </div>
            ) : (
              <div className={s.reason}>
                <h4 tabIndex={-1} data-miss={picked !== scenario.answer}>
                  {picked === scenario.answer ? (
                    <>
                      <Check size={18} aria-hidden /> Buena decisión
                    </>
                  ) : (
                    <>
                      <Undo2 size={18} aria-hidden /> Conviene cambiar de plan
                    </>
                  )}
                </h4>
                <p>{scenario.choices[picked].why}</p>
                {picked !== scenario.answer && (
                  <>
                    <strong>Prueba otra vía · {scenario.choices[scenario.answer].action}</strong>
                    <p>{scenario.choices[scenario.answer].why}</p>
                  </>
                )}
                <blockquote>{scenario.line}</blockquote>
                <p className={s.reflect}>{scenario.reflection}</p>
                <button
                  type="button"
                  className={s.primary}
                  onClick={() => select({ type: 'next', exercise: index })}
                >
                  {round.cursor + 1 < total ? 'Siguiente caso' : 'Ver resultado'}{' '}
                  <ArrowRight size={17} aria-hidden />
                </button>
                <details className={s.detail}>
                  <summary>Comparar las tres opciones</summary>
                  <div>
                    {options.map((n, i) => (
                      <div key={n}>
                        <strong>
                          {'ABC'[i]} · {n === picked ? 'Tu elección · ' : ''}
                          {n === scenario.answer ? 'Recomendada · ' : ''}
                          {scenario.choices[n].action}
                        </strong>
                        <p>{scenario.choices[n].why}</p>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            )}
          </div>
        ) : (
          <div className={s.task}>
            <div>
              <h3 tabIndex={-1}>{wrong.length ? 'Qué te conviene practicar' : 'Casos resueltos'}</h3>
              <p>
                Has acertado {solved} de {total} en {round.pass ? 'este repaso' : 'la primera vuelta'}.{' '}
                {wrong.length
                  ? 'Prueba a explicar qué te habría llevado a elegir otra vía.'
                  : 'Piensa en una visita que te ahorrarías y una llamada que cambiarías por una cita en el local.'}
              </p>
            </div>
            <div className={s.finish}>
              {wrong.length > 0 && (
                <>
                  <button type="button" className={s.primary} onClick={() => select({ type: 'retry' })}>
                    <RotateCcw aria-hidden size={16} /> Repetir{' '}
                    {wrong.length === 1 ? 'el fallo' : 'los ' + wrong.length + ' fallos'}
                  </button>
                  {areasToReview(round).map(({ title, drill, cases }) => (
                    <div key={title} className={s.area}>
                      <h4>{title}</h4>
                      <p>{drill}</p>
                      <small>{cases.map((n) => exercises[n].title).join(' · ')}</small>
                    </div>
                  ))}
                </>
              )}
              {!wrong.length && (
                <a href="#costes" className={s.primary}>
                  Comparar visitas y llamadas <ArrowRight size={17} aria-hidden />
                </a>
              )}
              <button type="button" className={s.startOver} onClick={() => select({ type: 'start' })}>
                Volver a los doce casos
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
