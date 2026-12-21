import { inside, edge, segments, type Valley } from './data';
import type { Plan, Failure, Bay } from './fracture';
import type { Batch } from './geometry';
import type { Part } from '../city';
import { furnish } from './hogar-mobiliario';

const { abs, cos, sin, min, max, PI } = Math;
const floorY = 0.022;
// Width, depth, primary collision height, surface. All dimensions in metres.
// Smaller cabinets can fit the narrow service annexes behind the main volume.
const sizes = {
  sofa: [2.26, 0.95, 0.88, 'cloth'],
  bed: [1.64, 2.12, 0.59, 'cloth'],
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
type Point = { x: number; z: number };
type Rect = Point & { c: number; s: number; w: number; d: number };
export type Fixture = Rect & {
  style: Style;
  ry: number;
  h: number;
  support: number;
  anchors: number[];
  seed: number;
};
const cache = new WeakMap<Plan, Fixture[]>();
const living: Style[] = ['sofa', 'media', 'kitchen', 'table', 'books', 'dresser', 'wardrobe', 'bed'];
const sleeping: Style[] = ['bed', 'wardrobe', 'desk', 'books', 'dresser', 'sofa'];
const industrial: Style[] = ['rack', 'workshop', 'stock', 'rack', 'stock'];
const office: Style[] = ['desk', 'books', 'wardrobe', 'table'];
const retail: Style[] = ['goods', 'table', 'goods', 'stock'];
const utility: Style[] = ['dresser', 'books', 'stool'];

function programme(plan: Plan, data: Valley) {
  const { row, area } = plan;
  // Do not duplicate the interactive stock and entrances of the eleven shops.
  if (row[1] >= 4 || row[8].some(([, place]) => data.places[place]?.[6])) return;
  if (row[1] === 1) return industrial;
  if (row[1] === 2) return office;
  if (row[1] === 3) return retail;
  if (area < 11) return utility;
  return row[4] % 4 === 1 || (area < 39 && !row[8].length) ? sleeping : living;
}

// A rectangle can straddle a courtyard or notch even when all corners lie
// inside. Check the centre and separate every boundary segment on all axes.
function touches(r: Rect, a: Point, b: Point, pad: number) {
  const x = (a.x + b.x) * 0.5 - r.x,
    z = (a.z + b.z) * 0.5 - r.z;
  const u = (a.x - b.x) * 0.5,
    v = (a.z - b.z) * 0.5;
  const X = x * r.c - z * r.s,
    Z = x * r.s + z * r.c;
  const U = u * r.c - v * r.s,
    V = u * r.s + v * r.c;
  const hw = r.w * 0.5 + pad,
    hd = r.d * 0.5 + pad;
  return abs(X) <= hw + abs(U) && abs(Z) <= hd + abs(V) && abs(U * Z - V * X) <= hw * abs(V) + hd * abs(U);
}
function overlap(a: Rect, b: Rect, pad: number) {
  const x = a.x - b.x,
    z = a.z - b.z;
  const c = abs(a.c * b.c + a.s * b.s),
    s = abs(a.c * b.s - a.s * b.c);
  return (
    abs(x * a.c - z * a.s) < (a.w + c * b.w + s * b.d) * 0.5 + pad &&
    abs(x * a.s + z * a.c) < (a.d + s * b.w + c * b.d) * 0.5 + pad &&
    abs(x * b.c - z * b.s) < (b.w + c * a.w + s * a.d) * 0.5 + pad &&
    abs(x * b.s + z * b.c) < (b.d + s * a.w + c * a.d) * 0.5 + pad
  );
}
function backedBy(f: Rect, bay: Bay) {
  return overlap(f, { x: bay.x, z: bay.z, w: bay.w, d: bay.d, c: cos(bay.ry), s: sin(bay.ry) }, 0.24);
}

function arrange(plan: Plan, data: Valley) {
  const { row, base, area } = plan;
  const styles = programme(plan, data);
  const items: Fixture[] = [];
  if (!styles || area < 1.9) return items;
  const streets = new Set(row[8].map(([i]) => i));
  const outline: { a: Point; b: Point }[] = [];
  const faces: { side: number; x: number; z: number; w: number; yaw: number; rank: number }[] = [];
  const lanes: Rect[] = [];
  const point = (i: number) => ({ x: row[6][2 * i] * 0.01, z: row[6][2 * i + 1] * 0.01 });
  segments(row, (i, j) => {
    outline.push({ a: point(i), b: point(j) });
    if (i >= row[5][0]) return;
    const f = edge(row, i, j);
    if (f.w < 0.99) return;
    faces.push({ side: i, ...f, rank: f.w * (streets.has(i) ? 0.47 : 1) });
    if (streets.has(i) && f.w > 2.65) {
      const c = cos(f.yaw),
        s = sin(f.yaw);
      // Leave a clear central aisle through street-facing shells.
      lanes.push({ x: f.x - s * 6, z: f.z - c * 6, w: min(1.34, 0.32 * f.w), d: 12, c, s });
    }
  });
  faces.sort((a, b) => b.rank - a.rank);
  const count = min(10, max(1, Math.ceil(area / (row[1] === 1 ? 14 : 13))));
  const tight = row[1] === 1 || row[1] === 3 ? 'crate' : 'stool';
  // Spread items around the perimeter before filling the extra long walls.
  // Never move a piece to a new wall when the original support disappears.
  for (let pass = 0; pass < 3 && items.length < count; pass++) {
    for (const f of faces) {
      if (items.length >= count) break;
      const ry = f.yaw + PI,
        c = cos(ry),
        s = sin(ry);
      const shift = ((row[4] + f.side) % 2 ? 1 : -1) * [0.236, -0.236, 0][pass];
      const seed = (Math.imul(row[4] + 3, 2654435761) + f.side * 229 + pass * 97) >>> 0;
      const next = styles[items.length % styles.length];
      const choices: Style[] = [
        next,
        styles[(items.length + 1) % styles.length],
        row[1] === 1 ? 'stock' : 'books',
        tight,
      ];
      if (items.at(-1)?.style === choices[0]) [choices[0], choices[1]] = [choices[1], choices[0]];
      for (const style of choices) {
        const [w, d, h] = sizes[style];
        if (f.w < w + 0.54 || (pass === 2 && f.w < 6)) continue;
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
          items.some((r) => overlap(r, front, 0.12))
        )
          continue;
        const anchors: number[] = [];
        let support = 0,
          dist = Infinity;
        for (const bay of base) {
          if (!backedBy(slot, bay)) continue;
          anchors.push(bay.key);
          const top = style === 'kitchen' ? 2.094 : style === 'media' ? 1.47 : style === 'desk' ? 1.32 : h;
          for (let band = 1; band < plan.levels && band * bay.h < top + floorY; band++) {
            anchors.push(bay.key + band * plan.n);
          }
          const delta = abs((bay.x - x) * c - (bay.z - z) * s);
          if (bay.face === f.side && delta < dist) {
            support = bay.key;
            dist = delta;
          }
        }
        if (!support) continue;
        items.push({ ...slot, ry, style, h, support, anchors, seed });
        break;
      }
    }
  }
  return items;
}

function layout(plan: Plan, data: Valley) {
  let items = cache.get(plan);
  if (!items) {
    items = arrange(plan, data);
    cache.set(plan, items);
  }
  return items;
}
const gone = (f: Fixture, state: Failure) => state.roof || f.anchors.some((k) => state.gone.has(k));

function parts(f: Fixture): Part[] {
  const block = (w: number, h: number, d: number, y: number, v: number, surface: Part['surface']): Part => ({
    x: f.x + f.s * v,
    z: f.z + f.c * v,
    ry: f.ry,
    y: y + floorY,
    w,
    h,
    d,
    fixed: true,
    group: 'vega-casa',
    surface,
    color: surface === 'steel' ? '#616869' : '#966943',
  });
  const result = [block(f.w, f.h, f.d, f.h * 0.5, 0, sizes[f.style][3])];
  if (f.style === 'media') result.push(block(1.36, 0.8, 0.084, 1.07, -0.055, 'glass'));
  if (f.style === 'kitchen') result.push(block(f.w, 0.66, 0.35, 1.77, -0.17, 'wood'));
  if (f.style === 'desk') result.push(block(0.62, 0.4, 0.065, 1.12, -0.14, 'glass'));
  return result;
}

export function muebles(plan: Plan, state: Failure, data: Valley): Part[] {
  return layout(plan, data).flatMap((f) => (gone(f, state) ? [] : parts(f)));
}

// Hits release the base panel anchoring the item. Existing wall keys keep this
// deterministic in multiplayer and saves, including when a sector is reloaded.
export function golpesMuebles(
  plan: Plan,
  state: Failure,
  data: Valley,
  p: Point & { y: number },
  radius: number,
): number[] {
  const ids = new Set<number>();
  const r = max(0.06, radius * 0.81);
  for (const f of layout(plan, data)) {
    if (gone(f, state)) continue;
    for (const piece of parts(f)) {
      const x = p.x - piece.x,
        z = p.z - piece.z;
      const d =
        max(0, abs(x * f.c - z * f.s) - piece.w * 0.5) ** 2 +
        max(0, abs(x * f.s + z * f.c) - piece.d * 0.5) ** 2 +
        max(0, abs(p.y - piece.y) - piece.h * 0.5) ** 2;
      if (d <= r * r) ids.add(f.support);
    }
  }
  return [...ids];
}

export function hogar(plan: Plan, state: Failure, mobile: boolean, data: Valley, b: Batch) {
  if (!programme(plan, data)) return;
  const items = layout(plan, data);
  // Skirting is attached to surviving panels rather than a continuous loop,
  // leaving every opening free even on long, very narrow service annexes.
  if (!state.roof)
    for (const bay of plan.base) {
      if (bay.w < 0.38 || state.gone.has(bay.key)) continue;
      const c = cos(bay.ry),
        s = sin(bay.ry),
        half = bay.w * 0.5;
      const x = bay.x - s * 0.258,
        z = bay.z - c * 0.258;
      const a = x - c * half,
        d = z + s * half,
        h = x + c * half,
        j = z - s * half;
      if (!inside(plan.row, a, d) || !inside(plan.row, h, j)) continue;
      b.wall(a, d, h, j, floorY, 0.141, plan.row[1] === 1 ? 0x4d5656 : 0x715341, 4, 0.34, 0.65);
    }
  for (const f of items) {
    const high = f.anchors.every((k) => !state.gone.has(k + plan.n) && !state.gone.has(k + plan.n * 2));
    if (f.style === 'sofa' && !gone(f, state)) {
      const { x, z, s, c } = f;
      const rug = { x: x + s * 1.49, z: z + c * 1.49, w: 2.41, d: 1.55, c, s };
      let fit = inside(plan.row, rug.x, rug.z);
      for (const bay of plan.base) {
        if (!fit) break;
        if (overlap(rug, { x: bay.x, z: bay.z, c: cos(bay.ry), s: sin(bay.ry), w: bay.w, d: bay.d }, 0.18))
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
    furnish(b, f, mobile, gone(f, state), floorY, high);
  }
}
