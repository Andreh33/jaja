import type { BufferGeometry } from 'three';
import { SurfaceMesh } from './street-mesh';

export type Tilework = 'cenefa' | 'cuenca' | 'azulejos' | 'porcelain' | 'rosette' | 'bandedDrum';
type XYZ = [number, number, number];

const lapis = 0x284568,
  blue = 0x34678b,
  pine = 0x347166,
  ochre = 0xc08d45,
  bone = 0xf6ebd0;
const circle = Math.PI * 2;
const colour = [blue, pine, lapis, pine];

function arabesque(
  m: SurfaceMesh,
  x: number,
  y: number,
  z: number,
  r: number,
  spokes: number,
  hue: number,
) {
  const center = m.vertex(x, y, z + 0.013, 0.968, hue);
  for (let i = 0; i < spokes; i++) {
    const a = (circle * i) / spokes;
    const b = a + Math.PI / spokes;
    const c = b + Math.PI / spokes;
    const range = r * (0.976 + 0.049 * m.rng());
    const mid = r * 0.503;
    const inner = m.vertex(
      x + r * 0.273 * Math.cos(a),
      y + r * 0.273 * Math.sin(a),
      z + 0.009,
      0.991,
      bone,
    );
    const inner2 = m.vertex(
      x + r * 0.273 * Math.cos(c),
      y + r * 0.273 * Math.sin(c),
      z + 0.013,
      0.96,
      bone,
    );
    const start = m.vertex(x + mid * Math.cos(a), y + mid * Math.sin(a), z + 0.006, 0.93, hue);
    const end = m.vertex(x + mid * Math.cos(c), y + mid * Math.sin(c), z + 0.006, 0.96, hue);
    const outer = m.vertex(x + range * Math.cos(b), y + range * Math.sin(b), z + 0.002, 1.043, hue);
    m.tri(center, inner, inner2);
    m.face(inner, start, end, inner2);
    m.tri(start, outer, end);
  }
}

function frieze(square = false) {
  const m = new SurfaceMesh();
  const n = square ? 1 : 8;
  const row = square ? 1.081 : 1;
  for (let i = 0; i < n; i++) {
    const x = i + 0.5;
    const z = 0.011 * m.rng(),
      size = 0.487;
    const pale = i % 2 ? 0xf8f2e7 : 0xf2e5cc;
    m.flat(
      [
        [x - size, -0.5, z],
        [x + size, -0.5, z],
        [x + size, 0.5, z],
        [x - size, 0.5, z],
      ],
      0.973,
      pale,
    );
    arabesque(m, x, 0, z + 0.003, square ? 0.461 : 0.393, 8, i % 2 ? blue : pine);
    arabesque(m, x, 0, z + 0.023, 0.104, 4, ochre);
    for (const s of [-1, 1]) {
      const mid = x + 0.318 * s;
      for (const d of [-1, 1]) {
        const edge = x + 0.436 * s,
          v = 0.224 * d;
        const poly: XYZ[] = [
          [mid - 0.119 * s, 0.334 * d, z + 0.004],
          [mid + 0.016 * s, v, z + 0.013],
          [edge, v, z + 0.01],
          [edge, 0.331 * d, z + 0.003],
        ];
        m.flat(s * d > 0 ? poly : poly.reverse(), 0.914, i % 2 ? pine : blue);
      }
      arabesque(m, x + 0.428 * s, 0, z + 0.013, 0.099, 4, ochre);
    }
    for (const offset of [-0.411, 0.411]) {
      m.ribbon(
        [x - size, offset, z + 0.012],
        [x + size, offset, z + 0.012],
        0.109,
        0.951,
        [0, 0, 1],
        lapis,
      );
      m.ribbon(
        [x - size, offset, z + 0.013],
        [x + size, offset, z + 0.013],
        0.023,
        0.983,
        [0, 0, 1],
        ochre,
      );
    }
  }
  m.flat(
    [
      [0, -0.5 * row, -0.007],
      [n, -0.5 * row, -0.007],
      [n, 0.5 * row, -0.007],
      [0, 0.5 * row, -0.007],
    ],
    0.47,
    bone,
  );
  return m.finish();
}

function porcelain() {
  const m = new SurfaceMesh();
  const radius = 0.496;
  const n = 20;
  for (let i = 0; i < n; i++) {
    const a = (circle * i) / n + 0.004,
      b = (circle * (i + 1)) / n - 0.004;
    const x = radius * Math.cos(a),
      z = radius * Math.sin(a);
    const v = radius * Math.cos(b),
      w = radius * Math.sin(b);
    const tone = 0.874 + 0.127 * m.rng();
    for (let j = 0; j < 3; j++) {
      const lo = j / 3 + 0.004,
        hi = (j + 1) / 3 - 0.004;
      const glaze = colour[(i + 2 * j) % 4];
      m.flat(
        [
          [x, lo, z],
          [x, hi, z],
          [v, hi, w],
          [v, lo, w],
        ],
        tone,
        glaze,
      );
      const y = (hi + lo) * 0.5;
      const midX = 0.499 * Math.cos((a + b) * 0.5),
        midZ = 0.499 * Math.sin((a + b) * 0.5);
      m.flat(
        [
          [v * 1.005, y, w * 1.005],
          [midX, y - 0.097, midZ],
          [x * 1.005, y, z * 1.005],
          [midX, y + 0.097, midZ],
        ],
        0.916,
        i % 2 === 0 ? bone : ochre,
      );
    }
  }
  return m.finish();
}

function mosaic() {
  const m = new SurfaceMesh();
  const count = 11;
  for (let i = 0; i < count; i++)
    for (let j = 0; j < count; j++) {
      const a = i - 0.5 * (count - 1),
        b = j - 0.5 * (count - 1);
      const x = a + 0.023 * (m.rng() - 0.5),
        y = b + 0.033 * (m.rng() - 0.5);
      const r = 0.481 - 0.041 * m.rng(),
        z = 0.084 * m.rng();
      const ring = Math.max(Math.abs(a), Math.abs(b));
      const distance = Math.abs(a) + Math.abs(b);
      const ink =
        distance === 0 || distance === 5
          ? ochre
          : ring === 5
            ? lapis
            : Math.abs(a) === Math.abs(b)
              ? pine
              : distance % 2
                ? bone
                : blue;
      m.flat(
        [
          [x - r, y - r, z],
          [x + r, y - r, z - 0.017],
          [x + r, y + r, z],
          [x - r, y + r, z + 0.033],
        ],
        0.824 + 0.247 * m.rng(),
        ink,
      );
    }
  return m.finish();
}

function drum() {
  const m = new SurfaceMesh();
  const latitudes = [0, 0.089, 0.129, 0.406, 0.754, 0.898, 0.974, 1];
  const tones = [pine, ochre, lapis, blue, lapis, pine, bone];
  const steps = 48;
  for (let j = 0; j < steps; j++) {
    const a = (circle * j) / steps + 0.002,
      b = (circle * (j + 1)) / steps - 0.002;
    const x = 0.5 * Math.cos(a),
      z = 0.5 * Math.sin(a);
    const x1 = 0.5 * Math.cos(b),
      z1 = 0.5 * Math.sin(b);
    for (let k = 1; k < latitudes.length; k++) {
      const lo = latitudes[k - 1],
        hi = latitudes[k] - 0.012;
      const hue = k === 4 ? (j % 3 === 0 ? pine : bone) : tones[k - 1];
      m.flat(
        [
          [x, lo, z],
          [x, hi, z],
          [x1, hi, z1],
          [x1, lo, z1],
        ],
        0.847 + 0.151 * m.rng(),
        hue,
      );
    }
  }
  return m.finish();
}

function rose() {
  const m = new SurfaceMesh();
  const n = 24;
  const mid = m.vertex(0, 0, 0, 0.96, bone);
  for (let i = 0; i < n; i++) {
    const a = (i * circle) / n,
      b = ((i + 1) * circle) / n;
    const p = m.vertex(Math.cos(a), Math.sin(a), -0.023, 0.67, bone);
    const q = m.vertex(Math.cos(b), Math.sin(b), -0.023, 0.83, bone);
    m.tri(mid, p, q);
  }
  arabesque(m, 0, 0, 0.009, 0.92, 12, lapis);
  arabesque(m, 0, 0, 0.039, 0.41, 8, ochre);
  return m.finish();
}

export function tilework(shape: string): BufferGeometry | undefined {
  switch (shape) {
    case 'cenefa':
      return frieze();
    case 'cuenca':
      return frieze(true);
    case 'azulejos':
      return mosaic();
    case 'porcelain':
      return porcelain();
    case 'rosette':
      return rose();
    case 'bandedDrum':
      return drum();
  }
}
