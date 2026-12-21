import type { Yard } from './puebla';

type Point = [number, number, number];
type Profile = readonly [number, number][];
const { sin, cos, hypot, PI } = Math;
const iron = 11;
const enamel = 0xedece0;
const zinc = 0x9a9b91;
const grey = 0x575c57;
const edges = 0x75786e;

// A single indexed sweep, without invisible caps at every bend. The
// fixed cross axis is perpendicular to the plane of the ironwork.
export function rail(
  f: Yard,
  path: Point[],
  axis: Point,
  radius: number,
  col: number,
  sides: number,
  finish = iron,
) {
  const { pos, normal, material, ids, tone, c, s } = f;
  const { r, g, b } = f.ink.setHex(col);
  const [ax, ay, az] = axis;
  for (let i = 0; i < path.length; i++) {
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const dx = next[0] - prev[0], dy = next[1] - prev[1], dz = next[2] - prev[2];
    const bx = ay * dz - az * dy, by = az * dx - ax * dz, bz = ax * dy - ay * dx;
    const scale = 1 / hypot(bx, by, bz);
    const [x, y, z] = path[i];
    const base = material.length;
    for (let j = 0; j < sides; j++) {
      const t = (2 * PI * j) / sides;
      const a = cos(t), u = sin(t) * scale;
      const nx = a * ax + u * bx, ny = a * ay + u * by, nz = a * az + u * bz;
      pos.push(...f.point(x + radius * nx, y + radius * ny, z + radius * nz));
      normal.push(c * nx - s * nz, ny, s * nx + c * nz);
      const light = 0.94 + 0.06 * ny;
      tone.push(r * light, g * light, b * light);
      material.push(finish);
      if (i) {
        const p = base + j, q = base + ((j + 1) % sides);
        ids.push(p - sides, p, q - sides, q - sides, p, q);
      }
    }
  }
}

export function fountainFence(f: Yard, mobile: boolean) {
  const bays = 54, radius = 4.941, step = 2 * PI / bays;
  // A scalloped white guard sits just outside the lip. The same weld
  // joins neighbouring arches at the top of each vertical picket.
  for (let i = 0; i < bays; i++) {
    const a = step * (i + 0.5);
    const c = cos(a), s = sin(a);
    const at = (u: number, y: number): Point => [radius * c - s * u, y, radius * s + c * u];
    const half = radius * Math.tan(step * 0.5);
    const arch: Point[] = [];
    const n = mobile ? 5 : 7;
    for (let j = 0; j <= n; j++) {
      const t = (j * PI) / n;
      arch.push(at(-half * cos(t), 0.434 + 0.268 * sin(t)));
    }
    rail(f, arch, [c, 0, s], 0.014, enamel, mobile ? 3 : 4);
    rail(f, [at(-half, 0.083), arch[0]], [c, 0, s], 0.014, enamel, 4);
    if (!mobile && i % 2 === 0) {
      f.rod(at(-half, 0.401), at(-half, 0.46), 0.019, zinc, iron, 0.019, 5);
      f.rod(at(-half, 0.082), at(-half, 0.14), 0.031, enamel, iron, 0.018, 5);
    }
  }
}

export function gardenFence(f: Yard, half: number, mobile: boolean) {
  function fence(x: number, z: number, span: number, across: boolean) {
    const at = (u: number, y: number): Point => [x + (across ? 0 : u), y, z + (across ? u : 0)];
    const count = Math.round(span / (mobile ? 0.747 : 0.66));
    const axis: Point = across ? [1, 0, 0] : [0, 0, 1];
    for (const y of [0.274, 0.508]) {
      rail(f, [at(-span / 2, y), at(span / 2, y)], axis, 0.015, enamel, 4);
    }
    for (let j = 0; j <= count; j++) {
      if (across && (!j || j === count)) continue;
      const u = span * (j / count - 0.5);
      const main = j % 3 === 0 || j === count;
      const r = main ? 0.018 : 0.011;
      rail(f, [at(u, 0.217), at(u, main ? 0.554 : 0.52)], axis, r, enamel, mobile ? 3 : 4);
      if (!main) continue;
      // Spear-shaped cast finial. The spindle below it is capped by
      // two collars on the more detailed version.
      f.rod(at(u, 0.532), at(u, 0.612), 0.035, enamel, iron, 0.004, mobile ? 4 : 6);
      if (!mobile) {
        f.rod(at(u, 0.218), at(u, 0.281), 0.034, zinc, iron, 0.02, 5);
        f.rod(at(u, 0.373), at(u, 0.416), 0.031, enamel, iron, 0.025, 5);
      }
    }
  }
  for (const side of [-1, 1]) {
    fence(0, side * 1.341, half * 2 - 0.13, false);
    fence(side * (half - 0.065), 0, 2.682, true);
  }
}

// The benches have pierced cast backs, scrolled armrests and an
// openwork stretcher between bowed legs, all in the same grey metal.
export function bench(f: Yard, x: number, z: number, mobile: boolean) {
  const sideRail = (u: number, path: Profile, r: number, colour = grey) => {
    if (mobile && r <= 0.018) {
      // The thin openwork below the seat reads as pierced plate at
      // phone resolution. Keep tubular sleepers on the silhouette.
      const offset = (j: number, sign: number): Point => {
        const [h, d] = path[j];
        const p = path[Math.max(0, j - 1)], q = path[Math.min(path.length - 1, j + 1)];
        const dy = q[0] - p[0], dz = q[1] - p[1], k = sign * r / hypot(dy, dz);
        return [u, h - k * dz, z + d + k * dy];
      };
      for (let j = 1; j < path.length; j++) {
        f.quad(offset(j - 1, -1), offset(j, -1), offset(j, 1), offset(j - 1, 1), colour, iron);
      }
    } else {
      rail(f, path.map(([h, d]): Point => [u, h, z + d]), [1, 0, 0], r, colour, mobile ? 3 : 4);
    }
  };
  for (let i = 0; i < 6; i++) {
    const v = i / 5;
    const sy = 0.518 + 0.026 * v * v, sz = z - 0.216 + 0.45 * v;
    if (mobile) {
      const l = x - 0.99, r = x + 0.99, front = sz + 0.038, back = sz - 0.038;
      f.quad([l, sy + 0.014, front], [r, sy + 0.014, front], [r, sy + 0.014, back], [l, sy + 0.014, back], grey, iron);
      f.quad([l, sy - 0.014, front], [r, sy - 0.014, front], [r, sy + 0.014, front], [l, sy + 0.014, front], grey, iron);
    } else f.box(x, sy, sz, 1.981, 0.028, 0.077, grey, iron);
  }
  const back = (u: number, v: number, relief = 0): Point =>
    [x + u, 0.592 + 0.452 * v, z - 0.241 - v * 0.094 + relief];
  for (let j = 0; j <= 6; j++) {
    const v = j / 6;
    const a = back(0, v);
    if (mobile && j > 0 && j < 6) {
      // Stand the ribs proud of the vertical mesh to avoid coplanar faces.
      f.quad(back(-0.988, v - 0.028, 0.005), back(0.988, v - 0.028, 0.005),
        back(0.988, v + 0.028, 0.005), back(-0.988, v + 0.028, 0.005), grey, iron);
    } else f.box(x, a[1], a[2], 1.976, j === 0 || j === 6 ? 0.047 : 0.024, 0.026, j === 6 ? edges : grey, iron);
  }
  for (let i = -10; i <= 10; i++) {
    const u = i * 0.092;
    f.quad(back(u - 0.014, 0), back(u + 0.014, 0), back(u + 0.014, 1), back(u - 0.014, 1), grey, iron);
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.973;
    sideRail(u, [[0.073, -0.239], [0.174, -0.205], [0.31, -0.207], [0.43, -0.247],
      [0.512, -0.202], [0.596, -0.237], [0.823, -0.286], [1.028, -0.348], [1.09, -0.361], [1.103, -0.303]], 0.033);
    sideRail(u, [[0.073, 0.224], [0.16, 0.192], [0.283, 0.207], [0.445, 0.254],
      [0.529, 0.215], [0.54, 0.14], [0.492, -0.02], [0.498, -0.204]], 0.032);
    sideRail(u, [[0.691, -0.261], [0.744, -0.194], [0.749, 0.114], [0.737, 0.211],
      [0.699, 0.252], [0.622, 0.246], [0.592, 0.191], [0.626, 0.149], [0.659, 0.174]], 0.024, edges);
    sideRail(u, [[0.525, 0.205], [0.59, 0.19], [0.626, 0.149]], 0.02);
    sideRail(u, [[0.599, -0.226], [0.564, -0.111], [0.606, -0.056], [0.728, 0.042]], 0.018);
    rail(f, [[u, 0.263, z], [x, 0.505, z]], [0, 0, 1], 0.017, grey, 4);
    for (const d of [-1, 1]) {
      sideRail(u, [[0.224, d * 0.208], [0.297, d * 0.145], [0.327, d * 0.083],
        [0.317, d * 0.022], [0.256, 0]], 0.016);
      if (!mobile) {
        sideRail(u, [[0.236, d * 0.088], [0.206, d * 0.056], [0.227, d * 0.022],
          [0.287, d * 0.058], [0.351, d * 0.029], [0.38, 0]], 0.013, edges);
        f.box(u, 0.092, z + d * 0.228, 0.094, 0.037, 0.083, grey, iron);
      }
    }
    const crest: Point[] = [];
    const detail = mobile ? 4 : 6;
    for (let i = 0; i <= detail; i++) {
      const t = i * PI / detail;
      crest.push(back(s * (0.082 + 0.091 * cos(t)), 1 + sin(t) * 0.103));
    }
    rail(f, crest, [0, 0, 1], 0.014, edges, 4);
  }
}
