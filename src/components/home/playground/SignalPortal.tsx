'use client';
import dynamic from 'next/dynamic';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useRef, useState } from 'react';
import styles from './signal-portal.module.css';
const GhostSignal = dynamic(() => import('./GhostSignal'), { ssr: false, loading: () => <p role="status">Abriendo la frecuencia 404…</p> });
export default function SignalPortal() {
  const [open, setOpen] = useState(false);
  const ready = useRef(false);
  const queued = useRef<{ action: string; tuning?: { frequency: number; phase: number } }[]>([]);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('latech:signal-visibility', { detail: { open } }));
  }, [open]);
  useEffect(() => {
    const show = () => setOpen(true);
    function remote(event: Event) {
      const { action, tuning } = (event as CustomEvent<{ action: string; tuning?: { frequency: number; phase: number } }>).detail;
      if (action === 'open') { setOpen(true); return; }
      if (action === 'close') { setOpen(false); ready.current = false; queued.current = []; return; }
      const command = { action, tuning };
      if (ready.current) window.dispatchEvent(new CustomEvent('latech:signal-control', { detail: command }));
      else { if (action === 'tune') queued.current = queued.current.filter(value => value.action !== 'tune'); queued.current.push(command); }
    }
    function state(event: Event) {
      if (!(event as CustomEvent<{ day: string }>).detail.day) return;
      ready.current = true;
      const commands = queued.current.splice(0);
      const replay = () => { const command = commands.shift(); if (!command || !ready.current) return; window.dispatchEvent(new CustomEvent('latech:signal-control', { detail: command })); requestAnimationFrame(replay); };
      requestAnimationFrame(replay);
    }
    window.addEventListener('latech:signal-remote', remote); window.addEventListener('latech:signal-state', state);
    window.addEventListener('latech:open-signal', show);
    return () => { window.removeEventListener('latech:open-signal', show); window.removeEventListener('latech:signal-remote', remote); window.removeEventListener('latech:signal-state', state); window.dispatchEvent(new CustomEvent('latech:signal-visibility', { detail: { open: false } })); };
  }, []);
  return <Dialog.Root open={open} onOpenChange={value => { setOpen(value); if (!value) { ready.current = false; queued.current = []; } }}><Dialog.Portal><Dialog.Overlay className={styles.overlay} /><Dialog.Content className={styles.dialog} onOpenAutoFocus={event => { event.preventDefault(); requestAnimationFrame(() => document.getElementById('signal-dialog-title')?.focus()); }}><div className={styles.top}><div><Dialog.Title id="signal-dialog-title" tabIndex={-1}>P404 · Canal fantasma</Dialog.Title><Dialog.Description>Superpón los trazos con frecuencia y fase. Captura tres señales al 92%.</Dialog.Description></div><Dialog.Close className={styles.close} aria-label="Cerrar canal fantasma y volver a la televisión">Volver a la TV ×</Dialog.Close></div>{open && <GhostSignal compact />}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
