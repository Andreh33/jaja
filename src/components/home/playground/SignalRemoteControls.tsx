'use client';
import { useEffect, useState } from 'react';
import type { RemoteCommand } from '@/lib/tv-remote-protocol';
import type { SignalTuning } from './signal-model';
import styles from './signal-portal.module.css';
export default function SignalRemoteControls({ disabled, send }: { disabled: boolean; send: (action: RemoteCommand, tuning?: SignalTuning) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [tuning, setTuning] = useState<SignalTuning>({ frequency: 50, phase: 50 });
  const [queued, setQueued] = useState<SignalTuning | null>(null);
  useEffect(() => {
    if (disabled || !queued || !open) return;
    const timer = setTimeout(() => { setQueued(null); void send('signal-tune', queued); }, 180);
    return () => clearTimeout(timer);
  }, [disabled, queued, open, send]);
  function adjust(value: SignalTuning) { setTuning(value); setQueued(value); }
  return <section className={styles.remote} aria-label="Mando del canal fantasma"><button type="button" disabled={disabled} onClick={() => { setOpen(true); void send('signal-open'); }}>P404 · {open ? 'Volver a mostrar la señal' : 'Hay algo entre los canales'}</button>{open && <><p>Mira la onda de la televisión. Ajusta estos diales hasta superponerla con el eco blanco. El último ajuste espera la confirmación de la TV.</p><label>FRECUENCIA / {tuning.frequency} MHz<input aria-label="Frecuencia del canal fantasma" type="range" min={0} max={100} value={tuning.frequency} onChange={event => adjust({ ...tuning, frequency: Number(event.target.value) })} /></label><label>FASE / {Math.round(tuning.phase * 3.6)}°<input aria-label="Fase del canal fantasma" type="range" min={0} max={99} value={tuning.phase} onChange={event => adjust({ ...tuning, phase: Number(event.target.value) })} /></label><footer><button disabled={disabled || !!queued} onClick={() => void send('signal-capture')}>Capturar señal</button><button disabled={disabled || !!queued} onClick={() => { setTuning({ frequency: 50, phase: 50 }); void send('signal-reset'); }}>Reiniciar</button><button disabled={disabled || !!queued} onClick={() => { setOpen(false); setQueued(null); void send('signal-close'); }}>Volver a la TV</button></footer><p role="status">{queued ? 'Ajustando el dial…' : disabled ? 'Esperando confirmación de la televisión…' : 'Dial recibido. Puedes capturar.'}</p></>}</section>;
}
