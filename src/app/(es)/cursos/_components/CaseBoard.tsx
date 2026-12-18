'use client';
import { useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  ChartNoAxesCombined,
  CircleCheck,
  CircleHelp,
  Info,
  Minus,
  RotateCcw,
} from 'lucide-react';
import { chartMaximum, chartNumber, type Board } from '@/lib/curso-charts';
import styles from './board.module.css';
import css from '../classroom.module.css';

function format(value: number, unit: string) {
  return chartNumber(value, unit);
}
export default function CaseBoard({ sheet }: { sheet: Board }) {
  const [phase, setPhase] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const active = sheet.readings[phase];
  const base = sheet.readings[0];
  const peak = chartMaximum(sheet);
  const show = selected !== null;
  const correct = selected === sheet.correct;
  return (
    <section id="datos" className={styles.board}>
      <div className={styles.intro}>
        <p className={css.indexLine}>Lectura de datos</p>
        <h2>{sheet.title}</h2>
        <p>{sheet.context}</p>
        <small>
          <Info size={15} />
          Ejemplo ficticio para entrenar el análisis.
        </small>
      </div>
      <div className={styles.surface}>
        <div className={styles.top}>
          <span>
            <ChartNoAxesCombined size={17} />
            {sheet.unit}
          </span>
          <div role="group" aria-label="Cambiar la serie visible">
            {sheet.readings.map((row, i) => (
              <button type="button" key={row.text} aria-pressed={i === phase} onClick={() => setPhase(i)}>
                {row.text}
              </button>
            ))}
          </div>
        </div>
        <ul className={styles.chart} key={sheet.title} aria-label={active.text}>
          {sheet.labels.map((label, i) => {
            const value = active.series[i];
            const change = value - base.series[i];
            const width = (n: number) => Math.max(0, (100 * n) / peak) + '%';
            const Icon = change > 0 ? ArrowUpRight : change < 0 ? ArrowDownRight : Minus;
            return (
              <li key={label}>
                <div className={styles.metric}>
                  <span>{label}</span>
                  {!!phase && (
                    <small data-change={Math.sign(change)}>
                      <Icon size={13} />
                      {change > 0 ? '+' : ''}
                      {format(change, sheet.unit)}
                    </small>
                  )}
                  <strong key={value}>{format(value, sheet.unit)}</strong>
                </div>
                <div className={styles.axis} aria-hidden="true">
                  {phase === 1 && <i style={{ width: width(base.series[i]) }} />}
                  <b style={{ width: width(value) }} />
                  {phase === 1 && <span style={{ left: width(base.series[i]) }} />}
                </div>
              </li>
            );
          })}
        </ul>
        <small>
          {phase
            ? 'Variación respecto a «' + base.text + '». La marca vertical conserva el valor de partida.'
            : 'Cambia de serie para ver la variación de cada fila.'}
        </small>
        <div className={styles.question}>
          <h3>{sheet.question}</h3>
          <div role="group" aria-label={sheet.question}>
            {sheet.challenge.map((answer, i) => (
              <button
                type="button"
                key={answer}
                aria-pressed={selected === i}
                data-correct={selected === i && correct}
                onClick={() => setSelected(i)}
              >
                {answer}
              </button>
            ))}
          </div>
        </div>
        {show && (
          <div role="status" key={selected} className={styles.help}>
            <p className={correct ? css.success : css.warning}>
              {correct ? <CircleCheck size={18} /> : <CircleHelp size={18} />} {sheet.feedback[selected]}
            </p>
            {correct && (
              <>
                <p key={phase}>{active.note}</p>
                <p>{sheet.conclusion}</p>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setPhase(0);
                setSelected(null);
              }}
              className={css.textLink}
            >
              <RotateCcw size={14} /> Repetir ejercicio
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
