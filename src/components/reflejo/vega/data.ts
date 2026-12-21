import site from './mercado.json';
import type { Place } from '../city';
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
export function getValley() {
  return (pending ??= fetch('/district/reflejo/vega/valle.json?v=' + edition, {
    signal: AbortSignal.timeout?.(25000),
  })
    .then(async (response) => {
      if (!response.ok) throw Error('Mapa no disponible');
      const data: Valley = await response.json();
      if (data.plazas?.length !== 3 || !data.tiles || !data.streets?.length) throw Error('Mapa incompleto');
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
      z,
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
  result.push(market);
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
  return result;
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
