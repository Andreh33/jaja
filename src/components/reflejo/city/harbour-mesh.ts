import { Vector3, type BufferGeometry } from 'three';
import { SurfaceMesh } from './street-mesh';

export type HarbourShape =
  | 'quayAshlar'
  | 'coping'
  | 'saltBloom'
  | 'dripTrail'
  | 'lifering'
  | 'athwart'
  | 'mooringRing'
  | 'ropeCoil'
  | 'hemp'
  | 'chafe'
  | 'steps'
  | 'ferrule';

type XYZ = [number, number, number];
const circle = 2 * Math.PI;
const V = (a: XYZ) => new Vector3(...a);

/**
 * A set of blocks sharing one draw. The exposed face is +Z. Each elevation
 * has a different chip at the corner and a few irregular splits along the
 * arris. Damp courses become darker and greener towards the waterline.
 */
function ashlar(coping = false) {
  const m = new SurfaceMesh();
  const top = coping ? 0.19 : 0.901;
  const length = 4.701;
  const pigment = coping ? 0xece7df : 0xefe9dc;
  const notch = (w: number) => w * (0.118 + 0.81 * m.rng());
  function block(x0: number, x1: number, y0: number, y1: number, z: number) {
    const lower = y0 + 0.009;
    const upper = y1 - 0.009;
    const left = x0 + 0.008,
      right = x1 - 0.009;
    const hue = 0.768 + 0.316 * m.rng();
    const bottom = coping ? hue * 0.676 : y0 > 0.08 ? hue * 0.66 : hue * 0.278;
    const cap = coping ? hue : y1 <= 0.39 ? hue * 0.471 : hue;
    const polygon = [
      [left + notch(0.123), lower],
      [right - notch(0.063), lower],
      [right, lower + notch(0.048)],
      [right, upper - notch(0.067)],
      [right - notch(0.093), upper],
      [left + notch(0.122), upper],
      [left, upper - notch(0.057)],
      [left, lower + notch(0.059)],
    ];
    const split = left + (right - left) * (0.27 + 0.47 * m.rng());
    if (m.rng() > 0.252)
      polygon.splice(
        5,
        0,
        [split + 0.051, upper],
        [split + 0.012, upper - 0.023],
        [split - 0.033, upper - 0.011],
        [split - 0.061, upper],
      );
    const front: XYZ[] = [],
      lip: XYZ[] = [],
      back: XYZ[] = [];
    const midX = 0.5 * (x0 + x1),
      midY = 0.5 * (y0 + y1);
    for (const [x, y] of polygon) {
      const offset = notch(0.021);
      front.push([x + (midX - x) * 0.023, y + (midY - y) * 0.137, z + 0.007 + offset * 0.55]);
      lip.push([x, y, z - offset]);
      back.push([x, y, -0.005]);
    }
    const face = m.vertex(midX, midY, z + 0.019, hue * 0.837, pigment);
    const points = front.map(([x, y, d]) => {
      const fraction = (y - lower) / (upper - lower);
      const colour = !coping && y < 0.19 ? 0xb7bd9e : pigment;
      return m.vertex(x, y, d, bottom + (cap - bottom) * fraction, colour);
    });
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      const fraction = ((lip[i][1] + lip[j][1]) * 0.5 - lower) / (upper - lower);
      const tone = bottom + (cap - bottom) * fraction;
      m.tri(face, points[i], points[j]);
      m.flat([front[i], lip[i], lip[j], front[j]], tone * (0.624 + 0.38 * m.rng()), pigment);
      m.flat([lip[i], back[i], back[j], lip[j]], tone * (fraction > 0.9 ? 0.981 : 0.564), pigment);
    }
  }
  m.flat(
    [
      [0, 0, 0],
      [length, 0, 0],
      [length, top, 0],
      [0, top, 0],
    ],
    0.24,
    0xb5ab9e,
  );
  if (coping) {
    for (let i = 0; i < 3; i++)
      block((i * length) / 3, ((i + 1) * length) / 3, 0, top, 0.347 + notch(0.024));
  } else {
    for (let i = 0; i < 2; i++) {
      const count = i ? 4 : 5;
      for (let j = 0; j < count; j++) {
        const w = length / count;
        block(j * w, (j + 1) * w, i * 0.437, i ? top : 0.436, 0.102 + notch(0.017));
      }
    }
  }
  return m.finish();
}

/** Mineral efflorescence. Broken edges and isolated drops avoid an evenly
 * painted horizontal stripe. Kept in a separate short-range instance. */
function bloom(vertical = false) {
  const m = new SurfaceMesh();
  if (vertical) {
    for (let k = 0; k < 8; k++) {
      const x = 0.11 * k + 0.053 * m.rng();
      const depth = 0.11 + 0.71 * m.rng();
      const width = 0.018 + 0.044 * m.rng();
      const color = k % 3 ? 0xbba691 : 0xe4c6a9;
      let old: number[] = [];
      for (let j = 0; j < 7; j++) {
        const y = j / 6,
          dx = x + 0.023 * Math.sin(y * 6.43 + k);
        const w = width * (1 - 0.83 * y) * (0.49 + 0.57 * m.rng());
        const row = [
          m.vertex(dx + w, -depth * y, 0.44 * k, 0.82, color),
          m.vertex(dx - w, -depth * y, 0.44 * k, 0.92, color),
        ];
        if (old.length && (j !== 3 || m.rng() > 0.22)) m.face(old[0], old[1], row[1], row[0]);
        old = row;
      }
    }
    return m.finish();
  }
  for (let k = 0; k < 57; k++) {
    const cx = k / 57;
    const cy = 0.432 + 0.143 * Math.cos(cx * 13.4) + 0.176 * Math.sin(cx * 17.64) + 0.238 * (m.rng() - 0.5);
    const w = 0.002 + 0.011 * m.rng(),
      h = 0.034 + 0.118 * m.rng();
    const pigment = k % 3 === 0 ? 0xc2b499 : 0xe3dbc6;
    const radius = 0.056 * m.rng();
    const vertices: number[] = [];
    for (let i = 0; i < 6; i++) {
      const angle = (circle * i) / 6;
      const r = 0.44 + 0.56 * m.rng();
      vertices.push(
        m.vertex(
          cx + r * w * Math.cos(angle),
          cy + r * h * Math.sin(angle),
          radius,
          0.677 + 0.34 * m.rng(),
          pigment,
        ),
      );
    }
    for (let i = 1; i < 5; i++) m.tri(vertices[0], vertices[i], vertices[i + 1]);
  }
  return m.finish();
}

/** Sweep a faceted rope or forged bar along a spatial centreline. Adjacent
 * sections transport their last normal to avoid a twist at vertical tangents. */
function tube(m: SurfaceMesh, points: XYZ[], r: number, sides: number, hue: number, twist = 0, rough = 0) {
  let previous: number[] = [];
  const normal = new Vector3(0, 0, 1);
  for (let i = 0; i < points.length; i++) {
    const p = V(points[i]),
      f = V(points[Math.min(points.length - 1, i + 1)]);
    const t = f.sub(V(points[Math.max(0, i - 1)])).normalize();
    if (Math.abs(normal.dot(t)) > 0.987) normal.set(1, 0, 0);
    normal.addScaledVector(t, -normal.dot(t)).normalize();
    const side = new Vector3().crossVectors(t, normal).normalize();
    const ring: number[] = [];
    for (let j = 0; j < sides; j++) {
      const u = (circle * j) / sides + i * twist;
      const radius = r * (1 - rough * Number(j % 3 === 0));
      const q = p
        .clone()
        .addScaledVector(normal, radius * Math.cos(u))
        .addScaledVector(side, radius * Math.sin(u));
      ring.push(
        m.vertex(q.x, q.y, q.z, hue * (0.879 + 0.171 * m.rng()) * (j % 3 === 0 ? 1 - rough * 2 : 1)),
      );
    }
    if (previous.length)
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides;
        m.face(previous[j], previous[k], ring[k], ring[j]);
      }
    previous = ring;
  }
}

function mooring() {
  const m = new SurfaceMesh();
  const eye: XYZ[] = [],
    link: XYZ[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (circle * i) / 24;
    eye.push([0.134 * Math.cos(a), 0.139 * Math.sin(a) - 0.12, 0.112 - 0.049 * Math.sin(a)]);
    if (i <= 12) link.push([0, 0.058 * Math.cos(a), 0.111 * Math.sin(a)]);
  }
  tube(m, eye, 0.018, 8, 0.868);
  tube(m, link, 0.021, 8, 0.66);
  for (const s of [-1, 1])
    tube(
      m,
      [
        [0, s * 0.058, 0.021],
        [0, s * 0.058, -0.064],
      ],
      0.018,
      6,
      0.724,
    );
  return m.finish();
}

function coil() {
  const m = new SurfaceMesh();
  const rope: XYZ[] = [];
  for (let i = 0; i <= 128; i++) {
    const a = (circle * i) / 19.4,
      progress = i / 128;
    const r = 0.074 + 0.235 * progress;
    const pull = i > 119 ? (i - 119) / 9 : 0;
    rope.push([
      r * Math.sin(a) + 0.045 * Math.cos(a * 2.345) * progress - 0.369 * pull,
      0.027 + 0.007 * Math.cos(a * 2) + 0.039 * Math.sin(progress * Math.PI),
      r * Math.cos(a) + 0.013 * Math.sin(a * 3.188) - 0.111 * pull,
    ]);
  }
  tube(m, rope, 0.0188, 6, 0.837, 0.332, 0.116);
  return m.finish();
}

function lashing() {
  const m = new SurfaceMesh();
  const points: XYZ[] = [];
  for (let i = 0; i < 64; i++) {
    const t = i / 63;
    const a = circle * 3.179 * t;
    const r = 0.286 + 0.019 * Math.cos(a * 2);
    points.push([r * Math.sin(a), 0.069 + 0.191 * t, r * Math.cos(a)]);
  }
  tube(m, points, 0.032, 7, 0.716, 0.169, 0.133);
  return m.finish();
}

function hemp() {
  const m = new SurfaceMesh();
  const points: XYZ[] = [];
  for (let i = 0; i <= 18; i++) points.push([0, i / 18, 0]);
  tube(m, points, 0.041, 9, 0.83, 0.472, 0.172);
  return m.finish();
}

function ferrule() {
  const m = new SurfaceMesh();
  const count = 38;
  let previous: number[] = [];
  for (const [r, h, tone] of [
    [0.493, 0, 0.287],
    [0.498, 0.061, 0.649],
    [0.495, 0.102, 0.902],
    [0.468, 0.122, 0.976],
    [0.407, 0.121, 0.68],
    [0.394, 0.096, 0.431],
  ]) {
    const row: number[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (circle * i) / count;
      const radius = r + Math.sin(angle * 5.91) * 0.004 + 0.009 * m.rng();
      const cut = m.rng() > 0.823;
      row.push(
        m.vertex(
          radius * Math.sin(angle),
          h - (cut ? 0.012 : 0.001) * m.rng(),
          radius * Math.cos(angle),
          tone * (0.527 + m.rng() * 0.639),
          cut ? 0x9b5736 : 0xf2eee3,
        ),
      );
    }
    if (previous.length)
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count;
        m.face(previous[i], previous[j], row[j], row[i]);
      }
    previous = row;
  }
  return m.finish();
}

function foothold() {
  const m = new SurfaceMesh();
  const bar: XYZ[] = [
    [-0.206, 0, 0],
    [-0.206, 0, 0.101],
    [-0.197, 0, 0.127],
    [-0.172, 0, 0.139],
    [0.172, 0, 0.139],
    [0.197, 0, 0.127],
    [0.206, 0, 0.101],
    [0.206, 0, 0],
  ];
  tube(m, bar, 0.019, 8, 0.91);
  for (let i = -5; i <= 5; i++)
    tube(
      m,
      [
        [i * 0.021 - 0.004, 0, 0.139],
        [i * 0.021 + 0.004, 0, 0.139],
      ],
      0.021,
      6,
      0.53,
    );
  return m.finish();
}

function lifeRing() {
  const m = new SurfaceMesh();
  const torus: XYZ[] = [],
    hitch: XYZ[] = [];
  for (let i = 0; i <= 36; i++) {
    const a = (circle * i) / 36;
    torus.push([Math.cos(a), Math.sin(a), 0]);
    const rope = 1.316 + 0.126 * Math.sin(2 * a) ** 2;
    hitch.push([Math.cos(a) * rope, Math.sin(a) * rope, 0.049]);
  }
  tube(m, torus, 0.247, 12, 0.974);
  tube(m, hitch, 0.039, 6, 0.831);
  return m.finish();
}

function ropeBridge() {
  const m = new SurfaceMesh();
  const a: XYZ[] = [];
  for (let i = 0; i <= 32; i++) a.push([0, -Math.sin((Math.PI * i) / 32), i / 32]);
  tube(m, a, 0.026, 6, 0.866, 0.438, 0.127);
  return m.finish();
}

export function harbourMesh(name: string): BufferGeometry | undefined {
  switch (name) {
    case 'quayAshlar':
      return ashlar();
    case 'coping':
      return ashlar(true);
    case 'saltBloom':
      return bloom();
    case 'dripTrail':
      return bloom(true);
    case 'mooringRing':
      return mooring();
    case 'ropeCoil':
      return coil();
    case 'chafe':
      return lashing();
    case 'hemp':
      return hemp();
    case 'steps':
      return foothold();
    case 'ferrule':
      return ferrule();
    case 'lifering':
      return lifeRing();
    case 'athwart':
      return ropeBridge();
  }
}
