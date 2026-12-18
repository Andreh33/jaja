'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import styles from './IntroCinematic.module.css';
import { crtCameraFrames } from './crt-projection';

import { INTRO_SEEN_KEY } from './intro-bootstrap';
const IGNITION_MS = 910;
const CAMERA_MS = 760;

/** A short, server-rendered ignition. No resource counter, scroll lock or audio. */
export default function IntroCinematic() {
  const [show, setShow] = useState(true);
  const [ready, setReady] = useState(false);
  const screen = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const dismissed = useRef(false);
  const eligible = useRef<boolean | null>(null);
  const dismiss = useCallback(() => {
    dismissed.current = true;
    if (root.current?.contains(document.activeElement)) document.getElementById('main-content')?.focus({ preventScroll: true });
    setShow(false);
  }, []);

  useEffect(() => {
    const replay = () => {
      eligible.current = true;
      dismissed.current = false;
      delete document.documentElement.dataset.skipBrandOpening;
      setReady(false);
      setShow(true);
    };
    window.addEventListener('latech:replay-intro', replay);
    return () => window.removeEventListener('latech:replay-intro', replay);
  }, []);

  useLayoutEffect(() => {
    if (!show) return;
    let seen = false;
    try { seen = !!sessionStorage.getItem(INTRO_SEEN_KEY); } catch { /* Storage is optional. */ }
    if (eligible.current === null) eligible.current = !(seen || window.location.hash || window.scrollY > 20 || document.documentElement.dataset.skipBrandOpening === 'true');
    if (!eligible.current) {
      dismiss();
      return;
    }
    try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* Never block entry. */ }
    document.documentElement.dataset.brandOpening = 'loading';
    let active = true;
    const animations: Animation[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' || event.key === 'Tab') dismiss(); };
    // Any navigation intent wins over the presentation, including touch scrolling.
    const onIntent = () => dismiss();
    const onVisibility = () => { if (document.hidden) dismiss(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onIntent, { passive: true });
    window.addEventListener('touchmove', onIntent, { passive: true });
    window.addEventListener('resize', onIntent);
    window.addEventListener('scroll', onIntent, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    timers.push(setTimeout(async () => {
      if (!active || dismissed.current) return;
      setReady(true);
      document.documentElement.dataset.brandOpening = 'revealing';
      const corners = [...document.querySelectorAll<HTMLElement>('[data-crt-corner]')]
        .sort((a, b) => Number(a.dataset.crtCorner) - Number(b.dataset.crtCorner))
        .map(element => { const r = element.getBoundingClientRect(); return { x: r.x, y: r.y }; });
      const usable = corners.length === 4 && corners.every(p => p.x >= -16 && p.x <= innerWidth+16 && p.y >= 0) && Math.min(...corners.map(p => p.y)) < innerHeight - 100;
      const frames = usable ? crtCameraFrames(innerWidth, innerHeight, corners) : null;
      if (!screen.current) { dismiss(); return; }
      try {
        const flight = screen.current.animate(frames ?? [{ opacity: 1 }, { opacity: 0 }], {
          duration: frames ? CAMERA_MS : 400, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards',
        });
        animations.push(flight);
        if (backdrop.current) animations.push(backdrop.current.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: frames ? CAMERA_MS * .85 : 400, easing: 'ease-in-out', fill: 'forwards',
        }));
        await flight.finished;
        if (active) dismiss();
      } catch { if (active) dismiss(); }
    }, IGNITION_MS));
    timers.push(setTimeout(dismiss, IGNITION_MS + CAMERA_MS + 300));
    return () => {
      active = false;
      delete document.documentElement.dataset.brandOpening;
      timers.forEach(clearTimeout);
      animations.forEach(animation => animation.cancel());
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onIntent);
      window.removeEventListener('touchmove', onIntent);
      window.removeEventListener('resize', onIntent);
      window.removeEventListener('scroll', onIntent);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [dismiss, show]);

  // Keep the first paint charcoal, including while client chunks are arriving.
  // CSS releases the cover independently if hydration cannot complete.
  if (!show) return null;
  return <div ref={root} className={styles.opening} data-ready={ready} role="region" aria-label="Presentación de Latech">
    <div className={styles.stage} aria-hidden="true">
      <div ref={backdrop} className={styles.cameraBackdrop} />
      <div ref={screen} className={styles.cameraScreen}>
        <div className={styles.phosphor}>
          <div className={styles.halo} />
          <div className={styles.emblem}>
            <div className={styles.logo}>
              <Image src="/brand/latech-logo.webp" alt="" width={512} height={264} unoptimized loading="eager" />
              <div className={styles.logoShine} />
            </div>
            <span>Tu imaginación es nuestro límite.</span>
          </div>
          <div className={styles.tubeLines} />
          <div className={styles.reflection} />
          <div className={styles.tubeVignette} />
        </div>
        <div className={styles.ignition} />
      </div>
    </div>
    <button type="button" className={styles.skip} onClick={dismiss}>Saltar entrada <span aria-hidden="true">↗</span></button>
  </div>;
}



