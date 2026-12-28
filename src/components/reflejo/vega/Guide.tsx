import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import {
  CarFront,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Store,
  Landmark,
  X,
  CornerUpRight,
  Map as Paper,
} from 'lucide-react';
import type { Frame, Place } from '../controls';
import { towns, type Valley } from './data';
import { glazes } from '../figures/catalog';
import { cartography } from './cartography';
import type { Directions } from './map-route';
import {
  area,
  districts,
  gesture,
  label,
  localView,
  overview,
  project,
  scaleBar,
  unproject,
  coordinate,
  type Camera,
  type Position,
  type Viewport,
} from './atlas';
import css from '../Experience.module.css';
import styles from './Guide.module.css';

export type Target = { kind: 'all' | 'area' | 'place'; point: Place };
type Props = {
  data?: Valley;
  places: Place[];
  centres: Place[];
  district: Place[];
  target: Target;
  frame: Frame;
  route?: Directions;
  pick(p: Place): void;
  focus(p: Place): void;
  here(): void;
  filter(): void;
  storesOnly: boolean;
};
const scaleLabel = (d: number) =>
  d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';

function cursor(node: HTMLElement, e: { clientX: number; clientY: number }) {
  const r = node.getBoundingClientRect();
  return node.closest('[data-rotate="true"]')
    ? { x: e.clientY - r.top, z: r.right - e.clientX }
    : { x: e.clientX - r.left, z: e.clientY - r.top };
}
function pair(points: Map<number, Position>) {
  const [a, b] = points.values();
  return b
    ? {
        center: { x: (a.x + b.x) * 0.5, z: (a.z + b.z) * 0.5 },
        gap: Math.max(3, Math.hypot(a.x - b.x, a.z - b.z)),
      }
    : { center: a, gap: 1 };
}

export function Guide({
  data,
  places,
  district,
  centres,
  target,
  frame,
  route,
  pick,
  focus,
  here,
  filter,
  storesOnly,
}: Props) {
  const node = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const fingers = useRef(new Map<number, Position>());
  const origin = useRef<Position | null>(null);
  const moving = useRef(false);
  const pressed = useRef<HTMLButtonElement | null>(null);
  const flight = useRef(0);
  const last = useRef<Camera | null>(null);
  const [credit, credits] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [v, setViewport] = useState<Viewport>({ w: 0, h: 0 });
  const [cam, show] = useState<Camera>({ x: 0, z: 0, scale: 1 });
  const { w, h } = v;
  const { point } = target;
  const { scale } = cam;
  const draw = useMemo(() => cartography(data), [data]);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setViewport({ w: entry.contentRect.width, h: entry.contentRect.height }),
    );
    observer.observe(node.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!v.w || !v.h) return;
    const dest =
      target.kind === 'all' && centres.length > 1
        ? overview(v, centres)
        : localView(v, target.point, target.kind !== 'place');
    const start = last.current;
    // Fly between distant neighbourhoods by pulling back far enough to retain
    // a sense of direction. Dragging or zooming interrupts the flight immediately.
    if (!start) {
      last.current = dest;
      flight.current = requestAnimationFrame(() => show(dest));
    } else {
      const travel = Math.hypot(start.x - dest.x, start.z - dest.z);
      const peak = Math.max(1 / start.scale, 1 / dest.scale, (travel / Math.min(v.w, v.h)) * 0.74);
      const now = performance.now();
      const step = (time: number) => {
        const t = Math.max(0, Math.min(1, (time - now) / (travel > 600 ? 465 : 280)));
        const f = t * t * (3 - 2 * t);
        const depth = (1 - f) ** 2 / start.scale + 2 * (1 - f) * f * peak + (f * f) / dest.scale;
        const next = {
          x: start.x * (1 - f) + dest.x * f,
          z: start.z * (1 - f) + dest.z * f,
          scale: 1 / depth,
        };
        last.current = next;
        show(next);
        if (t < 1) flight.current = requestAnimationFrame(step);
      };
      flight.current = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(flight.current);
  }, [target, centres, v]);
  const bridge = frame.bridge;
  useEffect(() => draw(ref.current!, v, cam, point, bridge, route), [draw, cam, v, point, bridge, route]);
  function move(from: Position, to: Position, factor = 1) {
    if (!last.current || !w || !h) return;
    cancelAnimationFrame(flight.current);
    const next = gesture(last.current, v, from, to, factor);
    last.current = next;
    show(next);
  }
  const middle = { x: w * 0.5, z: h * 0.5 };
  const zoom = (factor: number, at = middle) => move(at, at, factor);
  const start = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || fingers.current.size >= 2 || (e.target as Element).closest('[data-controls]'))
      return;
    const at = cursor(e.currentTarget, e);
    if (!fingers.current.size) {
      origin.current = at;
      pressed.current = (e.target as Element).closest('button');
      moving.current = false;
    } else moving.current = true;
    fingers.current.set(e.pointerId, at);
    // A pin can leave the viewport during a drag. Keep both touches on the
    // persistent chart instead of losing capture on a disappearing label.
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag = (e: PointerEvent<HTMLDivElement>) => {
    const touches = fingers.current;
    if (!touches.has(e.pointerId)) return;
    const prev = pair(touches),
      at = cursor(e.currentTarget, e);
    if (!moving.current && origin.current && Math.hypot(at.x - origin.current.x, at.z - origin.current.z) < 5)
      return;
    moving.current = true;
    touches.set(e.pointerId, at);
    const next = pair(touches);
    move(prev.center, next.center, next.gap / prev.gap);
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (!fingers.current.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && !moving.current) {
      if (placing) mark(cursor(e.currentTarget, e));
      else if (pressed.current) pressed.current.click();
      else pickRoad(cursor(e.currentTarget, e));
    }
    pressed.current = null;
  };
  function mark(at: Position) {
    const {x,z}=unproject(cam,v,at);
    if(x < -222 || x > 18750 || z < -16000 || z > 16250 || (x<350&&(z < -176||z>164)))return;
    setPlacing(false);
    pick({id:x<350?'map-pin':'vega-pin',x,z,yaw:0,name:'Punto marcado',zone:x<350?'Distrito':'Vegas Bajas',
      hint:'Sigue la ruta hasta la marca. Los tramos fuera de la red se indican con puntos.'});
  }
  function pickRoad(at: Position) {
    if (!data) return;
    const { x, z } = unproject(cam, v, at);
    if (wide) {
      const closest = centres.find((p) => Math.hypot(p.x - x, p.z - z) * scale < 34);
      if (closest) focus(closest);
      else zoom(2.4, at);
      return;
    }
    if (x < 222) {
      const close = district
        .filter((p) => !storesOnly || p.project)
        .map((p) => ({ p, d: Math.hypot(coordinate(p).x - x, coordinate(p).z - z) * scale }))
        .sort((a, b) => a.d - b.d)[0];
      if (close?.d < 22) pick(close.p);
      else mark(at);
      return;
    }
    let best = Math.max(12 / scale, 8) ** 2,
      chosen: Place | undefined;
    for (const [t, i, , xy] of data.network) {
      if (i < 0) continue;
      for (let j = 2; j < xy.length; j += 2) {
        const u = xy[j - 2] * 0.1,
          v = xy[j - 1] * 0.1,
          dx = xy[j] * 0.1 - u,
          dz = xy[j + 1] * 0.1 - v;
        const f = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)));
        const d = (u + dx * f - x) ** 2 + (v + dz * f - z) ** 2;
        if (d >= best) continue;
        best = d;
        chosen = places.find((p) => p.zone === towns[t] && p.name === data.names[i]);
      }
    }
    if (chosen) pick(chosen);
    else mark(at);
  }

  const line = scaleBar(scale);
  const loc = (p: Position) => {
    const a = project(cam, v, p);
    return { left: a.x, top: a.z };
  };
  const pin = loc(coordinate(point));
  const wide =
    centres.length > 1 &&
    (scale < 0.16 || (target.kind === 'all' && scale <= overview(v, centres).scale * 1.08));
  const visible = ({ left, top }: ReturnType<typeof loc>, margin = 17) =>
    left > margin && left < w - margin && top > margin && top < h - margin;
  const townsInView = centres.filter((p) => visible(loc(p), 3));
  const near: { p: Place; pos: ReturnType<typeof loc> }[] = [];
  const pins = useMemo(
    () =>
      places
        .filter((p) => p.zone!=='Mis coches' && (!storesOnly || p.project) && !p.id.startsWith('vega-calle-'))
        .sort((a, b) => Number(!!b.project) - Number(!!a.project)),
    [places, storesOnly],
  );
  if (!wide)
    for (const p of pins) {
      if (p.id === point.id) continue;
      const pos = loc(coordinate(p));
      if (
        !visible(pos) ||
        (pos.left > w - 78 && (pos.top > h - 121 || pos.top < 56)) ||
        (pos.left < 105 && pos.top > h - 65)
      )
        continue;
      if (Math.abs(pos.left - pin.left) < 105 && pos.top > pin.top - 82 && pos.top < pin.top + 21) continue;
      if (!near.some((q) => Math.hypot(q.pos.left - pos.left, q.pos.top - pos.top) < 32))
        near.push({ p, pos });
    }
  const player = frame.pose;
  return (
    <div className={styles.chart}>
      <div
        className={styles.survey}
        ref={node}
        role="group"
        aria-label="Mapa interactivo"
        data-wide={wide}
        data-placing={placing}
        onPointerDown={start}
        onPointerMove={drag}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onClickCapture={(e) => {
          if (moving.current && e.detail && !(e.target as Element).closest('[data-controls]')) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        onWheel={(e) =>
          zoom(
            Math.exp(-Math.max(-1, Math.min(1, e.deltaY * (e.deltaMode === 1 ? 0.12 : 0.0038)))),
            cursor(e.currentTarget, e),
          )
        }
      >
        <canvas
          ref={ref}
          aria-label="Arrastra para recorrer el mapa. Amplía con dos dedos o con la rueda. Pulsa Intro para marcar el centro."
          tabIndex={0}
          onKeyDown={(e) => {
            if(e.key==='Enter'){e.preventDefault();mark(middle);return}
            const direction: Record<string, [number, number]> = {
              ArrowUp: [0, 1],
              ArrowDown: [0, -1],
              ArrowLeft: [1, 0],
              ArrowRight: [-1, 0],
            };
            const d = direction[e.key];
            if (d) move(middle, { x: middle.x + d[0] * w * 0.18, z: middle.z + d[1] * h * 0.18 });
            else if (e.key === '+' || e.key === '=') zoom(1.7);
            else if (e.key === '-') zoom(1 / 1.7);
            else return;
            e.preventDefault();
          }}
        />
        <div className={styles.compass}>↑ N</div>
        <button data-controls className={styles.pinTool} aria-pressed={placing} onClick={() => setPlacing(!placing)}>
          {placing ? <X size={15}/> : <MapPin size={15}/>} {placing ? 'Toca el destino' : 'Marcar punto'}
        </button>
        {!wide && visible(loc({ x: 0, z: 47 })) && (
          <div className={styles.bridge}>{bridge ? 'Puente arriba' : 'Puente abajo'}</div>
        )}
        {wide
          ? townsInView.map((p) => {
              const zone = area(p);
              const at = loc(p);
              return (
                <button
                  key={p.id}
                  className={styles.town}
                  data-zone={zone}
                  style={at}
                  aria-label={'Acercar a ' + districts[zone]}
                  onClick={() => focus(p)}
                >
                  <span
                    style={{
                      left: Math.max(
                        (w < 450 ? 40 : 67) - at.left,
                        Math.min(0, w - (w < 450 ? 73 : 100) - at.left),
                      ),
                    }}
                  >
                    {zone === 'puebla' && w < 470 ? 'Puebla' : districts[zone]}
                    <CornerUpRight size={13} />
                  </span>
                </button>
              );
            })
          : near.map(({ p, pos }) => {
              const index = district.indexOf(p);
              return (
                <button
                  className={styles.pin}
                  key={p.id}
                  style={pos}
                  title={label(p)}
                  aria-label={index >= 0 ? p.name : label(p) + ' en ' + districts[area(p)]}
                  data-shop={!!p.project}
                  onClick={() => pick(p)}
                >
                  {index >= 0 ? (
                    String(index + 1).padStart(2, '0')
                  ) : p.project ? (
                    <Store size={17} />
                  ) : (
                    <Landmark size={15} />
                  )}
                </button>
              );
            })}
        {!wide && visible(pin, 0) && (
          <div className={styles.center} style={pin}>
            <MapPin size={35} fill="currentColor" />
            <b
              style={{
                position: 'absolute',
                transform: 'translateX(' + Math.max(110 - pin.left, Math.min(0, w - 110 - pin.left)) + 'px)',
              }}
            >
              {label(point)}
            </b>
          </div>
        )}
        {frame.myCars?.map(car=>(
          <button type="button" className={styles.carPin} style={loc(car)} key={car.id}
            title={car.name} aria-label={'Mi coche · '+car.name} onClick={()=>pick(car)}>
            <CarFront size={17} strokeWidth={2.4}/>
          </button>
        ))}
        {frame.people
          .filter((p) => p.online)
          .map((p) => (
            <i
              key={p.id}
              title={p.nickname || 'Jugador ' + (p.seat + 1)}
              className={styles.friend}
              style={{ ...loc(p.pose), borderColor: glazes[p.avatar.color]?.color }}
            >
              {p.seat + 1}
            </i>
          ))}
        <i
          className={styles.me}
          style={{ ...loc(player), transform: 'translate(-50%, -50%) rotate(' + -player.yaw + 'rad)' }}
        />
        <div className={styles.zooms} data-controls>
          <button aria-label="Acercar plano" onClick={() => zoom(1.92)}>
            <Plus />
          </button>
          <button aria-label="Alejar plano" onClick={() => zoom(1 / 1.92)}>
            <Minus />
          </button>
        </div>
        <div className={styles.measure} style={{ width: line * scale }}>
          {scaleLabel(line)}
        </div>
      </div>
      <div className={styles.bar}>
        <button onClick={here} aria-label="Mi zona" title="Mi zona">
          <LocateFixed size={17} />
          <span>Mi zona</span>
        </button>
        <button className={styles.shopToggle} aria-pressed={storesOnly} onClick={filter}>
          <Store size={15} />
          Tiendas Latech
        </button>
        <button onClick={() => credits(!credit)} aria-expanded={credit} aria-label="Fuentes y escala">
          <Paper />
          <span>Fuentes y escala</span>
        </button>
      </div>
      {credit && (
        <div className={styles.credit}>
          <button className={css.close} aria-label="Cerrar fuentes" onClick={() => credits(false)}>
            <X />
          </button>
          <h3>Vegas Bajas</h3>
          <p>
            Un metro del plano equivale a un metro de juego. Trazado de las vías y plantas de edificios en
            ETRS89. Relieve del IGN y alturas de 5.100 volúmenes ajustadas con datos LiDAR. El resto de alturas, los anchos, las fachadas e interiores son aproximados. Conexión con el distrito ficticia. El parque de la Plaza de la Constitución de Montijo
            representa el proyecto de 2026. La obra terminada y la actividad de cada local no se han podido
            verificar.
          </p>
          <p>
            Once locales revisados en diciembre de 2026. Para diez fachadas se consultaron fotos de los
            negocios o vistas de calle de Google Street View. La imagen de Ágora en Puebla es de 2022. La
            fachada de JDC es una interpretación. Los interiores de los ayuntamientos, las glorietas y la
            parcela del nuevo Mercadona son aproximados.
          </p>
          <p>
            Parques, estanques, tramos peatonales y conexiones de Pintor Murillo, Hipólito Gragera y el Punto Limpio © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL).
          </p>
          <p>
            Recreación sin validez oficial. Dirección General del Catastro (Ministerio de Hacienda), autora y
            titular de la información original. Edificios de agosto de 2026.
          </p>
          <p>
            Obra derivada de IGR-RT 2026 CC-BY 4.0 scne.es y de BDLJE CC-BY 4.0 ign.es. Referencias visuales
            de las plazas y ortofotos del PNOA, Instituto Geográfico Nacional. Materiales de suelo y fachada
            de Poly Haven (CC0). Obra derivada de MDT05-cob1 y MDT25-cob1 2008-2015 CC-BY 4.0 scne.es. Obra derivada de MDSNE 2008-2015 CC-BY 4.0 scne.es. Obra derivada de IGR_HIDROGRAFIA v1 2023 CC-BY 4.0 scne.es.
          </p>
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://www.catastro.hacienda.gob.es/webinspire/"
          >
            Catastro
          </a>{' '}
          ·{' '}
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://centrodedescargas.cnig.es/CentroDescargas/redes-transporte"
          >
            IGN
          </a>{' '}
          ·{' '}
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="https://creativecommons.org/licenses/by/4.0/deed.es"
          >
            CC BY 4.0
          </a>{' '}
          ·{' '}
          <a target="_blank" rel="noopener noreferrer" href="https://polyhaven.com/a/asphalt_01">
            Poly Haven
          </a>
        </div>
      )}
    </div>
  );
}
