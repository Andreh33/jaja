'use client';

import { AudioLines, Captions, ChevronDown, Pause, Play, RotateCcw, RotateCw, Waves } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { attachVoiceArt, cueAt, positionForKey, readEnvelope, timeline } from './AudioPlayerArt';
import styles from './AudioPlayer.module.css';

type Cue = { at: number; who: string; line: string; chapter?: string };
type Demo = {
  src: string;
  duration: number;
  envelope: string;
  cues: readonly Cue[];
  accent?: string;
  children?: ReactNode;
};

function stamp(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function spokenTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return (
    (minutes ? minutes + (minutes === 1 ? ' minuto y ' : ' minutos y ') : '') +
    rest +
    (rest === 1 ? ' segundo' : ' segundos')
  );
}

const rates = [0.75, 1, 1.25, 1.5, 2];
const rateLabel = (rate: number) => String(rate).replace('.', ',') + '×';

function waveformPath(wave: Float32Array) {
  return timeline(wave)
    .map((value, index) => {
      const height = Math.max(1.35, Math.min(19, value * value * 31));
      return 'M' + (index * 4 + 2) + ' ' + (22 - height).toFixed(2) + 'v' + (height * 2).toFixed(2);
    })
    .join(' ');
}

export default function AudioPlayer({
  src,
  duration,
  envelope,
  cues,
  children,
  accent = 'var(--accent-ia)',
}: Demo) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const [following, setFollowing] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(duration);
  const [speed, setSpeed] = useState(1);
  const wave = useMemo(() => readEnvelope(envelope), [envelope]);
  const bars = useMemo(() => waveformPath(wave), [wave]);
  const chapters = useMemo(() => cues.filter((cue) => cue.chapter), [cues]);

  useEffect(() => {
    const audio = audioRef.current;
    const canvas = canvasRef.current;
    if (!audio || !canvas) return;
    const detach = attachVoiceArt(canvas, audio, wave);
    const sync = () => setTime(audio.currentTime);
    const meta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setLength(audio.duration);
    };
    const stop = () => {
      setPlaying(false);
      setLoading(false);
      sync();
    };
    const error = () => {
      stop();
      setFailed(true);
      setFollowing(false);
    };
    const start = () => {
      setPlaying(true);
      setFailed(false);
      setLoading(false);
    };
    const waiting = () => {
      if (!audio.paused) setLoading(true);
    };
    const listeners = {
      loadedmetadata: meta,
      durationchange: meta,
      timeupdate: sync,
      seeked: sync,
      play: waiting,
      waiting,
      playing: start,
      pause: stop,
      ended: stop,
      error,
    };
    Object.entries(listeners).forEach(([name, listener]) => audio.addEventListener(name, listener));
    // Metadata or an error may predate React hydration on a warm cache.
    meta();
    if (audio.error) error();
    return () => {
      Object.entries(listeners).forEach(([name, listener]) => audio.removeEventListener(name, listener));
      detach?.();
      audio.pause();
    };
  }, [src, wave]);

  function play() {
    const audio = audioRef.current;
    if (!audio) return;
    if (failed) {
      audio.load();
      audio.playbackRate = speed;
      setFailed(false);
    }
    if (audio.ended) audio.currentTime = 0;
    setLoading(true);
    audio.play().catch((err: unknown) => {
      // Browsers reject an outstanding play() when pause() wins a quick double tap.
      if (audioRef.current !== audio) return;
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (audio.paused) setLoading(false);
        return;
      }
      setLoading(false);
      setFailed(true);
    });
  }

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused || failed) play();
    else audio.pause();
  }

  function seek(target: number) {
    const audio = audioRef.current;
    if (!audio || failed) return;
    audio.currentTime = Math.max(0, Math.min(length, target));
    setTime(audio.currentTime);
  }

  function jump(at: number, active: boolean) {
    if (active && (playing || loading)) {
      audioRef.current?.pause();
      return;
    }
    seek(at);
    play();
  }

  const cue = cues[cueAt(cues, time)];
  useEffect(() => {
    const list = linesRef.current;
    const active = list?.querySelector<HTMLButtonElement>('[aria-current]');
    if (!list || !active || !expanded || !following) return;
    // Scroll this transcript only. Never move the page or steal keyboard focus.
    const top = active.offsetTop - (list.clientHeight - active.offsetHeight) / 2;
    list.scrollTo({ top, behavior: 'smooth' });
  }, [cue, expanded, following]);
  const currentChapter = chapters[cueAt(chapters, time)];
  const position = (100 * Math.min(1, time / length)).toFixed(3) + '%';
  const action = failed ? 'Reintentar' : playing || loading ? 'Pausar' : 'Reproducir';
  const icon =
    playing || loading ? (
      <Pause aria-hidden fill="currentColor" />
    ) : (
      <Play data-play aria-hidden fill="currentColor" />
    );

  return (
    <>
      <section
        id="demo"
        aria-label="Demostración de voz en un restaurante"
        className={styles.studio}
        data-playing={playing || undefined}
      >
        <audio ref={audioRef} src={src} preload="metadata" />
        <div className={styles.stage}>
          <canvas ref={canvasRef} aria-hidden="true" style={{ color: accent }} />
          <button
            type="button"
            className={styles.listen}
            onClick={toggle}
            aria-label={action + ' la llamada de ejemplo'}
          >
            <span className={styles.arcLabel} aria-hidden>
              <AudioLines size={17} />
              <span>Demo de voz</span>
            </span>
            <span className={styles.play} data-loading={loading || undefined}>
              {icon}
            </span>
            <span className={styles.arcEnd} aria-hidden>
              {loading
                ? 'Cargando'
                : playing
                  ? 'En curso'
                  : time >= length
                    ? 'Fin'
                    : time > 0
                      ? 'Pausa'
                      : 'Escuchar'}
            </span>
          </button>
        </div>

        <div className={styles.caption}>
          <small>{cue.who}</small>
          <span key={cue.at}>{cue.line}</span>
        </div>
        <div className={styles.track}>
          <span aria-hidden>{stamp(time)}</span>
          <div className={styles.wave} style={{ '--position': position } as CSSProperties}>
            <svg aria-hidden viewBox="0 0 480 44" preserveAspectRatio="none">
              <path d={bars} stroke="#879aaa" strokeWidth="2.25" strokeLinecap="round" />
              <path
                d={bars}
                stroke={accent}
                strokeWidth="2.25"
                strokeLinecap="round"
                style={{ clipPath: 'inset(0 calc(100% - var(--position)) 0 0)' }}
              />
            </svg>
            <input
              type="range"
              min={0}
              step="0.01"
              max={length}
              value={time}
              disabled={failed}
              aria-label="Posición en la llamada"
              aria-valuetext={spokenTime(time) + ' de ' + spokenTime(length)}
              onChange={(event) => seek(event.currentTarget.valueAsNumber)}
              onKeyDown={(event) => {
                const next = positionForKey(event.key, time, length);
                if (next !== undefined) {
                  event.preventDefault();
                  seek(next);
                }
              }}
            />
          </div>
          <span aria-hidden>{stamp(length)}</span>
        </div>
        <div className={styles.transport}>
          <p>{currentChapter.chapter}</p>
          <div>
            <button
              type="button"
              disabled={failed}
              aria-label="Retroceder 10 segundos"
              onClick={() => seek(time - 10)}
            >
              <RotateCcw aria-hidden />
              <span aria-hidden>10</span>
            </button>
            <button type="button" aria-label={action + ' audio'} onClick={toggle} className={styles.mini}>
              {icon}
            </button>
            <button
              type="button"
              disabled={failed}
              aria-label="Avanzar 10 segundos"
              onClick={() => seek(time + 10)}
            >
              <RotateCw aria-hidden />
              <span aria-hidden>10</span>
            </button>
          </div>
          <label className={styles.speed}>
            <span aria-hidden>{rateLabel(speed)}</span>
            <ChevronDown size={13} aria-hidden />
            <select
              aria-label="Velocidad de reproducción"
              value={speed}
              onChange={(event) => {
                const rate = Number(event.currentTarget.value);
                if (audioRef.current) audioRef.current.playbackRate = rate;
                setSpeed(rate);
              }}
            >
              {rates.map((rate) => (
                <option key={rate} value={rate}>
                  {rateLabel(rate)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {failed && (
          <p className={styles.error} role="alert">
            No se ha podido reproducir el audio. Puedes leer la transcripción o{' '}
            <button type="button" onClick={play}>
              volver a intentarlo
            </button>
            .
          </p>
        )}
        <noscript>
          <a href={src}>Abrir la grabación de la llamada</a>
        </noscript>
      </section>

      {children}
      <section className={styles.explore} aria-labelledby="chapters">
        <h2 id="chapters">Escucha la llamada por partes</h2>
        <div className={styles.chapterList}>
          {chapters.map((chapter) => {
            const active = chapter === currentChapter;
            return (
              <button
                type="button"
                key={chapter.at}
                className={styles.chapter}
                aria-current={active ? 'time' : undefined}
                aria-label={
                  (playing && active ? 'Pausar ' : 'Escuchar ') + chapter.chapter + ' · ' + stamp(chapter.at)
                }
                disabled={failed}
                onClick={() => jump(chapter.at, active)}
              >
                <small>
                  {playing && active ? (
                    <Waves size={16} aria-hidden />
                  ) : (
                    <Play size={13} aria-hidden fill="currentColor" />
                  )}
                  {stamp(chapter.at)}
                </small>
                {chapter.chapter}
              </button>
            );
          })}
        </div>
        <details
          className={styles.sheet}
          id="transcripcion"
          onToggle={(event) => setExpanded(event.currentTarget.open)}
        >
          <summary>
            <span>
              <Captions size={20} aria-hidden />
              Transcripción completa
            </span>
            <ChevronDown size={18} aria-hidden />
          </summary>
          <div className={styles.follow}>
            <button type="button" onClick={toggle} disabled={failed}>
              {icon}
              {action}
            </button>
            <button
              type="button"
              aria-pressed={following}
              onClick={() => setFollowing(!following)}
              disabled={failed}
            >
              Seguir el audio
            </button>
          </div>
          <div
            className={styles.lines}
            ref={linesRef}
            data-lenis-prevent
            onWheel={() => setFollowing(false)}
            onTouchMove={() => setFollowing(false)}
            onKeyDown={() => setFollowing(false)}
            onFocus={(event) => {
              if (event.target.matches(':focus-visible')) setFollowing(false);
            }}
          >
            {cues.map((item) => (
              <button
                type="button"
                key={item.at}
                className={styles.line}
                disabled={failed}
                aria-label={
                  (playing && item === cue ? 'Pausar' : 'Escuchar') +
                  ' desde ' +
                  stamp(item.at) +
                  '. ' +
                  item.who +
                  '. ' +
                  item.line
                }
                aria-current={item === cue ? 'time' : undefined}
                onClick={() => jump(item.at, item === cue)}
              >
                <small>{stamp(item.at)}</small>
                <small>{item.who}</small>
                <span>{item.line}</span>
              </button>
            ))}
          </div>
        </details>
        <p className={styles.note}>
          Grabación de demostración editada para acortar las pausas y retirar datos personales. Los precios y
          horarios son parte del ejemplo.
        </p>
      </section>
    </>
  );
}
