import * as T from 'three';
import { roadInk, roadWear } from '../road-wear';
import { Yard } from './puebla';
import { almendro } from './almendro';
import type { Masking, Slice } from './masking';
import { pila, surtidores } from './herradores-fuente';

// Local metres. IGN IGR-RT 2026 centrelines, with PNOA corrections to
// island sizes, the divided junction on Progreso and the oval by Cabrilla.
// [name, centre, inner edge of carriageway, outer edge, half-depth ratio]
type Circle = [string, number, number, number, number, number];
const sites: Circle[] = [
  ['Estrebedes', 2963.25, -1235.21, 5.51, 12.83, 1],
  ['Trilladores', 4743.66, -1006.09, 9.78, 22.17, 1],
  ['San Pedro', 4389.12, -360.19, 3.52, 10.76, 1],
  ['Dolores Núñez', 3111.68, -221.65, 11.22, 18.22, 1],
  ['Agustina de Aragón', 3279.57, -159.68, 10.84, 17.92, 1],
  ['Centro de Salud', 3123.67, 115.34, 10.33, 19.41, 1],
  ['Avenida de Europa', 3770.73, 164.6, 14.61, 23.93, 1],
  ['Encina', 3320.29, 480.69, 6.84, 13.93, 1],
  ['Mujer', 3028.62, 505.29, 6.91, 15.92, 1],
  ['Lope de Vega', 2668.39, 644.63, 7.28, 14.64, 1],
  ['Almendro', 3209.57, 836.57, 33.42, 41.93, 1.296],
  ['Herradores', 2757.51, 1014.22, 6.47, 14.11, 0.604],
  ['Merco', 4060.79, 1073.45, 21.13, 30.77, 1],
  ['Alcornoque', 3381.22, 1163.7, 10.24, 18.11, 1],
  ['Calzada Romana', 2859.04, 1216.69, 11.14, 18.74, 1],
  ['Carmen Amigo', 1738.96, 1591.84, 8.91, 21.68, 1],
  ['Progreso', 4303.9, -344.27, 10.47, 15.16, 1],
  ['Marqués de la Vega', 2868.73, 545.41, 3.26, 8.35, 0.683],
];

// Match the raised surface that spans the four old pavement corners.
export function herradoresLevel(x:number,z:number){
  if(Math.abs(x-2757.51)>14.11 || Math.abs(z-1014.22)>8.53)return;
  const r=Math.hypot(x-2757.51,(z-1014.22)/.604);
  if(r<6.47)return r>6.13?.326:.295;
  if(r<=14.11)return .094;
}

export function enGlorieta(x: number, z: number) {
  for (const [, u, v, , r, s] of sites) {
    if (Math.abs(x - u) > r + 0.35) continue;
    if ((x - u) ** 2 + ((z - v) / s) ** 2 < (r + 0.35) ** 2) return true;
  }
  return false;
}

type Stop = [number, number, number, number];
const { sin, cos, PI } = Math,
  tau = 2 * PI;
const sides = [-1, 1];
const cream = 0xe7ddc9,
  ink = 0x32342f,
  granite = 0xb3aa99,
  iron = 0x62615b,
  rust = 0xa96036,
  bronze = 0x5a4a39;
const top = 0.326;
export const rotondas: Stop[] = [];
for (const [name, x, z, r, , aspect] of sites) {
  if (name === 'Progreso') {
    for (const s of sides)
      for (const d of [-3, 0, 3]) rotondas.push([x + s * 6.28 - 0.18 * d, z + s * 1.14 + d, 2.52, top]);
  } else if (name === 'Almendro') {
    // Smooth overlap of discs fitted inside a north-south ellipse.
    rotondas.push([x, z, r, top]);
    for (const s of sides)
      for (let i = 1; i <= 5; i++) {
        const shift = i * 3.1;
        rotondas.push([
          x,
          z + s * shift,
          Math.min(r * aspect - shift, r * Math.sqrt(1 - (shift / r) ** 2 / (aspect ** 2 - 1))),
          top,
        ]);
      }
  } else if (aspect < 1) {
    if(name==='Herradores') for(let i=-3;i<=3;i++) rotondas.push([x+i*.97,z,1.399,.889]);
    for (const k of [-0.54, -0.27, 0, 0.27, 0.54])
      rotondas.push([x + k * r, z, r * aspect * (1 - k * k * 0.96), top]);
  } else rotondas.push([x, z, r, top]);
}
type V = [number, number, number];
const pavement = 1,
  turf = 2,
  metal = 3,
  reflector = 4,
  baked = 5,
  soil = 6;
const fill = (id: number) =>
  id === 1 || id === 6 || id === 12 || id === 15 || id === 17 ? 0xba9a72 : 0x768747;
function roadbed(f: Yard, site: Circle, id: number, mobile: boolean) {
  const [, , , r, outer, ratio] = site;
  const roadY=id===11?.094:.0395;
  const n = id === 10 ? 256 : Math.max(36, Math.ceil((r * (mobile ? 3 : 4)) / 2) * 2);
  const p = (a: number, l: number, y: number): V => [cos(a) * l, y, sin(a) * l * ratio];
  const band = (a: number, b: number, l: number, h: number, m: number, k: number, c: number, kind = 0) =>
    f.quad(p(a, l, h), p(b, l, h), p(b, m, k), p(a, m, k), c, kind);
  const split = id === 16;
  const green = id === 10 ? 0xc3a17a : fill(id);
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      b = ((i + 1) * tau) / n;
    // The resurfacing lies above old lane joints and below the curb.
    band(a, b, split ? 0.001 : r - 0.18, roadY, outer, roadY, 0x555559, pavement);
    if (split) continue;
    const tone = id === 10 ? (i % 2 ? 0xb44234 : 0xe7ded2) : i % 2 ? granite : cream;
    if (id === 5 || id === 6 || id === 12 || id === 8 || id === 11 || id === 13 || id === 14) {
      band(a, b, r + 0.288, roadY+.0055, r + 0.403, roadY+.0055, cream, roadInk);
      if (i % 2 === 0 && outer - r > 8.34)
        band(a, b, (outer + r) * 0.5, 0.046, (outer + r) * 0.5 + 0.105, 0.046, 0xd7d4cb, roadInk);
    }
    band(a, b, r, 0.04, r - 0.056, top - 0.036, id === 5 && i % 2 ? ink : tone);
    band(a, b, r - 0.056, top - 0.036, r - 0.092, top, tone);
    band(a, b, r - 0.092, top, r - 0.34, top, tone);
    band(a, b, r - 0.34, top, r - 0.398, top - 0.031, iron);
    if (id===10) {
      // Shorten the radial wedges on the large oval. Sharing more than
      // forty metres between only two vertices left the tree roots aloft.
      const shell=r-.398;
      for(let j=0;j<9;j++)
        band(a,b,shell*(9-j)/9,top-.031,Math.max(.001,shell*(8-j)/9),top-.031,green,soil);
    } else band(a, b, r - 0.398, top - 0.031, 0.001, top - 0.031, green, green === 0x768747 ? turf : soil);
  }
  if (split) {
    // Progreso runs along the diameter between two planted medians.
    f.place(0, 0, 0.188);
    for (const s of sides) {
      const path: number[] = [];
      for (let j = 0; j <= 24; j++) {
        const a = 1.145 * (1 - j / 12);
        path.push(s * r * cos(a), s * r * sin(a));
      }
      f.prism(path, 0.04, top, granite);
      f.ground(
        path.map((u) => u * 0.933),
        top + 0.008,
        0x788451,
        turf,
      );
      for (let j = -1; j < 2; j++) f.box(s * 4.697, 0.367, j * 4.16, 0.037, 0.074, 2.82, cream);
    }
    f.place();
  }
}

function pot(f: Yard, x: number, z: number, scale: number) {
  const profile = [
    [0, 0.38],
    [0.21, 0.554],
    [0.73, 0.723],
    [1.128, 0.743],
    [1.487, 0.619],
    [1.62, 0.414],
    [1.74, 0.317],
    [1.8, 0.423],
    [1.88, 0.411],
  ];
  for (let i = 1; i < profile.length; i++) {
    const [a, r] = profile[i - 1],
      [b, q] = profile[i];
    f.rod(
      [x, top + a * scale, z],
      [x, top + b * scale, z],
      r * scale,
      i === 6 ? 0x874329 : rust,
      baked,
      q * scale,
      16,
    );
  }
  f.rod(
    [x, top + scale * 1.877, z],
    [x, top + scale * 1.888, z],
    scale * 0.329,
    0x463323,
    0,
    scale * 0.331,
    16,
  );
}
function stoneWell(f: Yard) {
  f.rod([0, 0.297, 0], [0, 0.471, 0], 3.474, 0xc3b89e, 0, 3.349, 34);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 18; i++) {
      const a = ((i + j * 0.5) * tau) / 18;
      f.place(1.47 * cos(a), 1.47 * sin(a), a);
      f.box(0, 0.61 + j * 0.29, 0, 0.326, 0.28, 0.501, i % 3 ? 0xad9682 : 0xc2aa8c);
    }
  f.place();
  f.rod([0, 1.446, 0], [0, 1.612, 0], 1.759, granite, 0, 1.736, 32);
  f.rod([0, 1.616, 0], [0, 1.627, 0], 1.223, 0x302a22, 0, 1.206, 32);
  // Two municipal officers on either side of the well recall the local arms.
  for (const s of sides) {
    f.place(2.76 * s, 0.56, -s * 0.631);
    for (const a of sides) {
      f.rod([a * 0.157, 0.458, 0.046], [a * 0.141, 1.306, 0], 0.095, bronze, metal, 0.132);
      f.rod([a * 0.232, 2.009, 0], [a * 0.389, 1.684, 0.155], 0.119, bronze, metal, 0.098);
      f.rod([a * 0.389, 1.684, 0.155], [a * 0.413, 1.787, 0.387], 0.098, bronze, metal, 0.059);
    }
    f.rod([0, 0.979, 0], [0, 1.624, 0], 0.408, bronze, metal, 0.218, 10);
    f.rod([0, 1.548, 0], [0, 2.059, 0], 0.236, bronze, metal, 0.318, 10);
    f.rod([0, 2.046, 0], [0, 2.353, 0], 0.114, bronze, metal, 0.177, 9);
    f.rod([0, 2.336, 0], [0, 2.379, 0], 0.29, bronze, metal, 0.31, 12);
    f.rod([0, 2.361, 0], [0, 2.527, 0], 0.21, bronze, metal, 0.14, 9);
    f.rod([s * 0.413, 0.484, 0.39], [s * 0.413, 2.739, 0.39], 0.029, bronze, metal);
    f.rod([s * 0.413, 2.731, 0.39], [s * 0.413, 2.863, 0.39], 0.072, 0xb39351, metal, 0.031);
  }
  f.place();
}

// Playable surfaces above the curb. Keep the polygonal island separate
// from the narrow obstacles so people can step on it and walk around them.
for (const [id, x, z, r, h] of [
  [0, -0.691, 0.39, 0.66, 2.351],
  [0, 0.829, -0.61, 0.495, 1.71],
  [2, 0, 0, 0.283, 4.73],
  [3, 0, 0, 0.861, 2.699],
  [5, 0, 0, 1.712, 1.612],
  [5, -2.76, 0.56, 0.365, 2.32],
  [5, 2.76, 0.56, 0.365, 2.32],
  [5, -5.183, -1.84, 0.249, 3.913],
  [5, 5.183, -1.84, 0.249, 3.913],
  [6, 0, 0, 1.131, 2.782],
  [6, -0.877, 1.261, 1.49, 2.92],
  [6, 0.877, -1.261, 1.497, 3.126],
  [8, 0, 0, 1.31, 0.692],
  [8, 0, 0, 0.584, 5.221],
  [16, -6.66, -1.26, 0.248, 3.01],
  [16, -7.176, 2.841, 0.248, 2.944],
  [16, 6.763, 1.077, 0.292, 5.548],
  [17, 0, 0, 0.069, 2.844],
])
  rotondas.push([sites[id][1] + x, sites[id][2] + z, r, h]);
for (let j = 0; j < 20; j++) {
  const a = (tau * (j + 0.5)) / 20;
  rotondas.push([sites[10][1] + 26.312 * cos(a), sites[10][2] + 34.157 * sin(a), 0.25, 3.1]);
}

// Tractor on concrete plinths, facing south-east over the EX-209.
function farm(f: Yard, mobile: boolean) {
  f.place(0, 0, 0.62);
  const red = 0x9b4431,
    paint = 0xb65534,
    black = 0x2a2923,
    steel = 0x948778;
  for (const s of sides) {
    f.box(0, 0.633, s * 1.52, 3.291, 0.649, 1.52, granite);
    f.box(0, 0.956, s * 1.52, 3.412, 0.097, 1.556, 0xcac1b2);
  }
  f.box(0, 1.99, 0, 1.044, 0.539, 4.562, red);
  const wheel = (s: number, z: number, r: number, w: number) => {
    const x = s * 1.124,
      y = 1.002 + r,
      n = mobile ? 18 : 26;
    f.rod([0, y, z], [x, y, z], 0.163, iron, metal);
    f.rod([x - s * w * 0.5, y, z], [x + s * w * 0.5, y, z], r, black, 0, r, n);
    const a = x + s * w * 0.5;
    f.rod([a, y, z], [a + s * 0.043, y, z], r * 0.677, 0x3e3a32, 0, r * 0.581, n);
    f.rod([a + s * 0.05, y, z], [a + s * 0.08, y, z], r * 0.584, 0xd1bb93, metal, r * 0.541, n);
    f.rod([a + s * 0.08, y, z], [a + s * 0.151, y, z], r * 0.356, paint, metal, r * 0.267, 13);
    for (let j = 0; j < n; j++) {
      const k = (tau * j) / n;
      if (j % 3 === 0)
        f.rod(
          [a + s * 0.138, y + 0.25 * r * sin(k), z + 0.25 * r * cos(k)],
          [a + s * 0.169, y + 0.25 * r * sin(k), z + 0.25 * r * cos(k)],
          0.035,
          steel,
          metal,
          0.029,
          5,
        );
      f.rod(
        [x - s * w * 0.49, y + r * sin(k - 0.051), z + r * cos(k - 0.051)],
        [x + s * w * 0.49, y + r * sin(k + 0.047), z + r * cos(k + 0.047)],
        0.056,
        0x36332f,
        0,
        0.055,
        4,
      );
    }
  };
  for (const s of sides) {
    wheel(s, -1.521, 1.032, 0.644);
    wheel(s, 1.531, 0.686, 0.41);
    f.box(s * 0.833, 2.966, -1.554, 0.256, 0.157, 1.861, red);
    f.box(s * 1.136, 3.148, -1.55, 0.775, 0.076, 1.582, paint);
    f.box(s * 0.78, 1.768, -0.588, 0.62, 0.103, 0.436, black);
    f.box(s * 0.492, 2.535, 1.069, 0.05, 0.101, 2.267, cream);
    f.rod([s * 0.537, 2.598, 2.218], [s * 0.537, 2.598, 2.398], 0.132, iron, metal);
    f.rod([s * 0.537, 2.598, 2.407], [s * 0.537, 2.598, 2.426], 0.108, cream, reflector);
  }
  f.box(0, 2.576, 1.113, 0.978, 0.787, 2.381, paint);
  f.box(0, 2.958, 1.113, 0.903, 0.153, 2.343, red);
  f.box(0, 2.468, 2.314, 0.813, 0.774, 0.042, black);
  for (let i = -5; i <= 5; i++) f.box(i * 0.069, 2.47, 2.351, 0.026, 0.713, 0.029, steel);
  f.box(0, 1.751, 2.4, 1.401, 0.144, 0.271, iron);
  f.rod([0.241, 2.984, 1.663], [0.241, 4.112, 1.663], 0.069, ink, metal);
  f.rod([0.241, 3.294, 1.663], [0.241, 3.827, 1.663], 0.103, iron, metal);
  f.box(0, 2.779, -1.342, 0.715, 0.134, 0.679, black);
  f.box(0, 3.038, -1.621, 0.716, 0.53, 0.136, black);
  f.rod([0, 2.515, -0.136], [0, 3.12, -0.541], 0.032, black);
  f.ring(0, 3.12, -0.541, 0.263, 0.043, black, 0, 16);
  for (const s of sides) f.rod([s * 0.677, 2.697, -1.968], [s * 0.677, 4.197, -1.968], 0.075, iron, metal);
  f.rod([-0.677, 4.197, -1.968], [0.677, 4.197, -1.968], 0.073, iron, metal);
  f.place();
  // Furrows and corn tassels are an interpretation of the agricultural display.
  for (const s of sides)
    for (let k = 0; k < 4; k++) {
      const x = s * (4.267 + k * 0.957);
      f.box(x, 0.349, 0, 0.531, 0.117, 12.453, 0x97683c, soil);
      const n = mobile ? 7 : 13;
      for (let j = 0; j < n; j++) {
        const z = 11.81 * (j / (n - 1) - 0.5),
          h = 1.061 + 0.482 * f.random();
        f.rod([x, 0.351, z], [x, h, z], 0.031, 0xbd963a, 0, 0.014, 4);
        for (const a of sides)
          f.rod([x, 0.524, z], [x + 0.328 * a, h - 0.293, z + 0.21], 0.081, 0x7d8838, 0, 0.003, 4);
        f.rod([x, h - 0.304, z], [x, h + 0.044, z], 0.057, 0xe3b448, 0, 0.018, 5);
      }
    }
}

// Original folded steel figure rather than a scan of Juan Collado's sculpture.
function tribute(f: Yard) {
  f.rod([0, 0.31, 0], [0, 0.693, 0], 1.382, granite, 0, 1.294, 20);
  for (const s of sides) {
    const u = (t: number, l: number): V => [
      s * (0.138 + 0.373 * Math.pow(1 - t, 2) + 0.55 * Math.max(0, t - 0.65) + 0.189 * Math.sin(t * 7.421)) +
        l * 0.145,
      0.689 + 4.96 * t,
      l * (0.251 + 0.11 * Math.cos(8 * t)) + 0.39 * Math.sin(5.43 * t),
    ];
    for (let j = 0; j < 21; j++) {
      const a = j / 21,
        b = (j + 1) / 21;
      f.quad(u(a, -1), u(a, 1), u(b, 1), u(b, -1), s > 0 ? 0x9c5e40 : 0x7b4734, metal);
      f.rod(u(a, -1), u(b, -1), 0.027, 0xc47a53, metal, 0.027, 4);
      if (j > 4 && j < 15)
        f.quad(u(a, 1), [0, u(a, 1)[1], u(a, 1)[2]], [0, u(b, 1)[1], u(b, 1)[2]], u(b, 1), 0x6a4836, metal);
    }
    f.rod(u(0.708, 0.21), [s * 1.149, 4.912, 0.173], 0.155, 0xb36748, metal, 0.086);
    f.rod([s * 1.149, 4.912, 0.173], [s * 1.788, 5.974, 0.52], 0.081, 0x9e5e3a, metal, 0.023);
  }
  f.rod([0, 4.172, -0.34], [0, 4.872, -0.311], 0.149, 0x985032, metal, 0.191, 13);
  f.rod([0, 4.704, -0.322], [0, 5.23, -0.279], 0.286, 0xbf713c, metal, 0.318, 16);
  f.rod([0, 5.21, -0.284], [0, 5.387, -0.271], 0.319, 0x9c5e40, metal, 0.164, 16);
  f.ring(0, 0.323, 0, 6.419, 1.043, 0xe4dcc8, 0, 56);
}

// Extruded, double-sided letters work from both approaches without a font atlas.
const strokes: number[][][] = [
  [
    [0, 0, 0, 1],
    [0, 1, 0.41, 0.42],
    [0.41, 0.42, 0.82, 1],
    [0.82, 1, 0.82, 0],
  ],
  [
    [0.13, 0, 0.67, 0],
    [0.13, 1, 0.67, 1],
    [0, 0.124, 0, 0.876],
    [0.8, 0.124, 0.8, 0.876],
    [0, 0.124, 0.13, 0],
    [0, 0.876, 0.13, 1],
    [0.67, 1, 0.8, 0.876],
    [0.67, 0, 0.8, 0.124],
  ],
  [
    [0, 0, 0, 1],
    [0, 1, 0.74, 0],
    [0.74, 0, 0.74, 1],
  ],
  [
    [0, 1, 0.71, 1],
    [0.355, 1, 0.355, 0],
  ],
  [[0.202, 0, 0.202, 1]],
  [
    [0, 0.274, 0.14, 0],
    [0.14, 0, 0.501, 0],
    [0.501, 0, 0.633, 0.155],
    [0.633, 0.155, 0.633, 1],
  ],
];
function letters(f: Yard, angle: number, distance: number, h: number) {
  for (const s of sides) {
    const a = angle + (s > 0 ? 0 : PI);
    f.place(-distance * sin(a), distance * cos(a), a);
    f.box(0, 0.443, 0, h * 6.678, 0.287, 0.616, 0x5c564d);
    let u = -3.22;
    for (const k of [0, 1, 2, 3, 4, 5, 1]) {
      for (const [x, y, X, Y] of strokes[k]) {
        const x0 = (x + u) * h,
          x1 = (X + u) * h,
          y0 = 0.632 + y * h,
          y1 = 0.632 + Y * h;
        const len = Math.hypot(x1 - x0, y1 - y0),
          dx = (x1 - x0) / len,
          dz = (y1 - y0) / len;
        const c = 0xf5ebd6;
        const pt = (d: number, s: number, v: number): V => [x0 + d * dx - s * dz, y0 + d * dz + s * dx, v];
        const a = -h * 0.039,
          b = len + h * 0.039,
          t = h * 0.093;
        for (const dir of sides) {
          const u = t * dir;
          f.quad(pt(a, -t, u), pt(b, -t, u), pt(b, t, u), pt(a, t, u), c, reflector);
          f.quad(pt(a, u, -t), pt(a, u, t), pt(b, u, t), pt(b, u, -t), 0xe2d8be);
          const d = dir < 0 ? a : b;
          f.quad(pt(d, -t, -t), pt(d, t, -t), pt(d, t, t), pt(d, -t, t), c);
        }
      }
      u += [1.147, 1.108, 1.072, 0.918, 0.502, 0.943][k];
    }
  }
  f.place();
}

function garden(f: Yard, leaves: Yard, uv: number[], id: number, mobile: boolean, slices: Slice[]) {
  const r = sites[id][3],
    scale = sites[id][5];
  function tuft(x: number, y: number, z: number, w: number, h: number, olive = false) {
    const n = Math.floor((mobile ? 34 : 66) * (h < 1 ? 0.41 : 1));
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        u = ((i + 0.5) / n) * 2 - 1;
      const R = Math.sqrt(1 - u * u) * (0.49 + 0.51 * f.random()) * w;
      const px = x + R * sin(a),
        pz = z + R * cos(a),
        py = y + u * h,
        H = 0.57 * h;
      const dx = 0.62 * w * cos(a),
        dz = -0.62 * w * sin(a);
      const tone = olive ? 0xa9bbc0 : u > 0.22 ? 0xd4e7a9 : u < -0.36 ? 0x657961 : 0x9bbd88;
      leaves.quad(
        [px - dx, py - H, pz - dz],
        [px + dx, py - H, pz + dz],
        [px + dx + 0.29 * w * sin(a), py + H, pz + dz + 0.29 * w * cos(a)],
        [px - dx + 0.34 * w * sin(a), py + H, pz - dz + 0.34 * w * cos(a)],
        tone,
        0,
        0.687,
      );
      const u0 = olive ? 0.503 : 0.003;
      uv.push(u0, 0.504, u0 + 0.49, 0.504, u0 + 0.49, 0.994, u0, 0.994);
    }
  }
  function tree(x: number, z: number, h: number, olive = false) {
    f.rod([x, 0.281, z], [x, 0.373, z], 0.871, 0x806752, soil, 0.81, 12);
    f.rod([x, 0.32, z], [x, 0.49 * h, z], 0.259, 0x675143, baked, 0.168, 8);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      f.rod(
        [x, h * 0.399, z],
        [x + h * 0.203 * cos(a), h * 0.622, z + h * 0.203 * sin(a)],
        0.116,
        0x69543e,
        baked,
        0.047,
      );
    }
    tuft(x, h * 0.702, z, h * (olive ? 0.496 : 0.406), h * 0.257, olive);
  }
  function palm(x: number, z: number, h: number) {
    for (let j = 0; j < 20; j++) {
      const radius = 0.242 + 0.132 * (j / 20) ** 6;
      f.rod(
        [x, 0.31 + (h * j) / 20, z],
        [x, 0.33 + (h * (j + 1)) / 20, z],
        radius,
        j % 3 ? 0x947154 : 0x745232,
        baked,
        radius + 0.081,
        8,
      );
    }
    const n = mobile ? 16 : 25;
    for (let i = 0; i < n; i++) {
      leaves.place(x, z, i * 2.39996);
      const p = (a: number, t: number): V => [
        (0.66 - 0.189 * a) * t,
        h + 0.286 + 3.46 * a - (1.14 + (i / n) * 4.52) * a * a - 0.24 * Math.abs(t),
        a * (2.051 + (i / n) * 1.541),
      ];
      for (let j = 0; j < 6; j++)
        for (const s of sides) {
          const a = j / 6,
            b = (j + 1) / 6,
            v = 0.005 + 0.487 * a,
            V = 0.005 + 0.487 * b,
            U = 0.25 + 0.244 * s;
          leaves.quad(p(a, s), p(a, 0), p(b, 0), p(b, s), 0xc7da94, 0, 0.74);
          uv.push(U, v, 0.25, v, 0.25, V, U, V);
        }
    }
    leaves.place();
  }
  function cross(a: number, w: number) {
    for (let i = 0; i < 2; i++) {
      f.place(0, 0, a + i * PI * 0.5);
      f.box(0, 0.302 + 0.004 * i, 0, (r - 0.33) * 2 * (i ? scale : 1), 0.019, w, 0xdcc395, soil);
    }
    f.place();
  }
  const dais = (size: number, h: number) => {
    f.rod([0, 0.293, 0], [0, h, 0], size, granite, 0, size - 0.07, 32);
    f.ring(0, h + 0.016, 0, size - 0.047, 0.295, cream, 0, 32);
  };
  switch (id) {
    case 0:
      dais(2.437, 0.339);
      pot(f, -0.691, 0.39, 1.08);
      pot(f, 0.829, -0.61, 0.737);
      break;
    case 1:
      dais(2.11, 0.465);
      f.box(0, 0.6, 0, 1.864, 0.353, 1.132, cream);
      break;
    case 2:
      dais(2.649, 0.353);
      palm(0, 0, 4.663);
      break;
    case 3:
      cross(0.41, 2.4);
      dais(2.14, 0.344);
      pot(f, 0, 0, 1.264);
      for (const s of sides) tree(3.21 * s, 6.42 * s, 4.328);
      break;
    case 4:
    case 9:
      if (id === 9) cross(0.32, 1.648);
      for (let j = 0; j < 3; j++) {
        const a = 2.094 * j + 0.987,
          x = 0.59 * r * cos(a),
          z = 0.59 * r * sin(a);
        tree(x, z, 5.683 + 0.572 * j);
        tuft(-x, 0.798, -z, 1.253, 0.52);
      }
      break;
    case 5:
      stoneWell(f);
      letters(f, 0.08, 6.11, 1.261);
      for (const s of sides) tree(5.183 * s, -1.84, 7.608);
      break;
    case 6:
      farm(f, mobile);
      break;
    case 7:
      f.ring(0, 0.368, 0, 4.683, 0.381, granite);
      dais(1.411, 0.43);
      tuft(0, 1.327, 0, 1.981, 0.92);
      break;
    case 8:
      tribute(f);
      break;
    case 10:
      almendro(f, mobile, slices);
      break;
    case 11:
      pila(f, mobile);

      break;
    case 12:
      letters(f, 0.121, 10.54, 2.38);
      for (let j = -2; j <= 2; j++) tree(6.328 * j, 2.711 * (j % 2), 4.935 + f.random(), true);
      break;
    case 13:
      f.box(0, 0.463, 0, 5.141, 0.342, 2.942, cream);
      for (const s of sides) {
        f.box(s * 2.37, 0.863, 0, 0.164, 0.452, 0.324, iron, metal);
        f.box(s * 2.37, 1.125, 0, 0.211, 0.116, 0.395, cream, reflector);
      }
      break;
    case 14:
      for (let i = 0; i < 3; i++) {
        const a = 2.094 * i + 1.84,
          x = 4.2 * cos(a),
          z = 4.2 * sin(a);
        f.ring(x, 0.32, z, 1.73, 0.26, cream);
        palm(x, z, 4.42 + i * 0.786);
      }
      break;
    case 15:
      f.ring(0, 0.3, 0, 6.814, 0.61, 0xaf8e60, soil);
      break;
    case 16:
      tree(-6.66, -1.26, 5.36);
      tree(-7.176, 2.841, 4.049);
      palm(6.763, 1.077, 5.27);
      break;
    case 17:
      dais(1.124, 0.451);
      f.rod([0, 0.45, 0], [0, 2.921, 0], 0.067, iron, metal);
      f.rod([0, 2.587, -0.036], [0, 2.587, 0.036], 0.369, 0x225689, 0, 0.369, 20);
      for (let j = 0; j < 3; j++) {
        const a = j * 2.094;
        f.rod(
          [0.241 * sin(a), 2.587 + 0.241 * cos(a), 0.041],
          [0.241 * sin(a + 0.987), 2.587 + 0.241 * cos(a + 0.987), 0.041],
          0.028,
          cream,
          reflector,
        );
      }
      break;
  }
}

function surface() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.791, side: T.DoubleSide, vertexColors: true });
  mat.userData.vegaPaving = true;
  mat.customProgramCacheKey = () => 'vega-circles-2';
  mat.onBeforeCompile = (s) => {
    const varying = 'varying vec4 vIsland;\n';
    s.vertexShader =
      'attribute float coat;\n' +
      varying +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vIsland=vec4(position,coat);',
      );
    s.fragmentShader =
      varying +
      roadWear +
      `
float islandSeed(vec2 q){
 vec3 v=fract(q.xyx*vec3(.11331,.13456,.12154));
 v+=dot(v,v.zxy+31.214);
 return fract((v.x+v.z)*v.y);
}
float islandGrain(vec2 q){
 vec2 a=floor(q),p=fract(q);p*=p*(3.-2.*p);
 return mix(mix(islandSeed(a),islandSeed(a+vec2(1.,0.)),p.x),
 mix(islandSeed(a+vec2(0.,1.)),islandSeed(a+1.),p.x),p.y);
}
` +
      s.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
#include <metalnessmap_fragment>
{
 int face=int(vIsland.w+.5);
 vec2 p=vIsland.xz+.48*vIsland.y;
 float broad=islandGrain(p*1.73)-.5;
 float grains=islandGrain(p*13.19)-.5;
 float mist=(islandSeed(floor(p*87.3))-.5)*(1.-smoothstep(.007,.062,length(fwidth(p))));
 diffuseColor.rgb*=1.+broad*.086+grains*.12+.19*mist;
 if(face==${roadInk})diffuseColor.rgb=trafficPaint(diffuseColor.rgb,vIsland.xz);
 if(face==1) {
  float r=length(p);
  float tread=sin(r*2.85+.22*broad)+.37*sin(r*6.86);
  diffuseColor.rgb*=.986+tread*.05+grains*.193;
 }
 if(face==2||face==6){
  diffuseColor.rgb*=1.+grains*.43+broad*.47+mist*.29;
  diffuseColor.r*=1.+broad*.285;
 }
 if(face==3){metalnessFactor=.494;roughnessFactor=.367;}
 if(face==4)totalEmissiveRadiance+=diffuseColor.rgb*.587;
 if(face==5)diffuseColor.rgb*=.946+.054*sin(vIsland.y*87.2+grains*.55);
}
`,
      );
  };
  return mat;
}
export function glorietas(mobile: boolean, canopy: T.Texture, masks?: Masking): T.Group[] {
  return sites.map((site, id) => {
    const group = new T.Group();
    group.position.set(site[1], 0, site[2]);
    group.name = site[0];
    const f = new Yard(),
      leaves = new Yard(),
      uv: number[] = [];
    roadbed(f, site, id, mobile);
    const slices: Slice[] = [];
    garden(f, leaves, uv, id, mobile, slices);
    if (id === 11) surtidores(group, mobile);
    const mesh = new T.Mesh(f.finish(), surface());
    masks?.indexed(mesh, slices);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    if (uv.length) {
      const foliage = leaves.finish();
      foliage.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const crown = new T.Mesh(
        foliage,
        new T.MeshStandardMaterial({
          roughness: 0.866,
          emissive: 0x26301c,
          vertexColors: true,
          side: T.DoubleSide,
          map: canopy,
          alphaTest: 0.34,
        }),
      );
      crown.castShadow = crown.receiveShadow = true;
      group.add(crown);
    }
    return group;
  });
}
