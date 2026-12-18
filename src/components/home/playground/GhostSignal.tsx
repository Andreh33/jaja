'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { gameStorage } from './game-storage';
import { signalPath, signalQuality, signalTarget, SIGNAL_NAMES, type SignalAction, type SignalTuning } from './signal-model';
import styles from './ghost-signal.module.css';

function Dial({ label, value, max, suffix, disabled, update }: {
  label: string; value: number; max: number; suffix: string;
  disabled: boolean; update: (next: number) => void;
}) {
  const grip = useRef<{ id: number; x: number; y: number; from: number } | null>(null);
  return <label className={styles.dial}>
    <i aria-hidden className={styles.knob}
      onPointerDown={event => {
        if (disabled || event.button || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        grip.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: value };
      }}
      onPointerMove={event => {
        const drag = grip.current;
        if (!drag || disabled || event.pointerId !== drag.id) return;
        const delta = event.clientX - drag.x + (drag.y - event.clientY);
        update(Math.max(0, Math.min(max, drag.from + Math.round(delta * .55))));
      }}
      onLostPointerCapture={() => { grip.current = null; }}>
      <i style={{transform: `rotate(${-141 + value / max * 282}deg)`}}/>
    </i>
    <span>{label} <output>{suffix}</output></span>
    <input aria-label={label} type="range" min="0" max={max} value={value}
      disabled={disabled} onChange={event => update(Number(event.target.value))} />
  </label>;
}

const initial = { frequency: 50, phase: 50 };
export default function GhostSignal({ compact = false }: { compact?: boolean }) {
  const [day, setDay] = useState('');
  const [tuning, setTuning] = useState<SignalTuning>(initial);
  const [captures, setCaptures] = useState<SignalTuning[]>([]);
  const [message, setMessage] = useState('');
  const [receipt, setReceipt] = useState('');
  const [sound, setSound] = useState(false);
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const prize = useRef<HTMLDivElement>(null);
  const audio = useRef<AudioContext | null>(null);
  const verification = useRef(0);
  const svgId = useId().replaceAll(':', '');
  const stage = Math.min(captures.length, 2);
  const target = signalTarget(day, stage);
  const quality = signalQuality(tuning, target);
  const complete = captures.length === 3;
  const strongest = complete || quality >= 92;
  const freqError = target.frequency - tuning.frequency;
  const phaseError = target.phase - tuning.phase;
  const hint = Math.abs(freqError) >= 3 ? (freqError > 0 ? 'Sube la frecuencia' : 'Baja la frecuencia') :
    (phaseError > 0 ? 'Sube la fase' : 'Baja la fase');

  useEffect(() => {
    window.dispatchEvent(new CustomEvent('latech:signal-state', { detail: { version: 1, day, stage: Math.min(3, captures.length + 1), frequency: tuning.frequency, phase: tuning.phase, quality, complete, receipt } }));
  }, [day, captures.length, tuning, quality, complete, receipt]);

  useEffect(() => {
    let active = true;
    const openDay = (value: string) => {
      if (!active) return;
      setDay(value);
      try {
        const raw = gameStorage.getItem('latech-signal-v1');
        if (!raw || raw.length > 2000) return;
        const saved = JSON.parse(raw);
        const valid = (v: SignalTuning) => v && Number.isInteger(v.frequency) && v.frequency >= 0 && v.frequency <= 100 && Number.isInteger(v.phase) && v.phase >= 0 && v.phase < 100;
        if (saved.day !== value || !Array.isArray(saved.captures) || saved.captures.length > 3 || !saved.captures.every((v: SignalTuning, i: number) => valid(v) && signalQuality(v, signalTarget(value, i)) >= 92)) return;
        setCaptures(saved.captures);
        if (valid(saved.tuning)) setTuning(saved.tuning);
        setMessage(saved.captures.length === 3 ? 'Tu transmisión sigue aquí. Verifícala para recuperar el código.' : 'Hemos recuperado tu última escucha.');
      } catch { /* Corrupted or disabled storage starts a fresh, playable dial. */ }
    };
    fetch('/api/lab/signal', { signal: AbortSignal.timeout(6000) }).then(response => { if (!response.ok) throw Error(); return response.json(); })
      .then(data => { if (typeof data.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.day)) throw Error(); openDay(data.day); })
      .catch(() => { if (active) { openDay(new Date().toISOString().slice(0, 10)); setMessage('Señal local. Puedes jugar. La verificación necesita conexión.'); } });
    return () => { active = false; void audio.current?.close(); };
  }, []);
  useEffect(() => {
    if (day) gameStorage.setItem('latech-signal-v1', JSON.stringify({ day, captures, tuning }));
  }, [day, captures, tuning]);

  function ping(frequency: number) {
    if (!sound) return;
    try {
      const context = audio.current ??= new AudioContext();
      void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .18);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + .2);
    } catch { setSound(false); }
  }
  async function verify(values: SignalTuning[]) {
    const requestId = ++verification.current;
    setBusy(true);
    try {
      const response = await fetch('/api/lab/signal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day, captures: values }), signal: AbortSignal.timeout(6000) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'No se pudo verificar.');
      if (requestId === verification.current) { setReceipt(data.code); setMessage('Transmisión reconstruida. Esta huella pertenece a hoy.'); }
    } catch { if (requestId === verification.current) setMessage('No hemos podido verificar la transmisión. Vuelve a probar o recarga si ya ha cambiado el día.'); }
    finally { if (requestId === verification.current) setBusy(false); }
  }
  function action(value: SignalAction) {
    if (value === 'reset') { verification.current++; setBusy(false); setCaptures([]); setTuning(initial); setReceipt(''); setMessage('Una nueva escucha. El reto de hoy sigue siendo el mismo.'); return; }
    if (complete || !day) return;
    if (value === 'capture') {
      ping(quality >= 92 ? 880 : 140);
      if (quality < 92) { setMessage('Aún hay interferencia. Sigue las pistas del osciloscopio hasta alcanzar el 92 %.'); return; }
      const next = [...captures, { ...tuning }]; setCaptures(next);
      window.dispatchEvent(new CustomEvent('latech:signal-found', { detail: { stage: next.length, score: quality } }));
      setMessage(next.length === 3 ? 'Reconstruyendo la transmisión…' : `Señal ${next.length} recuperada. Busca el siguiente armónico.`);
      if (next.length === 3) {
        void verify(next);
        requestAnimationFrame(() => prize.current?.scrollIntoView({ behavior:'smooth', block:'center' }));
      }
      return;
    }
    setTuning(previous => ({ frequency: Math.max(0, Math.min(100, previous.frequency + (value === 'right' ? 1 : value === 'left' ? -1 : 0))), phase: (previous.phase + (value === 'up' ? 1 : value === 'down' ? -1 : 0) + 100) % 100 }));
  }
  const latestAction = useRef(action);
  useEffect(() => { latestAction.current = action; });
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ action: SignalAction | 'tune'; tuning?: SignalTuning }>).detail;
      if (detail?.action === 'tune' && !complete && day && detail.tuning && Number.isInteger(detail.tuning.frequency) && detail.tuning.frequency >= 0 && detail.tuning.frequency <= 100 && Number.isInteger(detail.tuning.phase) && detail.tuning.phase >= 0 && detail.tuning.phase < 100) { setTuning(detail.tuning); return; }
      const value = detail?.action;
      if (['left', 'right', 'up', 'down', 'capture', 'reset'].includes(value)) latestAction.current(value as SignalAction);
    };
    window.addEventListener('latech:signal-control', handler);
    return () => window.removeEventListener('latech:signal-control', handler);
  }, [complete, day]);

  function download() {
    const paths = captures.map((value, i) => `<g transform="translate(60 ${170 + i * 170}) scale(1 .5)"><path d="${signalPath(value, i)}" fill="none" stroke="${['#b8f5de', '#64bfc4', '#60888f'][i]}" stroke-width="2"/></g>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="900" viewBox="0 0 840 900"><rect width="840" height="900" fill="#091315"/><g fill="#b8f5de" font-family="monospace"><text x="60" y="70" font-size="13" letter-spacing="3">LATECH / ARCHIVO DE TRANSMISIONES</text><text x="60" y="126" font-size="38">CANAL FANTASMA</text>${paths}<text x="60" y="770" font-size="15">${day} / ${receipt || 'TRANSMISIÓN LOCAL'}</text><text x="60" y="810" font-size="14">Lo extraordinario empieza donde otros dejan de mirar.</text><text x="60" y="850" font-size="11">Tres señales. Una huella. serviciosonlineweb.com/lab/senal</text></g></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a'); link.href = url; link.download = `latech-senal-${day}.svg`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div ref={root} className={styles.instrument} data-compact={compact} onKeyDown={event => {
    if ((event.target as HTMLElement).tagName === 'INPUT' && event.key !== ' ') return;
    if ((event.target as HTMLElement).closest('a,button')) return;
    const key: Record<string, SignalAction> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'capture' };
    if (key[event.key]) { event.preventDefault(); if (event.key !== ' ' || !event.repeat) action(key[event.key]); }
  }} tabIndex={0} aria-label="Canal fantasma. Flechas para sintonizar, espacio para capturar.">
    <header className={styles.header}>
      <span className={styles.eyebrow}>LATECH <b>P404</b></span>
      <span className={styles.day}>{day || 'CONECTANDO'} · {complete ? 'RECUPERADO' : `SEÑAL 0${stage + 1} / 03`}</span>
    </header>
    <div className={styles.screen} data-locked={strongest}>
      <div className={styles.readout}><span>{complete ? 'MEMORIA RECONSTRUIDA' : SIGNAL_NAMES[stage].toUpperCase()}</span><strong>{quality}%<small>COHERENCIA</small></strong></div>
      <svg viewBox="0 0 720 260" role="img" aria-label={`Osciloscopio: coherencia ${quality} por ciento`}>
        <defs><pattern id={`${svgId}-grid`} width="36" height="26" patternUnits="userSpaceOnUse"><path d="M36 0H0V26" fill="none" stroke="#80cbd1" strokeOpacity=".12" /></pattern><filter id={`${svgId}-glow`}><feGaussianBlur stdDeviation="3" /></filter></defs>
        <rect width="720" height="260" fill={`url(#${svgId}-grid)`} />
        <path d={signalPath(target, stage)} className={styles.ghost} />
        <path d={signalPath(tuning, stage)} className={styles.glow} filter={`url(#${svgId}-glow)`} />
        <path d={signalPath(tuning, stage)} className={styles.wave} />
      </svg>
      <div className={styles.screenFoot}><span>● PHOSPHOR / XY-03</span><span>{complete ? 'ARCHIVO RECUPERADO' : strongest ? 'SEÑAL ESTABLE · CAPTURA' : day ? hint.toUpperCase() : 'CONECTANDO'}</span></div>
    </div>
    <div className={styles.controls}>
      <Dial label="Frecuencia" value={tuning.frequency} max={100} suffix={`${String(tuning.frequency).padStart(3, '0')} MHz`} disabled={complete || !day} update={frequency => { setTuning(current => ({ ...current, frequency })); ping(200 + frequency * 4); }} />
      <Dial label="Fase" value={tuning.phase} max={99} suffix={`${Math.round(tuning.phase * 3.6)}°`} disabled={complete || !day} update={phase => setTuning(current => ({ ...current, phase }))} />
      <button className={styles.capture} data-locked={strongest} disabled={!day || busy || (complete && !!receipt)} onClick={() => complete ? void verify(captures) : action('capture')}>{busy ? 'Verificando…' : complete ? receipt ? 'Archivo verificado ✓' : 'Verificar de nuevo' : 'Capturar señal'}</button>
    </div>
    <div className={styles.fragments}>{SIGNAL_NAMES.map((name, i) => <span key={name} data-found={i < captures.length}><i />{i < captures.length ? 'RECUPERADA' : name}</span>)}</div>
    <p className={styles.message} role="status">{complete ? message : strongest ? 'Has encontrado la señal. Pulsa Capturar señal.' : message || 'Arrastra los diales o desliza las barras. También puedes usar las flechas y la barra espaciadora.'}</p>
    {complete && <div ref={prize} className={styles.reward}><span>EL MENSAJE ERA PARA TI</span><strong>El archivo del 98 se ha abierto.</strong><p>En el inicio, toca el logotipo tres veces para revelar el arcade. Busca un disquete al final.</p><div className={styles.trails}><Link href="/lab/1998">Entrar en 1998 ↗</Link><Link href="/lab/eco">Seguir el eco ↗</Link></div><svg viewBox="0 0 720 160" aria-label="Tu huella de tres señales recuperadas">{captures.map((value, i) => <path key={i} d={signalPath(value, i)} transform={`translate(0 ${i * 43 - 12}) scale(1 .32)`} fill="none" stroke={['#b8f5de', '#64bfc4', '#60888f'][i]} strokeWidth="2" />)}</svg><p>{receipt || 'Tu señal está a salvo en esta pantalla.'}</p><button onClick={download}>Guardar mi huella ↓</button>{' '}<button onClick={async () => { try { await navigator.clipboard.writeText(`He recuperado el canal fantasma de Latech. ${receipt} ${window.location.origin}/lab/senal`); setMessage('Transmisión copiada. Compártela con alguien curioso.'); } catch { setMessage(receipt ? `Puedes copiar ${receipt} desde el archivo.` : 'Copia el enlace de esta página para compartir el reto.'); } }}>Copiar transmisión</button></div>}
    <footer className={styles.footer}><button onClick={() => action('reset')}>Reiniciar escucha</button><button aria-pressed={sound} onClick={() => { setSound(!sound); if (sound) void audio.current?.suspend(); }}>Audio {sound ? 'activado' : 'desactivado'}</button><span>UN RETO NUEVO CADA DÍA / UTC</span></footer>
  </div>;
}
