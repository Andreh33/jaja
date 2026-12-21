import type { BufferGeometry } from 'three';
import { sailcloth, burgee } from './loft';
import { SurfaceMesh } from './street-mesh';
import { chine, hullPoint, keel, lofts, offset, stations } from './lines';

export type Shell =
  | 'portAft'
  | 'portBeam'
  | 'portBow'
  | 'starAft'
  | 'starBeam'
  | 'starBow'
  | 'rudder'
  | 'transom'
  | 'deckBow'
  | 'deckStern'
  | 'antifoul'
  | 'mainsail'
  | 'staysail'
  | 'burgee';
const sideList = ['Aft', 'Beam', 'Bow'];

function skin(section: number, side: number) {
  const m = new SurfaceMesh();
  const [a, b] = lofts[section];
  const lines = stations.slice(a, b + 1);
  // Clinker strakes, with a returned lip on the outer face. Sharing the
  // longitudinal vertices across station lines keeps a smooth sheer.
  const paths = [
    [0, 0.061, 0.126, 0.193, 0.268, 0.341, 0.404],
    [0.404, 0.423, 0.498, 0.571, 0.639, 0.707, 0.775, 0.822, 0.873, 0.932, 0.966, 1],
  ].flat();
  const index = (row: number[], j: number, k: number) => {
    const l = side > 0 ? j : k,
      r = side > 0 ? k : j;
    return [row[l], row[r]];
  };
  for (let i = 1; i < paths.length; i++) {
    const lo = paths[i - 1],
      hi = paths[i];
    if (hi - lo < 0.001) continue;
    const top = hi > 0.965;
    const tone = lo < 0.403 ? 0.456 : top ? 0.816 : lo < 0.429 ? 0.77 : 0.921 + m.rng() * 0.106;
    const dye = lo < 0.403 ? 0x816a5a : lo < 0.429 ? 0x4c4944 : top ? 0xc6ab85 : 0xffffff;
    const strips = [
      [lo, 0.004, tone * 0.782],
      [lo + 0.005, 0, tone],
      [hi - 0.004, 0.003, tone * 0.968],
      [hi, 0.004, tone * 0.622],
    ];
    let last: number[] = [];
    for (const [u, gap, val] of strips) {
      const row = lines.map(([z]) => {
        const [x, y] = hullPoint(z, u);
        return m.vertex((x - gap) * side, y, z, val, dye);
      });
      if (last.length)
        for (let k = 1; k < row.length; k++) {
          const [p, q] = index(last, k - 1, k);
          const [r, s] = index(row, k - 1, k);
          m.face(p, r, s, q);
        }
      last = row;
    }
  }
  // Hull's inner timber appears through openings after a nearby impact.
  let previous: number[] = [];
  for (const [t] of chine) {
    const row = lines.map(([z]) => {
      const [x, y] = hullPoint(z, t);
      return m.vertex(side * Math.max(0.003, x - 0.078), y + 0.034 * (1 - t), z, 0.763, 0x956b44);
    });
    if (previous.length)
      for (let i = 1; i < row.length; i++) {
        const [p, q] = index(previous, i - 1, i);
        const [r, s] = index(row, i - 1, i);
        m.face(q, s, r, p);
      }
    previous = row;
  }
  for (const j of [a, b]) {
    const z = stations[j][0];
    for (let i = 1; i < chine.length; i++) {
      const [x, y] = hullPoint(z, chine[i - 1][0]),
        [u, v] = hullPoint(z, chine[i][0]);
      const first = x * side,
        second = u * side,
        back = Math.max(0.003, x - 0.078) * side,
        back2 = Math.max(0.003, u - 0.078) * side;
      const out: [number, number, number][] = [
        [first, y, z],
        [second, v, z],
        [back2, v, z],
        [back, y, z],
      ];
      m.flat((j === a) === side > 0 ? out.reverse() : out, 0.67, 0x97633e);
    }
  }
  return m.finish();
}

function planking(nose: boolean) {
  const m = new SurfaceMesh();
  const lo = nose ? 9 : 0,
    hi = nose ? 14 : 9;
  for (let i = lo; i < hi; i++) {
    const [z, w] = stations[i],
      [v, u] = stations[i + 1];
    const half = 36;
    for (let j = 0; j < half; j++) {
      const left = -1 + (2 * j) / half,
        right = left + 1.98 / half;
      const tone = 0.787 + m.rng() * 0.204;
      m.flat(
        [
          [w * left, 0, z],
          [u * left, 0, v],
          [u * right, 0, v],
          [w * right, 0, z],
        ],
        tone,
      );
      m.flat(
        [
          [w * right, 0, z],
          [u * right, 0, v],
          [u * right, -0.05, v],
          [w * right, -0.05, z],
        ],
        tone * 0.55,
      );
    }
  }
  return m.finish();
}

function rudder() {
  const m = new SurfaceMesh();
  const outline = [
    [-0.94, -0.064],
    [-0.677, -0.16],
    [-0.151, -0.099],
    [-0.014, 0.042],
    [-0.009, 0.963],
    [-0.182, 0.94],
    [-0.681, 0.724],
    [-0.829, 0.543],
  ];
  for (const s of [-1, 1]) {
    const side = outline.map(([z, y]) => m.vertex(s * 0.05, y, z, 0.831 + 0.151 * m.rng()));
    const mid = m.vertex(s * 0.062, 0.391, -0.47, 0.964);
    for (let i = 0; i < side.length; i++) {
      const j = (i + 1) % side.length;
      m.tri(mid, side[s === 1 ? j : i], side[s === 1 ? i : j]);
      if (s > 0) {
        const [z, y] = outline[i],
          [w, h] = outline[j];
        m.flat(
          [
            [0.05, y, z],
            [-0.05, y, z],
            [-0.05, h, w],
            [0.05, h, w],
          ],
          0.73,
        );
      }
    }
  }
  return m.finish();
}

function transom() {
  const m = new SurfaceMesh();
  let prev: number[] = [];
  for (const [t] of chine) {
    const [x, y] = hullPoint(stations[0][0], t);
    const row = [];
    for (let i = -6; i <= 6; i++) {
      const u = i / 6;
      row.push(m.vertex(x * u, y, 0.173 * u * u, 0.715 + 0.285 * m.rng()));
    }
    if (prev.length) for (let i = 1; i < row.length; i++) m.face(prev[i - 1], row[i - 1], row[i], prev[i]);
    prev = row;
  }
  return m.finish();
}

function underbody() {
  const m = new SurfaceMesh();
  for (let i = 1; i < stations.length; i++) {
    const [a] = stations[i - 1],
      [b] = stations[i];
    const { x: wa, bottom: ya } = offset(a),
      { x: wb, bottom: yb } = offset(b);
    const u = wa * 0.04,
      v = wb * 0.04;
    const base = keel - 0.091;
    const y0 = Math.min(ya - 0.039, base + (ya - keel) * 0.951),
      y1 = Math.min(yb - 0.039, base + (yb - keel) * 0.951);
    m.flat(
      [
        [-u, y0, a],
        [u, y0, a],
        [v, y1, b],
        [-v, y1, b],
      ],
      0.471,
    );
    for (const s of [-1, 1]) {
      const points: [number, number, number][] = [
        [s * u, y0, a],
        [s * u, ya + 0.093, a],
        [s * v, yb + 0.093, b],
        [s * v, y1, b],
      ];
      m.flat(s > 0 ? points : points.reverse(), 0.537);
    }
  }
  return m.finish();
}

export function shipwright(shape: string): BufferGeometry | undefined {
  const side = shape.startsWith('port') ? 1 : shape.startsWith('star') ? -1 : 0;
  if (side) {
    const section = sideList.indexOf(shape.slice(4));
    if (section !== -1) return skin(section, side);
  }
  switch (shape) {
    case 'mainsail':
    case 'staysail':
      return sailcloth(shape);
    case 'burgee':
      return burgee();
    case 'deckBow':
      return planking(true);
    case 'deckStern':
      return planking(false);
    case 'rudder':
      return rudder();
    case 'transom':
      return transom();
    case 'antifoul':
      return underbody();
  }
}
