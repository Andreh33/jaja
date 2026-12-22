import type { Part } from '../city';
import { roadInk } from '../road-wear';
import type { Batch } from './geometry';

// Surveyed street centre, north to south. The profile and railings are
// reconstructed from the view looking east from Montijo-El Molino.
export const tentudia = [
  [3393.3, -1406.72],
  [3419.73, -1377.8],
  [3427.19, -1368],
  [3430.97, -1362.88],
  [3439.46, -1350.11],
  [3441.71, -1343.72],
  [3446.34, -1332.52],
  [3446.33, -1326.19],
  [3446.22, -1303.97],
  [3446.11, -1281.75],
  [3444.49, -1244.17],
  [3445.17, -1211.42],
] as const;
const north = -1368,
  south = -1244.17,
  pier = -1303.5;
const { abs, min, max, sin, PI } = Math;
export function roadAxis(z: number) {
  let i = 1;
  while (i < tentudia.length - 1 && z > tentudia[i][1]) i++;
  const [x, a] = tentudia[i - 1],
    [u, b] = tentudia[i];
  return x + ((u - x) * (z - a)) / (b - a);
}
export function roadGrade(z: number) {
  const t = min(1, max(0, min((z - north) / 51, (south - z) / 45)));
  const ease = t < 0.1 ? (t * t) / 0.18 : t > 0.9 ? 1 - (1 - t) ** 2 / 0.18 : (t - 0.05) / 0.9;
  const crown = sin(PI * min(1, max(0, (z + 1317) / 27.83))) ** 2;
  return 0.079 + 7.64 * ease + 0.33 * crown;
}
// Both railway alignments and the northern cross street remain usable below.
// The allowance covers a bus's front axle on the steepest part of the ramp.
export function molinoLevel(x: number, z: number, y = Infinity) {
  if (x < 3422 || x > 3451 || z < north || z > south) return;
  const lateral = abs(x - roadAxis(z));
  if (lateral > 4.32) return;
  const h = roadGrade(z);
  if (y >= h - 0.9) return h + (lateral > 3.04 ? 0.114 : 0);
}
const gap = (z: number) => z >= -1339 && z < -1286;
const screen = (z: number) => z >= -1322 && z < -1286;
const grid = [north, ...Array.from({ length: 60 }, (_, i) => north + (i + 1) * 2), south];
export function molinoFixtures() {
  const parts: Part[] = [];
  function hull(x: number, z: number, w: number, d: number, lo: number, hi: number, ry = 0) {
    parts.push({
      x,
      y: (lo + hi) * 0.5,
      z,
      w,
      d,
      h: hi - lo,
      ry,
      surface: 'stone',
      color: '#b8b2a1',
      fixed: true,
    });
  }
  hull(roadAxis(pier), pier, 1.43, 1.43, 0, 7.28);
  for (let i = 1; i < grid.length; i++) {
    const a = grid[i - 1],
      b = grid[i],
      z = (a + b) * 0.5;
    const dx = roadAxis(b) - roadAxis(a),
      length = Math.hypot(dx, b - a);
    const x = (roadAxis(a) + roadAxis(b)) * 0.5,
      ry = Math.atan2(dx, b - a);
    const h = min(roadGrade(a), roadGrade(b));
    if (gap(z)) hull(x, z, 8.52, length, h - 0.9, h - 0.742, ry);
    // Keep the entire approach open between the kerbs. Retaining walls
    // run down to the street, separate from the elevated armco on the span.
    if (i === 1 || i === grid.length - 1) continue;
    for (const s of [-1, 1])
      hull(x + s * 4.16, z, 0.19, length + 0.12, gap(z) ? h - 0.56 : 0, h + (screen(z) ? 2.73 : 1.04), ry);
  }
  for (const z of [-1338, -1324, -1286]) {
    const h = roadGrade(z);
    hull(roadAxis(z), z, 8.21, 1.06, 0, h - 0.84);
  }
  return parts;
}

export function molinoBridge(b: Batch, detailed: boolean) {
  const concrete = 0xc6bcac,
    green = 0x1d5147,
    top = 0x193b36,
    steel = 0x686b68,
    paint = 0xf6edd4;
  // Close off the kerbs at the two asphalt transitions.
  for (const z of [north, south]) {
    const x = roadAxis(z);
    b.wall(x - 3.05, z, x + 3.05, z, 0, roadGrade(z), 0x554f48, 3);
    for (const s of [-1, 1])
      b.wall(x + s * 3.045, z, x + s * 4.29, z, 0, roadGrade(z) + 0.12, 0xb7af9f, 14);
  }
  const pierX = roadAxis(pier),
    high = roadGrade(pier);
  b.column(pierX, pier, 0, 0.39, 0.99, 0.88, 0x847c70, 14, 20);
  b.column(pierX, pier, 0.31, high - 1.94, 0.76, 0.686, concrete, 14, 24);
  b.column(pierX, pier, high - 1.66, 0.768, 0.686, 1.43, 0xbfb5a4, 14, 24);
  for (const z of [-1338, -1324, pier, -1286]) {
    const x = roadAxis(z),
      y = roadGrade(z);
    const cap = (lo: number, hi: number, w: number, d: number, col: number) => {
      for (const s of [-1, 1]) {
        b.wall(x - w, z + s * d, x + w, z + s * d, lo, hi, col, 14);
        b.wall(x + s * w, z - d, x + s * w, z + d, lo, hi, col, 14);
      }
      b.strip(x - w, z, x + w, z, lo, 2 * d, 0x736b60, 14);
      b.strip(x - w, z, x + w, z, hi, 2 * d, col, 14);
    };
    if (z !== pier) cap(-0.15, y - 1.05, 4.11, 0.53, 0xb0a694);
    cap(y - 1.18, y - 0.81, 4.21, 0.78, 0xa59988);
    for (let i = -3; i <= 3; i++) b.column(x + 1.16 * i, z, y - 0.83, 0.155, 0.31, 0.31, 0x342f2b);
  }
  // Loft the road, beams, kerbs, mesh and markings on the same longitudinal
  // sections so the lines stay on the asphalt through the changes of grade.
  for (let i = 1; i < grid.length; i++) {
    const a = grid[i - 1],
      c = grid[i],
      z = (a + c) * 0.5,
      xa = roadAxis(a),
      xc = roadAxis(c);
    const ha = roadGrade(a),
      hc = roadGrade(c);
    const face = (l: number, lo: number, r: number, hi: number, col: number, map = 16, base = false) => {
      const k = b.pts.length / 3,
        scale = map === 3 ? 2.45 : 1.82;
      const point = (x: number, y: number, d: number, u: number, v: number, light: number) => {
        b.point(
          x + u,
          y + v,
          d,
          col,
          (l === r ? y + v : u) / scale,
          d / scale,
          map === 3 ? 3 - u * 0.143 : map,
          light,
        );
      };
      point(xa, base ? 0 : ha, a, l, lo, base ? 0.52 : 1);
      point(xc, base ? 0 : hc, c, l, lo, base ? 0.52 : 1);
      point(xc, hc, c, r, hi, 1);
      point(xa, ha, a, r, hi, 1);
      b.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    face(-3.06, 0, 3.06, 0, 0x565552, 3);
    if (i % 3 === 0) face(-0.062, 0.012, 0.062, 0.012, paint, roadInk);
    if (gap(z)) {
      face(4.29, -0.46, -4.29, -0.46, 0x746e64, 14);
      for (let j = -3; j <= 3; j++) {
        const x = 1.16 * j;
        face(x - 0.147, -0.859, x - 0.147, -0.46, 0x524c44, 14);
        face(x + 0.147, -0.46, x + 0.147, -0.859, 0x443f38, 14);
        face(x + 0.31, -0.86, x - 0.31, -0.86, 0x62584f, 14);
      }
    }
    for (const s of [-1, 1]) {
      const wall = (x: number, y: number, h: number, col: number, map = 16) =>
        face(s * x, y, s * x, h, col, map);
      if (!gap(z)) face(s * 4.15, -0.14, s * 4.15, -0.05, 0xb3a996, 14, true);
      wall(4.289, -0.465, 0.139, concrete, 14);
      wall(4.295, -0.395, -0.342, 0x867969);
      wall(4.295, 0.041, 0.09, 0xe5ded1);
      wall(3.045, 0, 0.12, 0xbeb9ad, 14);
      face(s * 3.045, 0.12, s * 4.29, 0.12, 0xbcb5aa, 7);
      face(s * 2.813, 0.012, s * 2.932, 0.012, paint, roadInk);
      face(s * 3.053, 0.13, s * 3.19, 0.13, 0xe2ddd1, 14);
      if (i === 1 || i === grid.length - 1) continue;
      const mesh = screen(z),
        col = mesh ? green : steel;
      const post = (offset: number, h: number, r: number, color: number) => {
        const j = a + offset;
        b.column(roadAxis(j) + s * 4.142, j, roadGrade(j) + 0.105, h, r, r, color, 16, 6);
      };
      post(0, mesh ? 2.71 : 1.035, 0.059, col);
      if (i === grid.length - 2 || (mesh && !screen(c + 0.5))) post(c - a, mesh ? 2.71 : 1.035, 0.059, col);
      if (mesh) {
        wall(4.14, 0.12, 0.765, green);
        wall(4.145, 2.746, 2.822, top);
        face(s * 4.073, 0.765, s * 4.211, 0.765, 0x3c6b59);
        for (const y of [0.84, 1.26, 1.68, 2.1, 2.48, 2.758]) wall(4.146, y, y + 0.036, top);
        if (detailed) {
          for (let j = 1; j < 12; j++) {
            const t = a + (j * (c - a)) / 12,
              x = roadAxis(t) + s * 4.14,
              y = roadGrade(t);
            b.wall(x, t - 0.008, x, t + 0.008, y + 0.76, y + 2.777, green, 16);
          }
          for (let j = 1; j < 20; j++) wall(4.152, 0.765 + j * 0.1, 0.774 + j * 0.1, green);
        }
      } else {
        for (const y of [0.46, 0.91]) {
          wall(4.1, y, y + 0.175, 0x898e89);
          wall(4.102, y + 0.105, y + 0.139, 0xc0beb4);
          face(s * 4.095, y + 0.175, s * 4.217, y + 0.175, 0xb3bab4);
        }
      }
      if (i % 4 === 0) {
        const x = xa + s * 3.995;
        b.column(x, a, ha + 0.119, 0.573, 0.048, 0.042, 0x535550);
        b.column(x, a, ha + 0.59, 0.101, 0.049, 0.049, 0xffbb4b, 17);
      }
    }
  }
}
