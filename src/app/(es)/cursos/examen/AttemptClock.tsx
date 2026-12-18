'use client';
import { useState, useEffect } from 'react';
import { Clock3 } from 'lucide-react';
import styles from './exam.module.css';

const time = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

export default function AttemptClock({ expires, expire }: { expires: number; expire: () => void }) {
  const [minutes, setMinutes] = useState<number | null>(null);
  useEffect(() => {
    function tick() {
      const remain = Math.max(0, Math.ceil((expires - Date.now()) / 60000));
      setMinutes(remain);
      if (!remain) expire();
    }
    const timer = setInterval(tick, 5000);
    const start = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(start);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [expire, expires]);
  return (
    <div className={styles.time} data-urgent={minutes !== null && minutes <= 10}>
      <span>
        <Clock3 size={15} />
        {minutes === 0
          ? 'Tiempo agotado'
          : minutes === null
            ? '2 horas por intento'
            : minutes === 1
              ? 'Último minuto'
              : 'Quedan ' + minutes + ' min'}
      </span>
      <small>Hasta el {time.format(new Date(expires))} · Madrid</small>
    </div>
  );
}
