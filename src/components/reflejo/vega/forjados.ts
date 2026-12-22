import type { Batch } from './geometry';
import type { Shell } from './data';
import type { Rect } from './hogar-planta';
import { homeFloor } from './hogar-acabados';

type Mesh = { xz: number[]; ids: number[] };
const plans = new WeakMap<Batch, { row: Shell; mesh: Mesh }>();

// The altitude shader samples a 10 m bilinear grid at vertices only. Split
// at its knots before rasterisation so a floor doesn't cut through a bend.
// Keep earcut's triangles, including patios and holes, and share this same
// tessellation between floor and ceiling in their own damage batch.
function layout(b: Batch, row: Shell): Mesh {
  const prior = plans.get(b);
  if (prior?.row === row) return prior.mesh;
  const xz = row[6].map((n) => n * 0.01);
  const ids: number[] = [];
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (let j = 0; j < xz.length; j += 2) {
    x0 = Math.min(x0, xz[j]);
    x1 = Math.max(x1, xz[j]);
    z0 = Math.min(z0, xz[j + 1]);
    z1 = Math.max(z1, xz[j + 1]);
  }
  if (Math.max(x1 - x0, z1 - z0) <= 2.9) return { xz, ids: row[7] };
  // Large sheds use three rather than four intervals per terrain texel.
  // Even the diagonal is <6 m so Batch.build never extends a mask slice.
  const step = (x1 - x0) * (z1 - z0) > 165 ? 10 / 3 : 2.5;
  const cut = new Map<number, number>();
  const eps = 1e-7;
  function split(poly: number[], axis: 0 | 1) {
    let lo = Infinity,
      hi = -Infinity;
    for (const i of poly) {
      const t = xz[i * 2 + axis];
      lo = Math.min(lo, t);
      hi = Math.max(hi, t);
    }
    const min = Math.floor((lo + eps) / step),
      max = Math.ceil((hi - eps) / step);
    if (max - min < 2) {
      if (!axis) split(poly, 1);
      else
        for (let j = 2; j < poly.length; j++) {
          const a = poly[0],
            c = poly[j - 1],
            d = poly[j];
          // A cut through an acute surveyed corner can land on the
          // preceding vertex. Never emit a collapsed face or a flipped fan.
          const area =
            (xz[c * 2] - xz[a * 2]) * (xz[d * 2 + 1] - xz[a * 2 + 1]) -
            (xz[c * 2 + 1] - xz[a * 2 + 1]) * (xz[d * 2] - xz[a * 2]);
          if (area > 1e-10) ids.push(a, c, d);
        }
      return;
    }
    // Bisect the interval of grid cells. Edges shared by two polygons
    // are always clipped in the same coordinates, including reversed edges.
    const line = Math.floor((min + max) * 0.5) * step;
    const left: number[] = [],
      right: number[] = [];
    let a = poly[poly.length - 1],
      u = xz[a * 2 + axis] - line;
    for (const b of poly) {
      const v = xz[b * 2 + axis] - line;
      if ((u < -eps && v > eps) || (v < -eps && u > eps)) {
        const t = u / (u - v);
        const x = axis ? xz[a * 2] + t * (xz[b * 2] - xz[a * 2]) : line;
        const z = axis ? line : xz[a * 2 + 1] + t * (xz[b * 2 + 1] - xz[a * 2 + 1]);
        // Quantise only the sharing key. The emitted point remains on the
        // surveyed edge. Largest lot in this dataset spans 454 m.
        const key = Math.round((x - x0) * 1e5) * 1e8 + Math.round((z - z0) * 1e5);
        let id = cut.get(key);
        if (id === undefined) {
          id = xz.length / 2;
          xz.push(x, z);
          cut.set(key, id);
        }
        left.push(id);
        right.push(id);
      }
      if (v <= eps) left.push(b);
      if (v >= -eps) right.push(b);
      a = b;
      u = v;
    }
    if (left.length > 2) split(left, axis);
    if (right.length > 2) split(right, axis);
  }
  for (let i = 0; i < row[7].length; i += 3) split(row[7].slice(i, i + 3), 0);
  const result = { xz, ids };
  plans.set(b, { row, mesh: result });
  return result;
}

export function deckFace(
  b: Batch,
  row: Shell,
  y: number,
  colour: number,
  map: number,
  ao: number,
  ceiling = false,
) {
  const { xz, ids } = layout(b, row),
    start = b.pts.length / 3,
    scale = ceiling ? 1.82 : 1.76;
  const finish = ceiling || map !== 4 ? undefined : homeFloor(row, 0);
  for (let i = 0; i < xz.length; i += 2) {
    const x = xz[i],
      z = xz[i + 1];
    if (finish) {
      const { c, s, tint, map } = finish;
      b.point(x, y, z, tint, (c * x + s * z) / scale, (c * z - s * x) / scale, map, ao * 1.31);
    } else b.point(x, y, z, colour, x / scale, z / scale, map, ao);
  }
  for (let i = 0; i < ids.length; i += 3)
    b.ids.push(start + ids[i], start + ids[i + (ceiling ? 1 : 2)], start + ids[i + (ceiling ? 2 : 1)]);
}

// Each upper panel is removable independently. Keep a single solid and
// damage ID per panel and split only its visible skin, not its supports.
export function deckPanel(b: Batch, p: Rect, y: number, h: number, colour: number, finish?: ReturnType<typeof homeFloor>) {
  const { x, z, c, s, w, d } = p;
  // Inside a single bilinear terrain cell only its mild mixed term affects
  // a slab. Densify on either side of a grid line where the slope changes.
  const cross = (p: number, span: number) =>
    Math.floor((p - span * 0.5) / 10) !== Math.floor((p + span * 0.5) / 10);
  const step =
    cross(x, Math.abs(c * w) + Math.abs(s * d)) || cross(z, Math.abs(s * w) + Math.abs(c * d)) ? 1.94 : 4;
  const nx = Math.ceil(w / step),
    nz = Math.ceil(d / step);
  const side = 0xdacdb9,
    base = y - h;
  const a = x - c * w * 0.5 - s * d * 0.5,
    v = z + s * w * 0.5 - c * d * 0.5;
  const dx = (c * w) / nx,
    dz = (-s * w) / nx,
    ex = (s * d) / nz,
    ez = (c * d) / nz;
  for (let face = 0; face < 2; face++) {
    const start = b.pts.length / 3;
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const u = a + i * dx + j * ex,
          t = v + i * dz + j * ez;
        if (finish && !face) {
          const { c, s, tint, map } = finish;
          b.point(u, y, t, tint, (c * u + s * t) / 1.76, (c * t - s * u) / 1.76, map, .84);
        } else b.point(u, face ? base : y, t, face ? side : colour, u / 1.75, t / 1.75, face ? 0 : 4);
        if (i === nx || j === nz) continue;
        const k = start + i * (nz + 1) + j,
          next = k + nz + 1;
        if (face) b.ids.push(k, next + 1, k + 1, k, next, next + 1);
        else b.ids.push(k, k + 1, next + 1, k, next + 1, next);
      }
  }
  for (let i = 0; i < nx; i++) {
    const u = a + i * dx,
      t = v + i * dz;
    b.wall(
      u + nz * ex,
      t + nz * ez,
      u + nz * ex + dx,
      t + nz * ez + dz,
      base,
      y,
      side,
      4,
      0.55,
      1,
      (i * w) / nx,
    );
    b.wall(u + dx, t + dz, u, t, base, y, side, 4, 0.55, 1, ((nx - i - 1) * w) / nx);
  }
  for (let i = 0; i < nz; i++) {
    const u = a + i * ex,
      t = v + i * ez;
    b.wall(u, t, u + ex, t + ez, base, y, side, 4, 0.55, 1, (i * d) / nz);
    b.wall(
      u + nx * dx + ex,
      t + nx * dz + ez,
      u + nx * dx,
      t + nx * dz,
      base,
      y,
      side,
      4,
      0.55,
      1,
      ((nz - i - 1) * d) / nz,
    );
  }
}
