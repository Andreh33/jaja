import type { Part } from '../city';
import type { Yard, letters } from './puebla';

// Shared pedestrian-priority stretch between the two chamfers by the
// church. Estimates from P50 and P25 (Feb 2025), relative to the fountain.
// x, north walk edge, centre of setts, south walk edge. The two outside
// edges lap the original kerbs, stopping short of the portal and shop walls.
const sections = [
  [27.9, 12.35, 15.18, 19.98],
  [31.56, 9.18, 15.53, 20.25],
  [34.83, 11.14, 16.37, 20.65],
  [36.26, 12.03, 16.81, 21.63],
  [38.87, 13.66, 17.42, 21.57],
  [42.92, 15.46, 18.37, 21.86],
  [48.94, 16.01, 19.78, 22.56],
  [52.17, 17.24, 21.09, 24.62],
  [54.86, 19.18, 22.48, 25.52],
  [55.61, 19.08, 22.77, 25.84],
  [59.96, 17.73, 23.42, 26.99],
  [61.6, 17.24, 23.53, 27.19],
  [64.87, 16.25, 23.73, 27.24],
  [65.3, 19.87, 23.75, 27.24],
  [70.56, 20.14, 23.83, 27.34],
  [78.11, 17.998, 23.04, 27.42],
  [84.61, 16.117, 22.16, 27.57],
  [85.88, 15.86, 21.93, 28.64],
] as const;
export const rosarioDeck = 0.109;
const level = rosarioDeck;
const half = 1.65;
const posts = [
  [30.24, 17.65],
  [33.05, 18.19],
  [35.45, 18.72],
  [39.34, 19.5],
  [42.41, 20.23],
  [45.83, 21.04],
  [48.32, 21.63],
  [51.48, 22.94],
  [32.08, 13.43],
  [38.82, 15.28],
  [42.64, 16.3],
  [46.49, 17.12],
  [49.61, 18.04],
  [57.6, 21.04],
  [62.35, 21.59],
  [66.98, 21.76],
  [72.31, 21.59],
  [77.17, 21.12],
  [82.52, 20.34],
  [61.96, 25.53],
  [66.24, 25.88],
  [70.43, 25.82],
  [74.73, 25.39],
  [79.2, 24.83],
  [83.67, 24.26],
];
const planeTrees = [
  [36.75, 13.835],
  [44.98, 16.087],
  [49.86, 17.41],
  [60.12, 19.61],
  [64.12, 20.44],
  [74.32, 20.24],
  [79.95, 19.25],
  [84.25, 18.42],
];
export const parishPalm = [39.39, 14.67];
const pole = [30.85, 18.71];
const bin = [40.09, 19.54];

export function rosarioLevel(x: number, z: number) {
  if (x < sections[0][0] || x > sections[sections.length - 1][0] || z < 9 || z > 29) return 0;
  for (let i = 1; i < sections.length; i++) {
    const [b, n, , s] = sections[i];
    if (b < x) continue;
    const [a, m, , t] = sections[i - 1];
    const r = (x - a) / (b - a);
    return z >= m + (n - m) * r && z <= t + (s - t) * r ? level : 0;
  }
  return 0;
}

export function rosarioWalls(ox: number, oz: number): Part[] {
  const part = ([x, z]: number[], w: number, h: number): Part => ({
    x: ox + x,
    z: oz + z,
    w,
    d: w,
    h,
    y: level + h / 2,
    ry: -0.25,
    color: '#938c7f',
    surface: 'stone',
    fixed: true,
  });
  return [
    ...posts.map((p) => part(p, 0.19, 0.46)),
    part(pole, 0.09, 2.95),
    part(bin, 0.45, 0.83),
    ...planeTrees.map((p) => part(p, 0.095, 2.4)),
    part(parishPalm, 0.758, 1.31),
  ];
}

export function rosarioPaving(f: Yard) {
  f.place();
  // One continuous top, so a change of paving does not introduce a step.
  for (let i = 1; i < sections.length; i++) {
    const [a, n, u, s] = sections[i - 1],
      [b, m, v, t] = sections[i];
    const strip = (p: number, q: number, r: number, k: number, col: number, kind: number) => {
      f.quad([a, level, q], [b, level, k], [b, level, r], [a, level, p], col, kind);
    };
    strip(n, u - half - 0.14, m, v - half - 0.14, 0xb6b1a9, 18);
    strip(u - half - 0.14, u - half, v - half - 0.14, v - half, 0xcac5bb, 20);
    strip(u - half, u + half, v - half, v + half, 0x746e65, 23);
    strip(u + half, u + half + 0.14, v + half, v + half + 0.14, 0xcac5bb, 20);
    strip(u + half + 0.14, s, v + half + 0.14, t, 0xb5b0a7, 18);
  }
  const rim = [
    ...sections.flatMap(([x, n]) => [x, n]),
    ...[...sections].reverse().flatMap(([x, , , s]) => [x, s]),
  ];
  f.wall(rim, -0.02, level, 0xaca497, 20);
  f.place(40.9, 17.91, 0.236);
  f.ground([-0.77, -1.62, 0.77, -1.62, 0.77, 1.62, -0.77, 1.62], level + 0.005, 0xbab5a8, 18);
  f.place(63.53, 23.63, 0.068);
  f.ground([-0.72, -3.18, 0.72, -3.18, 0.72, 3.54, -0.72, 3.54], level + 0.005, 0xbab5a8, 18);
  for (const [x, z] of posts) {
    f.place(x, z, x > 56 ? -0.081 : 0.25);
    f.box(0, level + 0.218, 0, 0.19, 0.436, 0.19, 0xa9a499, 20);
    f.box(0, level + 0.448, 0, 0.178, 0.024, 0.178, 0xbdb7a9, 20);
    f.box(0, level + 0.015, 0, 0.215, 0.03, 0.215, 0x6a6862, 20);
  }
  f.place(bin[0], bin[1]);
  f.rod([0, level, 0], [0, 0.91, 0], 0.208, 0x747775, 11, 0.222, 12);
  f.rod([0, 0.91, 0], [0, 0.959, 0], 0.235, 0x24292a, 11, 0.2, 12);
  f.rod([0, 0.96, 0], [0, 1.028, 0], 0.211, 0x818482, 11, 0.042, 12);
  for (const [x, z] of [...planeTrees, parishPalm]) {
    f.place(x, z, x > 56 ? -0.081 : 0.234);
    f.box(0, level + 0.004, 0, 0.78, 0.014, 0.78, 0x665342, 20);
    if (x === parishPalm[0]) {
      f.rod([0, level, 0], [0, 0.8, 0], 0.412, 0xe2dbcb, 0, 0.323, 8);
      f.rod([0, 0.792, 0], [0, 0.845, 0], 0.338, 0xeae3d5, 0, 0.339, 8);
      f.rod([0, 0.837, 0], [0, 0.849, 0], 0.296, 0x513f33, 20, 0.296, 8);
      f.rod([0, 0.84, 0], [0, 1.424, 0], 0.103, 0x785030, 14, 0.118, 8);
      continue;
    }
    for (let i = -4; i <= 4; i++) {
      f.box(0.085 * i, level + 0.016, 0, 0.023, 0.014, 0.77, 0x494740);
      f.box(0, level + 0.015, 0.085 * i, 0.77, 0.014, 0.021, 0x494740);
    }
    const lean = 0.052 * Math.sin(x * 11.454);
    f.rod([0, level, 0], [lean, 1.97, 0.018], 0.052, 0x74533c, 0, 0.031);
    for (let j = 0; j < 7; j++) {
      const dx = Math.cos(j * 2.39 + x),
        dz = Math.sin(j * 2.39 + x);
      const h = 2.09 + 0.13 * (j % 3) + 0.14 * dx;
      const u = dx * 0.223 + lean,
        v = dz * 0.223;
      f.rod([lean * 0.89, 1.56 + j * 0.044, 0.01], [u, h, v], 0.019, 0x775641, 0, 0.012, 4);
      for (const s of [-1, 1]) {
        const tx = u + dx * 0.15 + s * 0.138,
          ty = h + 0.34 + 0.11 * s,
          tz = v + dz * 0.128 - s * 0.12;
        f.rod([u, h, v], [tx, ty, tz], 0.013, 0x614d39, 0, 0.006, 4);
        f.rod(
          [tx, ty, tz],
          [tx + dx * 0.13, ty + 0.24 + dz * 0.12, tz + dz * 0.09],
          0.007,
          0x725542,
          0,
          0.002,
          3,
        );
      }
    }
  }
  f.place();
}

export function rosarioSign(f: Yard, labels: ReturnType<typeof letters>) {
  f.place(pole[0], pole[1], 1.81);
  f.rod([0, level, 0], [0, 3.05, 0], 0.037, 0x75797c, 11);
  f.box(0, 2.64, 0.04, 0.81, 0.82, 0.055, 0x454947, 11);
  f.panel(0, 2.64, 0.071, 0.775, 0.778, 0xf6f3e8);
  for (const [i, t] of ['20', '2 m', '5 t', ''].entries()) {
    const x = ((i % 2) - 0.5) * 0.371,
      y = 2.64 + (0.5 - Math.floor(i / 2)) * 0.374;
    f.rod([x, y, 0.073], [x, y, 0.085], 0.169, 0xbc211f, 0, 0.169, 20);
    f.rod([x, y, 0.086], [x, y, 0.089], 0.127, 0xf7f6ec, 0, 0.127, 20);
    if (t) labels.add(f, x, y, 0.095, 0.193, 0.112, t, '#faf9ef', '#20232a', false, true);
    else {
      f.box(x - 0.034, y, 0.1, 0.125, 0.084, 0.013, 0x282e37);
      f.box(x + 0.07, y - 0.018, 0.1, 0.061, 0.055, 0.013, 0x282e37);
      for (const s of [-1, 1])
        f.rod([x + s * 0.065, y - 0.047, 0.1], [x + s * 0.065, y - 0.047, 0.114], 0.024, 0x1d2121);
    }
  }
  f.box(0, 2.028, 0.051, 0.592, 0.374, 0.043, 0x285995);
  const stroke = (x: number, y: number, a: number, b: number, r = 0.014) =>
    f.rod([x, 2 + y, 0.085], [a, 2 + b, 0.085], r, 0xfefefa);
  stroke(0.055, 0.108, 0.15, 0.173);
  stroke(0.15, 0.173, 0.24, 0.108);
  for (const x of [0.083, 0.22]) stroke(x, 0.12, x, -0.035);
  stroke(0.08, -0.035, 0.22, -0.035);
  f.rod([-0.16, 0.135 + 2, 0.08], [-0.16, 2.135, 0.098], 0.032, 0xfefefa);
  stroke(-0.16, 0.08, -0.14, -0.008, 0.026);
  for (const s of [-1, 1]) {
    stroke(-0.14, -0.008, -0.15 + s * 0.059, -0.088);
    stroke(-0.16, 0.073, -0.16 + s * 0.077, 0.037);
  }
  labels.add(f, 0, 1.765, 0.082, 0.611, 0.136, 'PREFERENCIA PEATONAL', '#fffcf0', '#283950');
  // The utility line photographed over the bank corner. The two
  // end points are fixed to the masonry and sag is baked into the span.
  f.place();
  const cable = (t: number): [number, number, number] => [
    33.72 - 4.43 * t,
    6.91 - 0.33 * t - 1.42 * t * (1 - t),
    8.06 + 13.41 * t,
  ];
  for (let i = 0; i < 10; i++) f.rod(cable(i / 10), cable((i + 1) / 10), 0.011, 0x343638, 0, 0.011, 4);
  f.place();
}
