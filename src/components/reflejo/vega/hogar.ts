import { inside, edge, segments, type Valley } from './data';
import type { Plan, Failure, Bay } from './fracture';
import { Batch } from './geometry';
import type { Part } from '../city';
import { furnish } from './hogar-mobiliario';
import { curtains } from './hogar-ventanas';

import {
  storeys,
  overlap,
  touches,
  local,
  world,
  type Storeys,
  type Point,
  type Rect,
} from './hogar-planta';
import { roomsAt, aboveGap, floorRubble, floorY, clearHeight, bathroomOpening, openShopFloor } from './hogar-pisos';
import { entry, thresholdOffset } from './access';
import { bazarOpening } from './bazar-entrada';
const { abs, cos, sin, min, max, PI } = Math;
// Width, depth, minimum height for placement, surface. All dimensions in metres.
// Smaller cabinets can fit the narrow service annexes behind the main volume.
const sizes = {
  sofa: [2.26, 0.95, 0.88, 'cloth'],
  bed: [1.64, 2.12, 0.59, 'cloth'],
  single: [2.01, 0.96, 0.58, 'cloth'],
  loveseat: [1.58, 0.9, 0.88, 'cloth'],
  bath: [1.86, 2.08, 2.13, 'tile'],
  wash: [1.64, 0.87, 2.02, 'tile'],
  kitchen: [2.6, 0.69, 0.94, 'wood'],
  dresser: [1.34, 0.48, 0.85, 'wood'],
  media: [1.92, 0.48, 0.57, 'wood'],
  wardrobe: [1.8, 0.63, 2.1, 'wood'],
  books: [1.19, 0.36, 1.91, 'wood'],
  table: [1.62, 0.77, 0.77, 'wood'],
  desk: [1.46, 0.74, 0.79, 'wood'],
  rack: [2.35, 0.91, 2.1, 'steel'],
  workshop: [1.82, 0.76, 0.93, 'steel'],
  stock: [1.25, 0.92, 1.09, 'wood'],
  goods: [1.65, 0.56, 1.78, 'steel'],
  crate: [0.64, 0.48, 0.55, 'wood'],
  stool: [0.43, 0.39, 0.46, 'wood'],
} as const;
type Style = keyof typeof sizes;
export type Fixture = Rect & {
  style: Style;
  ry: number;
  h: number;
  support: number;
  anchors: number[];
  seed: number;
};
type Interior = { rooms: Storeys; furnishings: Fixture[][] };
const cache = new WeakMap<Plan, Interior>();
const living: Style[] = ['sofa', 'media', 'kitchen', 'table', 'books', 'dresser', 'wardrobe', 'bed'];
const downstairs: Style[] = ['sofa', 'media', 'kitchen', 'table', 'books', 'dresser', 'desk', 'wardrobe'];
const sleeping: Style[] = ['bed', 'wardrobe', 'desk', 'books', 'dresser', 'sofa'];
const industrial: Style[] = ['rack', 'workshop', 'stock', 'rack', 'stock'];
const office: Style[] = ['desk', 'books', 'wardrobe', 'table'];
const retail: Style[] = ['goods', 'table', 'goods', 'stock'];
const utility: Style[] = ['dresser', 'books', 'stool'];

function programme(plan: Plan, data: Valley) {
  const { row, area } = plan;
  // Do not duplicate the interactive stock and entrances of the eleven shops.
  if (
    row[1] >= 4 ||
    row[8].some(([, place]) => data.places[place]?.[6] || data.places[place]?.[0].startsWith('Ermita de '))
  )
    return;
  if (row[1] === 1) return industrial;
  if (row[1] === 2) return office;
  if (row[1] === 3) return retail;
  if (area < 11) return utility;
  return row[4] % 4 === 1 || (area < 39 && !row[8].length) ? sleeping : living;
}

function backedBy(f: Rect, bay: Bay) {
  return overlap(f, { x: bay.x, z: bay.z, w: bay.w, d: bay.d, c: cos(bay.ry), s: sin(bay.ry) }, 0.24);
}

// Reject overhangs at staircase cutouts and the edges of non-rectangular lots.
function supportedBathroom(slot: Rect, rooms: Storeys) {
  // Probe both sides of each 9 cm partition across the stepped edge
  // of the slab. The compact open washstand only has a rear panel.
  const dw = slot.w * 0.5 - 0.018,
    dd = slot.d * 0.5 - 0.018;
  const us =
    slot.d > 1 ? [-dw, -dw + 0.052, -slot.w * 0.45, 0, slot.w * 0.45, dw - 0.052, dw] : [-dw, 0, dw];
  for (const u of us)
    for (const v of [-dd, 0.045 - slot.d * 0.5, 0, 0.045, slot.d * 0.5 - 0.045, dd]) {
      const p = world(slot, u, v);
      if (
        !rooms.panels.some((tile) => {
          const q = local(tile, p.x, p.z);
          return abs(q.x) <= tile.w * 0.5 + 0.001 && abs(q.z) <= tile.d * 0.5 + 0.001;
        })
      )
        return false;
    }
  return true;
}

function arrange(plan: Plan, data: Valley, rooms: Storeys, level: number) {
  const { row, base, area } = plan;
  const styles =
    rooms.levels > 1 && row[1] === 0 ? (level > 0 ? sleeping : downstairs) : programme(plan, data);
  const items: Fixture[] = [];
  if (!styles || area < 1.9 || openShopFloor(plan, level)) return items;
  const streets = new Set(row[8].map(([i]) => i));
  const streetDoor = entry(row);
  const outline: { a: Point; b: Point }[] = [];
  const faces: { side: number; x: number; z: number; w: number; yaw: number; rank: number }[] = [];
  const lanes: Rect[] = [...rooms.reserve];
  const point = (i: number) => ({ x: row[6][2 * i] * 0.01, z: row[6][2 * i + 1] * 0.01 });
  segments(row, (i, j) => {
    outline.push({ a: point(i), b: point(j) });
    if (i >= row[5][0]) return;
    const f = edge(row, i, j);
    if (f.w < 0.99) return;
    faces.push({ side: i, ...f, rank: f.w * (streets.has(i) ? 0.47 : 1) });
    if (streetDoor?.face === i && level === 0 && f.w > 2.65) {
      const c = cos(f.yaw),
        s = sin(f.yaw);
      // Leave a clear central aisle through street-facing shells.
      lanes.push({ x: f.x - s * 2.2, z: f.z - c * 2.2, w: min(1.34, 0.32 * f.w), d: 4.4, c, s });
    }
  });
  faces.sort((a, b) => b.rank - a.rank);
  const count = min(10, max(1, Math.ceil(area / (row[1] === 1 ? 14 : 13))));
  const tight = row[1] === 1 || row[1] === 3 ? 'crate' : 'stool';
  // Spread items around the perimeter before filling the extra long walls.
  // Never move a piece to a new wall when the original support disappears.
  const home = row[1] === 0 && area >= 54;
  const essentials: Style[] = !home
    ? []
    : rooms.levels === 1
      ? ['bed', 'bath', 'sofa']
      : level === 0
        ? ['bath', 'sofa', 'kitchen']
        : ['bed', 'bath', 'wardrobe'];
  const shifts =
    rooms.dividers.length || home ? [0.157, -0.157, 0.355, -0.355, 0, 0.248, -0.248] : [0.236, -0.236, 0];
  // Place large furnishings before using the best walls for cabinets.
  // An enclosed washroom has its own open entrance. A narrow, irregular
  // plan gets the compact sanitary fixtures against a tiled partition.
  for (let step = home ? -shifts.length : 0; step < shifts.length && items.length < count; step++) {
    const pass = step < 0 ? step + shifts.length : step;
    for (const f of faces) {
      if (items.length >= count) break;
      const ry = f.yaw + PI,
        c = cos(ry),
        s = sin(ry);
      const shift = ((row[4] + f.side) % 2 ? 1 : -1) * shifts[pass];
      const seed = (Math.imul(row[4] + 3 + level * 79, 2654435761) + f.side * 229 + pass * 97) >>> 0;
      const next = styles[items.length % styles.length];
      const missing = essentials.filter(
        (s) =>
          !items.some(
            (i) =>
              i.style === s ||
              (s === 'bath' && i.style === 'wash') ||
              (s === 'bed' && i.style === 'single') ||
              (s === 'sofa' && i.style === 'loveseat'),
          ),
      );
      if (step < 0 && !missing.length) break;
      const choices: Style[] =
        step < 0
          ? missing
          : [
              ...missing,
              ...(missing.includes('bed') ? ['single' as const] : []),
              ...(missing.includes('sofa') ? ['loveseat' as const] : []),
              ...(missing.includes('bath') ? ['wash' as const] : []),
              next,
              styles[(items.length + 1) % styles.length],
              row[1] === 1 ? 'stock' : 'books',
              tight,
            ];
      if (items.at(-1)?.style === choices[0]) [choices[0], choices[1]] = [choices[1], choices[0]];
      for (const style of choices) {
        const [w, d, minimum] = sizes[style];
        const sanitary = style === 'bath' || style === 'wash';
        const h = sanitary ? clearHeight(rooms, level) : minimum;
        if (minimum + 0.21 > rooms.rise || f.w < w + 0.54 || (step >= 2 && f.w < 6 && !missing.length))
          continue;
        const u = Math.sign(shift) * min(abs(shift * f.w), (f.w - w) * 0.5 - 0.29);
        const v = d * 0.5 + 0.32;
        const x = f.x + c * u + s * v,
          z = f.z - s * u + c * v;
        const slot = { x, z, c, s, w, d };
        if (
          lanes.some((l) => overlap(l, slot, 0.06)) ||
          items.some((r) => overlap(r, slot, 0.25)) ||
          !inside(row, x, z) ||
          outline.some(({ a, b }) => touches(slot, a, b, 0.29))
        )
          continue;
        // Room to stand in front. Keep narrow corridors passable after a breach.
        const clearance = style === tight ? 0.38 : 0.74;
        const front = {
          x: x + s * (d * 0.5 + clearance * 0.5),
          z: z + c * (d * 0.5 + clearance * 0.5),
          c,
          s,
          w: min(0.72, w),
          d: clearance,
        };
        if (
          outline.some(({ a, b }) => touches(front, a, b, 0.26)) ||
          rooms.dividers.some((r) => overlap(r, front, 0.12)) ||
          items.some((r) => overlap(r, front, 0.12))
        )
          continue;
        if (sanitary) {
          // Keep the walk-in opening clear of a neighbouring stair, including
          // its rail. A small plan may fit only the open vanity.
          if (style === 'bath') {
            const aisle = { ...slot, ...world(slot, -0.27, d * 0.5 + 0.44), w: 0.76, d: 1.17 };
            if (
              (rooms.stair && overlap(aisle, rooms.stair, 0.09)) ||
              items.some((item) => overlap(item, aisle, 0.04)) ||
              rooms.dividers.some((r) => overlap(r, aisle, 0.03)) ||
              outline.some(({ a, b }) => touches(aisle, a, b, 0.12))
            )
              continue;
          }
          if (rooms.levels > 1 && !supportedBathroom(slot, rooms)) continue;
        }
        const anchors: number[] = [];
        let support = 0,
          dist = Infinity;
        for (const bay of base) {
          if (!backedBy(slot, bay)) continue;
          const bottom = Math.min(plan.levels - 1, Math.floor((level * rooms.rise + floorY) / bay.h));
          anchors.push(bay.key + bottom * plan.n);
          const top = style === 'kitchen' ? 2.094 : style === 'media' ? 1.47 : style === 'desk' ? 1.32 : h;
          for (
            let band = bottom + 1;
            band < plan.levels && band * bay.h < top + floorY + level * rooms.rise;
            band++
          ) {
            anchors.push(bay.key + band * plan.n);
          }
          const delta = abs((bay.x - x) * c - (bay.z - z) * s);
          if (bay.face === f.side && delta < dist) {
            support = bay.key + bottom * plan.n;
            dist = delta;
          }
        }
        if (!support) continue;
        items.push({ ...slot, ry, style, h, support, anchors, seed });
        if (style === 'bath' || style === 'wash')
          lanes.push({
            ...front,
            w: 1.04,
            d: 1.26,
            x: front.x - 0.27 * c + 0.12 * s,
            z: front.z + 0.27 * s + 0.12 * c,
          });
        break;
      }
    }
  }
  return items;
}

function layout(plan: Plan, data: Valley) {
  let item = cache.get(plan);
  if (!item) {
    const rooms = storeys(plan);
    const furnishings = Array.from({ length: rooms.levels }, (_, i) => arrange(plan, data, rooms, i));
    item = { rooms, furnishings };
    cache.set(plan, item);
  }
  return item;
}
function gone(plan: Plan, rooms: Storeys, f: Fixture, state: Failure, level: number) {
  return f.anchors.some((k) => state.gone.has(k)) || aboveGap(plan, rooms, state, level, f);
}
function parts(f: Fixture, base: number): Part[] {
  const block = (
    w: number,
    h: number,
    d: number,
    y: number,
    v: number,
    surface: Part['surface'],
  ): Part => ({
    x: f.x + f.s * v,
    z: f.z + f.c * v,
    ry: f.ry,
    y: y + base,
    w,
    h,
    d,
    fixed: true,
    group: 'vega-casa',
    surface,
    color: surface === 'steel' ? '#616869' : '#966943',
  });
  if (f.style === 'bath' || f.style === 'wash') {
    const wall = (u: number, v: number, w: number, d: number, h = f.h) => {
      const p = block(w, h, d, h * 0.5, v, 'tile');
      p.x += u * f.c;
      p.z -= u * f.s;
      return p;
    };
    const parts = [wall(0, 0.045 - f.d * 0.5, f.w, 0.09), wall(0, 0.44 - f.d * 0.5, f.w - 0.14, 0.7, 0.87)];
    if (f.style === 'bath') {
      for (const sign of [-1, 1]) parts.push(wall(sign * (f.w * 0.5 - 0.045), 0, 0.09, f.d));
      parts.push(wall(0.57, f.d * 0.5 - 0.045, 0.54, 0.09));
      const height = bathroomOpening(f.h);
      const beam = wall(-0.27, f.d * 0.5 - 0.045, 1.14, 0.09, f.h - height);
      beam.y += height;
      parts.push(beam);
    }
    return parts;
  }
  const result = [block(f.w, f.h, f.d, f.h * 0.5, 0, sizes[f.style][3])];
  if (f.style === 'media') result.push(block(1.36, 0.8, 0.084, 1.07, -0.055, 'glass'));
  if (f.style === 'kitchen') result.push(block(f.w, 0.66, 0.35, 1.77, -0.17, 'wood'));
  if (f.style === 'desk') result.push(block(0.62, 0.4, 0.065, 1.12, -0.14, 'glass'));
  return result;
}

function solids(plan: Plan, state: Failure, data: Valley, fn: (p: Part, id: number) => void) {
  if (!programme(plan, data)) return;
  const { furnishings, rooms } = layout(plan, data);
  for (let level = 0; level < rooms.levels; level++) {
    roomsAt(plan, rooms, state, level, fn);
    for (const f of furnishings[level])
      if (!gone(plan, rooms, f, state, level))
        for (const p of parts(f, floorY + level * rooms.rise)) fn(p, f.support);
  }
}

export function muebles(plan: Plan, state: Failure, data: Valley): Part[] {
  const result: Part[] = [];
  solids(plan, state, data, (p) => result.push(p));
  return result;
}

// Reuse the anchoring wall IDs for stairs, furniture and floor sectors, so
// the same edit reproduces the same interior on another client or on reload.
export function golpesMuebles(
  plan: Plan,
  state: Failure,
  data: Valley,
  p: Point & { y: number },
  radius: number,
): number[] {
  const ids = new Set<number>();
  const r = max(0.06, radius * 0.81);
  solids(plan, state, data, (part, id) => {
    const x = p.x - part.x,
      z = p.z - part.z,
      c = cos(part.ry!),
      s = sin(part.ry!);
    const d =
      max(0, abs(x * c - z * s) - part.w * 0.5) ** 2 +
      max(0, abs(x * s + z * c) - part.d * 0.5) ** 2 +
      max(0, abs(p.y - part.y) - part.h * 0.5) ** 2;
    if (d <= r * r) ids.add(id);
  });
  return [...ids];
}

export function hogar(
  plan: Plan,
  state: Failure,
  mobile: boolean,
  data: Valley,
  b: Batch,
  light = false,
  rubble = b,
) {
  if (!programme(plan, data)) return;
  const { rooms, furnishings } = layout(plan, data);
  const door = entry(plan.row);
  const skin = state.gone.size || state.roof ? .244 : 0;
  const home = plan.row[1] === 0;
  floorRubble(plan, rooms, state, rubble, mobile);
  // Skirting is attached to surviving panels rather than a continuous loop,
  // leaving every opening free even on long, very narrow service annexes.
  if (!state.roof)
    for (const bay of plan.base) {
      const gap=bazarOpening(plan.row[4],bay.face);
      if(gap && bay.along+bay.w/2>gap[0] && bay.along-bay.w/2<gap[1])continue;
      if (
        bay.w < 0.38 ||
        state.gone.has(bay.key) ||
        (door?.face === bay.face && abs(bay.along - thresholdOffset(plan.row[4])) < door.half + bay.w * 0.5)
      )
        continue;
      const c = cos(bay.ry),
        s = sin(bay.ry),
        half = bay.w * 0.5;
      const x = bay.x - s * (skin + .014),
        z = bay.z - c * (skin + .014);
      const a = x - c * half,
        d = z + s * half,
        h = x + c * half,
        j = z - s * half;
      if (!inside(plan.row, a, d) || !inside(plan.row, h, j)) continue;
      b.wall(a, d, h, j, floorY, floorY + .102, plan.row[1] === 1 ? 0x4d5656 : 0x715341, 4, 0.34, .78);
    }
  for (let level = 0; level < rooms.levels; level++) {
    if (light && level > 1) break;
    roomsAt(plan, rooms, state, level, undefined, b, !mobile && !light);
    if (light && level > 0) break;
    if (!light && home) curtains(b, plan, rooms, level, furnishings[level], state, mobile);
    const y = floorY + level * rooms.rise;
    for (const f of furnishings[level]) {
      const broken = gone(plan, rooms, f, state, level);
      const fell = level > 0 && aboveGap(plan, rooms, state, level, f);

      const high = f.anchors.every((k) => !state.gone.has(k + plan.n) && !state.gone.has(k + plan.n * 2));
      if (level === 0 && f.style === 'sofa' && !broken && !light) {
        const { x, z, s, c } = f;
        const rug = { x: x + s * 1.49, z: z + c * 1.49, w: 2.41, d: 1.55, c, s };
        let fit = inside(plan.row, rug.x, rug.z) && !rooms.reserve.some((r) => overlap(r, rug, 0.02));
        for (const bay of plan.base) {
          if (!fit) break;
          if (
            overlap(rug, { x: bay.x, z: bay.z, c: cos(bay.ry), s: sin(bay.ry), w: bay.w, d: bay.d }, 0.18)
          )
            fit = false;
        }
        if (fit) {
          const l = rug.w * 0.5;
          for (const [i, tint] of [0x783c2f, 0xcdab7b, 0x444843, 0xb99264, 0x8e4f36].entries()) {
            const r = l - 0.06 * i;
            b.strip(
              rug.x - c * r,
              rug.z + s * r,
              rug.x + c * r,
              rug.z - s * r,
              floorY + 0.006 + 0.002 * i,
              rug.d - 0.12 * i,
              tint,
              10,
            );
          }
        }
      }
      furnish(broken ? rubble : b, f, mobile || light, broken, fell ? floorY : y, high && !light, home && !light, skin);
    }
  }
}
export function caidas(
  plan: Plan,
  prior: Failure | undefined,
  state: Failure,
  mobile: boolean,
  data: Valley,
) {
  const result: { batch: Batch; x: number; y: number; z: number }[] = [];
  if (!programme(plan, data)) return result;
  const before = prior ?? { gone: new Set<number>(), roof: false, tiltX: 0, tiltZ: 0 };
  const { rooms, furnishings } = layout(plan, data);
  for (let level = rooms.levels - 1; level >= 0; level--) {
    const batch = new Batch(),
      y = floorY + rooms.rise * level;
    roomsAt(plan, rooms, before, level, undefined, batch, !mobile, state);
    for (const f of furnishings[level]) {
      if (!gone(plan, rooms, f, before, level) && gone(plan, rooms, f, state, level))
        furnish(batch, f, mobile, false, y, true, plan.row[1] === 0, prior ? .244 : 0);
    }
    if (batch.ids.length) result.push({ batch, x: plan.cx, z: plan.cz, y });
  }
  return result;
}
