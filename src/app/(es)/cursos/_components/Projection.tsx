'use client';
import { useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Lock, Play } from 'lucide-react';
import Link from 'next/link';
import type { Chapter, ClassBrief } from '@/lib/curso-series';
import styles from './projection.module.css';

type Props = {
  frames: (Chapter | ClassBrief)[];
  start: number;
  onOpenDemo?: (order: number) => void;
  onChooseClass?: (order: number) => void;
  loading?: boolean;
  error?: string;
};

export default function Projection({ frames, start, onOpenDemo, onChooseClass, loading, error }: Props) {
  const [index, setIndex] = useState(start);
  const channel = frames[index];
  if (!channel) return null;
  const entry = 'unlocked' in channel ? channel : null;
  function show(next: number) {
    setIndex((next + frames.length) % frames.length);
  }
  return (
    <section className={styles.broadcast} data-depth={!entry} aria-label="Vista previa de las seis clases">
      <div className={styles.hardware}>
        <div className={styles.bezel}>
          <div className={styles.glass}>
            <div
              className={styles.frame}
              key={channel.number}
              style={{ backgroundImage: 'url(' + channel.backdrop + ')' }}
            />
            <div className={styles.register} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className={styles.data}>
              <div className={styles.code}>
                <b />
                <span>{channel.skill}</span>
              </div>
              <span className={styles.number}>{channel.number}</span>
            </div>
            <div key={index} className={styles.text}>
              <p>{channel.subject}</p>
              <small>{channel.credit}</small>
            </div>
            <div className={styles.raster} />
          </div>
          <div className={styles.tuner}>
            <div className={styles.dial} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <span>
              LA<span>TECH</span>
            </span>
            <div className={styles.arrow}>
              <button type="button" aria-label="Vista previa anterior" onClick={() => show(index - 1)}>
                <ChevronLeft size={17} />
              </button>
              <button type="button" aria-label="Siguiente vista previa" onClick={() => show(index + 1)}>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.buttons} role="group" aria-label="Elegir una clase para la vista previa">
        {frames.map((s, i) => (
          <button
            type="button"
            key={s.order}
            aria-label={'Vista previa ' + s.number + ' · ' + s.title}
            onClick={() => show(i)}
            aria-pressed={i === index}
          >
            {s.number}
          </button>
        ))}
      </div>
      <div className={styles.caption} aria-live="polite">
        <p key={channel.order}>{channel.teaser}</p>
        {entry ? (
          entry.unlocked ? (
            <Link href={'/cursos/' + entry.id}>
              Abrir clase {channel.number} <ArrowUpRight size={15} />
            </Link>
          ) : (
            <small>
              <Lock size={13} /> Se abre al completar la clase {String(entry.order).padStart(2, '0')}
            </small>
          )
        ) : (
          <>
            {onOpenDemo && (
              <button
                type="button"
                className={styles.openDemo}
                disabled={loading}
                onClick={() => onOpenDemo(channel.order)}
              >
                <Play size={14} fill="currentColor" />
                {loading ? 'Abriendo…' : 'Abrir clase ' + channel.number + ' de prueba'}
              </button>
            )}
            {onChooseClass && (
              <button
                type="button"
                className={onOpenDemo ? undefined : styles.openDemo}
                disabled={loading}
                onClick={() => onChooseClass(channel.order)}
              >
                {onOpenDemo ? 'Acceder con mi perfil' : 'Entrar a la clase ' + channel.number}
                <ArrowUpRight size={15} />
              </button>
            )}
          </>
        )}
        {error && <small className={styles.openError} role="alert">{error}</small>}
      </div>
    </section>
  );
}
