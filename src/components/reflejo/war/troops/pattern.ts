import * as T from 'three';
import { bones } from './rig';

type Swatch = readonly [number, number];
type Row = [number, number, number, number?, number?];
const drills: Swatch = [0x697956, 1],
  blouse: Swatch = [0x405344, 1],
  cover: Swatch = [0x737247, 1],
  olive: Swatch = [0x484f32, 2],
  web: Swatch = [0x8c885c, 2],
  dark: Swatch = [0x202723, 2],
  welt: Swatch = [0x30332b, 2],
  armour: Swatch = [0x394737, 3],
  steel: Swatch = [0x3f4544, 3],
  rail: Swatch = [0x151b1b, 3],
  chrome: Swatch = [0x8a928d, 3],
  impact: Swatch = [0xd59f39, 3],
  lens: Swatch = [0x593720, 4],
  signal: Swatch = [0xff7139, 5],
  trim: Swatch = [0xccc6a4, 2],
  blaze: Swatch = [0xffcd6e, 6],
  black: Swatch = [0x111618, 2],
  bezel: Swatch = [0x394239, 3];
const { sin, cos, PI } = Math;
const H = PI * 0.5;

export function pattern(kind: 0 | 1 | 2, mobile: boolean) {
  const heavy = kind === 2,
    light = kind === 1;
  const cloth = heavy ? blouse : light ? cover : drills;
  const peripheral = heavy ? 0.044 : light ? -0.011 : 0;
  const chest = heavy ? 0.228 : light ? 0.18 : 0.201;
  const xyz: number[] = [],
    triangles: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    col: number[] = [],
    bone: number[] = [],
    finish: number[] = [];
  const colour = new T.Color(),
    matrix = new T.Matrix4(),
    euler = new T.Euler();
  const P = new T.Vector3(),
    N = new T.Vector3();
  let group: number = 0;
  function add(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ink: Swatch,
    a = 0,
    b = 0,
    c = 0,
  ) {
    const pos = g.getAttribute('position'),
      ns = g.getAttribute('normal'),
      tex = g.getAttribute('uv');
    matrix.makeRotationFromEuler(euler.set(a, b, c)).setPosition(x, y, z);
    colour.setHex(ink[0]);
    const start = xyz.length / 3;
    for (let i = 0; i < pos.count; i++) {
      P.set(pos.getX(i) * w, pos.getY(i) * h, pos.getZ(i) * d).applyMatrix4(matrix);
      N.set(ns.getX(i) / w, ns.getY(i) / h, ns.getZ(i) / d).transformDirection(matrix);
      xyz.push(P.x, P.y, P.z);
      normal.push(N.x, N.y, N.z);
      uv.push(tex?.getX(i) ?? 0, tex?.getY(i) ?? 0);
      col.push(colour.r, colour.g, colour.b);
      bone.push(group);
      finish.push(ink[1]);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) triangles.push(start + g.index.getX(i));
    else for (let i = 0; i < pos.count; i++) triangles.push(start + i);
  }
  const cube = new T.BoxGeometry();
  function cord(a: [number, number, number], b: [number, number, number], size: number, ink: Swatch) {
    const u = b[0] - a[0],
      v = b[1] - a[1],
      w = b[2] - a[2],
      length = Math.hypot(u, v, w);
    rod(
      (a[0] + b[0]) * 0.5,
      (a[1] + b[1]) * 0.5,
      (a[2] + b[2]) * 0.5,
      size,
      length,
      ink,
      Math.atan2(w, v),
      0,
      -Math.asin(u / length),
    );
  }
  function wire(points: [number, number, number][], size: number, ink: Swatch) {
    for (let i = 1; i < points.length; i++) cord(points[i - 1], points[i], size, ink);
  }
  const ball = new T.SphereGeometry(0.5, mobile ? 6 : 9, mobile ? 4 : 6);
  const barrel = new T.CylinderGeometry(0.5, 0.5, 1, mobile ? 6 : 9);
  function pad(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ink: Swatch,
    a = 0,
    b = 0,
    c = 0,
  ) {
    add(cube, x, y, z, w, h, d, ink, a, b, c);
  }
  function oval(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ink: Swatch,
    a = 0,
    b = 0,
    c = 0,
  ) {
    add(ball, x, y, z, w, h, d, ink, a, b, c);
  }
  function rod(
    x: number,
    y: number,
    z: number,
    width: number,
    h: number,
    ink: Swatch,
    a = 0,
    b = 0,
    c = 0,
  ) {
    add(barrel, x, y, z, width, h, width, ink, a, b, c);
  }
  const power = (u: number, e: number) => Math.sign(u) * Math.abs(u) ** e;
  function loft(
    x: number,
    y: number,
    z: number,
    rows: Row[],
    ink: Swatch,
    edge = 0.717,
    n = mobile ? 8 : 12,
  ) {
    const v: number[] = [],
      indices: number[] = [];
    for (const [h, w, d, s = 0, t = 0] of rows) {
      const f = v.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (PI * 2 * (j + 0.5)) / n;
        v.push(s + w * power(sin(a), edge), h, t + d * power(cos(a), edge));
        if (f > 0) {
          const u = f + j,
            l = f + ((j + 1) % n);
          indices.push(u - n, l - n, l, u - n, l, u);
        }
      }
    }
    const last = v.length / 3 - n;
    for (let j = 2; j < n; j++) indices.push(0, j, j - 1, last, last + j - 1, last + j);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g, x, y, z, 1, 1, 1, ink);
    g.dispose();
  }

  // Curved visors have a narrow, raised gasket and a continuous reflected
  // skyline. Each ring wraps around the cheek to meet the temple mount.
  function visor(w: number, d: number, top: number, bottom: number, ink: Swatch) {
    const pos: number[] = [],
      triangles: number[] = [];
    const n = mobile ? 8 : 16;
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * 2.381,
        u = sin(a),
        v = cos(a);
      const id = pos.length / 3;
      const notch = Math.max(0, 1 - Math.abs(u) * 4.3);
      for (const t of [0, 0.16, 0.51, 0.89, 1]) {
        const x = u * w * (0.941 + 0.059 * Math.min(1, t * 3));
        const y = bottom + (top - bottom) * t + 0.009 * notch * (1 - t) + 0.014 * u * u * (1 - t);
        const z = -0.042 - d * v + (0.011 * (t - 0.37) ** 2 - 0.007 * notch * (1 - t));
        pos.push(x, y, z);
      }
      if (!i) continue;
      for (let j = 0; j < 4; j++)
        triangles.push(id - 5 + j, id - 4 + j, id + j, id - 4 + j, id + j + 1, id + j);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(triangles);
    geo.computeVertexNormals();
    add(geo, 0, 0, 0, 1, 1, 1, ink);
    geo.dispose();
  }
  // Load-bearing belt, harness and overlapping ballistic plates.
  group = bones.root;
  loft(
    0,
    0,
    0.009,
    [
      [-0.128, 0.128, 0.071],
      [-0.072, 0.166, 0.113],
      [0.038, 0.169, 0.118],
      [0.134, 0.136, 0.104],
    ],
    cloth,
  );
  loft(
    0,
    0,
    0.009,
    [
      [0.045, 0.169, 0.116],
      [0.053, 0.183, 0.126],
      [0.117, 0.181, 0.126],
      [0.128, 0.166, 0.12],
    ],
    dark,
    0.649,
  );
  pad(0, 0.081, -0.125, 0.074, 0.053, 0.021, chrome);
  for (const k of [-1, 1]) {
    pad(k * 0.154, 0.05, 0.024, 0.094, 0.129, 0.11, olive, 0, 0, k * 0.037);
    pad(k * 0.157, 0.088, 0.024, 0.096, 0.053, 0.118, web, 0, 0, k * 0.037);
  }
  group = bones.chest;
  loft(
    0,
    0,
    0.003,
    [
      [0.016, 0.134, 0.119],
      [0.143, 0.161, 0.113],
      [0.323, 0.189, 0.139],
      [0.446, chest, 0.133],
      [0.489, chest * 0.872, 0.117],
      [0.533, 0.081, 0.087],
    ],
    cloth,
    0.89,
  );
  const shell = heavy ? 0.16 : 0.131;
  loft(
    0,
    0,
    -0.013,
    [
      [0.12, chest * 0.834, shell * 0.82],
      [0.171, chest * 0.863, shell],
      [0.419, chest, shell],
      [0.479, chest * 0.772, shell * 0.866],
      [0.493, 0.126, 0.112],
    ],
    armour,
    0.481,
  );
  const front = -shell - 0.011;
  pad(0, 0.355, front, 0.32, 0.174, 0.031, olive, -0.076);
  for (const k of [-1, 1]) {
    pad(k * 0.136, 0.429, front + 0.011, 0.063, 0.193, 0.041, web, -0.088, 0, k * 0.169);
    pad(k * 0.148, 0.454, front - 0.01, 0.058, 0.047, 0.034, rail);
    pad(k * 0.133, 0.489, -0.027, 0.073, 0.043, 0.249, olive, 0.053, 0, k * 0.176);
    if (!mobile) pad(k * 0.142, 0.456, front - 0.031, 0.021, 0.017, 0.007, chrome);
  }
  for (let j = 0; j < 3; j++) {
    const x = 0.091 * (j - 1);
    pad(x, 0.222, front - 0.018, 0.084, 0.144, 0.069, welt, -0.08);
    pad(x, 0.248, front - 0.019, 0.082, 0.041, 0.087, olive, -0.08);
    pad(x, 0.216, front - 0.054, 0.023, 0.121, 0.011, web, -0.08);
    if (!mobile) rod(x, 0.211, front - 0.066, 0.011, 0.007, steel, H);
  }
  for (let j = 0; j < 3; j++) pad(0, 0.31 + j * 0.034, front - 0.019, 0.221, 0.016, 0.017, dark, -0.079);
  pad(-0.076, 0.374, front - 0.041, 0.076, 0.036, 0.014, welt);
  pad(-0.076, 0.374, front - 0.05, 0.056, 0.012, 0.008, signal);
  if (!mobile) {
    for (const k of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        pad(k * 0.182, 0.169 + i * 0.036, 0.008, 0.039, 0.018, 0.171, welt, -0.049, 0, -k * 0.118);
      }
      for (let i = 0; i < 4; i++)
        pad(k * 0.135, 0.397 + i * 0.016, front - 0.017, 0.018, 0.007, 0.013, dark, 0.094, 0, 0.177 * k);
    }
    cord([-0.071, 0.519, -0.122], [-0.149, 0.393, -0.174], 0.012, black);
    pad(-0.146, 0.344, -0.166, 0.059, 0.087, 0.033, dark, -0.101, 0, -0.228);
    for (let i = 0; i < 4; i++)
      pad(-0.142, 0.329 + i * 0.012, -0.184, 0.033, 0.004, 0.006, steel, -0.123, 0, -0.228);
    pad(-0.125, 0.373, -0.183, 0.011, 0.005, 0.006, signal);
  }
  // Soft collar joins helmet and shoulder line under head motion.
  loft(
    0,
    0.512,
    0,
    [
      [-0.059, 0.132, 0.093],
      [-0.009, 0.111, 0.111],
      [0.027, 0.126, 0.117],
      [0.051, 0.105, 0.094],
      [0.087, 0.076, 0.078],
    ],
    light ? web : welt,
  );
  rod(0, 0.566, 0, 0.146, 0.119, dark);
  if (heavy) {
    for (const k of [-1, 1]) {
      pad(k * 0.161, 0.318, -0.131, 0.071, 0.237, 0.073, armour, -0.211, 0, -k * 0.081);
      pad(k * 0.131, 0.437, -0.148, 0.074, 0.027, 0.049, impact, -0.071);
      rod(k * 0.123, 0.373, 0.118, 0.098, 0.326, dark);
      pad(k * 0.127, 0.333, 0.143, 0.084, 0.039, 0.077, impact);
    }
    pad(0, 0.497, 0.015, 0.433, 0.076, 0.192, bezel);
  }
  group = bones.sling;
  const packWidth = light ? 0.21 : heavy ? 0.336 : 0.286;
  loft(
    0,
    0,
    0.082,
    [
      [-0.118, packWidth * 0.38, 0.05],
      [-0.086, packWidth * 0.5, 0.087],
      [0.19, packWidth * 0.5, 0.09],
      [0.249, packWidth * 0.4, 0.074],
    ],
    olive,
    0.382,
  );
  pad(0, 0.133, 0.154, packWidth * 0.886, 0.17, 0.069, blouse);
  for (const k of [-1, 1]) {
    pad(k * 0.276 * packWidth, 0.059, 0.178, 0.028, 0.311, 0.024, dark);
    pad(k * 0.276 * packWidth, 0.034, 0.189, 0.036, 0.047, 0.017, chrome);
  }
  if (!light) rod(0.112, 0.328, 0.119, 0.008, 0.38, black, 0, 0, -0.058);

  // Full-face helmet with an arched amber visor, brow rail and ear cups.
  group = bones.head;
  loft(
    0,
    -0.033,
    0,
    [
      [-0.123, 0.067, 0.053, 0, -0.024],
      [-0.094, 0.088, 0.087, 0, -0.028],
      [-0.019, 0.107, 0.115, 0, -0.002],
      [0.066, 0.118, 0.123],
      [0.128, 0.088, 0.08],
    ],
    dark,
    0.864,
  );
  loft(
    0,
    0.03,
    0.004,
    [
      [-0.057, 0.132, 0.143],
      [-0.033, 0.143, 0.151],
      [0.029, 0.146, 0.149],
      [0.064, 0.142, 0.146],
      [0.085, 0.134, 0.139],
      [0.111, 0.116, 0.129],
      [0.136, 0.081, 0.099],
      [0.148, 0.037, 0.05],
    ],
    light ? olive : armour,
    0.825,
    mobile ? 12 : 20,
  );
  loft(
    0,
    0,
    0,
    [
      [-0.014, 0.14, 0.151],
      [0.005, 0.148, 0.156],
      [0.021, 0.148, 0.157],
      [0.031, 0.137, 0.15],
    ],
    bezel,
    0.658,
  );
  const mask = heavy ? 0.149 : 0.136;
  visor(mask + 0.007, 0.129, 0.021, -0.08, black);
  visor(mask, 0.136, 0.013, -0.071, lens);
  if (!mobile) {
    loft(
      0,
      0,
      0.001,
      [
        [0.031, 0.15, 0.155],
        [0.035, 0.152, 0.159],
        [0.043, 0.152, 0.157],
        [0.047, 0.149, 0.151],
      ],
      welt,
      0.779,
      20,
    );
    wire(
      [
        [0.157, -0.041, -0.019],
        [0.153, -0.084, -0.072],
        [0.116, -0.113, -0.128],
        [0.041, -0.117, -0.158],
      ],
      0.009,
      rail,
    );
    oval(0.037, -0.117, -0.158, 0.048, 0.024, 0.021, black);
    for (const k of [-1, 1]) {
      const x = k * 0.067;
      wire(
        [
          [x, 0.038, -0.135],
          [x, 0.117, -0.108],
          [x, 0.152, -0.044],
          [x, 0.154, 0.06],
          [x, 0.093, 0.122],
        ],
        0.014,
        bezel,
      );
      pad(0.104 * k, 0.113, 0.029, 0.026, 0.008, 0.077, olive, 0, 0, k * -0.683);
      for (let j = 0; j < 3; j++)
        pad(0.137 * k, 0.052, 0.016 + j * 0.025, 0.011, 0.029, 0.012, chrome, 0.074, 0, k * 0.133);
      pad(k * 0.092, 0.034, -0.122, 0.05, 0.009, 0.023, trim, 0.114, 0.33 * k);
    }
    rod(0, 0.058, -0.157, 0.034, 0.027, black, H);
    rod(0, 0.058, -0.174, 0.022, 0.005, signal, H);
    pad(0, -0.041, 0.121, 0.116, 0.056, 0.042, olive);
  }
  pad(0, 0.051, -0.144, 0.063, 0.071, 0.03, steel, -0.219);
  pad(0, 0.048, -0.161, 0.04, 0.027, 0.02, black, -0.219);
  for (const k of [-1, 1]) {
    rod(k * 0.128, -0.023, 0.008, 0.106, 0.045, steel, 0, 0, H);
    rod(k * 0.151, -0.022, 0.008, 0.073, 0.017, dark, 0, 0, H);
    pad(k * 0.133, 0.031, 0.011, 0.021, 0.026, 0.13, welt);
    pad(k * 0.074, -0.096, -0.09, 0.043, 0.063, 0.066, olive, 0.11, k * 0.32);
    pad(k * 0.114, 0.077, 0.056, 0.013, 0.018, 0.062, impact, 0, 0, k * 0.342);
  }
  pad(0, -0.097, -0.119, 0.097, 0.076, 0.045, black, 0.129);
  for (let i = 0; i < 3; i++) pad(0, -0.113 + i * 0.018, -0.146, 0.074, 0.006, 0.009, steel);
  if (heavy) {
    loft(
      0,
      0.032,
      -0.041,
      [
        [-0.019, 0.131, 0.142],
        [-0.004, 0.153, 0.144],
        [0.029, 0.138, 0.119],
      ],
      armour,
      0.514,
    );
    for (const k of [-1, 1]) rod(k * 0.087, -0.098, -0.131, 0.072, 0.064, rail, H);
  } else if (light) {
    loft(
      0,
      0.021,
      -0.037,
      [
        [-0.006, 0.132, 0.179],
        [0.004, 0.146, 0.183],
        [0.012, 0.133, 0.165],
      ],
      olive,
      0.698,
    );
    for (const k of [-1, 1]) pad(k * 0.091, 0.041, -0.133, 0.043, 0.012, 0.029, web, 0.185, k * 0.433);
    pad(0, 0.081, -0.139, 0.089, 0.03, 0.028, signal);
  }

  // Limb geometry is authored down its own +Y axis. The pose solver maps
  // each segment to the two measured joint positions, including strafe.
  for (let i = 0; i < 2; i++) {
    const k = i === 0 ? -1 : 1;
    group = bones.thigh + i;
    loft(
      0,
      0,
      0,
      [
        [-0.033, 0.069, 0.075],
        [0.029, 0.089, 0.111],
        [0.099, 0.098, 0.107],
        [0.204, 0.084, 0.093],
        [0.262, 0.082, 0.084],
        [0.282, 0.087, 0.089],
        [0.313, 0.075, 0.078],
        [0.379, 0.082, 0.088],
        [0.447, 0.066, 0.074],
      ],
      cloth,
      0.826,
    );
    pad(-k * 0.084, 0.188, 0.008, 0.057, 0.153, 0.127, olive, 0, 0, k * 0.041);
    pad(-k * 0.09, 0.14, 0.008, 0.061, 0.041, 0.14, web);
    loft(
      0,
      0,
      0,
      [
        [0.281, 0.087, 0.094],
        [0.313, 0.085, 0.092],
      ],
      welt,
    );
    group = bones.shin + i;
    loft(
      0,
      0,
      0,
      [
        [-0.042, 0.075, 0.085],
        [0.059, 0.082, 0.088],
        [0.131, 0.077, 0.081],
        [0.187, 0.07, 0.078],
        [0.223, 0.077, 0.071],
        [0.272, 0.062, 0.059],
        [0.371, 0.053, 0.052],
      ],
      cloth,
      0.844,
    );
    oval(0, 0.023, -0.067, 0.142, 0.149, 0.081, welt, 0.018);
    pad(0, 0.025, -0.103, 0.084, 0.067, 0.024, armour, 0.041);
    if (heavy) {
      pad(0, 0.148, -0.071, 0.11, 0.203, 0.048, armour, -0.109);
      pad(0, 0.211, -0.096, 0.083, 0.012, 0.013, impact, -0.109);
    }
    loft(
      0,
      0,
      0,
      [
        [0.233, 0.073, 0.079],
        [0.26, 0.072, 0.077],
        [0.271, 0.063, 0.071],
        [0.342, 0.067, 0.068],
        [0.416, 0.056, 0.071],
      ],
      dark,
    );
    group = bones.boot + i;
    loft(
      0,
      0,
      0,
      [
        [-0.083, 0.062, 0.135, 0, -0.061],
        [-0.062, 0.07, 0.142, 0, -0.058],
        [-0.041, 0.066, 0.137, 0, -0.061],
      ],
      black,
      0.482,
    );
    loft(
      0,
      0,
      0,
      [
        [-0.046, 0.068, 0.134, 0, -0.061],
        [0.006, 0.068, 0.12, 0, -0.052],
        [0.023, 0.061, 0.079, 0, -0.009],
        [0.081, 0.061, 0.064],
      ],
      welt,
      0.586,
    );
    if (!mobile)
      for (let l = 0; l < 3; l++)
        pad(0, 0.012 + l * 0.015, -0.112 + l * 0.017, 0.077, 0.013, 0.028, olive, -0.489);
    group = bones.sleeve + i;
    loft(
      0,
      0,
      0,
      [
        [-0.086, 0.034, 0.044],
        [-0.043, 0.089, 0.087],
        [0.04, 0.097, 0.097],
        [0.095, 0.084, 0.084],
        [0.193, 0.067, 0.076],
        [0.224, 0.073, 0.082],
        [0.273, 0.064, 0.071],
        [0.34, 0.056, 0.066],
      ],
      cloth,
      0.938,
    );
    const outer = heavy ? 0.132 : light ? 0.093 : 0.109;
    loft(
      0,
      0.017,
      0,
      [
        [-0.101, 0.049, 0.043],
        [-0.068, outer * 0.84, outer * 0.859],
        [-0.021, outer, outer],
        [0.054, outer * 0.943, outer * 0.902],
        [0.068, outer * 0.908, outer * 0.893],
      ],
      armour,
      0.841,
    );
    loft(
      0,
      0.017,
      0,
      [
        [0.044, outer * 0.963, outer * 0.923],
        [0.054, outer * 0.971, outer * 0.939],
        [0.066, outer * 0.936, outer * 0.904],
      ],
      welt,
      0.84,
    );
    if (!mobile) {
      for (const side of [-1, 1]) {
        pad(-k * outer, 0.024, -0.044 + side * 0.029, 0.018, 0.036, 0.009, steel, 0, k * 0.136, 0.118);
      }
      loft(
        0,
        0.216,
        0,
        [
          [-0.028, 0.07, 0.08],
          [0.003, 0.078, 0.084],
          [0.012, 0.075, 0.083],
          [0.023, 0.069, 0.076],
        ],
        welt,
        0.829,
      );
      pad(0, 0.226, -0.08, 0.056, 0.031, 0.009, olive);
    }
    pad(-k * (0.094 + peripheral * 0.56), 0.045, -0.014, 0.031, 0.086, 0.102, dark, 0.04, 0.16 * k, 0.043);
    pad(-k * (0.111 + peripheral * 0.56), 0.049, -0.015, 0.009, 0.019, 0.082, heavy ? impact : trim);
    if (heavy) {
      loft(
        0,
        0.017,
        0,
        [
          [0.059, 0.121, 0.117],
          [0.111, 0.109, 0.106],
          [0.122, 0.101, 0.104],
        ],
        armour,
        0.833,
      );
      pad(0, 0.097, -0.108, 0.066, 0.017, 0.024, impact, 0.18);
    }
    group = bones.elbow + i;
    loft(
      0,
      0,
      0,
      [
        [-0.061, 0.049, 0.051],
        [0.011, 0.073, 0.066],
        [0.083, 0.065, 0.076],
        [0.17, 0.06, 0.062],
        [0.186, 0.061, 0.069],
        [0.227, 0.053, 0.056],
        [0.281, 0.047, 0.045],
      ],
      cloth,
      0.748,
    );
    oval(0, 0.004, 0.046, 0.128, 0.139, 0.088, bezel);
    loft(
      0,
      0,
      0,
      [
        [0.148, 0.067, 0.069],
        [0.174, 0.066, 0.067],
        [0.228, 0.058, 0.06],
        [0.24, 0.059, 0.059],
      ],
      olive,
      0.548,
    );
    loft(
      0,
      0,
      0,
      [
        [0.222, 0.06, 0.063],
        [0.254, 0.054, 0.056],
        [0.29, 0.047, 0.047],
      ],
      welt,
      0.786,
    );
    group = bones.palm + i;
    oval(-0.014 * k, 0.001, 0.006, 0.097, 0.102, 0.127, welt, k * 0.14, 0.041, 0.016);
    for (let n = 0; n < 4; n++) {
      const h = 0.035 - n * 0.018;
      if (k < 0) pad(-0.011, h, -0.024, 0.053, 0.016, 0.045, dark, 0, k * 0.409, 0.017);
      else pad(-0.032, -0.004, 0.036 - n * 0.022, 0.035, 0.077, 0.019, dark, 0, -0.162, -0.177);
    }
    oval(k * 0.027, 0.031, 0.019, 0.047, 0.043, 0.083, dark, 0.261);
  }

  // Receiver, ventilated fore-end, optic, sloped stock, cheek weld,
  // charging handle, sights and the yellow recognition bands.
  group = bones.gun;
  const w = heavy ? 0.094 : 0.062,
    frontZ = -0.628 - 0.089 * (heavy ? 1 : light ? -0.61 : 0);
  pad(0, 0.026, 0.008, w, 0.096, 0.292, rail);
  pad(0, 0.066, 0.006, w + 0.005, 0.022, 0.354, steel);
  pad(0, -0.072, 0.009, 0.038, 0.127, 0.067, rail, -0.281);
  pad(0, -0.084, -0.116, heavy ? 0.156 : 0.056, 0.161, heavy ? 0.111 : 0.087, steel, 0.184);
  if (heavy) {
    pad(0, -0.088, -0.117, 0.18, 0.114, 0.131, olive);
    pad(0, -0.125, -0.117, 0.192, 0.019, 0.14, web);
  } else {
    pad(0, -0.142, -0.134, 0.064, 0.032, 0.093, welt, 0.184);
    pad(0, -0.103, -0.126, 0.057, 0.012, 0.093, impact, 0.184);
  }
  rod(0, 0.042, 0.148, 0.053, 0.191, steel, H);
  pad(0, 0.006, 0.187, 0.055, 0.092, 0.139, dark, 0.049);
  pad(0, -0.015, 0.259, 0.062, 0.123, 0.02, black, 0.107);
  const handguard = light ? 0.21 : heavy ? 0.371 : 0.306;
  pad(0, 0.035, -0.127 - 0.5 * handguard, 0.069, 0.081, handguard, rail);
  pad(0, 0.081, -0.125 - 0.5 * handguard, 0.047, 0.012, handguard, steel);
  for (const k of [-1, 1]) {
    pad(k * w * 0.517, 0.042, -0.067, 0.012, 0.029, 0.131, steel);
    if (!mobile) {
      pad(k * 0.036, 0.05, -0.094, 0.012, 0.017, 0.063, black);
      for (let i = 0; i < 6; i++) pad(k * 0.034, 0.024, -0.187 - 0.022 * i, 0.006, 0.007, 0.013, welt);
      pad(k * 0.034, -0.013, 0.051, 0.011, 0.018, 0.041, rail);
      rod(k * 0.038, 0.026, 0.002, 0.013, 0.009, chrome, 0, 0, H);
    }
    rod(k * w * 0.539, 0.036, 0.053, 0.019, 0.016, chrome, 0, 0, H);
    for (let i = 0; i < (mobile ? 4 : 8); i++)
      pad(k * 0.036, 0.056, -0.164 - (i * handguard) / (mobile ? 4 : 8), 0.007, 0.014, 0.017, chrome);
  }
  pad(0, 0.034, -0.131 - handguard, 0.079, 0.089, 0.023, impact);
  rod(0, 0.031, frontZ * 0.5 - 0.101, 0.032, -frontZ - 0.195, rail, H);
  rod(0, 0.03, frontZ + 0.036, 0.055, 0.086, steel, H);
  rod(0, 0.03, frontZ + 0.049, 0.056, 0.012, impact, H);
  rod(0, 0.03, frontZ - 0.009, 0.039, 0.014, black, H);
  pad(0, 0.102, -0.109 - handguard, 0.023, 0.058, 0.025, rail);
  pad(0, 0.081, 0.013, 0.047, 0.039, 0.123, steel);
  rod(0, 0.121, -0.011, 0.071, 0.168, black, H);
  rod(0, 0.121, -0.083, 0.082, 0.046, rail, H);
  rod(0, 0.121, -0.106, 0.054, 0.009, lens, H);
  rod(0.029, 0.121, 0.011, 0.036, 0.037, steel, 0, 0, H);
  rod(0, 0.158, 0.016, 0.038, 0.022, welt);
  if (!mobile) {
    for (let i = 0; i < 12; i++) pad(0, 0.088, -0.156 - i * 0.019, 0.057, 0.006, 0.013, welt);
    rod(0, 0.121, -0.077, 0.084, 0.013, steel, H);
    rod(0, 0.121, 0.055, 0.076, 0.013, bezel, H);
    rod(0, 0.121, -0.111, 0.034, 0.005, black, H);
    pad(0.011, 0.131, -0.114, 0.011, 0.005, 0.003, signal);
    rod(0, 0.03, frontZ - 0.013, 0.021, 0.009, rail, H);
  }
  if (heavy) rod(0, -0.023, -0.371, 0.069, 0.284, steel, H);
  group = bones.spark;
  for (let j = 0; j < 3; j++) {
    const a = (j * PI) / 3;
    pad(0, 0, -0.071, 0.013, 0.144 + 0.02 * j, 0.02, blaze, 0, 0, a);
  }
  oval(0, 0, -0.083, 0.103, 0.091, 0.216, blaze);
  cube.dispose();
  ball.dispose();
  barrel.dispose();
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('joint', new T.Uint8BufferAttribute(bone, 1));
  geo.setAttribute('coat', new T.Uint8BufferAttribute(finish, 1));
  geo.setIndex(triangles);
  return geo;
}
