import Link from 'next/link';
import { ArrowUpRight, Check } from 'lucide-react';
import styles from './insights.module.css';

type Props = {
  tests: { id: string; score: number; practice: number; passed: boolean }[];
  modules: { id: string; title: string; skill: string }[];
  marks: { attemptId: string; questionId: string; moduleId: string; isCorrect: boolean }[];
};

export default function Insights({ tests, modules, marks }: Props) {
  if (!tests.length || !marks.length) return null;
  const unique = new Set(marks.map((m) => m.questionId)).size;
  const recent = tests.slice(0, 5).reverse();
  const bySkill = modules.map((m) => {
    const rows = marks.filter((q) => q.moduleId === m.id);
    const count = rows.filter((q) => q.isCorrect).length;
    return { ...m, rows, total: rows.length, count, ratio: rows.length ? count / rows.length : 0 };
  });
  const practice = bySkill.filter((n) => n.total && n.count < n.total).sort((a, b) => a.ratio - b.ratio)[0];
  const last = tests[0];
  return (
    <section className={styles.progress} aria-label="Rendimiento de esta edición">
      <div>
        <h3>Aciertos por competencia</h3>
        <p>Selecciona una fila para volver a practicar el tema.</p>
        <ul className={styles.skills}>
          {bySkill.map((row) => (
            <li key={row.id}>
              <Link href={'/cursos/' + row.id + '#practica'}>
                <span>{row.skill}</span>
                <progress value={row.count} max={row.total || 1} aria-label={row.skill} />
                <small>
                  {row.count}/{row.total}
                </small>
                <ArrowUpRight size={14} />
              </Link>
            </li>
          ))}
        </ul>
        <small>
          {tests.length === 1
            ? 'Tu primer examen de esta edición.'
            : 'Tus últimos ' + tests.length + ' intentos de esta edición.'}
        </small>
      </div>
      <div>
        <h3>Tu recorrido</h3>
        <p>{unique} de 120 preguntas distintas practicadas.</p>
        <div className={styles.graph}>
          {recent.map((result, index) => (
            <Link
              key={result.id}
              href={'/cursos/historial/' + result.id}
              aria-label={
                'Ver corrección. Test ' + result.score + ' de 24 y caso ' + result.practice + ' de 10.'
              }
            >
              <div className={styles.pair} aria-hidden="true">
                <i style={{ height: Math.max((result.score / 24) * 100, 1) + '%' }}>
                  <span>{result.score}</span>
                </i>
                <i style={{ height: Math.max(result.practice * 10, 1) + '%' }}>
                  <span>{result.practice}</span>
                </i>
              </div>
              <small>
                {result.passed && <Check size={12} />}{' '}
                {index === recent.length - 1 ? 'Último' : 'N.º ' + (tests.length - recent.length + index + 1)}
              </small>
            </Link>
          ))}
        </div>
        <div className={styles.key}>
          <span>Test / 24</span>
          <span>Caso / 10</span>
        </div>
      </div>
      <div className={styles.advice}>
        <strong>Siguiente paso</strong>
        {!last.passed && last.score >= 17 ? (
          <Link href={'/cursos/historial/' + last.id + '#decisiones'}>
            Repasa las decisiones de la simulación <ArrowUpRight size={16} />
          </Link>
        ) : practice ? (
          <Link href={'/cursos/' + practice.id + '#ensayo'}>
            Vuelve al ensayo de {practice.skill.toLowerCase()} <ArrowUpRight size={16} />
          </Link>
        ) : (
          <Link href="/cursos/examen" prefetch={false}>
            Prueba con otro cliente ficticio <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
    </section>
  );
}
