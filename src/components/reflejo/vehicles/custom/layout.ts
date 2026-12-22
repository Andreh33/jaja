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
  window = '#ccff00',
  tyre = '#ddff55',
  rotor = '#1188ff',
  enamel = '#88ff11',
  projector = '#5bee66',
  mesh = '#7733cc',
  reflector = '#ff5577',
  reverse = '#88ddbb',
  backlight = '#66aaee',
  windshield = '#66eeaa',
  spokeFinish = '#66aabb',
  underglow = '#dd6699';
const keys = [
  paint,
  trim,
  roof,
  bright,
  tail,
  disc,
  carbon,
  chrome,
  dial,
  cap,
  led,
  window,
  '#00ff55',
  tyre,
  rotor,
  enamel,
  projector,
  mesh,
  reflector,
  reverse,
  backlight,
  windshield,
  spokeFinish,
  underglow,
];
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
// saloon, high-roof crossover, rear-mid-engine two-seater, city car and estate.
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
    2.633, 1.681, 0.446, 1.012, 0.109, -1.308, 1.182, -0.664, 0.314, 0.792, 0.763, 0.887, 0.031, 0.295, 0.058,
    0.295, 0.194,
  ],
  [
    2.395, 1.476, 0.379, 1.269, -0.051, -1.775, 0.827, -1.451, 0.293, 0.84, 0.801, 0.852, 0.022, 0.184,
    0.023, 0.168, 0.083,
  ],
  [
    2.902, 1.625, 0.427, 1.247, -0.159, -2.302, 0.977, -1.986, 0.117, 0.924, 0.906, 0.991, 0.022, 0.175,
    0.028, 0.154, 0.086,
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
    hatch = id === 1 || suv || id === 5 || id === 6;
  const bottom = [0.152, 0.167, 0.171, 0.207, 0.141, 0.155, 0.182][id];
  const arch = R + [0.047, 0.048, 0.052, 0.072, 0.044, 0.052, 0.056][id];
  const breadth = profile([
    [-L, W - 0.115],
    [-L + 0.085, W - 0.047],
    [J - 0.414, W - 0.012],
    [J, W],
    [J + 0.416, W - 0.023],
    [-0.086, W - flare],
    [F, W - 0.006],
    [F + 0.384, W - 0.015],
    [L - 0.085, W - 0.051],
    [L, W - 0.114],
  ]);
  const beltline = profile([
    [-L, deck - (hatch ? 0.083 : 0.117)],
    [J - 0.398, deck - 0.019],
    [J, deck],
    [-0.284, belt],
    [B, id === 4 ? 0.818 : cowl],
    [F, Math.max(cowl - 0.018, R + arch + 0.087)],
    [F + 0.364, Math.max(cowl - 0.069, R + arch + 0.021)],
    [L, cowl - (id === 4 ? 0.188 : 0.161)],
  ]);
  const baseWidth = (z: number) => breadth(z) - 0.076;
  const heel = (z: number) => {
    const distance = min(abs(z - F), abs(z - J));
    return distance > arch ? bottom : R + sqrt(max(0, arch * arch - distance * distance));
  };
  const bend = ([x, y, z]: Vec): Vec => {
    const front = z > 0,
      r = front ? rake : back;
    const side = Math.pow(max(0, (abs(x) / W - 0.124) / 0.795), 2.44);
    const k = smooth((abs(z) - L + 0.652) / 0.652);
    return [x, y, z - Math.sign(z) * k * (side * r + 0.048 * (1 - clamp(y / belt)) ** 3)];
  };
  const wall = (z: number, y: number, s: number, d = 0): Vec => {
    const t = clamp((beltline(z) - y) / (beltline(z) - bottom));
    const pin = 1 - smooth(abs(z) / 1.47);
    const sill = smooth((t - 0.81) / 0.19);
    const rocker = sin(PI * t) ** 2;
    const waist = 0.183 + 0.057 * (1 + z / L);
    const x =
      breadth(z) -
      0.076 * (1 - clamp(t / waist)) ** 3 -
      0.039 * sill -
      pin * (coupe ? 0.048 : 0.036) * rocker * (0.25 + 1.1 * t) +
      0.006 * sin(PI * t * 4.1) * (1 - t) +
      (0.008 + 0.011 * pin) * Math.exp(-((t - waist) ** 2) * 232) * smooth(t * 9) +
      d;
    return bend([s * x, y, z]);
  };
  const top = (z: number, x: number, d = 0): Vec => {
    const span = baseWidth(z);
    const side = Math.min(1, abs(x / span));
    const m = 1 - side * side;
    const rise = smooth((z - B + 0.17) / 0.5);
    const rib = 0.028 * Math.exp(-((side - 0.715) ** 2) * 69) * rise * m;
    const scoop = id === 4 ? 0.111 : coupe ? 0.061 : 0.039;
    const channel = scoop * rise * (1 - smooth((z - F - 0.184) / 0.735));
    return bend([x, beltline(z) + m * (0.049 - channel * (0.73 + 0.27 * sin(PI * side) ** 2)) + d + rib, z]);
  };
  const windowW = (z: number) => W - inset - 0.043 * ((z + 0.51) / 1.62) ** 2;
  const head = (z: number, x: number): Vec => {
    const bank = x / windowW(z),
      span = (z - (C + D) / 2) / ((D - C) / 2);
    return [x, H - 0.041 * bank ** 2 - 0.024 * bank ** 8 - (hatch ? 0.03 : 0.052) * span ** 2, z];
  };
  const doorA = dz - (coupe ? 0.481 : 0.348),
    doorB = Math.min(B - 0.096, F - arch - 0.051);
  const post = (doorA - A) / (B - A),
    end = (doorB - A) / (B - A);
  const bow = (v: number) => (hatch ? 0.065 : 0.055) * v * (1 - v) * (1 + 1.3 * v);
  const canopy = (s: number, u: number, v: number, out = 0): Vec => {
    const z = mix(A, B, u),
      zt = mix(C, D, u);
    const x = baseWidth(z),
      w = windowW(zt);
    return [
      s * (mix(x, w, v) + 0.043 * sin(v * PI) + out),
      mix(beltline(z), head(zt, w)[1], v) + bow(v),
      mix(bend([s * x, beltline(z), z])[2], zt, v),
    ];
  };
  // Both levels of detail share the wrap of the windscreen and the rear
  // glass. On a short hatch the lower edge already wraps around the tail.
  const screen = (s: number, u: number, v: number, pad = 0): Vec => {
    const z = s > 0 ? B : A,
      t = s > 0 ? D : C;
    const a = top(z, u * baseWidth(z)),
      b = head(t, u * windowW(t));
    const bulge = sin(v * PI);
    return [
      mix(a[0], b[0], v) + u * 0.043 * bulge,
      mix(a[1], b[1], v) + bow(v) + 0.029 * (1 - u * u) * bulge,
      mix(a[2], t, v) + s * ((1 - u * u) * 0.096 * bulge + pad),
    ];
  };
  const ends = (s: number, x: number, y: number, d = 0): Vec => {
    const t = clamp((y - bottom) / (beltline(s * L) - bottom));
    const roll = 0.036 * sin(t * PI) + 0.012 * sin(t * PI * 3);
    const edge = bend([x, y, s * L]);
    const x0 = abs(wall(s * L, y, 1)[0]);
    edge[2] += s * (roll * (1 - smooth((abs(x) / x0 - 0.83) / 0.17)) + d);
    return edge;
  };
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
    screen,
    head,
    doorA,
    doorB,
    post,
    end,
    ends,
  };
}
export type Layout = ReturnType<typeof layout>;
