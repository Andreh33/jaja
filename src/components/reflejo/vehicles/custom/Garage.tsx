'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Pointer } from 'react';
import {
  CarFront,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Layers,
  Lightbulb,
  Minus,
  MoveDown,
  MoveHorizontal,
  MoveUp,
  Paintbrush,
  Plus,
  Redo2,
  RotateCcw,
  SplitSquareHorizontal,
  Trash2,
  Undo2,
} from 'lucide-react';
import { pointerSpace } from '../../landscape';
import { trunkCapacity } from '../account';
import {
  type Tuning, type Part, type Vinyl, models, paint, calipers, options, order, prices, silhouettes,
  glowColors, glowIndex, glowNames, rimColors, rimNames, stanceMm, patterns, layers, maxLayers,
  vinylColor, widths, withLayers, encodeStyle,
} from './catalog';
import css from './Garage.module.css';

type Props = {
  model: number;
  balance: number;
  owned: boolean;
  choose?: (index: number) => void;
  style: Tuning;
  preview: (s: Tuning) => void;
  save: (s: Tuning) => void;
  cancel: () => void;
  turn: (dx: number, zoom: number) => void;
};
type Category = { name: string; icon: typeof Car; ids: Part[] };
const sections: Category[] = [
  { name: 'Color', icon: Paintbrush, ids: ['paint', 'roof', 'trim', 'mirror'] },
  { name: 'Vinilos', icon: Layers, ids: ['stripe'] },
  { name: 'Ruedas', icon: Disc3, ids: ['wheels', 'calipers', 'stance'] },
  { name: 'Luces', icon: Lightbulb, ids: ['neon', 'lights', 'glass'] },
  { name: 'Frontal', icon: CarFront, ids: ['front', 'bonnet', 'grille', 'kit', 'skirt'] },
  { name: 'Trasera', icon: CarFront, ids: ['rear', 'spoiler', 'diffuser', 'exhaust'] },
];
const palette: Partial<Record<Part, number[]>> = {
  paint,
  calipers,
  neon: glowColors,
  lights: [0xe6dbb8, 0xefffff, 0xffad27, 0x79cbff, 0xffff94],
  glass: [0xbfdce5, 0x66727d, 0x54769c, 0x857462, 0x202326],
};
const sample = (n: number) => '#' + n.toString(16).padStart(6, '0');
const pad = (n: number) => String(n).padStart(2, '0');
const euros = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
const byId = Object.fromEntries(options.map((o) => [o.id, o])) as Record<Part, (typeof options)[number]>;

function Wheel({ n }: { n: number }) {
  const count = [5, 5, 9, 14, 6][n];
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
          fill={`var(--alloy, ${['#bec9d0', '#ab8856', '#515760', '#bec9d0', '#515760'][n]})`}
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
  return <b>{pad(n + 1)}</b>;
}

type Edit = (next: Tuning, range?: string) => void;

function altered(a: Tuning, b: Tuning, id: Part) {
  if (id === 'stripe') return JSON.stringify(layers(a)) !== JSON.stringify(layers(b));
  if (id === 'wheels' && a.rim !== b.rim) return true;
  if (id === 'stance') return (a.heightMm ?? stanceMm[a.stance]) !== (b.heightMm ?? stanceMm[b.stance]);
  if (id === 'neon') return glowIndex(a) !== glowIndex(b);
  return a[id] !== b[id];
}

function Slider({ name, value, min, max, label, set }: {
  name: string; value: number; min: number; max: number; label: string; set: (n: number) => void;
}) {
  return (
    <label className={css.slider}>
      <span>{name}</span>
      <input type="range" min={min} max={max} value={value}
        aria-label={name} aria-valuetext={label} onKeyDown={(e) => e.stopPropagation()}
        onChange={(e) => set(e.currentTarget.valueAsNumber)} />
      <output>{label}</output>
    </label>
  );
}

function RideHeight({ style, edit }: { style: Tuning; edit: Edit }) {
  const mm = style.heightMm ?? stanceMm[style.stance];
  return <Slider name="Altura" min={-47} max={71} value={mm} label={(mm > 0 ? '+' : '') + mm + ' mm'}
    set={(n) => {
      const preset = stanceMm.indexOf(n);
      edit({ ...style, stance: Math.max(0, preset), heightMm: preset >= 0 ? undefined : n }, 'height');
    }} />;
}

function Swatches({ title, name, names, colors, active, set }: {
  title: string; name: string; names: string[]; colors: number[]; active: number; set: (n: number) => void;
}) {
  return (
    <div role="group" aria-label={title} className={css.colors}>
      <div className={css.item}><strong>{title}</strong><span>{name}</span></div>
      <div className={css.choices}>
        {colors.map((color, i) => <button key={i} type="button" aria-label={names[i]}
          title={names[i]} aria-pressed={i === active} onClick={() => set(i)}>
          <i className={css.coat} data-empty={!color || undefined}
            style={{ '--sample': sample(color) } as CSSProperties} />
          {active === i && <em><Check /></em>}
        </button>)}
      </div>
    </div>
  );
}

const marks = [
  'M21 0h18v42H21z M17 0h2v42h-2z M41 0h2v42h-2z',
  'M15 0h12v42H15z M33 0h12v42H33z',
  'M33 0h3v42h-3z M39 0h12v42H39z',
  'M23 0h7L12 42H5z M40 0h7L29 42h-7z M51 0h2L35 42h-2z',
  '',
  'M0 25L30 7L60 25V35L30 17L0 35z M0 37L30 19L60 37V40L30 22L0 40z',
  'M0 19L60 26V35L0 28z M0 14L60 21V24L0 17z',
  'M19 0h7L8 42H1z M30 0h14L26 42H12z M48 0h3L33 42h-3z',
  '',
  'M30 2a19 19 0 1 1 0 38a19 19 0 1 1 0-38 M30 4a17 17 0 1 1 0 34a17 17 0 1 1 0-34 M30 6a15 15 0 1 1 0 30a15 15 0 1 1 0-30 M29 12h3L24 30h-3z M36 12h3L31 30h-3z',
];
function Mark({ pattern }: { pattern: number }) {
  const across = pattern === 9;
  return (
    <svg viewBox="0 0 60 42" aria-hidden="true" className={css.mark} fill="currentColor">
      {pattern === 5 || across ? Array.from({ length: 20 }, (_, i) => (
        <rect key={i} width="6" height="6" x={across ? (i % 10) * 6 : (i % 4) * 6 + 18}
          y={across ? Math.floor(i / 10) * 6 + 21 : Math.floor(i / 4) * 6 + 6}
          opacity={(i + Math.floor(i / (across ? 10 : 4))) % 2} />
      )) : <path fillRule="evenodd" d={marks[pattern - 1]} />}
    </svg>
  );
}

function VinylEditor({ style, edit, compare, changed }: {
  style: Tuning; edit: Edit; compare: boolean; changed: boolean;
}) {
  const [picked, pick] = useState(0);
  const stack = layers(style);
  const index = Math.min(picked, Math.max(0, stack.length - 1));
  const active = stack[index];
  const color = vinylColor(style, active?.color ?? 25);
  function add(pattern?: number) {
    if (stack.length === maxLayers) return;
    const i = stack.length;
    const preferred = [25, 11, 4, 21][i];
    const next = {
      pattern: pattern ?? [1, 7, 8, 5][i],
      color: preferred === style.paint ? 25 : preferred,
      offset: 4, width: 2,
    };
    pick(i);
    edit(withLayers(style, [...stack, next]));
  }
  function update(patch: Partial<Vinyl>, range?: string) {
    edit(withLayers(style, stack.map((layer, i) => i === index ? { ...layer, ...patch } : layer)),
      range ? range + index : undefined);
  }
  function shift(to: number) {
    const next = [...stack];
    next.splice(index, 1);
    next.splice(to, 0, active);
    pick(to);
    edit(withLayers(style, next));
  }
  return (
    <fieldset className={css.vinylEditor} disabled={compare} aria-label="Vinilos por capas">
      <div className={css.row} data-custom={changed || undefined}>
        <div className={css.item}><strong>Capas</strong><span>{stack.length} / {maxLayers}</span></div>
        <div className={css.choices}>
          {stack.map((layer, i) => (
            <button type="button" key={i} aria-label={'Capa ' + (i + 1) + ' · ' + patterns[layer.pattern - 1]}
              aria-pressed={i === index} onClick={() => pick(i)}>
              <span className={css.motif} style={{ color: sample(vinylColor(style, layer.color)) }}>
                <Mark pattern={layer.pattern} /><small>{i + 1}</small>
              </span>
            </button>
          ))}
          {stack.length < maxLayers && <button className={css.newLayer} type="button" onClick={() => add()}
            aria-label="Añadir capa"><Plus /> Añadir</button>}
        </div>
        {active && <div className={css.arrange}>
          <button type="button" disabled={!index} onClick={() => shift(index - 1)}><MoveDown /> Detrás</button>
          <button type="button" disabled={index === stack.length - 1} onClick={() => shift(index + 1)}><MoveUp /> Delante</button>
          <button type="button" onClick={() => {
            pick(Math.max(0, index - 1));
            edit(withLayers(style, stack.filter((_, i) => i !== index)));
          }}><Trash2 /> Quitar</button>
        </div>}
      </div>
      <div className={css.row}>
        <div className={css.item}>
          <strong>{active ? 'Diseño · ' + (index + 1) : 'Elegir diseño'}</strong>
          <span>{active ? patterns[active.pattern - 1] : 'Sin vinilos'}</span>
        </div>
        <div className={css.choices}>
          {patterns.map((name, i) => <button type="button" aria-label={name} title={name} key={name}
            aria-pressed={active?.pattern === i + 1}
            onClick={() => active ? update({ pattern: i + 1 }) : add(i + 1)}>
            <span className={css.motif} style={{ color: sample(color) }}><Mark pattern={i + 1} /></span>
          </button>)}
        </div>
        {active && <>
          <Slider name="Ancho" min={0} max={4} value={active.width} label={widths[active.width] + ' %'}
            set={(width) => update({ width }, 'width')} />
          <Slider name="Posición" min={0} max={8} value={active.offset}
            label={active.offset === 4 ? 'Centro' : (active.offset > 4 ? '+' : '') + (active.offset - 4)}
            set={(offset) => update({ offset }, 'offset')} />
          <Swatches title={'Color · ' + (index + 1)} colors={paint} names={byId.paint.values}
            active={active.color} name={byId.paint.values[active.color] ?? 'Contraste'}
            set={(color) => update({ color })} />
          <button type="button" className={css.contrast} onClick={() => update({ color: 25 })}
            aria-pressed={active.color === 25}>Contraste automático {active.color === 25 && <Check />}</button>
        </>}
      </div>
    </fieldset>
  );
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

export default function Garage({ model, balance, owned, choose, style, preview, save, cancel, turn }: Props) {
  const [original] = useState(() => ({ ...style }));
  const [steps, setSteps] = useState([original]);
  const [cursor, seek] = useState(0);
  const [tab, go] = useState(0);
  const [compare, compareMode] = useState(false);
  const current = steps[cursor],
    page = sections[tab];
  const changed = encodeStyle(current) !== encodeStyle(original);
  const drag = useRef({ key: '', at: 0 });
  const section = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLElement>(null);
  useEffect(() => {
    viewport.current?.focus({ preventScroll: true });
  }, []);
  function select(next: number) {
    drag.current.key = '';
    go(next);
    section.current?.scrollTo({ top: 0 });
  }
  function jump(index: number) {
    if (index < 0 || index >= steps.length) return;
    drag.current.key = '';
    compareMode(false);
    seek(index);
    preview(steps[index]);
  }
  function edit(next: Tuning, range?: string) {
    if (encodeStyle(next) === encodeStyle(current)) {
      if (compare) toggle(false);
      return;
    }
    // Consecutive input samples from one slider gesture undo as one edit.
    const now = performance.now();
    const replace = range && range === drag.current.key && now - drag.current.at < 440 && cursor > 0;
    drag.current = { key: range ?? '', at: now };
    const history = [...steps.slice(Math.max(0, cursor - 58), cursor + (replace ? 0 : 1)), next];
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
  const index = order.indexOf(model);
  const price = choose ? prices[model] : 0;
  const missing = owned ? 0 : Math.max(0, price - balance);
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
          '--alloy': show.rim ? sample(rimColors[show.rim]) : undefined,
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
            <small>{silhouettes[model]} · Montijo</small>
            {choose ? (
              <div className={css.picker}>
                <button type="button" aria-label="Modelo anterior" onClick={() => choose(order[(index + order.length - 1) % order.length])}>
                  <ChevronLeft />
                </button>
                <label className={css.selectModel}>
                  <strong aria-hidden="true">{title}</strong>
                  <select
                    value={model}
                    aria-label="Elegir modelo"
                    onChange={(event) => choose(Number(event.target.value))}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    {order.map(i => (
                      <option value={i} key={i}>
                        {models[i]} · {silhouettes[i]} · {euros(prices[i])}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" aria-label="Modelo siguiente" onClick={() => choose(order[(index + 1) % order.length])}>
                  <ChevronRight />
                </button>
              </div>
            ) : (
              <h2>{title}</h2>
            )}
            <div className={css.spec}>
              {choose && <span>{pad(index + 1)} / {pad(order.length)}</span>}
              Maletero de {trunkCapacity(model)} piezas
            </div>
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
              data-modified={ids.some((id) => altered(original, current, id)) || undefined}
            >
              <Icon />
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <div className={css.options} ref={section}>
          <div className={css.page} key={tab}>
            {page.ids.map((id) => {
              const custom = altered(original, current, id);
              if (id === 'stripe') return <VinylEditor key={id} style={show} edit={edit} compare={compare} changed={custom} />;
              const name = id === 'neon' ? 'Neón inferior' : byId[id].name;
              const values = id === 'neon' ? glowNames : byId[id].values;
              const active = id === 'neon' ? glowIndex(show) : id === 'stance' && show.heightMm !== undefined ? -1 : show[id];
              const visual = !!palette[id] || id === 'wheels';
              return (
                <div
                  key={id}
                  role="group"
                  aria-label={name}
                  className={css.row}
                  data-custom={custom || undefined}
                >
                  <div className={css.item}>
                    <strong>{name}</strong>
                    <span key={active}>{values[active] ?? 'A medida'}</span>
                  </div>
                  <div className={css.choices} data-visual={visual || undefined}>
                    {values.map((name, i) => (
                      <button
                        type="button"
                        key={name}
                        title={id === 'stance' ? name + ' · ' + stanceMm[i] + ' mm' : name}
                        aria-label={id === 'stance' ? name + ' · ' + stanceMm[i] + ' mm' : name}
                        aria-pressed={active === i}
                        onClick={() => {
                          if (id === 'neon') edit({ ...current, neon: i < 5 ? i : 0, glow: i >= 5 ? i : undefined });
                          else if (id === 'stance') edit({ ...current, stance: i, heightMm: undefined });
                          else edit({ ...current, [id]: i });
                        }}
                      >
                        {id === 'stance' ? <b>{stanceMm[i] > 0 ? '+' : ''}{stanceMm[i]}</b> : <Sample id={id} n={i} />}
                        {active === i && visual && (
                          <em>
                            <Check />
                          </em>
                        )}
                      </button>
                    ))}
                  </div>
                  {id === 'wheels' && <Swatches title="Acabado" name={rimNames[show.rim ?? 0]}
                    names={rimNames} colors={rimColors} active={show.rim ?? 0}
                    set={(i) => edit({ ...current, rim: i || undefined })} />}
                  {id === 'stance' && <RideHeight style={show} edit={compare ? () => toggle(false) : edit} />}
                </div>
              );
            })}
          </div>
        </div>
        <div className={css.bottom}>
          <div className={css.payment} role="status">
            <span>Saldo <strong>{euros(balance)}</strong></span>
            <span>{owned ? 'En propiedad' : !choose ? changed ? 'A tu nombre · Sin coste' : 'Cambia una pieza o el color' : missing ? 'Precio ' + euros(price) : 'Quedan ' + euros(balance - price)}</span>
          </div>
          <button type="button" onClick={cancel}>
            Cancelar
          </button>
          <button type="button" className={css.apply} disabled={missing > 0 || (!choose && !owned && !changed)} onClick={() => save(current)}>
            {owned ? (choose ? 'Recoger coche' : 'Guardar') : !choose ? 'Tunear y registrar' : missing ? 'Faltan ' + euros(missing) : 'Comprar · ' + euros(price)}
            {owned && <Check />}
          </button>
        </div>
      </div>
    </section>
  );
}
