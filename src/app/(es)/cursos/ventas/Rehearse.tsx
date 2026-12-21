'use client';
import { useState, useRef, useEffect } from 'react';
import { Timer, RotateCcw } from 'lucide-react';
import s from './rehearse.module.css';

/** A silent, optional speaking interval. It never requests device permissions. */
export default function Rehearse({
  seconds = 20,
  compact = false,
  onDone,
}: {
  seconds?: number;
  compact?: boolean;
  onDone?: () => void;
}) {
  const [left, setLeft] = useState<number | null>(null);
  const [end, setEnd] = useState(0);
  const callback = useRef(onDone);
  useEffect(() => {
    callback.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (!end) return;
    function update() {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(n);
      if (!n) {
        setEnd(0);
        callback.current?.();
      }
    }
    const t = window.setInterval(update, 180);
    return () => window.clearInterval(t);
  }, [end]);
  function change() {
    if (end) {
      setEnd(0);
      setLeft(null);
      return;
    }
    document.querySelectorAll<HTMLAudioElement>('#main-content audio').forEach((el) => {
      if (!el.paused) el.pause();
    });
    setLeft(seconds);
    setEnd(Date.now() + seconds * 1000);
  }
  return (
    <div className={s.line} data-compact={compact}>
      <button
        type="button"
        onClick={change}
        aria-label={
          end
            ? 'Detener el tiempo'
            : left === 0
              ? 'Repetir ensayo de voz'
              : 'Ensayar en voz alta durante ' + seconds + ' segundos'
        }
      >
        {left === 0 ? <RotateCcw size={16} /> : <Timer size={16} />}
        {end ? 'Parar' : left === 0 ? 'Repetir' : 'Ensayar en voz alta'}
        <span>{end ? left : seconds} s</span>
        {end !== 0 && <i aria-hidden="true" style={{ animationDuration: seconds + 's' }} />}
      </button>
      <small role="status">
        {end
          ? 'Habla como si lo tuvieras delante.'
          : left === 0
            ? 'Tiempo. Compara tu respuesta.'
            : 'Sin micrófono ni grabación.'}
      </small>
    </div>
  );
}
