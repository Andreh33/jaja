import type { Place } from '../city';

export const plots = [
  ['Puebla de la Calzada', 'Calle el Sauce', 3115.36, 889.83, 1.66786],
  ['Montijo', 'Calle Zurbarán', 3716.8, -366.91, 1.86788],
  ['Barbaño', 'Travesía Vasco Núñez', 5996.72, 3091.2, 0.08502],
  ['Puebla de la Calzada', 'El Brocense', 2849.56, 478.06, 0.27453],
  ['Montijo', 'Calle Diego Caballero', 3799.01, -351.82, -2.9007],
] as const;
export function world(i: number, x: number, z: number) {
  const [, , a, b, yaw] = plots[i],
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { x: a + c * (x - 9) + s * (z - 7), z: b - s * (x - 9) + c * (z - 7), yaw };
}
export function local(i: number, p: { x: number; z: number }) {
  const [, , a, b, yaw] = plots[i],
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { x: 9 + (p.x - a) * c - (p.z - b) * s, z: 7 + (p.x - a) * s + (p.z - b) * c };
}
export function address(i: number): Place {
  return {
    id: 'vega-villa-' + i,
    name: 'Casa ' + (i + 1) + ' · ' + plots[i][1],
    zone: plots[i][0],
    ...world(i, 5.5, 17),
    hint: 'Vivienda con patio y garaje doble',
  };
}
export const swatches = [
  '#f1e7d4',
  '#c69b6b',
  '#814f37',
  '#42403f',
  '#152f38',
  '#a2523e',
  '#6b826c',
  '#bebdb2',
  '#516789',
  '#d7af58',
  '#954666',
  '#ede4d9',
  '#865a43',
  '#b96b4a',
  '#c4c0af',
  '#235958',
  '#ececec',
  '#adbaa1',
];
export const finishes = [
  'Marfil',
  'Miel',
  'Nogal',
  'Grafito',
  'Petróleo',
  'Arcilla',
  'Salvia',
  'Piedra',
  'Índigo',
  'Ocre',
  'Ciruela',
  'Cal blanca',
  'Roble',
  'Ladrillo',
  'Travertino',
  'Azulejo',
  'Mármol',
  'Oliva',
];
export type Article = {
  name: string;
  group: string;
  price: number;
  w: number;
  d: number;
  height: number;
  paint: number;
  layer: number;
};
const item = (
  name: string,
  group: string,
  price: number,
  w: number,
  d: number,
  height: number,
  paint: number,
  layer = 0,
): Article => ({ name, group, price, w, d, height, paint, layer });
export const catalog = {
  sofa: item('Sofá de lino', 'Salón', 680, 2.4, 0.96, 0.89, 6),
  armchair: item('Butaca', 'Salón', 260, 0.94, 0.87, 0.94, 5),
  low: item('Mesa de centro', 'Salón', 125, 1.16, 0.63, 0.4, 2),
  tv: item('Televisor y consola', 'Salón', 820, 1.9, 0.45, 1.63, 3),
  book: item('Librería', 'Salón', 240, 1.3, 0.36, 2.16, 2),
  rug: item('Alfombra', 'Salón', 90, 2.6, 1.9, 0.01, 9, 1),
  desk: item('Escritorio con PC', 'Salón', 850, 1.56, 0.74, 1.34, 4),
  bed: item('Cama doble', 'Dormitorio', 720, 1.82, 2.24, 1.14, 8),
  single: item('Cama individual', 'Dormitorio', 340, 1.04, 2.16, 1.05, 6),
  side: item('Mesilla', 'Dormitorio', 80, 0.55, 0.44, 0.55, 2),
  cabinet: item('Armario', 'Dormitorio', 390, 1.55, 0.62, 2.35, 1),
  drawers: item('Cómoda', 'Dormitorio', 170, 1.24, 0.5, 0.88, 0),
  kitchen: item('Encimera y fregadero', 'Cocina', 540, 1.7, 0.7, 1.15, 6),
  range: item('Horno y placa', 'Cocina', 380, 0.72, 0.72, 0.94, 3),
  fridge: item('Frigorífico', 'Cocina', 510, 0.88, 0.77, 2.04, 7),
  table: item('Mesa de comedor', 'Cocina', 225, 1.65, 0.88, 0.77, 1),
  chair: item('Silla', 'Cocina', 45, 0.46, 0.54, 0.91, 5),
  stool: item('Taburete', 'Cocina', 38, 0.42, 0.42, 0.68, 2),
  bath: item('Bañera', 'Baño', 530, 1.78, 0.84, 0.59, 0),
  wc: item('Inodoro', 'Baño', 150, 0.48, 0.75, 0.81, 16),
  sink: item('Lavabo', 'Baño', 175, 0.82, 0.52, 1.06, 2),
  shower: item('Ducha de cristal', 'Baño', 465, 0.94, 0.94, 2.21, 15),
  washer: item('Lavadora', 'Baño', 340, 0.65, 0.68, 0.86, 0),
  lounger: item('Tumbona', 'Patio', 145, 0.8, 2, 0.81, 6),
  lounge: item('Sofá de exterior', 'Patio', 490, 2.1, 0.94, 0.83, 0),
  bbq: item('Barbacoa', 'Patio', 285, 1.2, 0.62, 1.14, 3),
  canopy: item('Pérgola de lamas', 'Patio', 850, 3.8, 3.24, 2.74, 2, 2),
  pool: item('Jacuzzi', 'Patio', 1750, 2.38, 2.15, 0.85, 15),
  palm: item('Palmera', 'Patio', 95, 0.72, 0.72, 2.08, 5),
  plants: item('Jardinera', 'Patio', 75, 1.24, 0.45, 0.83, 1),
  bench: item('Banco de trabajo', 'Garaje', 270, 1.65, 0.73, 1.42, 5),
  tool: item('Carro de herramientas', 'Garaje', 195, 0.85, 0.58, 0.86, 5),
  tyres: item('Juego de ruedas', 'Garaje', 225, 0.75, 0.75, 0.91, 3),
  lamp: item('Lámpara de pie', 'Luces', 115, 0.43, 0.43, 1.71, 9),
  pendant: item('Lámpara colgante', 'Luces', 95, 0.58, 0.58, 2.32, 9, 2),
  spot: item('Foco de techo', 'Luces', 55, 0.24, 0.24, 2.72, 0, 2),
  garden: item('Baliza de jardín', 'Luces', 60, 0.26, 0.26, 0.75, 9),
  dog: item('Perro', 'Mascotas', 320, 0.44, 0.75, 0.62, 1, 3),
  cat: item('Gato', 'Mascotas', 190, 0.3, 0.5, 0.43, 3, 3),
  cavy: item('Cobaya', 'Mascotas', 65, 0.24, 0.32, 0.19, 5, 3),
  bowl: item('Comedero', 'Mascotas', 22, 0.38, 0.38, 0.12, 5),
  basket: item('Cama de mascota', 'Mascotas', 55, 0.91, 0.7, 0.21, 6),
};
export type Kind = keyof typeof catalog;
export const kinds = Object.keys(catalog) as Kind[];
export type Furnishing = {
  kind: Kind;
  floor?: 1;
  x: number;
  z: number;
  angle: number;
  color: number;
  off?: boolean;
  name?: string;
  gear?: number;
};
export type Wall = { kind: 'wall' | 'window' | 'door' | 'glass' | 'arch'; color: number };
export type Level = {
  walls: Record<string, Wall>;
  tiles: number[];
  ceiling: number;
};
export type Design = Level & {
  plot: number;
  upper?: Level;
  objects: Furnishing[];
  stock: Partial<Record<Kind, number>>;
};
export const rise = 3.34;
export const stair = { west: 11.5, east: 16.75, back: 4.1, front: 5.5, steps: 18 };
export const lift = (item: Furnishing) => (item.floor ? rise : 0);
export const floorCell = (x: number, z: number, up: boolean) =>
  (Math.floor(z) - (up ? 4 : 0)) * 18 + Math.floor(x);
export const opening = (x: number, z: number, v: boolean) => v && x === 10 && (z === 6 || z === 9);
export const upstairs = (kind: Kind) => !['Mascotas', 'Garaje'].includes(catalog[kind].group);
export const keyFor = (x: number, z: number, v: boolean) => [x, z, v ? 1 : 0].join('/');
export const edge = (x: number, z: number, v: boolean) => (v ? x === 0 || x === 18 : z === 4 || z === 12);
export const fixedEntry = (x: number, z: number, v: boolean) =>
  (!v && ((z === 12 && (x === 5 || x >= 10)) || (z === 4 && x === 5))) || (v && x === 10 && z === 9);
export function suite(): Level {
  const walls: Level['walls'] = {};
  for (let z = 4; z <= 12; z++)
    for (let x = 0; x <= 10; x++)
      for (const vertical of [false, true]) {
        if (vertical ? z === 12 : x === 10) continue;
        if (opening(x, z, vertical)) continue;
        const exterior = vertical ? x === 0 || x === 10 : z === 4 || z === 12;
        if (
          !exterior &&
          !(vertical ? (x === 5 && z !== 9) || (x === 8 && z < 8) : z === 8 && x < 8 && x !== 3 && x !== 6)
        )
          continue;
        const glazed =
          exterior &&
          (vertical
            ? z === 5 || z === 10
            : z === 12
              ? [1, 2, 3, 6, 7, 8].includes(x)
              : [1, 2, 6, 9].includes(x));
        const kind = glazed ? (z === 12 || x === 10 ? 'glass' : 'window') : 'wall';
        walls[keyFor(x, z, vertical)] = { kind, color: exterior ? 11 : vertical && x === 5 ? 12 : 0 };
      }
  return {
    ceiling: 11,
    walls,
    tiles: Array.from({ length: 144 }, (_, i) =>
      i % 18 >= 10 ? 14 : i < 72 && i % 18 >= 5 && i % 18 < 8 ? 16 : 12,
    ),
  };
}
export function initial(plot = 0): Design {
  const walls: Design['walls'] = {};
  for (let z = 4; z <= 12; z++)
    for (let x = 0; x <= 18; x++)
      for (const v of [true, false]) {
        if ((v ? z === 12 : x === 18) || fixedEntry(x, z, v)) continue;
        const outer = edge(x, z, v);
        if (
          !outer &&
          !(
            (v && (x === 10 || (x === 4 && z < 8) || (x === 7 && z < 8))) ||
            (!v && z === 8 && x < 10 && x !== 2 && x !== 5 && x !== 8)
          )
        )
          continue;
        const window = outer && (v ? z === 6 || z === 10 : [1, 2, 7, 8, 12, 15].includes(x));
        walls[keyFor(x, z, v)] = { kind: window ? 'window' : 'wall', color: v && x === 10 ? 12 : 11 };
      }
  return {
    plot,
    walls,
    upper: suite(),
    objects: [],
    stock: {},
    ceiling: 11,
    tiles: Array.from({ length: 216 }, (_, i) =>
      i < 72 ? 14 : i % 18 >= 10 ? 7 : i % 18 >= 4 && i % 18 < 7 && i < 144 ? 16 : 12,
    ),
  };
}
const num = (n: number, m: number) => Number.isInteger(n) && n >= 0 && n < m;
const has = (kind: string) => Object.hasOwn(catalog, kind);
export function petName(name: unknown): name is string {
  return typeof name === 'string' && name.length <= 18 && /^[\p{L}\p{M}\p{N} .'-]*$/u.test(name);
}
function validLevel(p: Level, up: boolean) {
  if (
    !p ||
    !num(p.ceiling, swatches.length) ||
    !Array.isArray(p.tiles) ||
    p.tiles.length !== (up ? 144 : 216) ||
    !p.tiles.every((t) => num(t, swatches.length))
  )
    return false;
  if (!p.walls || typeof p.walls !== 'object' || Array.isArray(p.walls) || Object.keys(p.walls).length > 314)
    return false;
  for (const [key, w] of Object.entries(p.walls)) {
    const [x, z, v] = key.split('/').map(Number);
    if (
      !w ||
      !num(x, up ? 11 : 19) ||
      !num(z, 13) ||
      z < 4 ||
      !num(v, 2) ||
      keyFor(x, z, !!v) !== key ||
      (up ? opening(x, z, !!v) : fixedEntry(x, z, !!v)) ||
      (v ? z === 12 : x === (up ? 10 : 18)) ||
      !num(w.color, swatches.length) ||
      !['wall', 'door', 'window', 'glass', 'arch'].includes(w.kind)
    )
      return false;
  }
  return true;
}
export function validPlan(p: Design): boolean {
  if (!p || !num(p.plot, 5) || !validLevel(p, false) || (p.upper !== undefined && !validLevel(p.upper, true)))
    return false;
  if (
    !p.stock ||
    typeof p.stock !== 'object' ||
    Array.isArray(p.stock) ||
    !Array.isArray(p.objects) ||
    p.objects.length > 96
  )
    return false;
  for (const [k, n] of Object.entries(p.stock)) if (!has(k) || !num(n, 97)) return false;
  const counts: Design['stock'] = {};
  for (const o of p.objects) {
    if (
      !o ||
      typeof o.kind !== 'string' ||
      !has(o.kind) ||
      (o.floor !== undefined && (o.floor !== 1 || !p.upper || !upstairs(o.kind))) ||
      !num(o.color, swatches.length) ||
      !num(o.angle, 24) ||
      !Number.isFinite(o.x) ||
      !Number.isFinite(o.z) ||
      o.x < 0 ||
      o.x > 18 ||
      o.z < 0 ||
      o.z > 12 ||
      (o.off !== undefined && typeof o.off !== 'boolean')
    )
      return false;
    if (o.gear !== undefined && (!num(o.gear, 16) || catalog[o.kind].layer !== 3)) return false;
    if (o.name !== undefined && (!petName(o.name) || catalog[o.kind].layer !== 3)) return false;
    counts[o.kind] = (counts[o.kind] ?? 0) + 1;
    if (counts[o.kind]! > (p.stock[o.kind] ?? 0) || (catalog[o.kind].layer === 3 && counts[o.kind]! > 1))
      return false;
  }
  return true;
}
export function cost(before: Design | undefined, next: Design) {
  let price = before ? 0 : 12500;
  for (const k of kinds)
    price += Math.max(0, (next.stock[k] ?? 0) - (before?.stock[k] ?? 0)) * catalog[k].price;
  return price;
}
export function placeObject(
  plan: Design,
  kind: Kind,
  x: number,
  z: number,
  angle = 0,
  color = catalog[kind].paint,
  floor?: 1,
): Furnishing {
  return { kind, x, z, angle, color, ...(floor ? { floor } : {}) };
}
export function stock(plan: Design, kind: Kind) {
  return (plan.stock[kind] ?? 0) - plan.objects.filter((o) => o.kind === kind).length;
}
type Box = { x: number; z: number; angle: number; w: number; d: number };
export const box = (o: Furnishing): Box => ({ ...o, ...catalog[o.kind] });
function overlaps(a: Box, b: Box) {
  const A = (a.angle * Math.PI) / 12,
    B = (b.angle * Math.PI) / 12;
  return [A, A + Math.PI / 2, B, B + Math.PI / 2].every(
    (t) =>
      Math.abs((b.x - a.x) * Math.cos(t) - (b.z - a.z) * Math.sin(t)) + 0.006 <
      (a.w * Math.abs(Math.cos(t - A)) +
        a.d * Math.abs(Math.sin(t - A)) +
        b.w * Math.abs(Math.cos(t - B)) +
        b.d * Math.abs(Math.sin(t - B))) /
        2,
  );
}
function conflicts(plan: Design, level: Level, up: boolean) {
  const walls: Box[] = [];
  const voidBox: Box = up
    ? { x: 13.6, z: 5.1, w: 7.18, d: 2.2, angle: 0 }
    : { x: 14.65, z: 4.79, w: 6.53, d: 1.55, angle: 0 };
  for (const [key, w] of Object.entries(level.walls)) {
    const [x, z, v] = key.split('/').map(Number);
    const wall = { x: x + (v ? 0 : 0.5), z: z + (v ? 0.5 : 0), angle: 0, w: v ? 0.11 : 1, d: v ? 1 : 0.11 };
    if (plan.upper && !up && !edge(x, z, !!v) && overlaps(wall, voidBox))
      return 'Deja libre la escalera del fondo del garaje';
    if (w.kind !== 'arch' && w.kind !== 'door') walls.push(wall);
  }
  const placed: Box[][] = [[], [], [], []];
  for (const o of plan.objects) {
    if (!!o.floor !== up) continue;
    const b = box(o),
      a = (o.angle * Math.PI) / 12,
      c = Math.abs(Math.cos(a)),
      s = Math.abs(Math.sin(a)),
      r = (c * b.w + s * b.d) / 2,
      t = (s * b.w + c * b.d) / 2;
    const name = catalog[o.kind].name,
      l = catalog[o.kind].layer;
    if (up && !upstairs(o.kind)) return name + ' necesita la planta baja';
    if (b.x < r - 0.001 || b.x > 18 - r + 0.001 || b.z < t + (up ? 4 : 0) - 0.001 || b.z > 12 - t + 0.001)
      return name + ' fuera de la parcela';
    if (
      plan.upper &&
      (overlaps(b, voidBox) ||
        overlaps(
          b,
          up
            ? { x: 10.59, z: 6.44, w: 1.18, d: 1.02, angle: 0 }
            : { x: 17.27, z: 5.81, w: 1.34, d: 1.56, angle: 0 },
        ))
    )
      return name + ' bloquea la escalera del garaje. Muévelo o guárdalo antes de continuar';
    if (
      (o.kind === 'canopy' && (up ? b.x - r < 10 : b.z + t > 4)) ||
      (['pendant', 'spot'].includes(o.kind) && (b.z - t < 4 || (up && b.x + r > 10)))
    )
      return name + ' necesita ' + (o.kind === 'canopy' ? 'patio o terraza' : 'techo');
    if (l === 3 && (b.x > 9.6 || b.z < 4.4 || b.x < 0.4 || b.z > 11.6))
      return 'Coloca la mascota dentro de la vivienda';
    if (l !== 1 && walls.some((w) => overlaps(b, w))) return name + ' atraviesa una pared';
    if (placed[l].some((p) => overlaps(p, b))) return 'Deja un poco más de sitio para ' + name.toLowerCase();
    if (!up && !l && [4, 12].some((z) => overlaps(b, { x: 5.5, z, w: 1, d: 1.55, angle: 0 })))
      return 'Deja libre la entrada';
    if (!l && (up ? [6.5, 9.5] : [9.5]).some((z) => overlaps(b, { x: 10, z, w: 1.7, d: 1, angle: 0 })))
      return up ? 'Deja libre el paso a la terraza' : 'Deja libre el paso al garaje';
    placed[l].push(b);
  }
  return '';
}
export function problems(plan: Design) {
  if (!plan.upper && plan.objects.some((o) => o.floor)) return 'Añade primero la planta alta';
  const issue = conflicts(plan, plan, false) || (plan.upper && conflicts(plan, plan.upper, true));
  if (issue) return issue;
  // Keep the published room design below the existing 31 kB payload limit,
  // even when a plan is entirely tiled, divided and furnished.
  if (plan.upper && JSON.stringify(plan).length > 30700)
    return 'El plano es demasiado grande para compartirlo. Retira algún tabique';
  return '';
}
export function addToPlan(plan: Design, o: Furnishing) {
  if (plan.objects.length >= 96) return 'Ya hay 96 objetos';
  if (catalog[o.kind].layer === 3 && plan.objects.some((p) => p.kind === o.kind))
    return 'Ya tienes esta mascota';
  if (stock(plan, o.kind) <= 0) plan.stock[o.kind] = (plan.stock[o.kind] ?? 0) + 1;
  plan.objects.push(o);
  return problems(plan);
}
