import * as T from 'three';
import { Casting, type Vec } from '../casting';
import { profile, points, mix, smooth, clamp } from '../../../district/vehicles-kit';
import { dimensions } from './catalog';
export { Casting, type Vec, points, mix, smooth, clamp };
export const { PI, sin, cos, sqrt, abs, min, max } = Math;
export const Q = PI * 0.5,
  tau = 2 * PI,
  sides = [-1, 1];
export const ink = '#111417',
  rubber = '#202329',
  steel = '#888e92',
  pearl = '#d6d7ce',
  seat = '#2b2d32',
  dark = '#0b0e12';
// Unambiguous colour keys are transferred to packed per-vertex part codes.
// Ordinary materials preserve their own variation within each batch.
export const paint = '#ff00ff',
  trim = '#00ff00',
  roof = '#ffff00',
  bright = '#00ffff',
  tail = '#ff0000',
  disc = '#0000ff',
  carbon = '#ff00aa',
  chrome = '#aaff00',
  dial = '#00ff88',
  cap = '#ff8800',
  led = '#8800ff',
  window = '#ccff00';
const keys = [paint, trim, roof, bright, tail, disc, carbon, chrome, dial, cap, led, window, '#00ff55'];
const lookup = new Map(
  keys.map((hex, i) => {
    const { r, g, b } = new T.Color(hex);
    return [(Math.round(r * 255) << 16) + (Math.round(g * 255) << 8) + Math.round(b * 255), i + 1];
  }),
);
export function bake(c: Casting) {
  const g = c.finish(),
    [x, y, z, w, h, d] = g.userData.hull;
  g.scale(w, h, d);
  g.translate(x, y, z);
  const color = g.getAttribute('color'),
    a = color.array;
  const id = new Uint8Array(color.count);
  for (let i = 0; i < id.length; i++) {
    const j = i * 3;
    id[i] = lookup.get((a[j] << 16) + (a[j + 1] << 8) + a[j + 2]) ?? 0;
  }
  g.setAttribute('detail', new T.BufferAttribute(id, 1));
  g.computeBoundingSphere();
  return g;
}

// Longitudinal stations describe a fastback, short hot hatch, touring
// saloon, high-roof crossover and rear-mid-engine two-seater respectively.
// Wheelbase, track, eyes, cowl limits, roof limits, beltline, scuttle,
// decklid, wheel offset, roof inset, rear taper, nose rake and tail rake.
const frames = [
  [
    2.713, 1.608, 0.415, 1.116, -0.192, -1.709, 0.862, -0.872, 0.037, 0.846, 0.829, 0.912, 0.023, 0.264,
    0.039, 0.191, 0.116,
  ],
  [
    2.603, 1.56, 0.398, 1.194, -0.081, -1.976, 0.914, -1.684, 0.227, 0.871, 0.827, 0.941, 0.018, 0.193, 0.019,
    0.182, 0.098,
  ],
  [
    2.881, 1.626, 0.427, 1.184, -0.138, -1.789, 0.942, -1.096, 0.118, 0.913, 0.849, 0.973, 0.024, 0.219,
    0.034, 0.151, 0.117,
  ],
  [
    2.674, 1.599, 0.421, 1.358, -0.099, -2.066, 0.953, -1.696, 0.194, 1.022, 0.963, 1.067, 0.037, 0.193,
    0.027, 0.194, 0.118,
  ],
  [
    2.633, 1.681, 0.446, 0.997, 0.109, -1.234, 1.182, -0.719, 0.382, 0.783, 0.774, 0.867, 0.031, 0.311, 0.081,
    0.346, 0.161,
  ],
];
export function layout(id: number) {
  const [length, width, H, R] = dimensions[id],
    [wb, track, dx, eye, dz, A, B, C, D, belt, cowl, deck, offset, inset, flare, rake, back] = frames[id];
  const L = length / 2,
    W = width / 2,
    F = wb * 0.5 - offset,
    J = F - wb;
  const coupe = id === 0 || id === 4,
    suv = id === 3,
    hatch = id === 1 || suv;
  const bottom = [0.152, 0.167, 0.171, 0.207, 0.141][id];
  const arch = R + [0.047, 0.048, 0.052, 0.072, 0.044][id];
  const breadth = profile([
    [-L, W - 0.124],
    [J - 0.414, W - 0.026],
    [J, W],
    [J + 0.416, W - 0.023],
    [-0.086, W - flare],
    [F, W - 0.006],
    [F + 0.384, W - 0.021],
    [L, W - 0.127],
  ]);
  const beltline = profile([
    [-L, deck - 0.119],
    [J, deck],
    [-0.284, belt],
    [B, cowl],
    [F, Math.max(cowl - 0.038, R + arch + 0.066)],
    [L, cowl - (id === 4 ? 0.246 : 0.172)],
  ]);
  const baseWidth = (z: number) => breadth(z) - 0.056;
  const heel = (z: number) => {
    const distance = min(abs(z - F), abs(z - J));
    return distance > arch ? bottom : R + sqrt(max(0, arch * arch - distance * distance));
  };
  const bend = ([x, y, z]: Vec): Vec => {
    const front = z > 0,
      r = front ? rake : back;
    const side = Math.pow(max(0, (abs(x) / W - 0.206) / 0.682), 2);
    const k = smooth((abs(z) - (L - 0.552)) / 0.557);
    return [x, y - side * k * 0.021, z - Math.sign(z) * k * (side * r + 0.047 * (1 - clamp(y / belt)) ** 3)];
  };
  const wall = (z: number, y: number, s: number, d = 0): Vec => {
    const t = clamp((beltline(z) - y) / (beltline(z) - bottom));
    const pin = 1 - smooth(abs(z) / 1.393);
    const x =
      breadth(z) -
      0.049 * (1 - smooth(5.4 * t)) -
      0.02 * smooth((t - 0.876) * 8) -
      pin * 0.028 * sin(PI * t) ** 2 +
      0.006 * sin(14 * t) +
      d;
    return bend([s * x, y, z]);
  };
  const top = (z: number, x: number, d = 0): Vec => {
    const span = baseWidth(z);
    const side = Math.min(1, abs(x / span));
    const m = 1 - side * side;
    const rib = id === 4 ? -0.024 * sin(PI * side) ** 2 : 0.012 * Math.exp(-((side - 0.661) ** 2) * 172);
    return bend([x, beltline(z) + m * (0.044 + 0.022 * smooth((z - B) * 2)) + d + rib, z]);
  };
  const windowW = (z: number) => W - inset - 0.043 * ((z + 0.51) / 1.62) ** 2;
  const head = (z: number, x: number): Vec => [
    x,
    H - 0.046 * (x / windowW(z)) ** 2 - 0.034 * ((z - (C + D) / 2) / ((D - C) / 2)) ** 2,
    z,
  ];
  const doorA = dz - (coupe ? 0.481 : 0.348),
    doorB = Math.min(B - 0.096, F - arch - 0.051);
  const post = (doorA - A) / (B - A),
    end = (doorB - A) / (B - A);
  const canopy = (s: number, u: number, v: number, out = 0): Vec => {
    const z = mix(A, B, u),
      zt = mix(C, D, u);
    const x = baseWidth(z),
      w = windowW(zt);
    return [
      s * (mix(x, w, v) + 0.031 * sin(v * PI) + out),
      mix(beltline(z), head(zt, w)[1], v) + 0.007 * sin(v * PI),
      mix(z, zt, v),
    ];
  };
  const ends = (s: number, x: number, y: number, d = 0): Vec =>
    bend([x, y, s * (L + d + 0.015 * Math.sin((y - 0.171) * 12))]);
  return {
    id,
    L,
    W,
    H,
    R,
    wb,
    track,
    dx,
    eye,
    dz,
    A,
    B,
    C,
    D,
    belt,
    deck,
    F,
    J,
    coupe,
    suv,
    hatch,
    bottom,
    arch,
    heel,
    breadth,
    baseWidth,
    beltline,
    bend,
    wall,
    top,
    windowW,
    canopy,
    head,
    doorA,
    doorB,
    post,
    end,
    ends,
  };
}
export type Layout = ReturnType<typeof layout>;
