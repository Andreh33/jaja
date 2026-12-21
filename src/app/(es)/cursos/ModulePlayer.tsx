'use client';
import { useState, useRef, useEffect, useEffectEvent, useMemo, useCallback } from 'react';
import {
  ArrowDown,
  Maximize,
  Volume2,
  VolumeX,
  Bookmark,
  BookmarkCheck,
  ArrowLeft,
  ArrowRight,
  Captions,
  Check,
  ChevronDown,
  CirclePlay,
  ListVideo,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  X,
} from 'lucide-react';
import type { Shot } from '@/lib/curso-films';
import { CALL_CONTEXT, PRACTICE_AFTER_VIDEO } from '@/lib/curso-guidance';
import type { ChapterData } from '@/lib/curso-media';
import { timecode as time, speechRows } from '@/lib/curso-timing';
import styles from './player.module.css';
import css from './classroom.module.css';

type Props = {
  moduleId: string;
  stamp: string;
  initialWatched: number;
  initialBookmarks: number[];
  requested: number | null;
  film: Shot[];
  media: ChapterData;
};
const fold = (s: string) =>
  s
    .toLocaleLowerCase('es-ES')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const speeds = [0.75, 1, 1.25, 1.5, 1.75, 2];

export default function ModulePlayer({
  moduleId,
  stamp,
  initialWatched,
  film,
  media,
  initialBookmarks = [],
  requested = null,
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const position = useRef<HTMLDivElement>(null);
  const railTitle = useRef<HTMLHeadingElement>(null);
  // load() emits a pause and a timeupdate at zero. Keep the point from
  // before the failure until the replacement stream has metadata.
  const resume = useRef<{ second: number; play: boolean; speed: number } | null>(null);
  const previous = useRef(initialWatched);
  const markRequest = useRef(0);
  const markQueue = useRef(Promise.resolve());
  const positioned = useRef(false);
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [onlySaved, setOnlySaved] = useState(false);
  const [markStatus, setMarkStatus] = useState<'ready' | 'pending' | 'saved' | 'error'>('ready');
  const [markLimit, setMarkLimit] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [native, setNative] = useState(true);
  const [volume, setVolume] = useState(1);
  const [recovery, setRecovery] = useState<'ready' | 'failed' | 'retrying'>('ready');
  const failed = recovery !== 'ready';
  const [brokenCaptions, setBrokenCaptions] = useState(false);
  const [unsavedSecond, setUnsavedSecond] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [ended, setEnded] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [list, setList] = useState(requested !== null);
  const [query, setQuery] = useState('');
  const [cue, setCue] = useState('');
  const path = '/api/cursos/material/' + moduleId;
  const rows = useMemo(() => speechRows(film, media), [film, media]);
  const canContinue = requested === null && initialWatched > 3 && initialWatched < media.duration - 3;
  const [continueHere, setContinueHere] = useState(canContinue);
  const startingSecond = requested !== null && rows[requested]
    ? rows[requested].second + 0.01
    : canContinue ? initialWatched : 0;
  const [seconds, setSeconds] = useState(startingSecond);
  const chapter = media.offsets.reduce((n, offset, k) => (seconds >= offset ? k : n), 0);
  const sentence = media.lines[chapter].reduce((n, offset, k) => (seconds >= offset ? k : n), 0);
  const filter = fold(query.trim());
  const matches = rows.filter(
    (row) =>
      (!onlySaved || bookmarks.includes(row.index)) &&
      (!filter || fold(row.text + ' ' + row.title).includes(filter)),
  );
  const active = rows.find((row) => row.chapter === chapter && row.phrase === sentence)!;
  const marked = bookmarks.includes(active.index);

  const restore = useCallback(
    (video: HTMLVideoElement) => {
      if (positioned.current || video.readyState < 1 || video.error || recovery === 'failed') return;
      positioned.current = true;
      const pending = resume.current;
      const target = pending?.second ?? startingSecond;
      if (target) video.currentTime = Math.min(target, video.duration);
      if (pending) {
        video.playbackRate = pending.speed;
        resume.current = null;
        setRecovery('ready');
      }
    },
    [startingSecond, recovery],
  );
  useEffect(() => {
    const video = ref.current;
    if (!video || resume.current) return;
    // The metadata or a failed response may arrive before hydration.
    if (video.error) {
      resume.current = { second: startingSecond, play: false, speed: video.playbackRate };
      setRecovery('failed');
    } else restore(video);
  }, [restore, startingSecond]);

  function saveMarks(next: number[]) {
    const id = ++markRequest.current;
    setMarkLimit(false);
    setBookmarks(next);
    setMarkStatus('pending');
    markQueue.current = markQueue.current.then(async () => {
      try {
        const response = await fetch('/api/cursos/progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Latech-Lesson': stamp },
          keepalive: true,
          body: JSON.stringify({ moduleId, bookmarks: next }),
        });
        if (!response.ok) throw Error();
        if (id === markRequest.current) setMarkStatus('saved');
      } catch {
        if (id === markRequest.current) setMarkStatus('error');
      }
    });
  }
  function toggleMark(index: number) {
    if (bookmarks.includes(index)) {
      saveMarks(bookmarks.filter((value) => value !== index));
    } else if (bookmarks.length === 6) setMarkLimit(true);
    else saveMarks([...bookmarks, index]);
  }

  useSubtitles(ref, captions, setCaptions, setCue, setNative);
  useEffect(() => {
    const panel = position.current;
    if (!panel || !list || filter) return;
    const active = panel.querySelector<HTMLElement>('button[aria-current]');
    if (!active) return;
    const top = active.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    if (top < 0 || top + active.offsetHeight > panel.clientHeight - 12) {
      panel.scrollTo({ top: panel.scrollTop + top - 16, behavior: 'smooth' });
    }
  }, [list, chapter, sentence, filter, onlySaved]);

  async function remember(value: number, retrySave = false) {
    const watchedSeconds = Math.floor(value);
    if (watchedSeconds < previous.current || (watchedSeconds === previous.current && !retrySave)) return;
    previous.current = watchedSeconds;
    setUnsavedSecond(null);
    try {
      const response = await fetch('/api/cursos/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Latech-Lesson': stamp },
        body: JSON.stringify({ moduleId, watchedSeconds }),
        keepalive: true,
      });
      if (!response.ok) throw Error();
    } catch {
      // Keep the 8s interval even when offline. An older response must not
      // replace a more recent save or ask us to retry an earlier point.
      if (previous.current === watchedSeconds) setUnsavedSecond(watchedSeconds);
    }
  }
  function update(player: HTMLVideoElement) {
    if (resume.current || player.error) return;
    const t = player.currentTime;
    setSeconds(t);
    if (!player.paused && t - previous.current >= 8) void remember(t);
  }
  function unavailable(video: HTMLVideoElement) {
    if (!resume.current) {
      const second = positioned.current ? video.currentTime || seconds : startingSecond;
      resume.current = { second, play: playing || !video.paused, speed: video.playbackRate };
      setSeconds(second);
    }
    setPlaying(false);
    setBuffering(false);
    setEnded(false);
    setRecovery('failed');
    video.pause();
    if (document.fullscreenElement === video) void document.exitFullscreen().catch(() => {});
  }
  // Some connections remain open without delivering bytes or a media error.
  // Never interrupt an idle preview or a student who paused the lesson.
  const onTimeout = useEffectEvent(() => {
    const video = ref.current;
    if (video && (resume.current || (!video.paused && video.readyState < 3))) unavailable(video);
  });
  useEffect(() => {
    if (recovery !== 'retrying' && !(playing && buffering)) return;
    const timer = window.setTimeout(() => onTimeout(), 20000);
    return () => window.clearTimeout(timer);
  }, [recovery, playing, buffering]);
  function retry() {
    const video = ref.current;
    const pending = resume.current;
    if (!video || recovery !== 'failed' || !pending) return;
    positioned.current = false;
    setRecovery('retrying');
    setCue('');
    video.defaultPlaybackRate = pending.speed;
    video.load();
    if (pending.play) void video.play().catch(() => setPlaying(false));
  }
  function openTranscript() {
    setList(true);
    requestAnimationFrame(() => {
      railTitle.current?.focus({ preventScroll: true });
      railTitle.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }
  function seek(t: number, play = false) {
    const video = ref.current;
    if (!video || failed) return;
    setContinueHere(false);
    setEnded(false);
    // A click can precede loadedmetadata. Let the browser use this explicit
    // seek, instead of restoring the saved point over the user's choice.
    positioned.current = true;
    video.currentTime = Math.max(0, Math.min(media.duration, t));
    update(video);
    if (play) void video.play().catch(() => {});
  }
  function go(i: number) {
    seek(media.offsets[i] + 0.05, true);
  }
  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) {
      if (ended) seek(0);
      else if (continueHere) seek(initialWatched);
      void video.play().catch(() => {});
    } else video.pause();
  }
  async function fullScreen() {
    const video = ref.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!video || failed) return;
    try {
      if (video.requestFullscreen) await video.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else setNative(true);
    } catch {
      setNative(true);
    }
  }
  function skip(delta: number) {
    seek((ref.current?.currentTime ?? 0) + delta);
  }
  const current = film[chapter];
  const destination = moduleId === 'modulo-0' || moduleId === 'modulo-1' ? '#pizarra' : '#ensayo';
  const nextStep = destination === '#pizarra' ? 'Abrir la pizarra' : 'Ir al ensayo';
  return (
    <section id="clase" className={styles.player} aria-label="Clase en vídeo">
      {moduleId === 'modulo-1' && (
        <p className={styles.context}>
          <strong>Antes de escuchar la llamada</strong> {CALL_CONTEXT}
        </p>
      )}
      <div className={styles.viewer}>
        <div className={styles.stage}>
          <div className={styles.screen}>
            <video
              ref={ref}
              controls={native && !failed && !ended}
              playsInline
              preload="metadata"
              aria-label="Vídeo de la clase"
              onVolumeChange={(event) => {
                setVolume(event.currentTarget.volume);
                setMuted(event.currentTarget.muted || event.currentTarget.volume === 0);
              }}
              poster={path + '.webp'}
              src={path + '.mp4'}
              onLoadedMetadata={(event) => {
                setNative(false);
                restore(event.currentTarget);
              }}
              onPlay={() => {
                for (const clip of document.querySelectorAll<HTMLAudioElement>('#main-content audio'))
                  if (!clip.paused) clip.pause();
                setPlaying(true);
                setContinueHere(false);
                setEnded(false);
              }}
              onWaiting={() => setBuffering(true)}
              onPlaying={() => setBuffering(false)}
              onPause={(event) => {
                if (event.currentTarget.error || resume.current) return;
                setPlaying(false);
                setBuffering(false);
                void remember(event.currentTarget.currentTime);
              }}
              onEnded={(event) => {
                setPlaying(false);
                setBuffering(false);
                setEnded(true);
                if (document.fullscreenElement === event.currentTarget)
                  void document.exitFullscreen().catch(() => {});
                void remember(media.duration);
              }}
              onTimeUpdate={(event) => update(event.currentTarget)}
              onRateChange={(event) => {
                if (!resume.current) setSpeed(event.currentTarget.playbackRate);
              }}
              onError={(event) => {
                if (event.target === event.currentTarget) unavailable(event.currentTarget);
              }}
            >
              <track
                kind="captions"
                src={path + '.vtt'}
                srcLang="es"
                label="Español"
                onLoad={() => setBrokenCaptions(false)}
                onError={() => setBrokenCaptions(true)}
              />
            </video>
            {playing && buffering && !failed && (
              <span role="status" className={styles.buffering}>Cargando vídeo…</span>
            )}
            {!failed && !ended && !native && (
              <button
                type="button"
                className={styles.onScreen}
                onClick={toggle}
                aria-label={playing ? 'Pausar clase' : 'Reproducir clase'}
              >
                {!playing && !seconds && (
                  <span className={styles.launch}>
                    <Play size={22} fill="currentColor" />
                  </span>
                )}
              </button>
            )}
            {(failed || ended) && (
              <div
                className={styles.overlay}
                style={{ backgroundImage: 'url(/district/backdrops/' + current.project + '.webp)' }}
              >
                <div role="status">
                  <small>
                    {failed ? 'Vídeo en pausa' : 'Fin del vídeo'} · {time(ended ? media.duration : seconds)}
                  </small>
                  <strong>
                    {failed
                      ? recovery === 'retrying' ? 'Recuperando el vídeo…' : 'No se pudo cargar el vídeo'
                      : PRACTICE_AFTER_VIDEO[moduleId] ?? 'Ahora te toca a ti'}
                  </strong>
                </div>
                <div className={styles.overlayActions}>
                  {failed ? (
                    <>
                      <button type="button" disabled={recovery === 'retrying'} onClick={retry}>
                        <RotateCw size={16} /> Reintentar
                      </button>
                      <button type="button" onClick={openTranscript}>
                        Ver transcripción
                      </button>
                    </>
                  ) : (
                    <>
                      <a href={destination}>{nextStep} <ArrowDown size={16} /></a>
                      <button type="button" onClick={() => seek(0, true)}>
                        <RotateCcw size={16} /> Repetir
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
          {!failed && (
            <div className={styles.segments} aria-label="Recorrido de la clase">
              {media.offsets.map((from, i) => {
                const duration = (media.offsets[i + 1] ?? media.duration) - from;
                const played = Math.min(100, Math.max(0, (100 * (seconds - from)) / duration));
                return (
                  <button
                    type="button"
                    key={i}
                    style={{ flexGrow: duration }}
                    title={film[i].title}
                    aria-label={'Ir al capítulo ' + (i + 1)}
                    onClick={() => go(i)}
                  >
                    <span>
                      <i style={{ transform: 'scaleX(' + played / 100 + ')' }} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {!failed && (
            <input
              className={styles.scrub}
              type="range"
              min={0}
              step={0.1}
              max={media.duration}
              value={Math.min(seconds, media.duration)}
              style={{
                background:
                  'linear-gradient(to right,#73daf2 ' +
                  Math.min(100, (seconds / media.duration) * 100) +
                  '%, #294b5d 0%) center/100% 3px no-repeat',
              }}
              aria-label="Posición en la clase"
              aria-valuetext={time(seconds) + ' de ' + time(media.duration)}
              onChange={(event) => seek(Number(event.currentTarget.value))}
            />
          )}
          {!failed && !ended && captions && (
            <div className={styles.subtitles} data-empty={!cue && !brokenCaptions}>
              {brokenCaptions ? current.lines[sentence] : cue || (!playing ? current.caption : '')}
            </div>
          )}
          <div className={styles.controls}>
            <div className={styles.media}>
              <button
                type="button"
                disabled={failed}
                aria-label={playing ? 'Pausar' : 'Reproducir'}
                onClick={toggle}
              >
                {playing ? <Pause size={17} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              </button>
              <button
                type="button"
                disabled={failed}
                aria-label="Retroceder diez segundos"
                onClick={() => skip(-10)}
              >
                <RotateCcw size={17} />
              </button>
              <button
                type="button"
                disabled={failed}
                aria-label="Avanzar diez segundos"
                onClick={() => skip(10)}
              >
                <RotateCw size={17} />
              </button>
              <span>
                {time(seconds)} / {time(media.duration)}
              </span>
            </div>
            <div className={styles.media}>
              <div className={styles.volume}>
                <button
                  type="button"
                  disabled={failed}
                  aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                  onClick={() => {
                    const video = ref.current;
                    if (!video) return;
                    if (muted && !video.volume) video.volume = 1;
                    video.muted = !muted;
                  }}
                >
                  {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  disabled={failed}
                  value={muted ? 0 : volume}
                  aria-label="Volumen"
                  onChange={(event) => {
                    const video = ref.current;
                    if (!video) return;
                    video.muted = false;
                    video.volume = Number(event.currentTarget.value);
                  }}
                />
              </div>
              <label>
                <select
                  aria-label="Velocidad de reproducción"
                  disabled={failed}
                  value={speed}
                  onChange={(event) => {
                    if (ref.current) ref.current.playbackRate = Number(event.currentTarget.value);
                  }}
                >
                  {speeds.map((n) => (
                    <option key={n} value={n}>
                      {n.toString().replace('.', ',')}×
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                aria-label="Subtítulos"
                disabled={failed}
                aria-pressed={captions}
                onClick={() => setCaptions(!captions)}
              >
                <Captions size={18} />
                <span>Subtítulos</span>
              </button>
              <button
                type="button"
                disabled={failed}
                aria-label="Pantalla completa"
                onClick={() => void fullScreen()}
              >
                <Maximize size={16} />
              </button>
            </div>
          </div>
          {continueHere && !failed && (
            <div className={styles.resume}>
              <button type="button" className={css.textLink} onClick={() => seek(initialWatched, true)}>
                <CirclePlay size={17} /> Retomar en {time(initialWatched)}
              </button>
              <button type="button" onClick={() => go(0)}>
                Ver desde el inicio
              </button>
            </div>
          )}
          <div className={styles.save}>
            <button
              type="button"
              className={css.textLink}
              aria-pressed={marked}
              aria-label="Guardar frase actual"
              onClick={() => toggleMark(active.index)}
            >
              {marked ? (
                <>
                  <BookmarkCheck size={16} />{' '}
                  {markStatus === 'error' || markStatus === 'pending' ? 'Frase marcada' : 'Frase guardada'}
                </>
              ) : (
                <>
                  <Bookmark size={16} /> Guardar frase
                </>
              )}
            </button>
            {bookmarks.length > 0 && (
              <button
                type="button"
                className={styles.showSaved}
                aria-pressed={list && onlySaved}
                onClick={() => {
                  setList(true);
                  setOnlySaved(!list || !onlySaved);
                  setQuery('');
                }}
              >
                Mis frases · {bookmarks.length}
              </button>
            )}
            {!ended && (
              <a href={destination} className={css.textLink} onClick={() => ref.current?.pause()}>
                {nextStep} <ArrowDown size={16} />
              </a>
            )}
          </div>
          <div role="status" className={styles.notice}>
            {markLimit && <div>Puedes guardar seis frases por clase. Quita una para añadir otra.</div>}
            {markStatus === 'pending' ? (
              'Guardando frases…'
            ) : markStatus === 'error' ? (
              <>
                No se actualizaron tus frases.{' '}
                <button type="button" onClick={() => saveMarks(bookmarks)}>
                  Reintentar guardar frases
                </button>
              </>
            ) : null}
            {unsavedSecond !== null && (
              <div>
                No se guardó la posición {time(unsavedSecond)}.{' '}
                <button type="button" onClick={() => void remember(unsavedSecond, true)}>
                  Reintentar guardar posición
                </button>
              </div>
            )}
          </div>
        </div>
        <aside className={styles.rail}>
          <div className={styles.titles}>
            <h2 ref={railTitle} tabIndex={-1}>{list ? (onlySaved ? 'Mis frases' : 'Transcripción') : 'Capítulos'}</h2>
            <button
              type="button"
              aria-label={list ? 'Volver a los capítulos' : 'Leer la transcripción'}
              aria-pressed={list}
              onClick={() => {
                setList(!list);
                setQuery('');
                setOnlySaved(false);
              }}
            >
              {list ? (
                <>
                  <ListVideo size={16} /> Capítulos
                </>
              ) : (
                <>
                  Leer la transcripción <ChevronDown size={15} />
                </>
              )}
            </button>
          </div>
          {!list ? (
            <nav className={styles.chapters} aria-label="Capítulos del vídeo">
              {film.map((shot, i) => (
                <button
                  type="button"
                  key={shot.title}
                  disabled={failed}
                  aria-current={i === chapter ? 'step' : undefined}
                  onClick={() => go(i)}
                >
                  <span>
                    {i === chapter && playing ? (
                      <i className={styles.wave}>
                        <b />
                        <b />
                        <b />
                      </i>
                    ) : i < chapter ? (
                      <Check size={16} />
                    ) : (
                      String(i + 1).padStart(2, '0')
                    )}
                  </span>
                  <span>
                    <strong>{shot.title}</strong>
                    <small>{shot.caption}</small>
                  </span>
                  <time>{time(media.offsets[i])}</time>
                </button>
              ))}
            </nav>
          ) : (
            <div className={styles.transcript}>
              {onlySaved && (
                <button type="button" className={styles.showAll} onClick={() => setOnlySaved(false)}>
                  <ListVideo size={15} /> Toda la transcripción
                </button>
              )}
              <label className={styles.find}>
                <Search size={16} />
                <input
                  type="search"
                  aria-label="Buscar en la transcripción"
                  placeholder={onlySaved ? 'Buscar en mis frases' : 'Buscar una frase'}
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                />
                {query && (
                  <button type="button" aria-label="Limpiar búsqueda" onClick={() => setQuery('')}>
                    <X size={15} />
                  </button>
                )}
              </label>
              {filter && (
                <small role="status">{matches.length === 1 ? '1 frase' : matches.length + ' frases'}</small>
              )}
              <div className={styles.scroll} ref={position}>
                {matches.map(({ chapter: i, phrase: j, text, title, second, index }, k) => (
                  <div key={i + '-' + j}>
                    {matches[k - 1]?.chapter !== i && <h3>{title}</h3>}
                    <div className={styles.spoken}>
                      <button
                        type="button"
                        disabled={failed}
                        aria-current={i === chapter && j === sentence ? 'step' : undefined}
                        onClick={() => seek(second + 0.01, true)}
                      >
                        <time>{time(second)}</time>
                        {text}
                      </button>
                      <button
                        type="button"
                        aria-pressed={bookmarks.includes(index)}
                        title={bookmarks.includes(index) ? 'Quitar de mis frases' : 'Guardar frase'}
                        aria-label={'Guardar frase en ' + time(second)}
                        onClick={() => toggleMark(index)}
                      >
                        {bookmarks.includes(index) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                      </button>
                    </div>
                  </div>
                ))}
                {!matches.length && (
                  <p>
                    {onlySaved && !bookmarks.length
                      ? 'Aún no has guardado ninguna frase.'
                      : 'Prueba con otra palabra.'}
                  </p>
                )}
              </div>
            </div>
          )}
          <div className={styles.change}>
            <small>{media.voice} · Voz sintética</small>
            <button
              type="button"
              disabled={chapter === 0 || failed}
              aria-label="Capítulo anterior"
              onClick={() => go(chapter - 1)}
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              disabled={chapter === film.length - 1 || failed}
              aria-label="Capítulo siguiente"
              onClick={() => go(chapter + 1)}
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}

function captionMode(track: TextTrack, mode: TextTrackMode) {
  if (track.mode !== mode) track.mode = mode;
}

function useSubtitles(
  ref: React.RefObject<HTMLVideoElement | null>,
  captions: boolean,
  setCaptions: (value: boolean) => void,
  setCue: (value: string) => void,
  setNative: (value: boolean) => void,
) {
  useEffect(() => {
    const video = ref.current;
    const track = video?.textTracks[0];
    if (!video || !track) return;
    const update = () => {
      const active = track.activeCues?.[0] as VTTCue | undefined;
      setCue(track.mode === 'showing' ? '' : (active?.text.replaceAll('\n', ' ') ?? ''));
    };
    function adjust() {
      if (!track || !video) return;
      const native =
        document.fullscreenElement === video ||
        Boolean(
          (video as HTMLVideoElement & { webkitDisplayingFullscreen?: boolean }).webkitDisplayingFullscreen,
        );
      setNative(native);
      captionMode(track, !captions ? 'disabled' : native ? 'showing' : 'hidden');
      update();
    }
    const change = () => {
      setCaptions(track.mode !== 'disabled');
      update();
    };
    track.addEventListener('cuechange', update);
    video.textTracks.addEventListener('change', change);
    document.addEventListener('fullscreenchange', adjust);
    video.addEventListener('webkitbeginfullscreen', adjust);
    video.addEventListener('webkitendfullscreen', adjust);
    adjust();
    return () => {
      track.removeEventListener('cuechange', update);
      video.textTracks.removeEventListener('change', change);
      document.removeEventListener('fullscreenchange', adjust);
      video.removeEventListener('webkitbeginfullscreen', adjust);
      video.removeEventListener('webkitendfullscreen', adjust);
    };
  }, [ref, captions, setCaptions, setCue, setNative]);
}
