'use client';
import { useState, useRef, useEffect } from 'react';
import { CirclePause, MessageCircle, Play, RotateCcw, Volume2, Timer, CircleCheck } from 'lucide-react';
import type { WORKSHOPS } from '@/lib/curso-workshop';
import css from '../classroom.module.css';
import styles from '../lesson.module.css';
import voice from './voice.module.css';

export function useVoice(prefix: string) {
  const ref = useRef<HTMLAudioElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const sequence = useRef(0);

  useEffect(() => {
    const player = ref.current;
    const run = sequence;
    return () => {
      ++run.current;
      if (player) {
        player.onended = null;
        player.pause();
      }
    };
  }, []);

  function stop() {
    ++sequence.current;
    const player = ref.current;
    if (player) {
      player.onended = null;
      player.pause();
    }
    setActive(null);
  }
  function speak(index: number, done?: () => void) {
    stop();
    const id = sequence.current;
    const player = ref.current;
    if (!player) return;
    for (const element of document.querySelectorAll<HTMLMediaElement>(
      '#main-content video, #main-content audio',
    )) {
      if (element !== player && !element.paused) element.pause();
    }
    setFailed(false);
    setActive(index);
    player.src = '/api/cursos/material/' + prefix + index + '.mp3';
    player.onended = () => {
      if (sequence.current !== id) return;
      setActive(null);
      done?.();
    };
    void player.play().catch(() => {
      if (sequence.current !== id) return;
      setFailed(true);
      setActive(null);
    });
  }
  function toggle(index: number) {
    if (active === index) stop();
    else speak(index);
  }
  const audio = (
    <>
      <audio
        ref={ref}
        preload="none"
        onPause={(event) => {
          if (event.currentTarget.paused && !event.currentTarget.ended) setActive(null);
        }}
      />
      {failed && (
        <p role="status" className={css.warning}>
          No se pudo reproducir la voz. Puedes leer el turno e intentarlo de nuevo.
        </p>
      )}
    </>
  );
  return { active, failed, speak, stop, toggle, audio };
}

function Rehearse({ cue }: { cue: string }) {
  const [end, setEnd] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(30);
  const [check, setCheck] = useState<number[]>([]);
  useEffect(() => {
    if (!end) return;
    function tick() {
      const seconds = Math.max(0, Math.ceil(((end ?? 0) - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) clearInterval(timer);
    }
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [end]);
  const active = end !== null && remaining > 0;
  const finish = end !== null && !remaining;
  return (
    <div className={voice.timer}>
      <h3>Tu turno en 30 segundos</h3>
      <p>Resume lo acordado en voz alta. El cronómetro es opcional. Esta página no utiliza el micrófono.</p>
      <div className={voice.clock}>
        <span>{'0:' + String(remaining).padStart(2, '0')}</span>
        <progress value={30 - remaining} max={30} aria-label="Tiempo de ensayo" />
        <button
          type="button"
          className={css.textLink}
          onClick={() => {
            if (active) {
              setEnd(0);
              setRemaining(0);
              return;
            }
            setRemaining(30);
            setEnd(Date.now() + 30000);
            setCheck([]);
          }}
        >
          {active ? 'Terminar' : finish ? 'Repetir' : 'Empezar'} <Timer size={15} />
        </button>
      </div>
      {finish && (
        <div className={voice.test}>
          <strong role="status">Compara tu respuesta</strong>
          <p>«{cue}»</p>
          {[
            'He dicho qué necesita el cliente.',
            'He explicado qué queda por comprobar.',
            'He propuesto cómo continuar.',
          ].map((line, i) => (
            <button
              type="button"
              key={line}
              aria-pressed={check.includes(i)}
              onClick={() => setCheck(check.includes(i) ? check.filter((c) => c !== i) : [...check, i])}
            >
              <CircleCheck size={16} /> {line}
            </button>
          ))}
          <small>
            {check.length === 3 ? 'Has cubierto los tres puntos.' : check.length + ' de 3 puntos cubiertos.'}
          </small>
        </div>
      )}
    </div>
  );
}

export default function CoachVoice({
  workshop,
  order,
  available,
  cue,
}: {
  workshop: (typeof WORKSHOPS)[number];
  order: number;
  available: boolean;
  cue: string;
}) {
  const [line, setLine] = useState(0);
  const sound = useVoice('modulo-' + order + '-turno-');
  const log = useRef<HTMLDListElement>(null);
  const all = workshop.dialogue;
  function playThrough(index: number) {
    setLine(index);
    sound.speak(index, () => {
      if (index + 1 < all.length) playThrough(index + 1);
    });
    requestAnimationFrame(() => {
      if (log.current) {
        const next = log.current.lastElementChild;
        const bounds = next?.getBoundingClientRect();
        if (bounds && (bounds.bottom > innerHeight - 60 || bounds.top < 90) && bounds.top < innerHeight * 1.2)
          next?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    });
  }
  return (
    <section id="taller" className={styles.chapter}>
      <div>
        <p className={css.indexLine}>Conversación simulada</p>
        <h2>{workshop.heading}</h2>
        <p>
          Avanza turno a turno. Cuando responda el cliente, piensa qué dirías antes de descubrir la siguiente
          intervención.
        </p>
        {available && (
          <div className={voice.actions}>
            <button
              type="button"
              className={css.textLink}
              onClick={() => (sound.active === null ? playThrough(0) : sound.stop())}
            >
              {sound.active === null ? (
                <>
                  <Play size={16} /> Escuchar el diálogo
                </>
              ) : (
                <>
                  <CirclePause size={17} /> Detener audio
                </>
              )}
            </button>
            <small>Voz masculina sintética · {all.length} turnos</small>
          </div>
        )}
      </div>
      <div>
        {available && sound.audio}
        <dl className={styles.dialogue} aria-live="polite" ref={log}>
          {all.slice(0, line + 1).map(([speaker, text], i) => (
            <div key={i} data-playing={sound.active === i} data-staff={speaker !== 'Cliente'}>
              <dt className={voice.line}>
                {speaker}
                {available && (
                  <button
                    type="button"
                    aria-label={(sound.active === i ? 'Detener' : 'Escuchar') + ' intervención ' + (i + 1)}
                    onClick={() => sound.toggle(i)}
                  >
                    {sound.active === i ? <CirclePause size={17} /> : <Volume2 size={16} />}
                  </button>
                )}
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          className={css.textLink}
          onClick={() => {
            sound.stop();
            setLine(line + 1 < all.length ? line + 1 : 0);
          }}
        >
          {line + 1 < all.length ? (
            <>
              <MessageCircle size={16} /> Siguiente intervención
            </>
          ) : (
            <>
              <RotateCcw size={16} /> Volver a ensayar
            </>
          )}
        </button>
        {line === all.length - 1 && <Rehearse cue={cue} />}
      </div>
    </section>
  );
}
