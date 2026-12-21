'use client';
import { useState, useRef, useEffect } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  ChevronDown,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  Eye,
  ArrowRight,
  TimerReset,
} from 'lucide-react';
import Link from 'next/link';
import type { RehearsalCard } from '@/lib/curso-recall';
import { CALL_CONTEXT, FASHION_CONTEXT } from '@/lib/curso-guidance';
import { timecode } from '@/lib/curso-timing';
import s from './deck.module.css';
import css from '../classroom.module.css';

// Keep the recorded prompts intact. These notes apply on both sides of each card.
const rehearsalContext: Record<string, string> = {
  '1-1': CALL_CONTEXT,
  '1-4': 'El cliente ha elegido el correo del negocio para recibir los ejemplos.',
  '2-4': 'Para este cálculo usamos una oferta nueva. Revisa las condiciones firmadas en los contratos anteriores.',
  '3-3': FASHION_CONTEXT,
  '5-1': 'El cliente pidió la llamada. Solo queda por confirmar la visita.',
  '5-2': 'En este ejemplo Marta trabaja en el equipo comercial y el estudio es su cliente.',
};

type Props = {
  cards: RehearsalCard[];
  start: number;
  topics: { order: number; label: string }[];
  training: string[];
};

export default function Rehearsal({ cards, start, topics, training }: Props) {
  const [picked, setPicked] = useState(start);
  const [epoch, setEpoch] = useState(0);
  function selection(order: number) {
    if (order === -2) return training.flatMap((id) => cards.filter((card) => card.id === id));
    return cards.filter((row) => order < 0 || row.order === order);
  }
  const scope = selection(picked);
  const [round, setRound] = useState(scope);
  const [index, setIndex] = useState(0);
  const [replay, setReplay] = useState<RehearsalCard[]>([]);
  const [seconds, setSeconds] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const current = round[index];
  function move() {
    requestAnimationFrame(() => {
      if (frame.current && frame.current.getBoundingClientRect().top < -10)
        frame.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }
  function reset(next: RehearsalCard[]) {
    setRound(next);
    setIndex(0);
    setReplay([]);
    setEpoch((value) => value + 1);
  }
  function result(again: boolean) {
    if (again) setReplay((prior) => [...prior, current]);
    setIndex((value) => value + 1);
    move();
  }
  const done = round.length - replay.length;
  return (
    <section aria-label="Tarjetas de repaso">
      <div className={s.controls}>
        <div className={s.settings}>
          <label className={s.setting}>
            <select
              aria-label="Elegir tema"
              value={picked}
              onChange={(event) => {
                const order = Number(event.currentTarget.value);
                setPicked(order);
                reset(selection(order));
              }}
            >
              {training.length > 0 && <option value={-2}>Mi corrección</option>}
              <option value={-1}>Todas las clases</option>
              {topics.map((topic) => (
                <option key={topic.order} value={topic.order}>
                  {String(topic.order + 1).padStart(2, '0')} · {topic.label}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
          <label className={s.setting}>
            <select
              aria-label="Tiempo para responder"
              value={seconds}
              onChange={(event) => setSeconds(Number(event.currentTarget.value))}
            >
              <option value={0}>A mi ritmo</option>
              {[10, 20, 30].map((n) => (
                <option value={n} key={n}>
                  {n} segundos
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
        </div>
        <div className={s.record}>
          <progress value={index} max={round.length || 1} aria-label="Tarjetas revisadas" />
          <span className={s.count} role="status">
            {current ? 'Tarjeta ' + (index + 1) + ' de ' + round.length : 'Ronda completa'}
          </span>
        </div>
      </div>
      <div ref={frame}>
        {current ? (
          <Prompt
            key={current.id + '-' + index + '-' + seconds + '-' + epoch}
            card={current}
            seconds={seconds}
            result={result}
          />
        ) : (
          <div className={s.round}>
            <p className={css.indexLine}>Autoevaluación</p>
            <h2>
              {done === round.length
                ? 'Has completado la ronda'
                : done + ' de ' + round.length + ' ideas claras'}
            </h2>
            {replay.length ? (
              <>
                <p>
                  Has elegido volver a practicar {replay.length === 1 ? 'esta idea' : 'estas ideas'}. Puedes
                  escucharlas otra vez o abrir la explicación.
                </p>
                <ul>
                  {replay.map((row) => (
                    <li key={row.id}>
                      <Link href={row.href} prefetch={false}>
                        {row.skill} <ArrowUpRight size={16} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>
                Has marcado todas las ideas como claras. Prueba a explicarle una de ellas a otra persona con
                un ejemplo distinto.
              </p>
            )}
            <div className={css.actions}>
              {!!replay.length && (
                <button type="button" className={css.cta} onClick={() => reset(replay)}>
                  Repetir pendientes <RotateCcw size={16} />
                </button>
              )}
              <button type="button" className={css.textLink} onClick={() => reset(scope)}>
                Empezar otra ronda <ArrowRight size={16} />
              </button>
              <Link className={css.textLink} href="/cursos">
                Volver al curso <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}
      </div>
      <div className={s.detail}>
        <p>
          {seconds
            ? 'Al terminar la pregunta tendrás ' +
              seconds +
              ' segundos para contestar antes de oír una respuesta de ejemplo.'
            : 'Pulsa el botón de audio para oír la pregunta. Cuando hayas contestado, compara tu respuesta con el ejemplo.'}{' '}
          Esta ronda es de práctica y se reinicia al salir.
        </p>
        <button type="button" className={css.textLink} onClick={() => reset(scope)}>
          Reiniciar ronda <RotateCcw size={16} />
        </button>
      </div>
    </section>
  );
}

type Turn = 'ready' | 'playing' | 'thinking' | 'paused' | 'done';
function Prompt({
  card,
  seconds,
  result,
}: {
  card: RehearsalCard;
  seconds: number;
  result: (again: boolean) => void;
}) {
  const [reply, setReply] = useState(false);
  const [state, setState] = useState<Turn>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [length, setLength] = useState(0);
  const [failure, setFailure] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const run = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const index = reply ? 1 : 0;
  const wave = card.waves[index];
  const playing = state === 'playing';
  const thinking = state === 'thinking';
  const active = playing || thinking;
  const action = thinking
    ? 'Revelar respuesta'
    : playing
      ? 'Pausar audio'
      : state === 'paused'
        ? 'Continuar audio'
        : reply
          ? 'Escuchar respuesta'
          : 'Escuchar pregunta';
  const ratio = length > 0 ? elapsed / length : 0;

  useEffect(() => {
    const source = audio.current;
    const generation = run;
    const heartbeat = timer;
    return () => {
      generation.current++;
      if (heartbeat.current) clearInterval(heartbeat.current);
      if (source) {
        source.onended = null;
        source.ontimeupdate = null;
        source.pause();
      }
    };
  }, []);
  function stop() {
    ++run.current;
    if (timer.current) clearInterval(timer.current);
    const source = audio.current;
    if (source) {
      source.onended = null;
      source.ontimeupdate = null;
      source.pause();
    }
    setState('ready');
    setElapsed(0);
    setLength(0);
    setFailure(false);
  }
  function think(wait: number) {
    stop();
    const id = run.current;
    setState('thinking');
    setLength(wait);
    const start = Date.now();
    timer.current = setInterval(() => {
      if (id !== run.current) return;
      const elapsed = Math.min(wait, (Date.now() - start) / 1000);
      setElapsed(elapsed);
      if (elapsed >= wait) reveal(true);
    }, 100);
  }
  function play(showReply: boolean, resume = false) {
    const source = audio.current;
    if (!source) return;
    if (!resume) {
      stop();
      source.src =
        '/api/cursos/material/modulo-' +
        card.order +
        '-repaso-' +
        (card.chapter * 2 + (showReply ? 1 : 0)) +
        '.mp3';
    }
    const id = run.current;
    setState('playing');
    source.ontimeupdate = () => {
      if (run.current !== id || !Number.isFinite(source.duration)) return;
      setLength(source.duration);
      setElapsed(source.currentTime);
    };
    source.onended = () => {
      if (run.current !== id) return;
      if (!showReply && seconds) think(seconds);
      else setState('done');
    };
    void source.play().catch((error: unknown) => {
      if (run.current !== id) return;
      if (error instanceof DOMException && error.name === 'AbortError') return;
      stop();
      setFailure(true);
    });
  }
  function reveal(withVoice = false) {
    stop();
    setReply(true);
    if (withVoice && card.audio) play(true);
  }
  function listen() {
    if (thinking) {
      reveal(true);
      return;
    }
    if (playing) {
      audio.current?.pause();
      setState('paused');
      return;
    }
    play(reply, state === 'paused');
  }
  const context = rehearsalContext[card.id];
  return (
    <div className={s.frame}>
      <div className={s.box}>
        <div className={s.photo}>
          <div key={card.id} className={s.picture} style={{ backgroundImage: 'url(' + card.photo + ')' }} />
          <span className={s.number}>
            Clase {String(card.order + 1).padStart(2, '0')} · {card.title}
          </span>
          <p>
            <small>Proyecto de referencia</small>
            {card.reference}
          </p>
        </div>
        <div className={s.prompts}>
          <div className={s.context}>
            <strong>Caso ficticio</strong> {context}
          </div>
          <div aria-live="polite">
            {!reply ? (
              <>
                <p className={s.prompt}>{card.lead}</p>
                <h2>{card.ask}</h2>
              </>
            ) : (
              <div className={s.answer}>
                <strong>Una forma de responder</strong>
                <blockquote>«{card.reply}»</blockquote>
              </div>
            )}
          </div>
          <div className={s.actions}>
            {!reply ? (
              <button type="button" onClick={() => reveal()}>
                <Eye size={16} /> Ver respuesta
              </button>
            ) : (
              <>
                <button type="button" data-ok="true" onClick={() => result(false)}>
                  <Check size={17} /> Lo tengo
                </button>
                <button type="button" onClick={() => result(true)}>
                  <TimerReset size={16} /> Repasar
                </button>
                <button
                  type="button"
                  data-subtle="true"
                  onClick={() => {
                    stop();
                    setReply(false);
                  }}
                >
                  Ver pregunta
                </button>
              </>
            )}
          </div>
        </div>
        {card.audio && (
          <div className={s.audio}>
            <audio
              ref={audio}
              preload="none"
              onError={() => {
                stop();
                setFailure(true);
              }}
            />
            <button type="button" aria-label={action} onClick={listen}>
              <span>
                {thinking ? (
                  <ArrowDown size={17} />
                ) : playing ? (
                  <Pause size={17} fill="currentColor" />
                ) : (
                  <Play size={16} fill="currentColor" />
                )}
              </span>
              <span>{action}</span>
            </button>
            <div className={s.track} data-live={active} data-thinking={thinking}>
              <svg viewBox="0 0 416 60" aria-hidden="true" preserveAspectRatio="none">
                {wave.map((n, i) => {
                  const height = thinking ? 12 : Math.max(3, 0.58 * n);
                  return (
                    <rect
                      key={i}
                      x={i * 4}
                      y={30 - height / 2}
                      width={2.2}
                      height={height}
                      rx={1}
                      fill="currentColor"
                      data-done={ratio > i / wave.length}
                    />
                  );
                })}
              </svg>
              <div>
                <i aria-hidden="true" />
                {thinking
                  ? 'Tu turno ' + Math.ceil(length - elapsed) + ' s'
                  : length > 0
                    ? timecode(elapsed) + ' / ' + timecode(length)
                    : reply
                      ? 'Ejemplo'
                      : 'Pregunta'}
              </div>
            </div>
          </div>
        )}
        <div className={s.foot}>
          <small>
            {thinking ? (
              'Responde en voz alta.'
            ) : failure ? (
              'El audio no se ha podido reproducir. Puedes seguir por escrito.'
            ) : card.audio ? (
              <>
                <Volume2 size={13} style={{ display: 'inline' }} /> Voz sintética · Sin micrófono
              </>
            ) : (
              'Caso de práctica'
            )}
          </small>
          <Link prefetch={false} href={card.href} className={css.textLink}>
            Ver la explicación <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
