import { panorama } from './street-view';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  LocateFixed,
  MapPin,
  Minus,
  Plus,
  Search,
  Landmark,
  X,
  ArrowLeft,
} from 'lucide-react';
import type { Frame, Place } from '../controls';
import { addresses, getValley, towns, field, sector, type Valley } from './data';
import { Store } from 'lucide-react';
import { finishes } from '../../district/brand-catalog';
import css from '../Experience.module.css';
import styles from './Guide.module.css';

type Props = {
  frame: Frame;
  town: number;
  choose(n: number): void;
  back(): void;
  go(p: Place): void;
  home: Place;
};
const normalized = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
const distance = (p: Place, f: Frame) => Math.hypot(p.x - f.pose.x, p.z - f.pose.z);
const scaleLabel = (d: number) =>
  d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';

export function Switch({ town, choose }: { town: number; choose(n: number): void }) {
  return (
    <nav className={styles.switch} aria-label="Cambiar mapa">
      {[-1, 0, 1].map((n) => (
        <button key={n} aria-pressed={town === n} onClick={() => choose(n)}>
          {n === -1 ? 'Distrito' : n ? 'Puebla de la Calzada' : 'Montijo'}
        </button>
      ))}
    </nav>
  );
}

function Survey({
  data,
  places,
  point,
  frame,
  pick,
  storesOnly,
}: {
  storesOnly: boolean;
  data: Valley;
  places: Place[];
  point: Place;
  frame: Frame;
  pick(p: Place): void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [span, zoom] = useState(930);
  const [w, setW] = useState(0);
  const [h, setH] = useState(0);
  const player = frame.pose;
  const scale = Math.min(w, h) / span;
  const sx = (x: number) => w / 2 + (x - point.x) * scale,
    sz = (z: number) => h / 2 + (z - point.z) * scale;
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(([entry]) => {
      setW(entry.contentRect.width);
      setH(entry.contentRect.height);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d');
    if (!ctx || !w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#143d42';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-point.x, -point.z);
    const minX = point.x - w / (2 * scale),
      maxX = point.x + w / (2 * scale);
    const minZ = point.z - h / (2 * scale),
      maxZ = point.z + h / (2 * scale);
    ctx.beginPath();
    for (let i = Math.floor(minX / 100); i * 100 < maxX; i++) {
      ctx.moveTo(i * 100, minZ);
      ctx.lineTo(i * 100, maxZ);
    }
    for (let i = Math.floor(minZ / 100); i * 100 < maxZ; i++) {
      ctx.moveTo(minX, i * 100);
      ctx.lineTo(maxX, i * 100);
    }
    ctx.strokeStyle = '#a5dacf18';
    ctx.lineWidth = 0.6 / scale;
    ctx.stroke();
    if (scale > 0.19) {
      const footprints = [new Path2D(), new Path2D(), new Path2D()];
      for (let i = field(minX) - 1; i <= field(maxX) + 1; i++)
        for (let j = field(minZ) - 1; j <= field(maxZ) + 1; j++) {
          const block = data.tiles[sector(i, j)];
          if (!block) continue;
          for (const row of block[0]) {
            const shape = footprints[row[1] >= 4 ? 2 : row[1] === 2 ? 1 : 0],
              xy = row[6];
            let k = 0;
            for (const end of row[5]) {
              shape.moveTo(xy[2 * k] * 0.01, xy[2 * k + 1] * 0.01);
              for (k++; k < end; k++) shape.lineTo(xy[2 * k] * 0.01, xy[2 * k + 1] * 0.01);
              shape.closePath();
            }
          }
        }
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#285054', '#40615b', '#6c725d'][i];
        ctx.fill(footprints[i]);
        ctx.lineWidth = 0.48 / scale;
        ctx.strokeStyle = '#143d42';
        ctx.stroke(footprints[i]);
      }
    }
    const paths = Array.from({ length: 5 }, () => new Path2D());
    for (const [town, index, kind, coords] of data.network) {
      const path = paths[point.zone === towns[town] && point.name === data.names[index] ? 4 : kind];
      let active = false;
      for (let j = 2; j < coords.length; j += 2) {
        const x0 = coords[j - 2] / 10,
          z0 = coords[j - 1] / 10,
          x1 = coords[j] / 10,
          z1 = coords[j + 1] / 10;
        if (
          Math.max(x0, x1) < minX ||
          Math.min(x0, x1) > maxX ||
          Math.min(z0, z1) > maxZ ||
          Math.max(z0, z1) < minZ
        ) {
          active = false;
          continue;
        }
        if (!active) path.moveTo(x0, z0);
        path.lineTo(x1, z1);
        active = true;
      }
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const i of [3, 0, 2, 1, 4]) {
      ctx.lineWidth = Math.max((i === 4 ? 3 : i === 1 ? 1.6 : 0.83) / scale, [4.3, 7, 3.8, 2, 8][i]);
      ctx.strokeStyle = ['#7b9f96', '#d2ccb1', '#c3966a', '#46726b', '#ffd064'][i];
      ctx.stroke(paths[i]);
    }
    ctx.fillStyle = '#fae1ac';
    for (const p of data.plazas) {
      ctx.beginPath();
      ctx.arc(p.at[0], p.at[1], 19, 0, Math.PI * 2);
      ctx.fill();
    }
    if (scale > 0.31) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '500 11px system-ui';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const labels = [
        [w / 2, h / 2 - 34, 119, 51],
        [w - 40, h - 63, 39, 65],
        [46, h - 26, 65, 21],
      ];
      const candidates = data.streets
        .filter(
          ([, i, x, z]) => data.names[i] !== point.name && x >= minX && x <= maxX && z >= minZ && z <= maxZ,
        )
        .sort((a, b) => b[5] - a[5]);
      for (const [, index, x, z] of candidates) {
        const text = data.names[index]
          .replace(/^Calle /, 'C. ')
          .replace(/^Avenida /, 'Av. ')
          .replace(/^Plaza /, 'Pza. ');
        const a = w / 2 + (x - point.x) * scale,
          b = h / 2 + (z - point.z) * scale,
          r = ctx.measureText(text).width * 0.5 + 7;
        if (
          a < r ||
          a > w - r ||
          b < 21 ||
          b > h - 21 ||
          labels.some(([u, v, q, d]) => Math.abs(u - a) < q + r && Math.abs(v - b) < d + 19)
        )
          continue;
        if (
          places
            .slice(0, 2 + data.places.length)
            .some((p) => Math.abs(x - p.x) * scale < r + 18 && Math.abs(z - p.z) * scale < 32)
        )
          continue;
        labels.push([a, b, r, 16]);
        ctx.lineWidth = 3.25;
        ctx.strokeStyle = '#15373c';
        ctx.strokeText(text, a, b);
        ctx.fillStyle = '#cee1d9';
        ctx.fillText(text, a, b);
      }
    }
  }, [data, point, w, h, scale, places]);
  const loc = (p: { x: number; z: number }) => ({ left: sx(p.x), top: sz(p.z) });
  const near: Place[] = [];
  const pins = places
    .filter((p) => (!storesOnly || p.project) && !p.id.startsWith('vega-calle-'))
    .sort((a, b) => Number(!!b.project) - Number(!!a.project));
  for (const p of pins) {
    if (p.id === point.id || p.id.startsWith('vega-calle-')) continue;
    if (sx(p.x) < 18 || sx(p.x) > w - 18 || sz(p.z) < 25 || sz(p.z) > h - 18) continue;
    if (Math.abs(sx(p.x) - w / 2) < 105 && sz(p.z) > h / 2 - 88 && sz(p.z) < h / 2 + 21) continue;
    if (!near.some((q) => Math.hypot(p.x - q.x, p.z - q.z) * scale < 35)) near.push(p);
  }
  function pickRoad(a: number, b: number) {
    const x = point.x + (a - w / 2) / scale,
      z = point.z + (b - h / 2) / scale;
    let best = Infinity,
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
  }
  const line = span <= 400 ? 50 : span <= 1100 ? 100 : span < 3100 ? 500 : 1000;
  return (
    <div className={styles.survey}>
      <canvas
        ref={ref}
        aria-label="Toca una calle para seleccionarla. También puedes buscarla por nombre."
        onClick={(e) => pickRoad(e.nativeEvent.offsetX, e.nativeEvent.offsetY)}
      />
      <div className={styles.compass}>↑ N</div>
      {near.map((p) => (
        <button
          className={styles.pin}
          key={p.id}
          style={loc(p)}
          title={p.name}
          aria-label={p.name + ' en ' + p.zone}
          data-shop={!!p.project}
          onClick={() => pick(p)}
        >
          {p.project ? <Store size={17} /> : <Landmark size={15} />}
        </button>
      ))}
      <div className={styles.center}>
        <MapPin size={35} fill="currentColor" />
        <b>{point.name}</b>
      </div>
      {frame.people
        .filter((p) => p.online)
        .map((p) => (
          <i key={p.id} className={styles.friend} style={loc(p.pose)}>
            {p.seat + 1}
          </i>
        ))}
      <i
        className={styles.me}
        style={{ ...loc(player), transform: 'translate(-50%, -50%) rotate(' + -player.yaw + 'rad)' }}
      />
      <div className={styles.zooms}>
        <button aria-label="Acercar plano" onClick={() => zoom(Math.max(144, span * 0.52))}>
          <Plus />
        </button>
        <button aria-label="Alejar plano" onClick={() => zoom(Math.min(18000, span * 1.92))}>
          <Minus />
        </button>
      </div>
      <div className={styles.measure} style={{ width: line * scale }}>
        {scaleLabel(line)}
      </div>
    </div>
  );
}
function Directory({ data, frame, go, home, choose, town }: Props & { data: Valley }) {
  const places = useMemo(() => addresses(data), [data]);
  const [selected, select] = useState<Place | undefined>(() =>
    frame.pose.x > 222 && frame.place.zone === towns[town] ? frame.place : undefined,
  );
  const [term, setTerm] = useState({ town, value: '' });
  const query = term.town === town ? term.value : '';
  const search = (value: string) => setTerm({ town, value });
  const [local, filter] = useState(false);
  const [credit, credits] = useState(false);
  const needle = normalized(query);
  const point =
    selected?.zone === towns[town] && (!local || selected.project)
      ? selected
      : ((local ? places.find((p) => p.zone === towns[town] && p.project) : undefined) ?? places[town]);
  const street = panorama(point);
  const list = useMemo(
    () =>
      places
        .filter(
          (p) =>
            p.zone === towns[town] &&
            (!local || p.project) &&
            (!needle || normalized([p.name, p.hint].join(' ')).includes(needle)),
        )
        .sort((a, b) => {
          const rank = (p: Place) =>
            p.id.includes('plaza-')
              ? 0
              : p.project
                ? 1
                : p.id.includes('local-') || p.id.includes('parque-')
                  ? 2
                  : p.name.startsWith('Plaza ')
                    ? 3
                    : 4;
          return rank(a) - rank(b) || a.name.localeCompare(b.name, 'es');
        }),
    [needle, places, town, local],
  );
  function pick(p: Place) {
    select(p);
    if (!p.project) filter(false);
    if (p.zone !== towns[town]) {
      search('');
      choose(towns.indexOf(p.zone));
    } else if (needle && !normalized([p.name, p.hint].join(' ')).includes(needle)) search('');
  }
  const closest = () => {
    if (frame.pose.x > 222) {
      const me = frame.place;
      const t = towns.indexOf(me.zone);
      const own = t < 0 || t === 2 ? town : t;
      pick({ ...me, zone: towns[own], x: frame.pose.x, z: frame.pose.z, yaw: frame.pose.yaw });
    } else choose(-1);
  };
  return (
    <div className={css.atlasBody}>
      <div className={styles.chart}>
        <Survey data={data} places={places} point={point} frame={frame} pick={pick} storesOnly={local} />
        <div className={styles.bar}>
          <button onClick={closest} aria-label="Mi zona" title="Mi zona">
            <LocateFixed size={17} />
          </button>
          <button
            className={styles.shopToggle}
            aria-pressed={local}
            onClick={() => {
              search('');
              filter(!local);
              if (!local && !point.project) {
                const first =
                  list.find((p) => p.project) ?? places.find((p) => p.project && p.zone === towns[town]);
                if (first) select(first);
              }
            }}
          >
            <Store size={15} />
            Tiendas Latech
          </button>
          <button onClick={() => credits(!credit)} aria-expanded={credit}>
            Fuentes y escala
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
              ETRS89. Anchuras, alturas, materiales, fachadas e interiores de manzana interpretados. Terreno
              plano. Conexión con el distrito ficticia. El parque de la Plaza de la Constitución de Montijo
              representa el proyecto de 2026. La obra terminada y la actividad de cada local no se han
              podido verificar.
            </p>
            <p>
              Once locales revisados en diciembre de 2026. Para diez fachadas se consultaron fotos de los
              negocios o vistas de calle de Google Street View. La imagen de Ágora en Puebla es de 2022. La
              fachada de JDC es una interpretación. Los interiores de los ayuntamientos, las glorietas y la
              parcela del nuevo Mercadona son aproximados.
            </p>
            <p>
              Recreación sin validez oficial. Dirección General del Catastro (Ministerio de Hacienda),
              autora y titular de la información original. Edificios de agosto de 2026.
            </p>
            <p>
              Obra derivada de IGR-RT 2026 CC-BY 4.0 scne.es y de BDLJE CC-BY 4.0 ign.es. Referencias
              visuales de las plazas y ortofotos del PNOA, Instituto Geográfico Nacional. Materiales de
              suelo y fachada de Poly Haven (CC0).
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
      <aside className={styles.index}>
        <div className={styles.head}>
          <small>
            {towns[town]} · {scaleLabel(distance(point, frame))}
          </small>
          <h3>{point.name}</h3>
          <p>{point.hint}</p>
          {street && (
            <a
              href={street}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.panorama}
              title="La fecha de la panorámica puede ser anterior a la apertura del negocio"
            >
              <MapPin size={14} />
              Ver calle en Google Street View ↗
            </a>
          )}
          <div>
            <button className={css.gold} onClick={() => go(point)}>
              Ir aquí <ArrowRight />
            </button>
            <button onClick={() => go(home)}>
              <ArrowLeft size={15} /> Volver al distrito
            </button>
          </div>
        </div>
        <label className={css.addressSearch}>
          <Search size={16} />
          <input
            aria-label="Buscar en el callejero"
            type="search"
            value={query}
            placeholder={local ? 'Buscar tienda o dirección' : 'Calle, plaza o local'}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && list[0]) {
                pick(list[0]);
                e.currentTarget.blur();
              }
            }}
          />
        </label>
        <div className={styles.results} key={town + '-' + needle}>
          {!list.length && (
            <p>
              No hay resultados en {towns[town]}.{' '}
              {local && <button onClick={() => filter(false)}>Ver todas las ubicaciones</button>}
            </p>
          )}
          {list.map((p) => (
            <button
              key={p.id}
              data-brand={!!p.project}
              aria-pressed={p.id === point.id}
              onClick={() => pick(p)}
            >
              {p.project ? (
                <span
                  aria-hidden
                  className={styles.logo}
                  style={{
                    backgroundColor: finishes[p.project]?.back,
                    backgroundImage: 'url(/district/brands/' + p.project + '.webp)',
                  }}
                />
              ) : p.id.startsWith('vega-calle') ? (
                <MapPin size={15} />
              ) : (
                <Landmark size={16} />
              )}
              <span>{p.name}</span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
export function Guide(props: Props) {
  const [data, setData] = useState<Valley>();
  const [failed, fail] = useState(false);
  const [count, retry] = useState(0);
  useEffect(() => {
    let active = true;
    getValley()
      .then((v) => {
        if (active) setData(v);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [count]);
  return (
    <section className={css.atlas} aria-label="Mapa de las Vegas Bajas">
      <header>
        <h2 className={styles.title}>Vegas Bajas</h2>
        <Switch town={props.town} choose={props.choose} />
        <button className={css.close} onClick={props.back} aria-label="Cerrar mapa">
          <X />
        </button>
      </header>
      {data ? (
        <Directory data={data} {...props} />
      ) : failed ? (
        <button
          onClick={() => {
            fail(false);
            retry(count + 1);
          }}
        >
          Reintentar la carga del mapa
        </button>
      ) : (
        <p role="status">Cargando el callejero…</p>
      )}
    </section>
  );
}
