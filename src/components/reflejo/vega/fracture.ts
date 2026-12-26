import type { Part } from '../city';
import { FIRST_HOUSE } from '../network/wire';
import { firstBarrier } from './barriers';
import { addressHeight, edge, segments, type Valley, type Shell } from './data';
import { roofImpact } from './cubiertas';
import { panelLayout } from './replanteo';
import type { Vector3 } from 'three';

const { max, abs, ceil, round, hypot } = Math;
const levels = (row: Shell) => max(1, round(addressHeight(row) / 142));
const columns = (xy: number[], a: number, b: number) => {
  // All arithmetic in cadastral cm, including the comparison at a cut.
  const dx = xy[a * 2] - xy[b * 2],
    dz = xy[a * 2 + 1] - xy[b * 2 + 1];
  return max(1, ceil(Math.sqrt(dx * dx + dz * dz) / 157));
};
export type Bay = Part & {
  key: number;
  face: number;
  level: number;
  column: number;
  along: number;
  ry: number;
};
export type Plan = {
  row: Shell;
  first: number;
  cells: Bay[];
  base: Bay[];
  n: number;
  levels: number;
  cx: number;
  cz: number;
  area: number;
};
export type Failure = { gone: Set<number>; roof: boolean; tiltX: number; tiltZ: number };
export const breakable = (row: Shell) => row[1] < 4;

// The first address of each volume denotes its roof. A prefix table, ordered
// by the immutable geometry ID, is identical for every quality and load order.
// Only a house actually hit will ever allocate wall panels.
export function lots(data: Valley) {
  const rows: Shell[] = [],
    tiles: number[] = [];
  for (const [key, [list]] of Object.entries(data.tiles))
    for (const row of list) {
      rows[row[4]] = row;
      tiles[row[4]] = +key;
    }
  const starts = new Uint32Array(rows.length + 1);
  let end = FIRST_HOUSE;
  for (let i = 0; i < rows.length; i++) {
    starts[i] = end;
    const row = rows[i];
    if (!row || !breakable(row)) continue;
    let count = 0;
    segments(row, (a, b) => {
      count += columns(panelLayout(row), a, b);
    });
    end += 1 + count * levels(row);
  }
  if (end > firstBarrier) throw Error('La edición del mapa supera el espacio reservado para las casas');
  starts[rows.length] = end;
  function find(key: number) {
    if (!Number.isInteger(key) || key < FIRST_HOUSE || key >= end) return;
    let lo = 0,
      hi = rows.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (starts[mid] <= key) lo = mid;
      else hi = mid;
    }
    return rows[lo];
  }
  return { rows, starts, tiles, find, end };
}
export function partition(row: Shell, first: number): Plan {
  const base: Bay[] = [],
    cells: Bay[] = [];
  const bands = levels(row),
    h = (row[0] * 0.01) / bands;
  let cx = 0,
    cz = 0,
    area = 0;
  const xy = row[6],
    ox = xy[0] / 100,
    oz = xy[1] / 100;
  segments(row, (a, b) => {
    const ax = xy[a * 2] / 100 - ox,
      az = xy[a * 2 + 1] / 100 - oz,
      bx = xy[b * 2] / 100 - ox,
      bz = xy[b * 2 + 1] / 100 - oz;
    const twice = ax * bz - bx * az;
    area += twice;
    cx += (ax + bx) * twice;
    cz += (az + bz) * twice;
    const f = edge(row, a, b);
    const n = columns(panelLayout(row), a, b),
      width = f.w / n;
    for (let j = 0; j < n; j++) {
      const along = f.w * 0.5 - (j + 0.5) * width;
      base.push({
        x: f.x + Math.cos(f.yaw) * along,
        z: f.z - Math.sin(f.yaw) * along,
        y: h * 0.5,
        w: max(0.006, width),
        h,
        d: 0.244,
        ry: f.yaw,
        color: '#c2a887',
        surface: 'brick',
        fixed: true,
        group: 'vega-casa',
        key: first + 1 + base.length,
        level: 0,
        face: a,
        column: base.length,
        along,
      });
    }
  });
  for (let level = 0; level < bands; level++)
    for (const p of base) {
      cells.push(level === 0 ? p : { ...p, level, key: p.key + level * base.length, y: h * (level + 0.5) });
    }
  return {
    row,
    first,
    base,
    cells,
    n: base.length,
    levels: bands,
    cx: ox + (area ? cx / (3 * area) : 0),
    cz: oz + (area ? cz / (3 * area) : 0),
    area: abs(area) * 0.5,
  };
}
export function rangeSq(c: Bay, p: { x: number; y: number; z: number }) {
  const x = p.x - c.x,
    z = p.z - c.z,
    co = Math.cos(c.ry),
    si = Math.sin(c.ry);
  return (
    max(0, abs(x * co - z * si) - c.w * 0.5) ** 2 +
    max(0, abs(x * si + z * co) - c.d * 0.5) ** 2 +
    max(0, abs(p.y - c.y) - c.h * 0.5) ** 2
  );
}
export function holes(
  plan: Plan,
  pos: Vector3,
  r: number,
  power: number,
  collision: boolean,
  known: Set<number>,
) {
  const ids: number[] = [];
  const roofHit = roofImpact(plan.row, pos.x, pos.y, pos.z);
  const reach = collision ? max(1.69, r * 1.17) : max(0.09, r * 0.81);
  if (roofHit && !known.has(plan.first) && power > 0.32) ids.push(plan.first);
  for (const c of plan.cells) {
    if (known.has(c.key)) continue;
    if (rangeSq(c, pos) <= reach * reach * (0.9 + 0.2 * ((Math.imul(c.key, 17713) & 255) / 255)))
      ids.push(c.key);
  }
  return ids;
}
// A short lintel spans a single failed pier. Check the surviving load
// path at every lift, including party walls, not just at ground level.
export function failure(plan: Plan, loss: ReadonlySet<number>): Failure {
  const { n, base, cells, levels, first, cx, cz } = plan;
  const gone = new Set<number>();
  let roof = loss.has(first),
    collapse = levels,
    tiltX = 0,
    tiltZ = 0,
    weakest = 1;
  const weight = base.reduce((s, c) => s + c.w, 0);
  const left = new Int32Array(n),
    right = new Int32Array(n);
  let column = 0;
  for (const end of plan.row[5]) {
    const start = column;
    while (column < n && base[column].face < end) column++;
    for (let i = start; i < column; i++) {
      left[i] = i === start ? column - 1 : i - 1;
      right[i] = i + 1 === column ? start : i + 1;
    }
  }
  for (let k = 0; k < levels; k++) {
    // Do not mistake every brick along one or two walls for a separate
    // support, even if those walls happen to be very long.
    let faces = 0,
      lastFace = -1;
    let remaining = 0,
      x = 0,
      z = 0,
      count = 0;
    for (let i = 0; i < n; i++) {
      const c = cells[k * n + i];
      const below = c.key - n;
      const gap = k > 0 && gone.has(below);
      const cantilever = gap && (gone.has(below - i + left[i]) || gone.has(below - i + right[i]));
      if (loss.has(c.key) || cantilever) {
        gone.add(c.key);
        continue;
      }
      if (gap) continue;
      if (c.face !== lastFace) {
        faces++;
        lastFace = c.face;
      }
      remaining += c.w;
      x += (c.x - cx) * c.w;
      z += (c.z - cz) * c.w;
      count++;
    }
    const ratio = remaining / weight;
    const offset = hypot(x, z) / max(0.01, remaining);
    if (ratio < weakest) {
      weakest = ratio;
      const norm = hypot(x, z) || 1;
      tiltX = -x / norm;
      tiltZ = -z / norm;
    }
    if (
      remaining + 0.0001 < weight &&
      (count <= 2 ||
        (faces <= 2 && ratio < 0.82) ||
        ratio < 0.382 ||
        (ratio < 0.68 && offset > max(0.58, Math.sqrt(plan.area) * 0.28)))
    ) {
      roof = true;
      collapse = k;
      break;
    }
  }
  if (collapse < levels) for (let i = collapse * n; i < cells.length; i++) gone.add(cells[i].key);
  return { gone, roof, tiltX, tiltZ };
}
