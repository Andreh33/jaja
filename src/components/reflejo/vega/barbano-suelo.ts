import type { Yard } from './puebla';
// PNOA-MA · ETRS89 29N E709372 N4305593. IGN MDT05 gives 191.00 m
// across the island. Kerb, coping and ramp heights are modelled details
// below the resolution of the survey. The scene applies regional relief.
export const giroBarbano = 0.343;
const c = Math.cos(giroBarbano),
  s = Math.sin(giroBarbano);
const { abs, min, max, hypot } = Math;
export const tramo = 9.18,
  radio = 3.88,
  paseo = 0.11;
const asfalto = 0;
const umbral = 0.046;
const rebaje = 0.028;
const entrada = 4.36;
const podio = [7.8, 3.85] as const;
export const monolito = {
  x: 8.8 + Math.cos(0.332) * podio[0] - Math.sin(0.332) * podio[1],
  z: -11.78 + Math.sin(0.332) * podio[0] + Math.cos(0.332) * podio[1],
  escalones: [
    [2.74, 0.224],
    [2.028, 0.373],
  ] as const,
};
const plataforma = (x: number, z: number) => {
  const n = abs(z);
  if (n < 2.74) return paseo;
  const transversal = min(1, max(0, (abs(x - (z < 0 ? 1.12 : 0)) - 1.38) / 0.62));
  return paseo - (paseo - rebaje) * min(max((n - 2.74) / 1.14 - transversal, 0), 1);
};

export function sueloBarbano(dx: number, dz: number) {
  if (abs(dx) > 40 || abs(dz) > 33) return 0;
  const x = dx * c + dz * s,
    z = dz * c - dx * s;
  if (hypot(max(0, abs(x) - tramo), z) <= radio) {
    const r = hypot(x, z);
    if (r < 2.39) return 0.348;
    if (r < 2.96) return 0.155;
    if (hypot(x - 11.04, z + 2.36) < 0.76 || hypot(x - 10.98, z - 2.38) < 0.76) return 0.16;
    if (hypot(x + 11.26, z - 0.22) < 0.625) return 0.17;
    return plataforma(x, z);
  }
  const a = dx - monolito.x,
    b = dz - monolito.z;
  const m = max(
    abs(a * Math.cos(0.332) + b * Math.sin(0.332)),
    abs(b * Math.cos(0.332) - a * Math.sin(0.332)),
  );
  if (m < monolito.escalones[1][0] * 0.5) return monolito.escalones[1][1];
  if (m < monolito.escalones[0][0] * 0.5) return monolito.escalones[0][1];
  if (x >= -12.25 && x <= 16 && z >= -14.09 && z <= -11.41) return acceso(x, z);
  for (const [a, b, u, v, h] of aceras) if (x >= a && x <= u && z >= b && z <= v) return h;
  return 0;
}

const aceras = [
  [-19.58, -12.1, -18.48, 8.52, 0.092],
  [-18.99, 15.77, 3.94, 18.3, 0.092],
  [10.26, 14.04, 33.16, 17.26, 0.089],
  [28.8, -5.64, 32.62, 9.28, 0.089],
] as const;
function acceso(x: number, z: number) {
  const t = min(1, max(0, (abs(x - entrada) - 1.18) / 0.5));
  return 0.094 * t + umbral * min(1 - t, max(0, (-z - 11.84) / 1.36));
}

type Point = [number, number, number];
// The same thresholds drive both contact and vertices. Paint and paver
// borders live in the material so no millimetre-spaced decals compete.
export function plazaPaving(f: Yard) {
  const grey = 0xbcb7aa,
    ivory = 0xe6dbca;
  const strip = (a: number, b: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const grid = (
    xs: number[],
    zs: number[],
    height: (x: number, z: number) => number,
    col: number,
    k: number,
    edge = false,
  ) => {
    const p = (x: number, z: number): Point => [x, height(x, z), z];
    const skirt = (a: Point, b: Point) =>
      f.quad(a, b, [b[0], -0.032, b[2]], [a[0], -0.032, a[2]], 0x968e7e, 0);
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < zs.length; j++) {
        const a = p(xs[i - 1], zs[j]),
          b = p(xs[i], zs[j]),
          d = p(xs[i - 1], zs[j - 1]),
          c = p(xs[i], zs[j - 1]);
        if (Math.abs(a[1] - c[1]) > Math.abs(b[1] - d[1])) f.quad(b, c, d, a, col, k);
        else f.quad(a, b, c, d, col, k);
        if (edge) {
          if (j === 1) skirt(c, d);
          if (j === zs.length - 1) skirt(a, b);
          if (i === 1) skirt(d, a);
          if (i === xs.length - 1) skirt(b, c);
        }
      }
  };
  // Single lane bed between the five radial streets. Local subdivisions
  // follow the ground shader without a slanted triangle through the square.
  const road = (a: number, b: number, u: number, v: number) =>
    grid(
      strip(a, u, Math.ceil((u - a) / 2.5)),
      strip(b, v, Math.ceil((v - b) / 2.5)),
      () => asfalto,
      0x706d6b,
      5,
    );
  road(-19.48, -11.41, 30.23, 15.86);
  road(-18.69, -13.21, -12.25, -11.41);
  road(16, -12.46, 28.55, -11.41);
  road(30.23, 9.28, 33.14, 14.04);
  road(3.9, 15.86, 10.26, 16.9);
  for (const [a, b, u, v, h] of aceras)
    grid(strip(a, u, Math.ceil((u - a) / 2.1)), strip(b, v, 2), () => h, grey, 6, true);
  grid(
    [
      -12.25,
      -10,
      -8,
      -6,
      -4,
      -2,
      0,
      entrada - 1.68,
      entrada - 1.18,
      entrada,
      entrada + 1.18,
      entrada + 1.68,
      8,
      10,
      12,
      14,
      16,
    ],
    [-14.09, -13.2, -11.84, -11.41],
    acceso,
    0xcac0ad,
    6,
    true,
  );

  const xs = [-tramo, -7.2, -5.4, -3.6, -2, -1.38, -0.88, -0.26, 0, 1.38, 2, 2.5, 3.12, 4.7, 6.1, 7.7, tramo];
  const zs = [-radio, -2.74, -1.38, 0, 1.38, 2.74, radio];
  grid(xs, zs, plataforma, ivory, 4);
  for (const sign of [-1, 1]) {
    for (let j = 1; j < xs.length; j++) {
      const a = xs[j - 1],
        b = xs[j],
        z = sign * radio;
      f.quad([a, 0, z], [b, 0, z], [b, plataforma(b, z), z], [a, plataforma(a, z), z], grey, 7);
    }
    const cap = (a: number, r: number, h: number): Point => [
      sign * (tramo + Math.cos(a) * r),
      h,
      Math.sin(a) * r,
    ];
    for (let i = 0; i < 32; i++) {
      const a = Math.PI * (i / 32 - 0.5),
        b = Math.PI * ((i + 1) / 32 - 0.5);
      for (const r of [0, radio * 0.5]) {
        const start = sign > 0 ? a : b,
          end = sign > 0 ? b : a;
        f.quad(
          cap(end, r, paseo),
          cap(end, r + radio * 0.5, paseo),
          cap(start, r + radio * 0.5, paseo),
          cap(start, r, paseo),
          ivory,
          4,
        );
      }
      f.quad(cap(a, radio, 0), cap(b, radio, 0), cap(b, radio, paseo), cap(a, radio, paseo), grey, 7);
    }
  }
}
