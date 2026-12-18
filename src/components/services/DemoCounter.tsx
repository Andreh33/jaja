'use client';
import { useRef, useState, type PointerEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import Image from 'next/image';
import { collections } from '@/lib/showroom';
import { whatsappLink } from '@/lib/stripe-links';
import type { ServiceKey } from './service-copy';
import s from './counter.module.css';

export default function DemoCounter({ kind }: { kind: ServiceKey }) {
  const shop = kind === 'shop';
  const data = collections[shop ? 'moda' : 'motor'];
  const options = shop ? ['S', 'M', 'L'] : ['Mañana', 'Tarde'];
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(shop ? 1 : 0);
  const [sent, setSent] = useState(false);
  const [forward, setForward] = useState(true);
  const current = data.items[index];
  const [title, photo, id, a, b, c] = current;
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const cabinet = useRef<HTMLDivElement>(null);
  const selected = options[choice];
  const move = (step: number) => {
    setForward(step === 1);
    setIndex((value) => (value + step + data.items.length) % data.items.length);
  };
  const flip = (next: boolean) => {
    setSent(next);
    requestAnimationFrame(() => {
      const box = cabinet.current?.getBoundingClientRect();
      if (!box) return;
      const nav = document.querySelector<HTMLElement>('header nav')?.getBoundingClientRect();
      const contact = document
        .querySelector<HTMLElement>('nav[aria-label="Contacto rápido"]')
        ?.getBoundingClientRect();
      const top = (nav?.bottom || 0) + 10;
      const bottom = (contact?.height ? contact.top : innerHeight) - 10;
      if (box.top < top || box.bottom > bottom) {
        const margin = Math.max(0, (bottom - top - box.height) / 2);
        window.scrollBy({ top: box.top - top - margin, behavior: 'smooth' });
      }
    });
  };
  const swipe = (event: PointerEvent<HTMLDivElement>) => {
    const initial = start.current;
    if (!initial || initial.id !== event.pointerId) return;
    start.current = null;
    const dx = event.clientX - initial.x;
    if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(event.clientY - initial.y)) move(dx < 0 ? 1 : -1);
  };
  const message = shop
    ? 'Hola, Latech. He probado la selección de talla y la recogida en tienda en vuestra demo. Me gustaría algo similar para mi catálogo. ¿Podemos hablar?'
    : 'Hola, Latech. He probado vuestra demo de consulta por modelo y horario. Me gustaría algo similar para mi web. ¿Podemos hablar?';
  return (
    <div
      id="ejemplo"
      className={s.shell}
      data-example={kind}
      aria-label={shop ? 'Pedido de ejemplo' : 'Consulta de ejemplo'}
      role="group"
    >
      <div ref={cabinet} className={s.cabinet}>
        <div key={sent ? 'back' : 'front'} className={s.stage}>
          {!sent ? (
            <div className={s.counter}>
              <div
                className={s.picture}
                data-forward={forward}
                onPointerDown={(e) => {
                  if (e.button !== 0 || !e.isPrimary || (e.target as Element).closest('button')) return;
                  start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerUp={swipe}
                onPointerCancel={() => {
                  start.current = null;
                }}
              >
                <Image
                  key={photo}
                  src={'/estudio/' + photo + '.webp'}
                  width={760}
                  height={600}
                  alt={a + ' · ' + title}
                  unoptimized
                  draggable={false}
                  loading="eager"
                />
                <div className={s.demo}>
                  <span>Simulación</span>
                  <span>0{index + 1} / 04</span>
                </div>
                <button
                  type="button"
                  className={s.prev}
                  onClick={() => move(-1)}
                  aria-label={shop ? 'Prenda anterior' : 'Coche anterior'}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className={s.next}
                  onClick={() => move(1)}
                  aria-label={shop ? 'Prenda siguiente' : 'Coche siguiente'}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
              <div className={s.info}>
                <div className={s.product} aria-live="polite" aria-atomic="true">
                  <strong>
                    {shop ? a + ' ' : ''}
                    {title}
                  </strong>
                  <p>{shop ? 'Recogida en tienda' : b + ' · ' + c + ' km'}</p>
                </div>
                <div className={s.choices} role="group" aria-label={shop ? 'Talla' : 'Horario de visita'}>
                  {options.map((option, i) => (
                    <button
                      type="button"
                      key={option}
                      aria-pressed={i === choice}
                      onClick={() => setChoice(i)}
                    >
                      {i === choice && <Check size={14} aria-hidden="true" />}
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className={s.receipt} role="status">
              <div className={s.note}>
                <p>
                  Vista del negocio <span>{id}</span>
                </p>
                <strong>{shop ? 'Recogida en tienda' : 'Solicitud de visita'}</strong>
                <dl>
                  <div>
                    <dt>{shop ? 'Prenda' : 'Modelo'}</dt>
                    <dd>
                      {shop ? a + ' ' : ''}
                      {title}
                    </dd>
                  </div>
                  <div>
                    <dt>{shop ? 'Talla' : 'Horario'}</dt>
                    <dd>{selected}</dd>
                  </div>
                  <div>
                    <dt>Estado</dt>
                    <dd>Por confirmar</dd>
                  </div>
                </dl>
                <p>
                  {shop
                    ? 'Comprueba el stock y avisa cuando esté lista.'
                    : 'Confirma si el coche está disponible y acuerda la hora.'}
                </p>
                <small>Simulación · Sin envío</small>
              </div>
            </div>
          )}
        </div>
        <div className={s.foot}>
          <button type="button" className={sent ? s.reset : s.send} onClick={() => flip(!sent)}>
            {sent ? (
              <>
                <RotateCcw size={15} /> Repetir
              </>
            ) : (
              <>
                Ver qué recibe {shop ? 'la tienda' : 'el negocio'} <ArrowRight size={19} />
              </>
            )}
          </button>
          {sent && (
            <a href={whatsappLink(message)} className={s.contact} target="_blank" rel="noopener noreferrer">
              WhatsApp <ArrowUpRight size={17} />
            </a>
          )}
        </div>
      </div>
      <div className={s.label}>
        <span>{data.credit}</span>
        <span>Datos de ejemplo</span>
      </div>
    </div>
  );
}
