import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { LESSONS } from '@/lib/curso-content';
import styles from './report.module.css';

type Props = {
  marks: { moduleId: string; isCorrect: boolean }[];
  score: number;
  practice: number;
  critical: boolean;
};
function polar(i: number, radius: number) {
  const rad = (Math.PI * i) / 3 - Math.PI / 2;
  return [150 + Math.cos(rad) * radius, 150 + Math.sin(rad) * radius].map((x) => Math.round(x * 100) / 100);
}
const rows = LESSONS.map(({ skill }, order) => ({ skill, id: 'modulo-' + order }));
function hexagon(r: number) {
  return rows.map((_, i) => polar(i, r).join(',')).join(' ');
}

export default function ReportChart({ marks, score, practice, critical }: Props) {
  const skills = rows.map(({ skill, id }) => {
    const found = marks.filter((q) => q.moduleId === id);
    const total = found.length;
    const count = found.filter((q) => q.isCorrect).length;
    return { skill, id, total, count };
  });
  const result = skills.map(({ count, total }, i) => polar(i, total ? (108 * count) / total : 0));
  const testGap = Math.max(0, 17 - score);
  const practiceGap = Math.max(0, 8 - practice);
  return (
    <section className={styles.performance}>
      <div className={styles.scope}>
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <defs>
            <linearGradient id="reportScope" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#80e4ff" stopOpacity=".46" />
              <stop offset="1" stopColor="#4574ff" stopOpacity=".24" />
            </linearGradient>
          </defs>
          <circle
            cx="150"
            cy="150"
            r="141"
            stroke="#6888a0"
            strokeWidth="2"
            fill="none"
            strokeDasharray="1 9"
            opacity=".5"
          />
          {[1, 2, 3, 4].map((level) => (
            <polygon key={level} points={hexagon(level * 27)} stroke="#39586c" fill="none" />
          ))}
          {skills.map((item, i) => {
            const [x, y] = polar(i, 108);
            const [x1, y1] = polar(i, 125);
            return (
              <g key={item.id}>
                <line x1="150" y1="150" x2={x} y2={y} stroke="#315269" />
                <text x={x1} y={y1 + 5} textAnchor="middle" fill="#cfeafa" fontSize="13">
                  0{i + 1}
                </text>
              </g>
            );
          })}
          <g className={styles.plot}>
            <polygon
              points={result.map((pair) => pair.join(',')).join(' ')}
              fill="url(#reportScope)"
              stroke="#77e9f7"
              strokeWidth="2.5"
            />
            {result.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="4.5" stroke="#132e42" fill="#a5f2fb" strokeWidth="2" />
            ))}
          </g>
        </svg>
      </div>
      <div className={styles.breakdown}>
        <h2>Tu test por clase</h2>
        <p>Cuatro preguntas por tema. Abre una fila para volver al ejercicio de esa clase.</p>
        <ol>
          {skills.map((item, i) => (
            <li key={item.id}>
              <Link href={'/cursos/' + item.id + '#practica'}>
                <small>0{i + 1}</small>
                <span>{item.skill}</span>
                <span className={styles.pips}>
                  {Array.from({ length: item.total }, (_, k) => (
                    <i key={k} data-hit={k < item.count} />
                  ))}
                </span>
                <strong>
                  {item.count}/{item.total}
                </strong>
                <ArrowUpRight size={14} />
              </Link>
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.conclusion}>
        <p>
          {testGap === 0
            ? 'Has alcanzado el mínimo de 17 aciertos.'
            : testGap === 1
              ? 'Te falta un acierto para alcanzar 17.'
              : 'Te faltan ' + testGap + ' aciertos para alcanzar 17.'}
        </p>
        <p>
          {critical
            ? 'Revisa la promesa que hiciste en el caso. El equipo tenía que validarla antes.'
            : practiceGap === 0
              ? 'Has alcanzado el mínimo de 8 puntos en el caso.'
              : practiceGap === 1
                ? 'Te falta un punto para superar el caso.'
                : 'Te faltan ' + practiceGap + ' puntos para superar el caso.'}
        </p>
      </div>
    </section>
  );
}
