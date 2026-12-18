'use client';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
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
  const previous = useRef(initialWatched);
  const markRequest = useRef(0);
  const markQueue = useRef(Promise.resolve());
  const positioned = useRef(false);
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [onlySaved, setOnlySaved] = useState(false);
  const [markStatus, setMarkStatus] = useState<'ready' | 'pending' | 'saved' | 'error' | 'max'>('ready');
  const [chapter, setChapter] = useState(0);
  const [sentence, setSentence] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [native, setNative] = useState(true);
  const [volume, setVolume] = useState(1);
  const [failed, setFailed] = useState(false);
  const [brokenCaptions, setBrokenCaptions] = useState(false);
  const [savingError, setSavingError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [list, setList] = useState(requested !== null);
  const [query, setQuery] = useState('');
  const [cue, setCue] = useState('');
  const [continueHere, setContinueHere] = useState(
    requested === null && initialWatched > 3 && initialWatched < media.duration - 3,
  );
  const path = '/api/cursos/material/' + moduleId;
  const rows = useMemo(() => speechRows(film, media), [film, media]);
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
      if (positioned.current || video.readyState < 1) return;
      positioned.current = true;
      if (requested !== null && rows[requested]) video.currentTime = rows[requested].second + 0.01;
      else if (continueHere) video.currentTime = initialWatched;
    },
    [rows, requested, continueHere, initialWatched],
  );
  useEffect(() => {
    if (ref.current) restore(ref.current);
  }, [restore]);

  function saveMarks(next: number[]) {
    const id = ++markRequest.current;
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
    } else if (bookmarks.length === 6) setMarkStatus('max');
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

  async function remember(value: number) {
    const watchedSeconds = Math.floor(value);
    if (watchedSeconds <= previous.current) return;
    previous.current = watchedSeconds;
    try {
      const response = await fetch('/api/cursos/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Latech-Lesson': stamp },
        body: JSON.stringify({ moduleId, watchedSeconds }),
        keepalive: true,
      });
      if (!response.ok) throw Error();
      setSavingError(false);
    } catch {
      if (previous.current === watchedSeconds) previous.current = Math.max(0, watchedSeconds - 8);
      setSavingError(true);
    }
  }
  function update(player: HTMLVideoElement) {
    const t = player.currentTime;
    const next = media.offsets.reduce((n, offset, k) => (t >= offset ? k : n), 0);
    setChapter(next);
    setSeconds(t);
    setSentence(media.lines[next].reduce((n, offset, k) => (t >= offset ? k : n), 0));
    if (!player.paused && t - previous.current >= 8) void remember(t);
  }
  function seek(t: number, play = false) {
    const video = ref.current;
    if (!video || failed) return;
    setContinueHere(false);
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
      if (continueHere) seek(initialWatched);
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
  return (
    <section id="clase" className={styles.player} aria-label="Clase en vídeo">
      <div className={styles.viewer}>
        <div className={styles.stage}>
          <div className={styles.screen}>
            <video
              ref={ref}
              controls={native}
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
              onPause={(event) => {
                setPlaying(false);
                void remember(event.currentTarget.currentTime);
              }}
              onEnded={() => {
                setPlaying(false);
                setEnded(true);
                void remember(media.duration);
              }}
              onTimeUpdate={(event) => update(event.currentTarget)}
              onRateChange={(event) => setSpeed(event.currentTarget.playbackRate)}
              onError={() => setFailed(true)}
            >
              <track
                kind="captions"
                src={path + '.vtt'}
                srcLang="es"
                label="Español"
                onError={() => setBrokenCaptions(true)}
              />
            </video>
            {!failed && !native && (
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
            {failed && (
              <p role="status">
                No se pudo cargar el vídeo. Puedes seguir la transcripción y completar todos los ejercicios.
              </p>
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
          {!failed && captions && (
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
                  <BookmarkCheck size={16} /> Frase guardada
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
            <a href={destination} className={css.textLink} onClick={() => ref.current?.pause()}>
              {destination === '#pizarra'
                ? 'Abrir la pizarra'
                : ended
                  ? 'Practicar el ejemplo'
                  : 'Ir al ensayo'}{' '}
              <ArrowDown size={16} />
            </a>
          </div>
          <div role="status" className={styles.notice}>
            {markStatus === 'max' ? (
              'Puedes guardar seis frases por clase. Quita una para añadir otra.'
            ) : markStatus === 'pending' ? (
              'Guardando…'
            ) : markStatus === 'error' ? (
              <>
                No se guardaron los cambios.{' '}
                <button type="button" onClick={() => saveMarks(bookmarks)}>
                  Reintentar
                </button>
              </>
            ) : null}
          </div>
          {savingError && (
            <p className={css.warning} role="status">
              No pudimos guardar el minuto de reproducción. Puedes seguir viendo el vídeo.
            </p>
          )}
        </div>
        <aside className={styles.rail}>
          <div className={styles.titles}>
            <h2>{list ? (onlySaved ? 'Mis frases' : 'Transcripción') : 'Capítulos'}</h2>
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
