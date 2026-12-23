'use client';

import Image from 'next/image';
import { type ReactNode, useRef, useSyncExternalStore } from 'react';
import { Play, X } from 'lucide-react';
import { recommend, type Platform } from './platforms';
import { version } from './release';
import css from './Vegas.module.css';

const subscribe = () => () => {};
const snapshot = () => recommend(navigator.userAgent, navigator.maxTouchPoints);

export function Platforms({ links, children }: { links: Record<Platform, string | null>, children: ReactNode }) {
  const match = useSyncExternalStore(subscribe, snapshot, () => null);
  return (
    <ul className={css.devices}>
      {(['Windows', 'iOS', 'Android'] as const).map((system) => {
        const url = links[system];
        return (
          <li key={system}>
            <strong>{system}{match === system && <small>Tu sistema</small>}</strong>
            {system === 'Windows' ? (
              <>
                {!url && <span>Descarga en preparación</span>}
                {children}
                {url && <a className={css.download} href={url} referrerPolicy="no-referrer">Descargar prueba anticipada {version} para Windows ↓</a>}
              </>
            ) : url ? <a href={url}>{system === 'iOS' ? 'App Store' : 'Google Play'} ↗</a> : <span>En desarrollo</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function Film() {
  const modal = useRef<HTMLDialogElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const src = '/district/vegas-bajas/colon.mp4';
  return (
    <>
      <a href={src} className={css.film} aria-haspopup="dialog" onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !modal.current?.showModal) return;
        event.preventDefault();
        modal.current.showModal();
        void clip.current?.play().catch(() => { /* Keep native controls available. */ });
      }}>
        <Image src="/district/vegas-bajas/calle.webp" width={104} height={59} alt="" unoptimized />
        <Play size={16} fill="currentColor" aria-hidden /> Ver la prueba
      </a>
      <dialog ref={modal} className={css.viewer} aria-label="Prueba de conducción en Montijo" onClose={() => {
        if (clip.current) {
          clip.current.pause();
          clip.current.currentTime = 0;
        }
      }}>
        <form method="dialog"><button aria-label="Cerrar vídeo"><X aria-hidden /></button></form>
        <video ref={clip} src={src} controls playsInline muted preload="none" aria-label="Un cupé rojo arranca frente al escaparate y avanza por la calle Colón. Vídeo sin sonido." />
      </dialog>
    </>
  );
}
