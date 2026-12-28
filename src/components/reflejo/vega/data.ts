import {depot} from '../vehicles/depot-site';
import {practicePlace,practiceSurface,strip} from '../vehicles/practice';
import { rincones } from '../pueblo/sitios';
import {feriaPlace} from '../fiesta/site';
import { huntPlaces } from '../hunt/reserves';
import { sueloPuebla } from './puebla-suelo';
import {salaWorld,salaYaw} from './bazar-entrada';
import { sueloMontijo } from './montijo-suelo';
import { sueloBarbano } from './barbano-suelo';
import { barbanoPlaces, plazaBarbano } from './barbano';
import { railPlaces } from './rail-stops';
import { cafePlaces } from './hosteleria';
import { supplement } from './supplement';
import { alignStreets } from './replanteo';
import { loadTerrain } from './altimetry';
import { loadRivers } from './cauces';
import site from './mercado.json';
import { marketFloor } from './mercadona-suelo';
import type { Place } from '../city';
import { oficinas, mercados } from './oficinas';
import { edition } from './edition';
export type Shell = [
  number,
  number,
  0 | 1,
  number,
  number,
  number[],
  number[],
  number[],
  [number, number][],
];
export type Lane = [number, number, number, number, number, number, number, number, number];
export type Block = [Shell[], Lane[]];
export type Plaza = {
  at: [number, number];
  arrival: [number, number, number];
  solids: [number, number, number, number][];
  walls: [number, number, number, number, number, number][];
};
export type Branch = {
  project: string;
  address: string;
  approx: boolean;
  offset: number;
  span: number;
  x: number;
  z: number;
};
export type Valley = {
  squares: [string, 0 | 1][];
  tiles: Record<number, Block>;
  plazas: Plaza[];
  names: string[];
  places: [string, 0 | 1, number, number, number, string, Branch?][];
  streets: [0 | 1, number, number, number, number, number][];
  network: [number, number, number, number[]][];
};
export const towns = ['Montijo', 'Puebla de la Calzada', 'Distrito Latech'];
let ready: Valley | undefined;
export const valleyReady = () => ready;
let pending: Promise<Valley> | undefined;
const originals = new WeakMap<Shell, number>();
export const addressHeight = (row: Shell) => originals.get(row) ?? row[0];
export function survey(data: Valley, source: { edition: string; dm: number[] }) {
  if (source.edition !== edition || !Array.isArray(source.dm)) return;
  for (const [rows] of Object.values(data.tiles))
    for (const row of rows) {
      const dm = source.dm[row[4]];
      if (!Number.isInteger(dm) || dm < 25 || dm > 720 || originals.has(row)) continue;
      originals.set(row, row[0]);
      row[0] = dm * 10;
    }
}
export function outerLanes(data: Valley, lines: number[][]) {
  for (const line of lines) {
    if (line.length < 4 || line.length % 2) continue;
    data.network.push([0, -1, 3, line]);
    for (let i = 2; i < line.length; i += 2) {
      const x = line[i - 2] * 10,
        z = line[i - 1] * 10,
        dx = line[i] * 10 - x,
        dz = line[i + 1] * 10 - z;
      const n = Math.ceil(Math.hypot(dx, dz) / 5900);
      for (let j = 0; j < n; j++) {
        const a = x + Math.round((dx * j) / n),
          b = z + Math.round((dz * j) / n),
          u = x + Math.round((dx * (j + 1)) / n),
          v = z + Math.round((dz * (j + 1)) / n);
        const tile = sector(field((a + u) / 200), field((b + v) / 200));
        (data.tiles[tile] ??= [[], []])[1].push([a, b, u, v, 441, 3, -1, 0, 1]);
      }
    }
  }
}
// A network handover can cut off a successful response mid-JSON. Retry the
// download once, bypassing a truncated cache entry. Both callers share the
// same pending promise. Never run the scene mutations twice.
async function downloadValley(): Promise<Valley> {
  const url = '/district/reflejo/vega/valle.json?v=' + edition;
  for (let attempt = 0; ; attempt++) {
    let response: Response | undefined;
    try {
      response = await fetch(url, {
        signal: AbortSignal.timeout?.(25000),
        ...(attempt ? {cache: 'reload' as const} : {}),
      });
      if (!response.ok) throw Error('Mapa no disponible');
      const data: Valley = await response.json();
      if (data.plazas?.length !== 3 || !data.tiles || !data.streets?.length) throw Error('Mapa incompleto');
      return data;
    } catch (error) {
      const status = response?.status ?? 0;
      if (attempt || (status >= 400 && status < 500 && status !== 408 && status !== 429) ||
          (typeof navigator !== 'undefined' && navigator.onLine === false)) throw error;
      await new Promise(resolve => setTimeout(resolve, 750));
    }
  }
}

export function getValley() {
  if (pending) return pending;
  const extra = async (name: string) => {
    const r = await fetch('/district/reflejo/vega/' + name + '-v1.json?v=' + edition, {
      signal: AbortSignal.timeout?.(8000),
    });
    if (!r.ok) throw Error('Datos auxiliares no disponibles');
    return r.json();
  };
  if (typeof window !== 'undefined') {
    void loadTerrain().catch(() => {});
    void loadRivers().catch(() => {});
  }
  // Survey and road data have no dependency on the 4 MB geometry file.
  const auxiliary = typeof window !== 'undefined'
    ? Promise.allSettled([extra('alturas'), extra('vias')]) : undefined;
  return (pending = downloadValley()
    .then(async (data) => {
      if (auxiliary) {
        const [heights, roads] = await auxiliary;
        if (heights.status === 'fulfilled') survey(data, heights.value);
        if (roads.status === 'fulfilled') outerLanes(data, roads.value);
      }
      supplement(data);
      alignStreets(data);
      ready = data;
      return data;
    })
    .catch((error) => {
      pending = undefined;
      throw error;
    }));
}
export const townKeys = ['montijo', 'puebla'];
export const localKey = (place: Place) => place.id.slice('vega-local-'.length);
export function shopLink(place: Place) {
  const t = towns.indexOf(place.zone);
  return place.project && place.id.startsWith('vega-local-') && townKeys[t]
    ? '/distrito/reflejo?pueblo=' + townKeys[t] + '&local=' + localKey(place)
    : undefined;
}
export const market: Place = {
  id: 'vega-local-mercadona',
  zone: towns[0],
  name: 'Mercadona',
  hint: 'Carretera de la Puebla, 1 · Aparcamiento',
  x: site.arrival[0] - 703200,
  z: 4308633 - site.arrival[1],
  yaw: site.arrival[2],
};
export const marketPlot: Plaza = {
  at: [site.center[0] - 703200, 4308633 - site.center[1]],
  arrival: [market.x, market.z, market.yaw],
  walls: site.walls.map(([e, n, w, d, h, yaw]) => [e - 703200, 4308633 - n, w, d, h, yaw]),
  solids: site.solids.map(([e, n, r, h]) => [e - 703200, 4308633 - n, r, h]),
};
export const onMarket = (x: number, z: number) =>
  Math.abs(x - marketPlot.at[0]) < 64 && Math.abs(z - marketPlot.at[1]) < 46;
export function plazaPaving(data: Valley) {
  const [mx, mz] = data.plazas[0].at,
    [px, pz] = data.plazas[1].at,
    [bx, bz] = plazaBarbano.at,
    [ax, az] = marketPlot.at;
  return (x: number, z: number) => {
    if (Math.abs(x-strip.x)<5 && Math.abs(z-strip.z)<86) return practiceSurface(x,z);
    if (x > px - 60 && x < px + 86 && Math.abs(z - pz) < 65) return sueloPuebla(x - px, z - pz);
    if (Math.abs(x - mx) < 70 && Math.abs(z - mz) < 70) return sueloMontijo(x - mx, z - mz);
    if (Math.abs(x - bx) < 42 && Math.abs(z - bz) < 36) return sueloBarbano(x - bx, z - bz);
    if (Math.abs(x - ax) < 77 && Math.abs(z - az) < 49) return marketFloor(x - ax, z - az);
    return 0;
  };
}

export const riverStops={
  canoe:{ id: 'vega-local-canoa-guadiana', zone: towns[1], name: 'Canoas del Guadiana', x: 3808.26, z: 4507.92, yaw: -2.6642, hint: 'Orilla del Guadiana · Remo y natación' },
  fishing:{ id: 'vega-local-pesca-guadiana', zone: towns[1], name: 'Pesca en el Guadiana', x: 3803.64, z: 4508.58, yaw: -2.6642, hint: 'Orilla del río · Caña y sedal' },
} satisfies Record<string, Place>;

export function addresses(data: Valley) {
  const result: Place[] = data.plazas.slice(0, 2).map(({ arrival: [x, z, yaw] }, i) => ({
    id: 'vega-plaza-' + i,
    zone: towns[i],
    name: 'Plaza de España',
    x,
    z,
    yaw,
    hint: i ? 'Ayuntamiento, fuente y Casa de la Cultura' : 'Ayuntamiento y quiosco de la plaza',
  }));
  for (const [name, t, x, z, yaw, hint, branch] of data.places)
    result.push({
      project: branch?.project,
      id:
        'vega-local-' +
        (branch ? branch.project + '-' + branch.address.split(', ').at(-1)?.toLowerCase() : result.length),
      zone: towns[t],
      name,
      x,
      // Leave standing room between the arrival point and the new south retaining wall.
      z: name === 'Hogar Adela Cupido' ? z + 0.6 : z,
      yaw,
      hint: branch
        ? branch.address + (branch.approx ? ' · Portal aproximado' : '')
        : name.startsWith('Ayuntamiento de ')
          ? 'Plaza de España · Salón de plenos visitable'
          : name === 'San Pedro Apóstol'
            ? 'Campo de la Iglesia'
            : hint === 'bar'
              ? 'Hostelería'
              : hint === 'shop'
                ? 'Comercio y servicios'
                : hint === 'church'
                  ? 'Iglesia parroquial'
                  : hint === 'civic'
                    ? 'Plaza de España'
                    : 'Patrimonio y cultura',
    });
  result.push(...railPlaces(), ...barbanoPlaces, ...cafePlaces, market, {
    id: 'vega-local-puente-cabrillas',
    zone: towns[1],
    name: 'Puente del arroyo de las Cabrillas',
    x: 3065.75,
    z: 388.16,
    yaw: -0.355,
    hint: 'Calle Francisco Pizarro · Camino de Montijo',
  });
  for (const [t, i, x, z, yaw, length] of data.streets) {
    const name = data.names[i];
    if (name === 'Plaza de España' || name === 'España') continue;
    const park = data.squares.some(([s, k]) => k === t && s === name);
    result.push({
      id: (park ? 'vega-parque-' : 'vega-calle-') + t + '-' + i,
      name,
      x,
      z,
      yaw,
      zone: towns[t],
      hint: park ? 'Plaza y jardines' : length + ' m de trazado cartografiado',
    });
  }
  result.push(
    ...rincones, feriaPlace, practicePlace, depot, ...Object.values(oficinas), ...mercados,
    ...huntPlaces,
    riverStops.canoe,
    { id: 'vega-local-discoteca-montijo', zone: towns[0], name: 'Discoteca de Montijo', ...salaWorld(0,3.8), yaw:salaYaw, hint: 'Concepción Arenal · Pista y barra' },
    riverStops.fishing,
    { id: 'vega-local-pesca-canchales', zone: towns[0], name: 'Embalse de los Canchales', x: 11174.47, z: -7315.89, yaw: -.6998, hint: 'Pesca desde la orilla del embalse' },
    { id: 'vega-local-patos-montijo', zone: towns[0], name: 'Parque de los Patos', x: 3589.9, z: -1214.7, yaw: -.025, hint: 'Estanque del parque municipal de Montijo' },
    { id: 'vega-local-patos-puebla', zone: towns[1], name: 'Parque de los Patos', x: 2929.4, z: 1305.4, yaw: .03, hint: 'Estanque del parque municipal de Puebla' },
    { id: 'vega-local-canastas', zone: towns[1], name: 'Pistas de Madroño', x: 3256.58, z: 609.07, yaw: 1.346, hint: 'Baloncesto · Series de cinco tiros' },
    { id: 'vega-local-terraza-montijo', zone: towns[0], name: 'Terraza de la plaza', x: 3437.42, z: -682.82, yaw: 3.706, hint: 'Montijo · Siéntate a tomar algo' },
    { id: 'vega-local-terraza-puebla', zone: towns[1], name: 'Terraza de la plaza', x: 2750.62, z: 862.44, yaw: 1.722, hint: 'Puebla · Siéntate a tomar algo' },
  );
  const level = plazaPaving(data);
  return result.map((p) => {
    const y = level(p.x, p.z);
    return y > 0 && p.y == null ? { ...p, y } : p;
  });
}
export const cellSize = 80;
export const sector = (i: number, j: number) => i * 1000 + j + 500;
export const field = (n: number) => Math.floor(n / cellSize);
export const edge = (row: Shell, j: number, k: number) => {
  const a = row[6],
    x = a[j * 2] * 0.01,
    z = a[j * 2 + 1] * 0.01,
    dx = a[k * 2] * 0.01 - x,
    dz = a[k * 2 + 1] * 0.01 - z;
  return {
    x: x + dx * 0.5,
    z: z + dz * 0.5,
    yaw: Math.atan2(dz, -dx),
    w: Math.hypot(dx, dz),
    h: row[0] * 0.01,
  };
};
export function segments(row: Shell, fn: (j: number, k: number) => void) {
  let first = 0;
  for (const n of row[5]) {
    for (let j = first; j < n; j++) fn(j, j + 1 === n ? first : j + 1);
    first = n;
  }
}
export function inside(row: Shell, x: number, z: number) {
  let hit = false;
  const p = row[6];
  x *= 100;
  z *= 100;
  segments(row, (a, b) => {
    const ax = p[a * 2],
      az = p[a * 2 + 1],
      bx = p[b * 2],
      bz = p[b * 2 + 1];
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az)) hit = !hit;
  });
  return hit;
}
