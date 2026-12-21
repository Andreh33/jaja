'use client';
import { usePlaybackGuard } from './usePlaybackGuard';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import type { SalesWave } from '@/lib/ventas/grabaciones';
import s from './track.module.css';

type Props = { id: string; clip?: SalesWave; label: string; short?: boolean; onFinish?: () => void };
const format = (t: number) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export default function Track({ id, clip, label, short = false, onFinish }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<'ready' | 'playing' | 'paused' | 'end' | 'failed' | 'loading'>(
    'ready',
  );
  const [elapsed, setElapsed] = useState(0);
  const [rate, setRate] = useState(1);
  const run = useRef(0);
  const playing = status === 'playing' || status === 'loading';
  const timeout = useCallback(() => {
    ++run.current;
    setStatus('failed');
  }, []);
  usePlaybackGuard(audio, playing, timeout, id);
  const ends = clip?.duration ?? 0;
  useEffect(() => {
    const player = audio.current;
    const seq = run;
    return () => {
      ++seq.current;
      player?.pause();
    };
  }, []);
  async function toggle() {
    const a = audio.current;
    if (!a) return;
    const n = ++run.current;
    if (playing) {
      a.pause();
      setStatus('paused');
      return;
    }
    document
      .querySelectorAll<HTMLMediaElement>('#main-content audio, #main-content video')
      .forEach((el) => {
        if (el !== a && !el.paused) el.pause();
      });
    try {
      if (!a.hasAttribute('src') || status === 'failed') {
        a.src = '/api/cursos/ventas/' + id + '.mp3';
        if (status === 'failed') a.load();
      }
      if (status === 'end') a.currentTime = 0;
      a.playbackRate = rate;
      setStatus('loading');
      await a.play();
    } catch (error) {
      if (n === run.current)
        setStatus(error instanceof DOMException && error.name === 'AbortError' ? 'paused' : 'failed');
    }
  }
  if (!clip) return null;
  const command =
    status === 'end'
      ? 'Volver a oír'
      : playing
        ? 'Pausar'
        : status === 'paused'
          ? 'Continuar'
          : status === 'failed'
            ? 'Reintentar'
            : 'Escuchar';
  return (
    <div className={s.wrap} data-short={short} data-sound={status}>
      <audio
        ref={audio}
        preload="none"
        onPlaying={() => setStatus('playing')}
        onEnded={() => {
          setStatus('end');
          setElapsed(ends);
          onFinish?.();
        }}
        onPause={(e) => {
          if (e.currentTarget.hasAttribute('src') && !e.currentTarget.ended && !e.currentTarget.error) {
            ++run.current;
            setStatus('paused');
          }
        }}
        onError={(e) => {
          if (e.currentTarget.hasAttribute('src')) setStatus('failed');
        }}
        onTimeUpdate={(e) => setElapsed(e.currentTarget.currentTime)}
      />
      <div className={s.row}>
        <button
          type="button"
          className={s.toggle}
          onClick={toggle}
          aria-label={command + ' ' + label}
          title={command + ' ' + label}
        >
          {playing ? (
            <Pause size={15} fill="currentColor" />
          ) : status === 'end' || status === 'failed' ? (
            <RotateCcw size={15} />
          ) : (
            <Play size={14} fill="currentColor" />
          )}
          <span>
            {command} {label}
          </span>
        </button>
        {!short && (
          <div className={s.waves} data-playing={playing} aria-hidden="true">
            {clip.levels.map((v, i) => (
              <i
                key={i}
                style={{
                  height: Math.max(7, v) + '%',
                  opacity: elapsed > (i / clip.levels.length) * ends ? 1 : 0.32,
                }}
              />
            ))}
          </div>
        )}
        <span className={s.time}>
          {format(playing || status === 'paused' ? elapsed : Math.round(ends))}
        </span>
        {!short && (
          <button
            type="button"
            className={s.rate}
            title="Velocidad de voz"
            aria-label={'Velocidad de voz, ' + rate + ' veces'}
            onClick={() => {
              const next = rate === 1 ? 0.85 : rate === 0.85 ? 1.15 : 1;
              if (audio.current) audio.current.playbackRate = next;
              setRate(next);
            }}
          >
            {String(rate).replace('.', ',')}×
          </button>
        )}
      </div>
      {status === 'failed' && (
        <small role="status">
          <Volume2 size={14} /> No ha cargado el audio. Puedes reintentarlo o leer el texto.
        </small>
      )}
    </div>
  );
}
