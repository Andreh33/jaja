import type { Batch } from './geometry';
import { deckFace } from './forjados';
import { soffitDepth } from './hogar-pisos';
import type { Bay, Plan, Failure } from './fracture';

const { cos, sin, min, max, ceil } = Math;
const bricks = [0xa55939, 0xad6d48, 0xb85e3f, 0x84462e, 0x844935, 0xc17a54, 0x975139, 0xaca18b];
// The outer render shears in flakes while the brick core projects in
// short courses. All of these faces share the one surviving masonry draw.
export function reveal(b: Batch, c: Bay, plan: Plan, state: Failure, col: number) {
  const ax = c.x,
    az = c.z,
    dx = cos(c.ry),
    dz = -sin(c.ry),
    hw = c.w * 0.5,
    hh = c.h * 0.5;
  const { n, base } = plan;
  let seed = Math.imul(c.key, 0x45d9f3b);
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function corner(x: number, y: number, d: number, tint: number, ao: number) {
    b.point(ax + dx * x - dz * d, c.y + y, az + dz * x + dx * d, tint, x * 1.72, y * 1.42, 2, ao);
  }
  for (let side = 0; side < 4; side++) {
    const vertical = side < 2,
      sign = side % 2 ? 1 : -1;
    const gap = c.key + sign * (vertical ? -1 : n);
    if ((vertical && base[c.column - sign]?.face !== c.face) || !state.gone.has(gap)) continue;
    const len = vertical ? c.h : c.w,
      run = ceil(len / (vertical ? 0.081 : 0.188)),
      width = len / run;
    const marker = (p: number, t: number, d: number, colour: number, ao: number) => {
      corner(vertical ? sign * (hw + t) : p, vertical ? p : sign * (hh + t), d, colour, ao);
    };
    for (let j = 0; j < run; j++) {
      const a = width * j - len * 0.5 + 0.002,
        e = a + width - 0.004;
      const l = min(vertical ? 0.198 : 0.134, 0.017 + random() * 0.134 + (j % 2) * 0.046),
        h = l * (0.42 + 0.59 * random());
      const tint = bricks[(random() * bricks.length) | 0],
        back = -0.174 - random() * 0.063,
        depth = 0.009 + random() * 0.019;
      const i = b.pts.length / 3,
        shade = 0.45 + random() * 0.35;
      marker(a, -0.009, depth, tint, shade);
      marker(a, l, depth * 0.62, tint, 0.95);
      marker(e, h, depth, tint, 0.81);
      marker(e, -0.014, depth + 0.003, tint, shade);
      marker(a, l * 0.86, back, tint, 0.34);
      marker(e, h * 0.72, back, tint, 0.38);
      marker(a, -0.003, back, tint, 0.24);
      marker(e, -0.004, back, tint, 0.27);
      for (const k of [
        0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 0, 6, 4, 0, 4, 1, 3, 2, 5, 3, 5, 7, 6, 7, 5, 6, 5, 4,
      ])
        b.ids.push(i + k);
      const w = min(0.35, max(0.027, (vertical ? hw : hh) * 0.46));
      const offset = -w * (0.19 + random() * 0.81);
      marker(a, -0.013, 0.024, 0x704834, 0.66);
      marker(e, -0.016, 0.031, 0x997d67, 0.66);
      marker(a + random() * width, offset, 0.017, col, 0.73);
      b.ids.push(i + 8, i + 9, i + 10);
      if (j % 4 === 0) {
        const x = a + width * 0.45,
          d = -0.072;
        const f = i + 11;
        const taper = 0.062 + random() * 0.194;
        marker(x - 0.003, 0, d, 0x382e24, 0.62);
        marker(x + 0.006, 0, d + 0.014, 0x544238, 0.89);
        marker(x + taper * 0.49 - 0.007, taper, d + 0.04, 0x392622, 0.59);
        marker(x + taper * 0.49 + 0.006, taper, d + 0.045, 0x4d3025, 0.68);
        b.ids.push(f, f + 1, f + 2, f + 1, f + 3, f + 2);
      }
    }
  }
  if (!state.roof && c.level === plan.levels - 1) {
    const nx = -dz,
      nz = dx;
    const x = ax + hw * dx,
      z = az + hw * dz,
      u = ax - hw * dx,
      v = az - hw * dz;
    const y = c.y + hh;
    b.wall(
      x + nx * 0.057,
      z + nz * 0.057,
      u + nx * 0.057,
      v + nz * 0.057,
      y - 0.143,
      y + 0.012,
      0xb7a996,
      0,
      0.39,
      1,
    );
    b.strip(x, z, u, v, y + 0.016, 0.31, 0x955734, 7, 0, 0, 0.08);
  }
}
export function soffit(b: Batch, plan: Plan) {
  const { row } = plan;
  const y = row[0] * 0.01 - soffitDepth;
  const industrial = row[1] === 1;
  deckFace(b, row, y, industrial ? 0x767778 : 0xafa191, industrial ? 11 : 0, 0.51, true);
  const a = row[6];
  for (const c of plan.base) {
    const x = c.x,
      z = c.z,
      dx = cos(c.ry) * c.w * 0.5,
      dz = -sin(c.ry) * c.w * 0.5;
    b.wall(x + dx, z + dz, x - dx, z - dz, y, y + 0.14, 0x7d6958, 1, 0.48, 0.77);
  }
  if (row[5].length !== 1 || a.length !== 8) return;
  const span = Math.hypot(a[2] - a[0], a[3] - a[1]) * 0.01;
  const n = min(26, Math.round(span / 0.87));
  for (let i = 1; i < n; i++) {
    const u = i / n,
      v = 1 - u;
    const x = (v * a[0] + u * a[2]) * 0.01,
      z = (v * a[1] + u * a[3]) * 0.01,
      endX = (v * a[6] + u * a[4]) * 0.01,
      endZ = (v * a[7] + u * a[5]) * 0.01;
    const col = industrial ? 0x474846 : 0x604733;
    const length = Math.hypot(endX - x, endZ - z);
    const runs = min(48, ceil(length / (industrial ? 4.5 : 3.2)));
    let ax = x, az = z;
    for (let j = 1; j <= runs; j++) {
      const bx = x + ((endX - x) * j) / runs, bz = z + ((endZ - z) * j) / runs;
      b.strip(ax, az, bx, bz, y - 0.13, 0.104, col, industrial ? 5 : 4);
      b.wall(ax, az, bx, bz, y - 0.129, y, col, industrial ? 5 : 4, 0.62, 0.34, (length * (j - 1)) / runs);
      ax = bx;
      az = bz;
    }
  }
}
