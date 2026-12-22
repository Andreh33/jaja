import { entry } from './access';
import { bazarOpening } from './bazar-entrada';
import { edge, inside, segments } from './data';
import type { Plan } from './fracture';

const { min, max, abs, cos, sin } = Math;
export type Point = { x: number; z: number };
export type Rect = Point & { w: number; d: number; c: number; s: number };
export type Slab = Rect & { column: number };
export type Divider = Rect & { gap: number; column: number };
export type Stair = Rect & { count: number; run: number; pad: number; straight: boolean; column: number };
type Frame = Point & { c: number; s: number };
export type Storeys = {
  rise: number;
  levels: number;
  stair?: Stair;
  panels: Slab[];
  dividers: Divider[];
  reserve: Rect[];
};
export const world = (f: Frame, u: number, v: number) => ({
  x: f.x + u * f.c + v * f.s,
  z: f.z - u * f.s + v * f.c,
});
export function local(f: Frame, x: number, z: number) {
  return { x: (x - f.x) * f.c - (z - f.z) * f.s, z: (x - f.x) * f.s + (z - f.z) * f.c };
}
const rect = (f: Frame, u: number, v: number, w: number, d: number) => ({
  ...world(f, u, v),
  w,
  d,
  c: f.c,
  s: f.s,
});
export function overlap(a: Rect, b: Rect, pad = 0) {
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
function nearest(plan: Plan, p: Point) {
  let best = Infinity,
    index = 0;
  for (const bay of plan.base) {
    const dist = (bay.x - p.x) ** 2 + (bay.z - p.z) ** 2;
    if (dist < best) {
      best = dist;
      index = bay.column;
    }
  }
  return index;
}

type Span = { a: Point; b: Point };
function crosses(r: Rect, { a, b }: Span, pad: number) {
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
export const touches = (r: Rect, a: Point, b: Point, pad: number) => crosses(r, { a, b }, pad);
type Face = ReturnType<typeof edge>;

// Reserve both landings at once. The repeated open well permits a return
// flight in the same footprint on every level, including access from below.
function stairs(plan: Plan, levels: number, rise: number, faces: Face[], walls: Span[], foyer?: Rect) {
  if (levels < 2 || plan.area < 5.4) return;
  const front = entry(plan.row);
  const steps = Math.ceil(rise / 0.204);
  for (const mode of [0, 1, 2, 3, 4, 5, 6, 7]) {
    if (mode === 7 && levels !== 2) continue;
    const compact = mode > 0;
    const straight = mode % 2 === 1 && levels === 2;
    const narrow = mode >= 4;
    const w = straight
      ? mode === 7
        ? 0.842
        : narrow
          ? 0.935
          : 1.06
      : mode === 6
        ? 1.72
        : narrow
          ? 1.82
          : compact
            ? 1.93
            : 2.16;
    const stepsPerStorey = narrow ? Math.ceil(rise / 0.289) : mode === 3 ? Math.ceil(rise / 0.24) : steps;
    const count = straight ? stepsPerStorey : Math.ceil(stepsPerStorey * 0.5);
    const run = count * (mode === 7 ? 0.184 : mode === 6 ? 0.191 : narrow ? 0.208 : compact ? 0.223 : 0.276),
      pad = straight ? 0 : mode === 6 ? 0.846 : narrow ? 0.89 : compact ? 0.94 : 1.04;
    const d = run + pad,
      access = mode === 7 ? 1.69 : narrow ? (straight ? 1.86 : 0.93) : straight ? 1.96 : 1.1;
    let chosen: Stair | undefined,
      best = Infinity;
    for (const f of faces.slice(0, 12)) {
      if (f.w < d - 0.4 && mode < 3) continue;
      const c = cos(f.yaw),
        s = sin(f.yaw);
      for (const shift of narrow ? [0, -1, 1, -0.5, 0.5] : [0, -1, 1])
        for (const direction of [1, -1]) {
          if (straight && direction < 0 && !front) continue;
          const along = shift * max(0, (f.w - d - access) * 0.5 - (narrow ? 0.31 : 0.46));
          const inset = w * 0.5 + (mode === 7 ? 0.263 : mode === 6 ? 0.298 : mode >= 3 ? 0.34 : 0.41);
          const area: Rect = {
            x: f.x - s * inset + c * along,
            z: f.z - c * inset - s * along,
            c: direction * s,
            s: -direction * c,
            w,
            d: d + access,
          };
          if (
            !inside(plan.row, area.x, area.z) ||
            walls.some((line) => crosses(area, line, mode === 7 ? 0.247 : 0.285))
          )
            continue;
          const r = rect(area, 0, straight ? 0 : access * 0.5, w, d);
          if (foyer && overlap(r, foyer, mode === 6 ? -0.036 : 0.05)) continue;
          const p = world(r, 0, -d * 0.5 - 0.53);
          const score = front ? Math.hypot(p.x - front.x, p.z - front.z) : abs(along) + 2 / f.w;
          if (score >= best) continue;
          chosen = { ...r, straight, count, run, pad, column: nearest(plan, r) };
          best = score;
        }
    }
    if (chosen) return chosen;
  }
}

// Sweep a cadastral polygon in its own frame. At a reflex corner or a
// courtyard the even/odd rule yields several independent open intervals.
export function storeys(plan: Plan): Storeys {
  const { row } = plan;
  const levels = max(1, min(row[3], Math.floor(row[0] / 235)));
  const rise = (row[0] * 0.01 - 0.085) / levels;
  const panels: Slab[] = [],
    dividers: Divider[] = [],
    reserve: Rect[] = [];
  const door = entry(row);
  const foyer =
    door &&
    rect({ ...door, c: cos(door.yaw), s: sin(door.yaw) }, 0, -1.02, max(door.half * 2 + 0.14, 1.56), 2.12);
  if (foyer) reserve.push(foyer);
  const result: Storeys = { levels, rise, panels, dividers, reserve };
  if (levels === 1 && (plan.area < 30 || row[1] === 1)) return result;
  const faces: Face[] = [],
    walls: Span[] = [];
  function p(i: number) {
    return { x: row[6][2 * i] * 0.01, z: row[6][2 * i + 1] * 0.01 };
  }
  segments(row, (i, j) => {
    walls.push({ a: p(i), b: p(j) });
    if (i < row[5][0]) {
      const f=edge(row,i,j);
      faces.push(f);
      const gap=bazarOpening(row[4],i);
      if(gap){
        // Keep the new public aisle and vehicular entrance clear of the
        // automatic dividers, tables and goods racks along the perimeter.
        const [l,r]=gap;
        reserve.push(rect({...f,c:cos(f.yaw),s:sin(f.yaw)},(r+l)/2,-6.483,r-l+1.052,13.114));
      }
    }
  });
  faces.sort((a, b) => b.w - a.w);
  const stair = (result.stair = stairs(plan, levels, rise, faces, walls, foyer));
  if (stair)
    reserve.push(
      rect(stair, 0, stair.straight ? 0 : -0.58, stair.w + 0.22, stair.d + (stair.straight ? 2.16 : 1.16)),
    );
  const axis = faces[0];
  if (!axis) return result;
  const long: Frame = { x: axis.x, z: axis.z, c: sin(axis.yaw), s: -cos(axis.yaw) };
  let frame: Frame = stair ?? long;
  const project = () => walls.map(({ a, b }) => ({ a: local(frame, a.x, a.z), b: local(frame, b.x, b.z) }));
  let edges = project();
  const knots = edges.map((line) => line.a.z);
  const span = (a: Point, b: Point, z: number) => a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z);
  function intervals(z0: number, z1: number, add: (x0: number, x1: number) => void) {
    const v = (z0 + z1) * 0.5;
    const cuts = edges
      .filter(({ a, b }) => a.z > v !== b.z > v)
      .map(({ a, b }) => ({ left: span(a, b, z0), right: span(a, b, z1) }))
      .sort((a, b) => a.left + a.right - b.left - b.right);
    for (let i = 1; i < cuts.length; i += 2) {
      const l = max(cuts[i - 1].left, cuts[i - 1].right),
        r = min(cuts[i].left, cuts[i].right);
      if (r > l) add(l, r);
    }
  }
  if (levels > 1) {
    if (stair) knots.push(-stair.d * 0.5, stair.d * 0.5);
    knots.sort((a, b) => a - b);
    const slab = (x0: number, x1: number, z0: number, z1: number) => {
      const width = x1 - x0;
      if (width < 0.075) return;
      const pieces = Math.ceil(width / 5.2);
      for (let j = 0; j < pieces; j++) {
        const slot = rect(frame, x0 + (width * (j + 0.5)) / pieces, (z0 + z1) * 0.5, width / pieces, z1 - z0);
        panels.push({ ...slot, column: nearest(plan, slot) });
      }
    };
    for (let i = 1; i < knots.length; i++) {
      const start = knots[i - 1],
        end = knots[i],
        depth = end - start;
      if (depth < 0.006) continue;
      const mid = (start + end) * 0.5;
      let slices = Math.ceil(depth / 4.5);
      for (const { a, b } of edges)
        if (a.z > mid !== b.z > mid)
          slices = max(
            slices,
            min(12, Math.ceil(Math.min(depth * 1.6, depth * abs((a.x - b.x) / (a.z - b.z))) / 0.38)),
          );
      for (let j = 0; j < slices; j++) {
        const z0 = start + (depth * j) / slices + 0.0001,
          z1 = start + (depth * (j + 1)) / slices - 0.0001;
        intervals(z0, z1, (a, b) => {
          const x0 = a + 0.025,
            x1 = b - 0.025;
          if (stair && abs(mid) < stair.d * 0.5) {
            slab(x0, min(-stair.w * 0.5, x1), z0, z1);
            slab(max(x0, stair.w * 0.5), x1, z0, z1);
          } else slab(x0, x1, z0, z1);
        });
      }
    }
  }
  if (plan.area < 28 || row[1] === 1) return result;
  // Align rooms to the deep side of the dwelling even when the staircase
  // runs across the facade. Otherwise it can veto every cross-wall.
  frame = long;
  edges = project();
  const depths = edges.map((line) => line.a.z);
  const lo = min(...depths),
    hi = max(...depths);
  const hall = door && local(frame, door.x, door.z);
  // Cross walls with a continuous through-passage. Keep the door clear of
  // the stair approaches and all the reserved furniture positions.
  const bays = min(4, Math.floor((hi - lo) / 3.55));
  for (let i = 1; i < bays; i++) {
    let done = false;
    for (const shift of [0, 0.16, -0.16, 0.33, -0.33]) {
      if (done) break;
      const z = lo + ((hi - lo) * (i + shift)) / bays;
      intervals(z - 0.066, z + 0.066, (a, b) => {
        if (b - a < 3.6) return;
        const r = rect(frame, (a + b) * 0.5, z, b - a - 0.32, 0.126);
        if (reserve.some((o) => overlap(o, r, 0.04)) || walls.some((line) => crosses(r, line, 0.065))) return;
        const gap = max(-r.w * 0.5 + 0.93, min(r.w * 0.5 - 0.93, (hall?.x ?? (a + b) * 0.5) - (a + b) * 0.5));
        const column = nearest(plan, r);
        dividers.push({ ...r, column, gap });
        reserve.push(r, rect(r, gap, 0, 1.41, 2.1));
        done = true;
      });
    }
  }
  return result;
}
