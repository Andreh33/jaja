import type { BufferGeometry } from 'three';
import { SurfaceMesh } from './street-mesh';

export type HarbourSteel = 'broadFlange' | 'magnet' | 'loadCase';
type XYZ = [number, number, number];

function broadFlange() {
  const m = new SurfaceMesh();
  const profile = [
    [-0.49, 0],
    [-0.5, 0.033],
    [-0.486, 0.136],
    [-0.461, 0.151],
    [-0.116, 0.164],
    [-0.046, 0.212],
    [-0.046, 0.792],
    [-0.094, 0.836],
    [-0.466, 0.845],
    [-0.493, 0.863],
    [-0.498, 0.964],
    [-0.479, 1],
    [0.478, 1],
    [0.497, 0.984],
    [0.491, 0.866],
    [0.466, 0.851],
    [0.122, 0.841],
    [0.049, 0.787],
    [0.049, 0.219],
    [0.111, 0.176],
    [0.464, 0.161],
    [0.494, 0.136],
    [0.499, 0.016],
    [0.489, 0],
  ];
  for (let i = 0; i < profile.length; i++) {
    const [x, y] = profile[i],
      [v, w] = profile[(i + 1) % profile.length];
    const main = i === 5 || i === 17;
    for (let k = 0; k < 12; k++) {
      const lo = k,
        hi = k + 1;
      const tone = k % 3 === 0 ? 0.767 : 0.948;
      m.flat(
        [
          [x, y, lo],
          [x, y, hi],
          [v, w, hi],
          [v, w, lo],
        ],
        main ? tone : 0.703,
      );
      if (!main || k === 1 || k === 11) continue;
      const side = i === 5 ? -1 : 1;
      const base = side * 0.067,
        depth = side * 0.408;
      const points: XYZ[] = [
        [base, 0.198, lo],
        [depth, 0.198, lo],
        [depth, 0.801, lo],
        [base, 0.801, lo],
      ];
      const back: XYZ[] = points.map(([x, y, z]) => [x, y, z + 0.077]);
      m.flat(side > 0 ? points.slice().reverse() : points, 0.632);
      m.flat(side > 0 ? back : back.slice().reverse(), 0.732);
      m.flat([points[1], back[1], back[2], points[2]], 0.901);
    }
  }
  for (const end of [0, 12]) {
    m.flat(
      [
        [-0.495, 0.844, end],
        [0.495, 0.844, end],
        [0.495, 1, end],
        [-0.495, 1, end],
      ],
      0.821,
    );
    m.flat(
      [
        [-0.495, 0, end],
        [0.495, 0, end],
        [0.495, 0.167, end],
        [-0.495, 0.167, end],
      ],
      0.821,
    );
    m.flat(
      [
        [-0.049, 0.167, end],
        [0.049, 0.167, end],
        [0.049, 0.849, end],
        [-0.049, 0.849, end],
      ],
      0.671,
    );
  }
  return m.finish();
}

function magnet() {
  const m = new SurfaceMesh();
  const section = [
    [0.001, 0],
    [0.96, 0],
    [0.98, 0.039],
    [1, 0.064],
    [1, 0.099],
    [0.959, 0.122],
    [0.949, 0.29],
    [0.983, 0.361],
    [0.936, 0.404],
    [0.001, 0.408],
  ];
  const n = 96;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n,
      b = (2 * Math.PI * (i + 1)) / n;
    for (let k = 1; k < section.length; k++) {
      const [x, y] = section[k - 1],
        [u, v] = section[k];
      const stripe = k === 6;
      const paint = 0xeaa83a;
      const black = 0x342f24;
      const band = i % 8 < 4 ? black : paint;
      const pigment = stripe ? band : k === 5 || k === 9 ? 0x443c2e : paint;
      const drift = stripe ? 0.112 : 0;
      const p: XYZ[] = [
        [x * Math.cos(a), y, x * Math.sin(a)],
        [u * Math.cos(a + drift), v, u * Math.sin(a + drift)],
        [u * Math.cos(b + drift), v, u * Math.sin(b + drift)],
        [x * Math.cos(b), y, x * Math.sin(b)],
      ];
      m.flat(p, 0.817 + 0.214 * m.rng(), pigment);
    }
  }
  return m.finish();
}

function loadCase() {
  const m = new SurfaceMesh();
  const n = 16;
  for (let k = 0; k < n; k++) {
    const x = -0.5 + k / n;
    const wave = [x, x + 0.003, x + 0.013, x + 0.019, x + 0.031, x + 0.051, x + 0.059, x + 1 / n];
    const inset = [0.485, 0.461, 0.454, 0.447, 0.443, 0.45, 0.473, 0.489];
    for (const s of [-1, 1])
      for (let i = 1; i < wave.length; i++) {
        const a = wave[i - 1],
          b = wave[i],
          z = s * inset[i - 1],
          d = s * inset[i];
        const points: XYZ[] = [
          [a, -0.479, z],
          [b, -0.479, d],
          [b, 0.471, d],
          [a, 0.471, z],
        ];
        m.flat(s > 0 ? points : points.reverse(), 0.713 + 0.281 * m.rng());
      }
  }
  for (const s of [-1, 1]) {
    const x = 0.497 * s;
    const panel: XYZ[] = [
      [x, -0.5, -0.491],
      [x, 0.5, -0.491],
      [x, 0.5, 0.491],
      [x, -0.5, 0.491],
    ];
    m.flat(s > 0 ? panel : panel.reverse(), 0.917);
    const y = 0.481 * s;
    const ceiling: XYZ[] = [
      [-0.5, y, -0.492],
      [-0.5, y, 0.492],
      [0.5, y, 0.492],
      [0.5, y, -0.492],
    ];
    m.flat(s > 0 ? ceiling : ceiling.reverse(), 0.842);
  }
  return m.finish();
}

export function harbourSteel(name: string): BufferGeometry | undefined {
  switch (name) {
    case 'broadFlange':
      return broadFlange();
    case 'magnet':
      return magnet();
    case 'loadCase':
      return loadCase();
  }
}
