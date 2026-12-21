import type { BufferGeometry } from 'three';
import { SurfaceMesh } from './street-mesh';

export type Repair =
  | 'ironQuoin'
  | 'sett'
  | 'mortarLoss'
  | 'courseFront'
  | 'ragstone'
  | 'heel'
  | 'brassRose'
  | 'oldPaint'
  | 'bentPipe'
  | 'gusset';
type XYZ = [number, number, number];
const tau = 2 * Math.PI;

/** Flush return on a vulnerable corner. Front edge runs along +X and
 * the narrower plate folds back on -Z. Individual dents catch the light. */
function ironQuoin() {
  const m = new SurfaceMesh();
  const section = [
    [-0.274, 0.003],
    [-0.273, 0.014],
    [-0.267, 0.017],
    [-0.193, 0.018],
    [-0.154, 0.013],
    [-0.093, 0.014],
    [-0.05, 0.021],
    [-0.044, 0.027],
    [-0.033, 0.032],
    [-0.021, 0.034],
    [-0.008, 0.033],
    [0.012, 0.024],
    [0.021, 0.015],
    [0.029, 0.002],
    [0.029, -0.021],
    [0.025, -0.04],
    [0.019, -0.046],
    [0.016, -0.182],
    [0.004, -0.182],
    [0, -0.013],
    [-0.013, 0.002],
  ];
  let last: number[] = [];
  for (const [j, h] of [
    0, 0.013, 0.024, 0.061, 0.17, 0.284, 0.426, 0.62, 0.667, 0.683, 0.69, 0.721, 0.759, 0.771, 0.804,
  ].entries()) {
    const bead = h < 0.027 || (h > 0.672 && h < 0.688) || h > 0.767;
    const shelf = j < 2 ? 0.83 : 1;
    const scale = bead ? 1.34 : h > 0.723 ? 0.934 : 1;
    const current = section.map(([x, z], k) => {
      const grain = m.rng(),
        hammer = k > 5 && k < 16 && j > 3 && j < 9;
      const dent = hammer && grain < 0.112 ? 0.0034 : 0;
      const tarnish = grain < 0.173 && hammer;
      const tone = tarnish ? 0.476 : bead ? 1.073 : 0.817 + 0.206 * grain;
      const hue = tarnish ? 0xbd7946 : j < 4 && grain < 0.4 ? 0x9a937b : 0xf8f5ed;
      return m.vertex(
        x < -0.021 ? x : x * scale - dent,
        h,
        z < -0.021 ? z : z * scale - dent,
        tone * shelf,
        hue,
      );
    });
    if (last.length)
      for (let k = 0; k < section.length; k++) {
        const n = (k + 1) % section.length;
        m.face(last[k], last[n], current[n], current[k]);
      }
    if (j === 0 || h > 0.803) {
      const mid = m.vertex(-0.005, h, -0.005, 0.49);
      for (let k = 0; k < section.length; k++) {
        const n = (k + 1) % section.length;
        m.tri(mid, current[j === 0 ? n : k], current[j === 0 ? k : n]);
      }
    }
    last = current;
  }
  return m.finish();
}

function ashlar(mode: 'course' | 'stone' | 'sett') {
  const m = new SurfaceMesh();
  function course(x1: number, x2: number, y1: number, y2: number, level: number) {
    const d = 0.071 + 0.012 * m.rng();
    const corner = () => 0.034 * m.rng() + 0.002;
    const x = (x1 + x2) * 0.5;
    const y = (y1 + y2) * 0.5;
    const points = [
      [x1 + corner(), y1],
      [x - 0.129, y1],
      [x - 0.095, y1 + corner() * 0.5],
      [x - 0.08, y1],
      [x2 - corner(), y1],
      [x2, y1 + corner()],
      [x2, y2 - corner()],
      [x2 - corner(), y2],
      [x + 0.104, y2],
      [x + 0.073, y2 - corner() * 0.6],
      [x + 0.051, y2],
      [x - 0.161, y2],
      [x1 + corner(), y2],
      [x1, y2 - corner()],
      [x1, y1 + corner()],
    ];
    const dry = mode === 'sett' ? 0.77 + 0.29 * m.rng() : 0.873 + 0.149 * m.rng();
    const face = m.vertex(x, y, d + 0.001, dry);
    const edge: number[] = [],
      arrises: XYZ[] = [],
      lip: XYZ[] = [],
      back: XYZ[] = [];
    for (const [a, b] of points) {
      const u = a + (x - a) * (0.027 + 0.024 * m.rng());
      const v = b + (y - b) * (0.037 + 0.067 * m.rng());
      const height = (b - y1) / (y2 - y1);
      const wet = level === 0 ? 0.728 + 0.228 * height : 0.829 + 0.181 * height;
      const tone = wet * dry;
      const colour = height < 0.1 && m.rng() < 0.333 ? 0xc0ba9f : 0xf4f3ef;
      const w = d - 0.0031 * m.rng();
      edge.push(m.vertex(u, v, w, tone, colour));
      arrises.push([u, v, w]);
      lip.push([a, b, d - 0.007 - 0.008 * m.rng()]);
      back.push([a, b, -0.003]);
    }
    for (let i = 0; i < points.length; i++) {
      const n = (i + 1) % points.length;
      const shade = (0.558 + 0.346 * m.rng()) * dry;
      m.tri(face, edge[i], edge[n]);
      m.flat([arrises[i], lip[i], lip[n], arrises[n]], shade, shade < 0.662 ? 0xd4ceb8 : 0xe7ded2);
      m.flat([lip[i], back[i], back[n], lip[n]], shade * 0.83);
    }
    m.flat(
      [
        [x1, y1, -0.002],
        [x2, y1, -0.002],
        [x2, y2, -0.002],
        [x1, y2, -0.002],
      ],
      0.44,
    );
  }
  if (mode === 'course') {
    const edges = [
      [0, 0.637, 1.392, 2.214, 2.764],
      [0, 0.406, 1.104, 1.921, 2.764],
    ];
    for (let j = 0; j < 2; j++)
      for (let i = 1; i < edges[j].length; i++) {
        course(edges[j][i - 1] + 0.005, edges[j][i] - 0.007, 0.235 * j, 0.235 * (j + 1) - 0.009, j);
      }
  } else if (mode === 'stone') course(0, 0.72, 0, 0.51, 1);
  else course(0, 0.93, 0, 0.378, 0);
  return m.finish();
}

/** Offset patches stay just above the wall surface. No transparent material,
 * extra texture or depth-write pass. Small flecks have their own broken lip. */
function scars(paint = false) {
  const m = new SurfaceMesh();
  const tints = paint ? [0xf8efc5, 0xa8937d, 0xc0ac89] : [0xad8a65, 0xddcfb4, 0xc6b399];
  const n = paint ? 31 : 27;
  for (let i = 0; i < n; i++) {
    const main = i < 6;
    const hx = paint ? i / n : m.rng(),
      hy = 0.19 + 0.457 * (1 - hx) + 0.149 * Math.sin(hx * 3.473) + 0.221 * m.rng();
    const u = (0.026 + m.rng() * 0.067) * (main ? 1 : 0.36);
    const v = (0.081 + m.rng() * 0.137) * (main ? 1 : 0.33);
    const z = m.rng();
    const tone = 0.827 + m.rng() * 0.233;
    const mid = m.vertex(hx, hy, z + 0.018, tone, tints[i % 3]);
    const edge: number[] = [];
    const count = main ? 11 : 5;
    for (let k = 0; k < count; k++) {
      const a = (k * tau) / count,
        r = 0.69 + 0.39 * m.rng();
      const x = hx + r * Math.cos(a) * u,
        y = hy + r * Math.sin(a) * v;
      edge.push(m.vertex(x, y, z, tone + 0.21, m.rng() > 0.58 ? tints[(i + 1) % 3] : 0xf7eed4));
    }
    for (let k = 0; k < count; k++) m.tri(mid, edge[k], edge[(k + 1) % count]);
  }
  return m.finish();
}

function elbow() {
  const m = new SurfaceMesh();
  const path = [
    [-0.011, 0.287, 0, 0.063],
    [-0.011, 0.253, 0, 0.063],
    [-0.011, 0.249, 0, 0.072],
    [-0.011, 0.22, 0, 0.074],
    [-0.011, 0.217, 0, 0.066],
    [-0.011, 0.16, 0, 0.064],
    [-0.011, 0.119, 0.006, 0.064],
    [-0.011, 0.083, 0.025, 0.065],
    [-0.011, 0.056, 0.052, 0.065],
    [-0.011, 0.038, 0.091, 0.068],
    [-0.011, 0.033, 0.142, 0.069],
    [-0.011, 0.032, 0.151, 0.078],
    [-0.011, 0.031, 0.176, 0.079],
    [-0.011, 0.03, 0.184, 0.073],
    [-0.011, 0.03, 0.182, 0.056],
    [-0.011, 0.03, 0.157, 0.052],
    [-0.011, 0.033, 0.144, 0.041],
  ];
  let last: number[] = [];
  for (let i = 0; i < path.length; i++) {
    const [x, y, z, r] = path[i];
    const a = path[Math.max(0, i === 15 || i === 16 ? 10 : i - 1)];
    const b = path[Math.min(13, i + 1)];
    const theta = Math.atan2(b[2] - a[2], a[1] - b[1]);
    const u = Math.sin(theta),
      v = Math.cos(theta);
    const edge: number[] = [];
    const size = 20;
    for (let j = 0; j < size; j++) {
      const angle = (tau * j) / size;
      const dy = Math.sin(angle) * r;
      const finish = i > 13 ? 0.08 : i > 11 ? 1.066 : i > 8 ? 0.829 : 0.963;
      const tone = m.rng();
      edge.push(
        m.vertex(
          x + Math.cos(angle) * r,
          y + dy * u,
          z + dy * v,
          finish * (0.864 + 0.153 * tone),
          i > 8 && tone < 0.193 ? 0x977154 : 0xf0f0ef,
        ),
      );
    }
    if (i > 0)
      for (let k = 0; k < size; k++) {
        const n = (k + 1) % size;
        m.face(last[k], last[n], edge[n], edge[k]);
      }
    if (i === path.length - 1) {
      const center = m.vertex(x, y, z, 0.022);
      for (let j = 0; j < size; j++) m.tri(center, edge[j], edge[(j + 1) % size]);
    }
    last = edge;
  }
  return m.finish();
}

function rose() {
  const m = new SurfaceMesh();
  const rings = [
    [0.006, 0.146, 0.271],
    [0.09, 0.149, 0.48],
    [0.124, 0.142, 0.763],
    [0.143, 0.102, 0.456],
    [0.152, 0.096, 0.261],
    [0.186, 0.116, 0.843],
    [0.209, 0.098, 0.916],
    [0.234, 0.063, 0.382],
    [0.309, 0.065, 0.982],
    [0.371, 0.077, 1.012],
    [0.387, 0.052, 0.553],
    [0.413, 0.052, 0.491],
    [0.423, 0.089, 0.873],
    [0.461, 0.089, 0.964],
    [0.489, 0.049, 0.716],
    [0.5, 0.008, 0.412],
  ];
  let last: number[] = [];
  for (const [j, [r, z, tone]] of rings.entries()) {
    const current: number[] = [];
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32;
      const fluted = j === 8 || j === 9;
      const cut = fluted && i % 4 === 0;
      const high = fluted && i % 4 === 2;
      current.push(
        m.vertex(
          Math.cos(a) * r,
          Math.sin(a) * r,
          z + (high ? 0.041 : cut ? -0.013 : 0),
          tone * (cut ? 0.414 : 0.912 + 0.197 * m.rng()),
          j % 5 === 1 ? 0xf9d89e : 0xf8f8ef,
        ),
      );
    }
    if (last.length)
      for (let i = 0; i < 32; i++) {
        const n = (i + 1) % 32;
        m.face(last[i], current[i], current[n], last[n]);
      }
    last = current;
  }
  return m.finish();
}

function wheelGuard() {
  const m = new SurfaceMesh();
  const outline = [
    [0, 0.001],
    [0, 0.44],
    [0.049, 0.493],
    [0.157, 0.506],
    [0.211, 0.488],
    [0.237, 0.463],
    [0.276, 0.469],
    [0.307, 0.415],
    [0.42, 0.393],
    [0.587, 0.317],
    [0.746, 0.226],
    [0.779, 0.214],
    [0.788, 0.229],
    [0.811, 0.227],
    [0.83, 0.214],
    [0.879, 0.192],
    [0.918, 0.199],
    [0.952, 0.23],
    [1, 0.265],
  ];
  let last: number[] = [];
  for (let j = 0; j < outline.length; j++) {
    const [h, r] = outline[j];
    const band = j === 11 || j === 13 || j === 5;
    const ring: number[] = [];
    for (let i = 0; i <= 18; i++) {
      const a = (tau * i) / 36;
      const ridges = j > 3 && j < 13 && i % 4 === 2;
      const facing = 0.129 * Math.sin(a);
      const ellipse = r * 0.763 + (ridges ? 0.019 : 0);
      const x = Math.cos(a) * ellipse,
        z = Math.sin(a) * ellipse * 1.221;
      const fx = 1 + 0.09 * Math.sin(i * 2.347 + h * 0.744);
      const damage = m.rng() < 0.066 && h < 0.369;
      const iron = band ? 0.619 : damage ? 0.428 : 0.73 + m.rng() * 0.187;
      const tone = (iron + facing) * fx;
      ring.push(m.vertex(x, h, z, tone, damage ? 0xca9565 : band ? 0xb6aea7 : 0xf0f1eb));
    }
    if (last.length)
      for (let i = 1; i < ring.length; i++) m.face(last[i - 1], ring[i - 1], ring[i], last[i]);
    last = ring;
  }
  return m.finish();
}

function gusset() {
  const m = new SurfaceMesh();
  const face: XYZ[] = [
    [-0.038, 0, 0],
    [0.504, 0, 0],
    [0.509, 0.031, 0],
    [0.447, 0.127, 0],
    [0.109, 0.472, 0],
    [0.038, 0.519, 0],
    [-0.038, 0.521, 0],
  ];
  for (const s of [-1, 1]) {
    const outline: XYZ[] = face.map(([x, y]) => [x, y, s * 0.042]);
    m.flat(s > 0 ? outline : outline.reverse(), s > 0 ? 0.853 : 0.702);
    if (s < 0) continue;
    for (let j = 0; j < outline.length; j++) {
      const [x, y, z] = outline[j],
        [a, b] = outline[(j + 1) % outline.length];
      m.flat(
        [
          [x, y, z],
          [x, y, -z],
          [a, b, -z],
          [a, b, z],
        ],
        j > 2 ? 0.992 : 0.638,
      );
    }
  }
  return m.finish();
}

export function repair(name: string): BufferGeometry | undefined {
  switch (name) {
    case 'ironQuoin':
      return ironQuoin();
    case 'courseFront':
      return ashlar('course');
    case 'ragstone':
      return ashlar('stone');
    case 'sett':
      return ashlar('sett');
    case 'mortarLoss':
      return scars();
    case 'oldPaint':
      return scars(true);
    case 'bentPipe':
      return elbow();
    case 'brassRose':
      return rose();
    case 'heel':
      return wheelGuard();
    case 'gusset':
      return gusset();
  }
}
