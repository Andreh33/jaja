'use client';
import Image from 'next/image';
import { ArrowDownRight, ArrowLeft, ArrowRight } from 'lucide-react';
import { useRef, useState, type PointerEvent } from 'react';
import type { Miembro } from '../_data/equipo';
import s from '../estudio.module.css';

type Portrait = Pick<Miembro, 'slug' | 'foto' | 'nombre'>;

export default function Portraits({ entries }: { entries: Portrait[] }) {
  const [index, setIndex] = useState(0);
  const stack = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const turn = (step: number) => setIndex((current) => (current + step + entries.length) % entries.length);
  const selected = entries[index];
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const point = drag.current;
    const element = stack.current;
    if (!element) return;
    if (point && point.id === e.pointerId) {
      const offset = Math.max(-140, Math.min(140, e.clientX - point.x));
      element.style.setProperty('--swipe', offset + 'px');
      element.style.setProperty('--spin', offset * 0.045 + 'deg');
    } else if (!point && e.pointerType === 'mouse') {
      const box = element.getBoundingClientRect();
      const dx = (e.clientX - box.left) / box.width - 0.5,
        dy = (e.clientY - box.top) / box.height - 0.5;
      element.style.setProperty('--ry', dx * 12 + 'deg');
      element.style.setProperty('--rx', dy * -10 + 'deg');
      element.style.setProperty('--shine', 55 * dx + 48 + '%');
    }
  };
  const end = (e: PointerEvent<HTMLDivElement>, cancel = false) => {
    const point = drag.current;
    if (!point || point.id !== e.pointerId) return;
    drag.current = null;
    const target = e.currentTarget;
    if (target.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId);
    delete target.dataset.held;
    target.style.removeProperty('--swipe');
    target.style.removeProperty('--spin');
    const dx = e.clientX - point.x,
      dy = e.clientY - point.y;
    if (cancel) return;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) < 8) turn(1);
  };

  return (
    <div
      className={s.gallery}
      aria-label="Retratos del equipo"
      role="group"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          turn(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
    >
      <div className={s.stage}>
        <div
          className={s.stack}
          ref={stack}
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary || drag.current) return;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.dataset.held = 'true';
          }}
          onPointerMove={move}
          onLostPointerCapture={(e) => end(e, true)}
          onPointerUp={(e) => end(e)}
          onPointerCancel={(e) => end(e, true)}
          onPointerLeave={(e) => {
            for (const key of ['--ry', '--rx', '--shine']) e.currentTarget.style.removeProperty(key);
          }}
        >
          {entries.map(({ slug, foto, nombre }, i) => (
            <figure
              key={slug}
              className={s.print}
              data-position={(i - index + entries.length) % entries.length}
              aria-hidden={i !== index}
            >
              <div className={s.paper}>
                <div className={s.image}>
                  <Image
                    src={foto.src}
                    alt={foto.alt}
                    fill
                    sizes="(max-width: 720px) 68vw, (max-width: 1040px) 36vw, 430px"
                    preload={i === 0}
                    draggable={false}
                  />
                </div>
                <figcaption>
                  {nombre}
                  <span>0{i + 1}</span>
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      </div>
      <div className={s.controls}>
        <button type="button" onClick={() => turn(-1)} aria-label="Retrato anterior">
          <ArrowLeft size={17} />
        </button>
        <a aria-live="polite" href={'#' + selected.slug}>
          Ver perfil{' '}
          <span>
            0{index + 1} / 0{entries.length}
          </span>
          <span className="sr-only">{selected.nombre}</span>
          <ArrowDownRight size={15} />
        </a>
        <button type="button" onClick={() => turn(1)} aria-label="Retrato siguiente">
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
