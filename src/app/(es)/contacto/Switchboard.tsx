'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, PhoneCall, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { studioTime } from '@/lib/studio-time';
import { dialNumber, keys, noteFor, type Digit } from '@/lib/studio-dial';
import type { createDeskPhone } from './desk-phone';
import css from './contact.module.css';

type Controller = ReturnType<typeof createDeskPhone>;

export default function Switchboard() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const studio = useRef<Controller | null>(null);
  const sound = useRef<AudioContext | null>(null);
  const wakeTimer = useRef<number>(0);
  const resetTimer = useRef<number>(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState(false);
  const [time, setTime] = useState<ReturnType<typeof studioTime> | null>(null);
  const [digits, setDigits] = useState('');
  const [keypad, setKeypad] = useState(false);
  const secret = digits.endsWith('1998');
  const portal = useRef<HTMLAnchorElement>(null);
  const activator = useRef<HTMLButtonElement>(null);

  function play(key: Digit) {
    try {
      if (!window.AudioContext) return;
      const audio = sound.current ?? (sound.current = new AudioContext());
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
      const t = audio.currentTime;
      const volume = audio.createGain();
      volume.connect(audio.destination);
      volume.gain.setValueAtTime(0.0001, t);
      volume.gain.exponentialRampToValueAtTime(0.026, t + 0.009);
      volume.gain.setValueAtTime(0.026, t + 0.073);
      volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.139);
      for (const hz of noteFor(key)) {
        const wave = audio.createOscillator();
        wave.frequency.value = hz;
        wave.connect(volume);
        wave.start(t);
        wave.stop(t + 0.15);
      }
    } catch {
      /* The keypad also works without sound. */
    }
  }
  const press = useCallback((key: Digit) => {
    studio.current?.press(key);
    play(key);
    setDigits((prev) => dialNumber(prev, key));
    setPicked(false);
    studio.current?.lift(false);
    clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(
      () => setDigits((value) => (value.endsWith('1998') ? value : '')),
      7500,
    );
  }, []);
  function answer() {
    setPicked(true);
    studio.current?.lift(true);
    clearTimeout(wakeTimer.current);
    wakeTimer.current = window.setTimeout(() => {
      setPicked(false);
      studio.current?.lift(false);
    }, 5000);
  }
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let disposed = false,
      visible = false,
      requested = false;
    let timer = 0;
    const updateTime = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      setTime(studioTime(now));
      studio.current?.refresh();
      timer = window.setTimeout(updateTime, 60005 - now.getSeconds() * 1000 - now.getMilliseconds());
    };
    const update = () => {
      const active = !document.hidden && visible;
      if (!requested && active) {
        requested = true;
        import('./desk-phone')
          .then(({ createDeskPhone }) => {
            if (disposed) return;
            studio.current = createDeskPhone({
              canvas: el,
              onDigit: press,
              onHandset: answer,
              onReady: () => setReady(true),
              onError: () => setFailed(true),
            });
            studio.current.active(visible && !document.hidden);
          })
          .catch(() => {
            if (!disposed) setFailed(true);
          });
      }
      studio.current?.active(active);
    };
    const visibility = () => {
      updateTime();
      update();
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        update();
      },
      { rootMargin: '70px' },
    );
    observer.observe(el);
    updateTime();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      window.clearTimeout(timer);
      clearTimeout(resetTimer.current);
      clearTimeout(wakeTimer.current);
      studio.current?.dispose();
      studio.current = null;
      const audio = sound.current;
      if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
      sound.current = null;
    };
  }, [press]);
  useEffect(() => {
    studio.current?.digits(digits);
  }, [digits, ready]);
  useEffect(() => {
    if (secret) {
      portal.current?.focus({ preventScroll: true });
      portal.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [secret]);
  const values = digits.slice(-9);
  return (
    <div className={css.booth} data-active={ready && !failed} data-secret={secret}>
      <div className={css.cord} aria-hidden="true" />
      <div className={css.stage}>
        <div aria-hidden="true" className={css.poster} />
        <canvas
          ref={canvas}
          aria-hidden="true"
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse') studio.current?.pointer(event.clientX, event.clientY);
          }}
          onPointerLeave={() => studio.current?.reset()}
          onClick={(event) => studio.current?.click(event.clientX, event.clientY)}
        />
      </div>
      <div className={css.city}>
        <time dateTime={time?.clock}>{time?.clock ?? '--:--'}</time>
        <span>Puebla de la Calzada</span>
      </div>
      <div className={css.signal}>
        <span data-lit={time?.active} /> {time?.next ?? 'Hora peninsular'}
      </div>
      <div className={css.display}>
        {secret ? (
          <Link ref={portal} href="/lab/1998" className={css.secret}>
            Línea 1998 · Entrar <ArrowUpRight size={17} />
          </Link>
        ) : picked ? (
          <a href="tel:+34684739091" className={css.answer}>
            <PhoneCall size={16} /> Llamar a Latech
          </a>
        ) : (
          <button
            ref={activator}
            className={css.try}
            type="button"
            onClick={() => setKeypad((v) => !v)}
            aria-expanded={keypad}
            aria-controls="telefono-teclado"
          >
            {keypad ? 'Cerrar teclado' : digits ? 'Extensión ' + values : 'Prueba a marcar 1998'}{' '}
            <span aria-hidden="true">{keypad ? '−' : '+'}</span>
          </button>
        )}
        {(digits || picked) && (
          <button
            type="button"
            className={css.reset}
            aria-label="Reiniciar teléfono"
            onClick={() => {
              setDigits('');
              setPicked(false);
              studio.current?.lift(false);
              requestAnimationFrame(() => activator.current?.focus({ preventScroll: true }));
            }}
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>
      <div
        id="telefono-teclado"
        hidden={!keypad || secret || picked}
        className={css.keypad}
        role="group"
        aria-label="Teclado de prueba"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setKeypad(false);
            activator.current?.focus({ preventScroll: true });
          } else if (keys.includes(event.key as Digit)) {
            event.preventDefault();
            press(event.key as Digit);
          }
        }}
      >
        <output>{digits || 'Marca 1998'}</output>
        {keys.map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => press(n)}
            aria-label={n === '*' ? 'Borrar última cifra' : n === '#' ? 'Vaciar' : 'Marcar ' + n}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
