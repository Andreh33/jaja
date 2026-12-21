'use client';
import { usePlaybackGuard } from './usePlaybackGuard';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward, RotateCcw, MicOff, Check } from 'lucide-react';
import type { Scene } from '@/lib/ventas/escenarios';
import type { Waves } from '@/lib/ventas/grabaciones';
import { playlist, lineAt } from '@/lib/ventas/escucha';
import type { VoiceLine } from '@/lib/ventas/escucha';
import Sketch from './Sketch';
import { caseFrom } from '@/lib/ventas/routing';
import s from './visit.module.css';

const names = { cliente: 'Cliente', latech: 'Comercial de Latech', reaccion: 'Reacción del cliente' };
const steps = ['Abrir', 'Investigar', 'Demostrar', 'Comprobar', 'Acordar'];
const fmt = (n: number) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
type Status = 'idle' | 'loading' | 'playing' | 'pause' | 'yourTurn' | 'ended' | 'error';
export default function Visit({
  data,
  clips,
  onLine,
}: {
  data: Scene;
  clips: Waves;
  onLine: (line: VoiceLine) => void;
}) {
  const { sequence, duration } = useMemo(() => playlist(data, clips), [data, clips]);
  const audio = useRef<HTMLAudioElement>(null);
  const run = useRef(0);
  const index = useRef(0);
  const [position, setPosition] = useState(0);
  const [time, setTime] = useState(0);
  const [rate, setRate] = useState(1);
  const [practice, setPractice] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const current = sequence[position];
  const playing = status === 'playing' || status === 'loading';
  const timeout = useCallback(() => {
    ++run.current;
    setStatus('error');
  }, []);
  usePlaybackGuard(audio, playing, timeout, current.id);
  const label = playing
    ? 'Pausar'
    : status === 'ended'
      ? 'Escuchar de nuevo'
      : status === 'error'
        ? 'Reintentar'
        : status === 'yourTurn'
          ? 'Oír a Latech'
          : status === 'pause'
            ? 'Continuar'
            : 'Escuchar visita';
  useEffect(() => {
    const a = audio.current;
    const r = run;
    return () => {
      ++r.current;
      a?.pause();
      a?.removeAttribute('src');
      a?.load();
    };
  }, []);
  function stop() {
    ++run.current;
    audio.current?.pause();
    setStatus('pause');
  }
  function go(to: number, play = true, offset = 0) {
    const a = audio.current;
    const next = sequence[to];
    if (!a || !next) return;
    const n = ++run.current;
    const path = '/api/cursos/ventas/' + next.id + '.mp3';
    const swap = a.getAttribute('src') !== path || a.error;
    index.current = to;
    onLine(next);
    setPosition(to);
    setTime(offset);
    if (swap) {
      a.src = path;
      a.load();
    }
    if (Math.abs(a.currentTime - offset) > 0.01) a.currentTime = offset;
    a.playbackRate = rate;
    if (!play) {
      a.pause();
      setStatus('pause');
      return;
    }
    setStatus('loading');
    a.play().catch((err) => {
      if (n === run.current)
        setStatus(
          err instanceof DOMException && (err.name === 'AbortError' || err.name === 'NotAllowedError')
            ? 'pause'
            : 'error',
        );
    });
  }
  function toggle() {
    if (playing) return stop();
    if (status === 'ended') go(0);
    else if (status === 'yourTurn') go(position + 1);
    else go(position, true, status === 'error' ? 0 : time);
  }
  function end() {
    if (index.current !== position) return;
    setTime(current.duration);
    if (position === sequence.length - 1) {
      setStatus('ended');
      return;
    }
    if (practice && current.role === 'cliente') {
      setStatus('yourTurn');
      return;
    }
    go(position + 1);
  }
  function seek(sec: number) {
    const ix = lineAt(sequence, sec),
      line = sequence[ix];
    go(ix, playing, Math.min(Math.max(0, line.duration - 0.06), Math.max(0, sec - line.start)));
  }
  function cycle() {
    const next = rate === 1 ? 0.85 : rate === 0.85 ? 1.15 : 1;
    if (audio.current) audio.current.playbackRate = next;
    setRate(next);
  }
  return (
    <div className={s.visit}>
      <audio
        ref={audio}
        preload="none"
        onPlaying={() => setStatus('playing')}
        onEnded={end}
        onPause={(e) => {
          if (
            index.current === position &&
            e.currentTarget.hasAttribute('src') &&
            !e.currentTarget.ended &&
            !e.currentTarget.error &&
            e.currentTarget.paused &&
            status === 'playing'
          )
            setStatus('pause');
        }}
        onError={(e) => {
          if (e.currentTarget.hasAttribute('src')) setStatus('error');
        }}
        onTimeUpdate={(e) => {
          if (index.current === position) setTime(Math.min(current.duration, e.currentTarget.currentTime));
        }}
      />
      <div className={s.top}>
        <span>Visita modelo · {fmt(duration)}</span>
        <div>
          <button
            type="button"
            onClick={() => {
              setPractice(!practice);
              if (status === 'yourTurn') go(position + 1, false);
            }}
            aria-pressed={practice}
          >
            {practice ? <Check size={16} /> : <MicOff size={16} />} Pausa para responder
          </button>
        </div>
      </div>
      <div className={s.route} aria-label="Ir a un punto de la visita">
        {steps.map((t, i) => (
          <button
            type="button"
            key={t}
            aria-current={current.step === i ? 'step' : undefined}
            onClick={() => go(i * 3)}
          >
            <span>0{i + 1}</span> {t}
          </button>
        ))}
      </div>
      <div className={s.script}>
        <section aria-live="polite">
          <div className={s.voices}>
            <h3>{names[current.role]}</h3>
            <span>
              {position + 1} / {sequence.length}
            </span>
          </div>
          <blockquote key={current.id}>«{current.text}»</blockquote>
          {status === 'yourTurn' && (
            <div className={s.pause}>
              Tu turno. Contesta en voz alta. Pulsa «Oír a Latech» cuando quieras comparar.
            </div>
          )}
          {status === 'error' && (
            <div className={s.pause} role="status">
              No se ha podido reproducir esta frase. Reintenta o avanza con las flechas.
            </div>
          )}
          {status === 'ended' && (
            <div className={s.pause}>Fin de la visita. Ahora prueba a llevar tú la conversación.</div>
          )}
        </section>
        <div className={s.deck}>
          <div className={s.row}>
            <span>{fmt(current.start + time)}</span>
            <input
              type="range"
              min="0"
              max={duration}
              value={current.start + time}
              step=".1"
              aria-valuetext={fmt(current.start + time) + ' de ' + fmt(duration)}
              aria-label="Posición en la visita"
              onChange={(e) => seek(Number(e.target.value))}
            />
            <span>{fmt(duration)}</span>
          </div>
          <div className={s.controls}>
            <button
              type="button"
              aria-label="Frase anterior"
              disabled={position === 0}
              onClick={() => go(position - 1)}
            >
              <SkipBack size={18} />
            </button>
            <button type="button" className={s.play} onClick={toggle}>
              {playing ? (
                <Pause size={15} />
              ) : status === 'ended' || status === 'error' ? (
                <RotateCcw size={15} />
              ) : (
                <Play size={15} />
              )}{' '}
              {label}
            </button>
            <button
              type="button"
              aria-label="Frase siguiente"
              disabled={position === sequence.length - 1}
              onClick={() => go(position + 1)}
            >
              <SkipForward size={18} />
            </button>
            <button type="button" aria-label="Cambiar velocidad de visita" onClick={cycle}>
              {String(rate).replace('.', ',')}×
            </button>
          </div>
        </div>
      </div>
      <div className={s.cue}>
        <Sketch id={caseFrom(data.id)} step={current.step} role={current.role} />
      </div>
      <p>
        Escucha los cinco momentos de la visita. Activa la pausa si quieres responder después de cada
        pregunta. No se usa el micrófono.
      </p>
      <details className={s.words}>
        <summary>Diálogo completo</summary>
        {sequence.map((line, i) => (
          <button
            type="button"
            key={line.id}
            aria-current={i === position ? 'true' : undefined}
            onClick={() => go(i)}
          >
            <span>
              {fmt(line.start)} <Play size={13} />
            </span>
            <div>
              <strong>{names[line.role]}</strong>
              {line.text}
            </div>
          </button>
        ))}
      </details>
    </div>
  );
}
