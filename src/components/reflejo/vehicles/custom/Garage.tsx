'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Pointer } from 'react';
import {
  CarFront,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Minus,
  MoveHorizontal,
  Paintbrush,
  Plus,
  Redo2,
  RotateCcw,
  SplitSquareHorizontal,
  Undo2,
} from 'lucide-react';
import { pointerSpace } from '../../landscape';
import { type Tuning, models, paint, calipers, neon, options } from './catalog';
import css from './Garage.module.css';

type Props = {
  model: number;
  choose?: (index: number) => void;
  style: Tuning;
  preview: (s: Tuning) => void;
  save: (s: Tuning) => void;
  cancel: () => void;
  turn: (dx: number, zoom: number) => void;
};
type Part = keyof Tuning;
type Category = { name: string; icon: typeof Car; ids: Part[] };
const sections: Category[] = [
  { name: 'Color', icon: Paintbrush, ids: ['paint', 'stripe', 'roof', 'trim', 'glass'] },
  { name: 'Ruedas', icon: Disc3, ids: ['wheels', 'calipers', 'stance'] },
  { name: 'Frontal', icon: CarFront, ids: ['front', 'bonnet', 'grille', 'lights'] },
  { name: 'Perfil', icon: Car, ids: ['kit', 'skirt', 'mirror', 'neon'] },
  { name: 'Trasera', icon: CarFront, ids: ['rear', 'spoiler', 'diffuser', 'exhaust'] },
];
const palette: Partial<Record<Part, number[]>> = {
  paint,
  calipers,
  neon,
  lights: [0xe6dbb8, 0xefffff, 0xffad27, 0x79cbff, 0xffff94],
  glass: [0xbfdce5, 0x66727d, 0x54769c, 0x857462, 0x202326],
};
const sample = (n: number) => '#' + n.toString(16).padStart(6, '0');
const pad = (n: number) => String(n).padStart(2, '0');
const byId = Object.fromEntries(options.map((o) => [o.id, o])) as Record<Part, (typeof options)[number]>;

function Wheel({ n }: { n: number }) {
  const count = [5, 6, 9, 12, 5][n];
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={css.wheel}>
      <circle cx="32" cy="32" r="30" fill="#171c1f" stroke="#718188" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="24" fill="#070e13" stroke="#d4dee2" strokeWidth="2.3" />
      <circle cx="32" cy="32" r="18" fill="#343a3d" stroke="#656d71" />
      <path d="M47 22A18 18 0 0 1 47 42L42 39L42 25Z" fill="var(--brakes)" />
      {Array.from({ length: count }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + (i * 360) / count + ' 32 32)'}
          fill={n === 4 ? '#dca961' : '#bec9d0'}
          d={
            [
              'M30 30L26 10L32 8L35 30Z',
              'M31 32L27 10L29 10L32 21L36 9L38 10L34 32Z',
              'M30 32Q31 13 22 11L30 8Q39 16 33 32Z',
              'M31 32L30 9L32 9L33 32Z',
              'M27 29L24 10L28 9L31 21L36 9L39 10L36 31Z',
            ][n]
          }
        />
      ))}
      <circle cx="32" cy="32" r="6" fill="#7e8d92" stroke="#b8c2c8" />
      <circle cx="32" cy="32" r="3" fill="#22282f" />
    </svg>
  );
}

function Sample({ id, n }: { id: Part; n: number }) {
  const shade = palette[id]?.[n];
  if (id === 'wheels') return <Wheel n={n} />;
  if (shade !== undefined)
    return (
      <i
        className={css.coat}
        data-empty={!shade || undefined}
        style={{ '--sample': sample(shade) } as CSSProperties}
      />
    );
  if (id === 'stripe') return <i className={css.vinyl} data-index={n} />;
  return <b>{pad(n + 1)}</b>;
}

// The angle is measured in the rotated game's coordinate space, even when iOS
// cannot lock the screen. A second contact changes lens distance instead.
function Stage({ turn }: Pick<Props, 'turn'>) {
  const points = useRef(new Map<number, { x: number; y: number }>());
  function down(e: Pointer<HTMLDivElement>) {
    if (e.button !== 0 || points.current.size >= 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    points.current.set(e.pointerId, pointerSpace(e.currentTarget, e.clientX, e.clientY));
  }
  function move(e: Pointer<HTMLDivElement>) {
    const active = points.current,
      prev = active.get(e.pointerId);
    if (!prev) return;
    const p = pointerSpace(e.currentTarget, e.clientX, e.clientY);
    active.set(e.pointerId, p);
    if (active.size === 1) {
      turn(p.x - prev.x, 0);
      return;
    }
    for (const [id, b] of active)
      if (id !== e.pointerId) {
        turn(0, 2.1 * (Math.hypot(prev.x - b.x, prev.y - b.y) - Math.hypot(p.x - b.x, p.y - b.y)));
      }
  }
  function release(e: Pointer<HTMLDivElement>) {
    points.current.delete(e.pointerId);
  }
  return (
    <div
      className={css.stage}
      aria-hidden="true"
      onPointerDown={down}
      onPointerMove={move}
      onLostPointerCapture={release}
      onPointerCancel={release}
      onPointerUp={release}
      onWheel={(e) => turn(0, Math.max(-180, Math.min(180, e.deltaY * (e.deltaMode === 1 ? 20 : 1))))}
    />
  );
}

export default function Garage({ model, choose, style, preview, save, cancel, turn }: Props) {
  const [original] = useState(() => ({ ...style }));
  const [steps, setSteps] = useState([original]);
  const [cursor, seek] = useState(0);
  const [tab, go] = useState(0);
  const [compare, compareMode] = useState(false);
  const current = steps[cursor],
    page = sections[tab];
  const changed = options.filter((o) => current[o.id] !== original[o.id]).length;
  const section = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLElement>(null);
  useEffect(() => {
    viewport.current?.focus({ preventScroll: true });
  }, []);
  function select(next: number) {
    go(next);
    section.current?.scrollTo({ top: 0 });
  }
  function jump(index: number) {
    if (index < 0 || index >= steps.length) return;
    compareMode(false);
    seek(index);
    preview(steps[index]);
  }
  function edit(next: Tuning) {
    if (!options.some((o) => next[o.id] !== current[o.id])) return;
    const history = [...steps.slice(Math.max(0, cursor - 58), cursor + 1), next];
    compareMode(false);
    setSteps(history);
    seek(history.length - 1);
    preview(next);
  }
  function toggle(value: boolean) {
    if (!changed || value === compare) return;
    compareMode(value);
    preview(value ? original : current);
  }
  const show = compare ? original : current;
  const title = models[model] ?? 'Autos RS';
  return (
    <section
      className={css.garage}
      aria-label={'Taller de Autos RS · ' + title}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      ref={viewport}
      style={
        {
          '--paint': sample(paint[show.paint]),
          '--brakes': sample(calipers[show.calipers]),
        } as CSSProperties
      }
      onKeyDown={(e) => {
        if (e.altKey || e.defaultPrevented) return;
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          jump(cursor + (e.shiftKey ? 1 : -1));
          return;
        }
        if (e.ctrlKey || e.metaKey) return;
        switch (e.key) {
          case 'ArrowLeft':
          case 'ArrowRight':
            turn(e.key === 'ArrowLeft' ? -52 : 52, 0);
            break;
          case '+':
          case '=':
          case '-':
            turn(0, e.key === '-' ? 85 : -85);
            break;
          case 'PageDown':
          case 'PageUp':
            select((tab + sections.length + (e.key === 'PageUp' ? -1 : 1)) % sections.length);
            break;
          default:
            return;
        }
        e.preventDefault();
      }}
    >
      <div className={css.car}>
        <Stage turn={turn} />
        <div className={css.brand}>
          <span aria-label="Autos RS" role="img" />
          <div>
            <small>Montijo</small>
            {choose ? (
              <label className={css.selectModel}>
                <select
                  value={model}
                  aria-label="Elegir modelo"
                  onChange={(event) => choose(Number(event.target.value))}
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  {models.map((name, i) => (
                    <option value={i} key={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <h2>{title}</h2>
            )}
          </div>
        </div>
        <div className={css.lens}>
          <div className={css.camera}>
            <button aria-label="Alejar" title="Alejar" onClick={() => turn(0, 105)}>
              <Minus />
            </button>
            <button aria-label="Acercar" title="Acercar" onClick={() => turn(0, -105)}>
              <Plus />
            </button>
          </div>
          <div className={css.orbit}>
            <button aria-label="Girar a la izquierda" onClick={() => turn(-112, 0)}>
              <ChevronLeft />
            </button>
            <span>
              <MoveHorizontal />
              Arrastra para girar
            </span>
            <button aria-label="Girar a la derecha" onClick={() => turn(112, 0)}>
              <ChevronRight />
            </button>
          </div>
          <button
            className={css.compare}
            aria-label="Comparar con el original"
            title="Comparar con el original"
            disabled={!changed}
            aria-pressed={compare}
            onClick={() => toggle(!compare)}
          >
            <SplitSquareHorizontal />
            <span>{compare ? 'Ver cambios' : 'Comparar'}</span>
          </button>
        </div>
        {compare && (
          <div className={css.view} role="status">
            Original
          </div>
        )}
      </div>
      <div className={css.editor}>
        <div className={css.heading}>
          <div>
            <small>Taller de Autos RS</small>
            <h3>Personalizar</h3>
          </div>
          <div className={css.history}>
            <button
              onClick={() => jump(cursor - 1)}
              aria-label="Deshacer"
              title="Deshacer"
              disabled={!cursor}
            >
              <Undo2 />
            </button>
            <button
              onClick={() => jump(cursor + 1)}
              aria-label="Rehacer"
              title="Rehacer"
              disabled={cursor === steps.length - 1}
            >
              <Redo2 />
            </button>
            <button
              onClick={() => edit(original)}
              aria-label="Restaurar original"
              title="Restaurar original"
              disabled={!changed}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
        <nav className={css.tabs} aria-label="Categorías">
          {sections.map(({ name, icon: Icon, ids }, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={tab === i}
              onClick={() => select(i)}
              data-modified={ids.some((id) => original[id] !== current[id]) || undefined}
            >
              <Icon />
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className={css.options} ref={section}>
          <div className={css.page} key={tab}>
            {page.ids.map((id) => {
              const { name, values } = byId[id];
              const active = show[id];
              const visual = !!palette[id] || id === 'wheels' || id === 'stripe';
              return (
                <div
                  key={id}
                  role="group"
                  aria-label={name}
                  className={css.row}
                  data-custom={original[id] !== current[id] || undefined}
                >
                  <div className={css.item}>
                    <strong>{name}</strong>
                    <span key={active}>{values[active]}</span>
                  </div>
                  <div className={css.choices} data-visual={visual || undefined}>
                    {values.map((name, i) => (
                      <button
                        type="button"
                        key={name}
                        title={name}
                        aria-label={name}
                        aria-pressed={active === i}
                        onClick={() => {
                          if (compare && current[id] === i) toggle(false);
                          else edit({ ...current, [id]: i });
                        }}
                      >
                        <Sample id={id} n={i} />
                        {active === i && visual && (
                          <em>
                            <Check />
                          </em>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className={css.bottom}>
          <button type="button" onClick={cancel}>
            Cancelar
          </button>
          <button type="button" className={css.apply} onClick={() => save(current)}>
            Guardar
            <Check />
          </button>
        </div>
      </div>
    </section>
  );
}
