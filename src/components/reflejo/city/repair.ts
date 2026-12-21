import type { Part } from './types';
import { Frame, Q, p, sides, type Paint } from './kit';
import { drainage, fissure, seasonal, wetjoint } from './weathering';

const binder: Paint = ['stone', '#b2a488'];
const mortar: Paint = ['stone', '#897963'];
const copper: Paint = ['steel', '#896042'];
const zinc: Paint = ['steel', '#75766d'];
const bronze: Paint = ['gold', '#8a633c'];
const rust: Paint = ['stone', '#946046'];
const salt: Paint = ['stone', '#c6bdab'];
const dirt: Paint = ['stone', '#746c5d'];
const lichen: Paint = ['stone', '#7c8060'];
const iron: Paint = ['steel', '#373c3b'];

export function scar(c: Frame, w: number, h: number, paint: Paint = rust) {
  c.box(0, 0, 0.0036, w, h, 0.0051, paint, { shape: 'mortarLoss', map: 'losa', detail: 'near' });
}

function rose(c: Frame, d: number, depth: number, paint: Paint) {
  c.box(0, 0, 0.48 * depth, d, d, depth, paint, { shape: 'brassRose', map: 'bronce' });
  c.pole(0, 0, depth, 0.197 * d, 0.622 * depth, p.bronzeDark, { rx: Q });
  c.pole(0, 0, 1.31 * depth, 0.162 * d, 0.161 * depth, p.brass, { rx: Q });
}

export function oxidation(
  f: Frame,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  paint: Paint = rust,
) {
  f.box(x, y - h * 0.5, z + 0.004, w, h, 0.006, paint, { shape: 'dripTrail', map: 'losa', detail: 'near' });
}

export function patched(f: Frame, w: number, h: number, index: number) {
  const n = Math.max(1, Math.round(w / 2.698));
  for (let i = 0; i < n; i++) {
    const c = f.at(((i + 0.5 - n * 0.5) * w) / n, h * 0.5, 0);
    c.box(0, 0, 0.002, w / n - 0.013, h, 0.046, index % 2 ? p.paving : p.dust, {
      shape: 'courseFront',
      map: 'losa',
    });
    if ((i + index) % 2 === 1) {
      c.box((-w / n) * 0.337, h * 0.308, 0.023, (w / n) * 0.17, h * 0.513, 0.005, dirt, {
        shape: 'dripTrail',
        map: 'losa',
      });
    }
    if (i === n - 1)
      c.box(0.099, -h * 0.372, 0.028, (w / n) * 0.433, h * 0.226, 0.006, salt, {
        shape: 'saltBloom',
        map: 'losa',
      });
    if (i % 2 !== index % 2) scar(c.at(-0.287, h * 0.121, 0.026), 0.313, 0.113, binder);
  }
}

/** Rebated iron angles protect both faces of exposed stone. Place the origin
 * on the front right arris and the flat of the stone on the local -X side. */
export function angleGuard(f: Frame, base: number, h: number, paint: Paint = iron) {
  const c = f.at(0, base, 0);
  c.box(-0.127, h * 0.5, -0.076, 0.308, h, 0.217, paint, { shape: 'ironQuoin' });
  for (const height of [0.121, 0.568, 0.852]) {
    const y = h * height;
    c.pole(-0.177, y, 0.017, 0.041, 0.016, p.bronzeDark, { rx: Q });
    c.pole(-0.177, y, 0.029, 0.026, 0.014, p.zinc, { rx: Q });
    c.pole(0.015, y, -0.101, 0.039, 0.026, p.bronzeDark, { rz: Q });
  }
  c.box(-0.113, h * 0.406, 0.021, 0.185, h * 0.091, 0.0043, copper, { shape: 'oldPaint', map: 'losa' });
  c.box(0.018, h * 0.694, -0.081, 0.095, h * 0.053, 0.0033, zinc, {
    shape: 'oldPaint',
    map: 'losa',
    ry: Q,
  });
  oxidation(c, -0.177, h * 0.805, 0.019, 0.067, 0.117, copper);
  c.box(-0.132, h - 0.032, 0.029, 0.243, 0.012, 0.007, bronze);
}

function castSkirt(f: Frame, paint: Paint) {
  const heel = f.box(0, 0.326, 0.113, 0.443, 0.431, 0.309, paint, { shape: 'heel' });
  const close = f.trimOn(heel, 'near');
  close.box(0, 0.111, 0.144, 0.497, 0.07, 0.372, p.curb, { shape: 'weatheredPaver', map: 'losa' });
  close.box(0, 0.181, 0.227, 0.303, 0.028, 0.045, p.bronzeDark, { shape: 'seat' });
  for (const s of sides) close.pole(0.166 * s, 0.127, 0.283, 0.031, 0.061, p.bronze);
  rose(close.at(0, 0.249, 0.253), 0.094, 0.031, p.bronze);
  close.box(0, 0.535, 0.129, 0.229, 0.047, 0.234, bronze, { shape: 'seat' });
  close.pole(0, 0.482, 0.149, 0.153, 0.127, paint, { shape: 'turning' });
  close.box(-0.036, 0.197, 0.283, 0.092, 0.089, 0.009, copper, { shape: 'oldPaint', rx: -0.173 });
}

export function stonePier(f: Frame, base: Part, s: number, inside: boolean) {
  const c = f.trimOn(base, 'near');
  const foot = inside ? 0.107 : 0.063;
  c.box(0, 0.169, 0.689, 1.115, 0.133, 0.107, p.stone, { map: 'losa', shape: 'sett' });
  c.box(0, 0.622, 0.662, 1.071, 0.558, 0.094, p.paving, { map: 'losa', shape: 'ragstone' });
  c.box(0, 0.929, 0.651, 1.129, 0.065, 0.19, p.dust, { map: 'losa', shape: 'sett' });
  for (const side of sides) {
    const t = c.at(side * 0.456, 0, 0.019, side);
    t.box(0, 0.615, 0, 1.209, 0.713, 0.082, p.curb, { shape: 'ragstone', map: 'losa' });
    t.box(0, 0.154, -0.01, 1.22, 0.209, 0.179, p.paving, { shape: 'sett', map: 'losa' });
    scar(t.at(0.109, 0.309, 0.043), 0.219, 0.143, mortar);
  }
  if (!inside || s === 1) {
    castSkirt(f.at(0, 0, 0.705), p.ironBlue);
    for (const dir of sides) oxidation(c, dir * 0.157, 0.965, 0.711, 0.189, 0.254, dir > s ? rust : dirt);
  }
  if (!inside) {
    const outer = s > 0 ? c.at(0.525, 0, 0.713) : c.at(-0.531, 0, 0.711, -1);
    angleGuard(outer, 0.217, 0.694, p.bronzeDark);
  }
  scar(c.at(0.32 * s, 0.37, 0.711), 0.124, 0.197, mortar);
  rose(c.at(0, 0.789, 0.71), 0.127, 0.041, zinc);
  c.box(0, 0.276, 0.756, 0.866, 0.106, 0.007, binder, { shape: 'saltBloom', map: 'losa' });
  c.box(-0.336 * s, 0.517, 0.717, 0.162, 0.399, 0.007, p.stone, { shape: 'fissure', rx: Q });
  wetjoint(c, 0.339 * s, foot + 0.011, 0.823);
}

export function revealGuard(f: Frame, base: Part, s: number) {
  const c = f.trimOn(base, 'near');
  const side = c.at(-0.184 * s, 0, 0, -s);
  side.box(0, 0.616, 0, 1.084, 0.751, 0.049, p.limestone, { shape: 'ragstone', map: 'losa' });
  side.box(0, 1.577, 0, 1.084, 0.822, 0.052, p.cornice, { shape: 'ragstone', map: 'losa' });
  side.box(0, 2.503, 0, 1.084, 0.887, 0.052, p.limestone, { shape: 'ragstone', map: 'losa' });
  side.box(0, 2.037, 0.005, 1.12, 0.064, 0.071, p.dust, { shape: 'sett', map: 'losa' });
  const edge = s < 0 ? c.at(0.204, 0, 0.687) : c.at(-0.208, 0, 0.687, -1);
  angleGuard(edge, 0.193, 0.831, iron);
  scar(side.at(0.115, 0.311, 0.026), 0.122, 0.087);
  side.box(0.057 * s, 0.308, 0.03, 0.619, 0.121, 0.005, salt, { shape: 'saltBloom', map: 'losa' });
  oxidation(side, 0.351 * s, 1.979, 0.029, 0.172, 0.177, dirt);
  rose(side.at(0, 1.56, 0.024), 0.209, 0.046, bronze);
  side.box(0.294 * s, 2.65, 0.029, 0.131, 0.446, 0.007, p.curb, { shape: 'fissure', rx: Q });
}

export function dressing(f: Frame, base: Part, index: number) {
  const c = f.trimOn(base, 'near');
  patched(c.at(0, 0.093, 0.449), 2.564, 0.374, index);
  c.box(0, 0.51, 0.451, 2.56, 0.062, 0.047, p.paving, { shape: 'sett', map: 'losa' });
  const w = index === 1 ? 0.36 : 0.243;
  if (index !== 2) oxidation(c, 0.717 * (index === 1 ? 1 : -1), 0.931, 0.347, w, 0.212, rust);
  if (index === 1) {
    c.box(-0.686, 0.177, 0.48, 0.831, 0.081, 0.008, salt, { shape: 'saltBloom', map: 'cal' });
  } else if (index === 0) {
    c.box(0.1, 0.803, 0.351, 0.173, 0.244, 0.004, p.brickDark, { shape: 'fissure', rx: Q });
  }
  const sill = c.at(0, 0.819, 0.352);
  for (const x of [-0.899, 0.899]) {
    sill.box(x, 0.146, 0.069, 0.13, 0.166, 0.236, p.bronzeDark, {
      shape: 'gusset',
      ry: x > 0 ? Q : -Q,
      rx: 0,
      rz: Math.PI,
    });
    sill.pole(x, 0.064, 0.047, 0.034, 0.077, p.bronze, { rx: Q });
  }
}

function clamp(c: Frame, height: number, w: number, radius: number, paint: Paint) {
  c.pole(0, height, 0, radius, 0.038, paint);
  c.pole(0, height - 0.032, 0, radius - 0.019, 0.028, paint);
  c.box(0, height, -0.139, w, 0.111, 0.051, paint, { shape: 'seat' });
  for (const side of sides) {
    c.box(side * radius * 0.63, height, -0.011, 0.074, 0.061, 0.084, paint);
    c.pole(side * radius * 0.68, height, 0.031, 0.032, 0.027, bronze, { rx: Q });
    c.pole((w * 0.5 - 0.041) * side, height, -0.104, 0.042, 0.044, p.nickel, { rx: Q });
  }
}

export function shoe(f: Frame, host: Part, offset: number, s: number, paint: Paint = p.ironBlue) {
  const c = f.trimOn(host, 'near').at(0, 0, offset);
  c.box(0, 0.274, 0.05, 0.158, 0.361, 0.247, paint, { shape: 'bentPipe' });
  c.pole(0, 0.769, 0, 0.149, 0.761, paint);
  c.pole(0, 0.461, 0, 0.171, 0.061, p.bronzeDark);
  c.pole(0, 1.104, 0, 0.188, 0.14, paint, { shape: 'ferrule' });
  c.box(0, 0.792, 0.064, 0.059, 0.438, 0.033, p.bronzeDark, { shape: 'seat' });
  c.pole(0, 0.82, 0.078, 0.042, 0.057, p.brass, { rx: Q });
  for (const y of [0.523, 1.033]) clamp(c, y, 0.265, 0.182, paint);
  const grate = c.at(0, 0, 0.334);
  drainage(grate, 0.094, 0.293, 0.471);
  seasonal(grate, s * 0.379, 0.094, 0.36, 0.514);
  const notch = c.at(s * 0.226, 0.116, 0.213);
  notch.box(0, 0, 0.153, 0.127, 0.007, 0.229, lichen, { shape: 'fissure', ry: s * 0.922 });
  wetjoint(c, -0.145 * s, 0.089, 0.144);
  fissure(c, -0.443 * s, 0.098, 0.456, -0.517 * s, 0.537, dirt);
}

export function downpipe(f: Frame, height: number, s: number) {
  f.box(0, 1.083, -0.028, 0.149, 0.106, 0.412, p.bronzeDark);
  const down = f.pole(0, height * 0.5 + 0.246, 0.167, 0.12, height - 0.492, copper);
  const coat = f.trimOn(down, 'medium');
  const straps = f.trimOn(down, 'near');
  shoe(f, down, 0.167, s);
  const pipe = coat.at(0, 0, 0.167);
  const barrel = straps.at(0, 0, 0.167);
  pipe.pole(0, height - 0.069, 0, 0.186, 0.176, p.bronzeDark);
  pipe.pole(0, height + 0.113, 0.012, 0.336, 0.239, p.verdigris, { shape: 'stoneUrn' });
  pipe.pole(0, height + 0.206, 0, 0.354, 0.058, p.verdigris, { shape: 'ferrule' });
  pipe.box(0, height + 0.209, -0.19, 0.137, 0.063, 0.331, p.verdigris, { rx: 0.113 });
  pipe.box(0, height + 0.18, -0.176, 0.196, 0.035, 0.376, p.ironBlue, { rx: 0.113 });
  for (let k = 1; k < 5; k++) {
    const y = 1.168 + ((height - 1.228) * k) / 4;
    pipe.pole(0, y - 0.197, 0, 0.143, 0.163, iron);
    pipe.pole(0, y - 0.123, 0, 0.152, 0.04, p.patina);
    clamp(barrel, y - 0.301, 0.303, 0.169, p.verdigris);
    if (k % 2 === 1) oxidation(straps, 0.082 * s, y - 0.372, 0.004, 0.117, 0.459, copper);
  }
  oxidation(straps, 0.127 * s, 1.079, 0, 0.118, 0.377, rust);
  straps.box(0.083 * s, 0.311, 0.001, 0.346, 0.123, 0.007, dirt, { shape: 'saltBloom', map: 'losa' });
}

export function rainHopper(f: Frame, length: number) {
  const gutter = f.pole(0, 0, 0, 0.171, length, p.verdigris, { rz: Q });
  const pipe = f.trimOn(gutter, 'near');
  const count = Math.floor(length / 0.849);
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5 - count * 0.5) * length) / count;
    pipe.pole(x, 0, 0, 0.193, 0.042, p.bronzeDark, { rz: Q });
    pipe.box(x, -0.067, -0.084, 0.061, 0.092, 0.155, p.ironBlue, { rx: 0.233 });
  }
  for (const side of sides) {
    const x = (length * 0.5 - 0.014) * side;
    pipe.pole(x, 0, 0, 0.188, 0.038, zinc, { rz: Q });
    pipe.pole(x + 0.019 * side, 0, 0, 0.103, 0.036, bronze, { rz: Q });
  }
}

/** A small cast service door with a ceramic number tile and two locks.
 * These are flush with the plaster. Only heavy cases have independent collision. */
export function utility(f: Frame, x: number, y: number, z: number, metal: boolean) {
  const c = f.at(x, y, z);
  const joinery = metal ? zinc : p.patina;
  c.box(0, 0, 0.026, 0.356, 0.477, 0.076, p.slate, { shape: 'seat' });
  c.box(0, 0, 0.061, 0.332, 0.447, 0.041, joinery, { shape: 'seat' });
  c.box(0, 0.154, 0.087, 0.134, 0.045, 0.009, p.ivory, { shape: 'seat' });
  c.box(0, -0.139, 0.091, 0.229, 0.077, 0.022, p.ironBlue);
  c.box(0, -0.14, 0.097, 0.209, 0.061, 0.022, iron, { shape: 'louver' });
  for (const s of sides) {
    c.box(-0.157, 0.101 * s, 0.078, 0.031, 0.083, 0.036, p.bronzeDark, { shape: 'seat' });
    c.pole(0.113, s * 0.094, 0.091, 0.031, 0.032, p.nickel, { rx: Q });
  }
  c.box(0.131, 0.058, 0.099, 0.009, 0.052, 0.016, p.ironBlue);
  c.box(-0.056, 0.073, 0.085, 0.131, 0.042, 0.006, p.dust, { shape: 'oldPaint' });
  oxidation(c, -0.077, -0.201, 0.003, 0.121, 0.133, metal ? dirt : lichen);
}

export function storeEdge(
  f: Frame,
  s: number,
  outer: boolean,
  modern: boolean,
  classic: boolean,
  body: Part,
) {
  const near = f.trimOn(body, 'near');
  const w = 0.562;
  const z = modern ? 0.611 : 0.485;
  const side = outer ? s : -s;
  if (!modern) {
    near.box(0, 0.357, z, w, 0.491, 0.049, p.paving, { shape: 'ragstone', map: 'losa' });
    near.box(0, 0.147, z + 0.01, w + 0.064, 0.083, 0.083, p.curb, { shape: 'sett', map: 'losa' });
    near.box(0, 0.617, z + 0.01, w + 0.019, 0.057, 0.071, p.limestone, { shape: 'sett', map: 'losa' });
  } else {
    for (const dir of sides) near.box(dir * 0.216, 0.38, z, 0.014, 0.581, 0.021, p.ironBlue);
    near.box(0, 0.699, z, 0.507, 0.035, 0.019, zinc);
  }
  if (outer || modern) {
    const mount = side < 0 ? -1 : 0;
    const edge = near.at(side * (modern ? 0.278 : 0.285), 0.156, z + (modern ? 0.003 : 0.027), mount);
    angleGuard(edge, 0, modern ? 0.51 : 0.433, modern ? p.lead : classic ? p.bronzeDark : p.verdigris);
  }
  if (classic) {
    rose(near.at(0, 0.391, z + 0.028), 0.161, 0.031, p.bronze);
  } else {
    scar(near.at(0.079 * s, 0.208, z + (modern ? 0.001 : 0.027)), 0.112, 0.044, modern ? p.ash : mortar);
    if (outer && s > 0) utility(near, -0.038, 0.469, z + (modern ? 0.009 : 0.042), modern);
  }
  if (!outer || s < 0)
    near.box(-0.096 * s, 0.172, z + 0.042, 0.23, 0.062, 0.007, salt, { shape: 'saltBloom' });
}

export function workshopStone(f: Frame, base: Part, support: Part, index: number, side: number) {
  const c = f.trimOn(base, 'near');
  const foot = f.trimOn(support, 'near').at(-1.754, 0, 0);
  patched(c.at(0, 0.079, 0.376), 3.486, 0.571, index);
  c.box(0, 0.702, 0.355, 3.54, 0.103, 0.124, p.paving, { shape: 'sett', map: 'losa' });
  foot.box(0, 0.508, 0.546, 0.435, 0.813, 0.078, p.dust, { shape: 'ragstone', map: 'losa' });
  angleGuard(foot.at(0.21, 0.141, 0.581), 0, 0.831, p.bronzeDark);
  if (index % 2 === 0) {
    c.box(-1.166, 1.067, 0.334, 0.27, 0.546, 0.006, p.brickDark, { shape: 'fissure', rx: Q });
    oxidation(c, 0.492, 2.428, 0.333, 0.279, 0.264, rust);
    wetjoint(c, 0.171, 0.082, 0.513);
  }
  if (index === 1 && side === 1) utility(c, -0.294, 1.333, 0.332, false);
  if (index === 2) scar(c.at(-0.341, 0.907, 0.338), 0.194, 0.153, p.brickDark);
  if (side === 1) {
    const x = (index % 2 ? 1 : -1) * 0.719;
    c.box(x, 0.217, 0.429, 0.559, 0.217, 0.036, p.ironBlue);
    c.box(x, 0.216, 0.448, 0.516, 0.187, 0.041, p.lead, { shape: 'louver' });
    c.box(x, 0.217, 0.468, 0.043, 0.19, 0.012, p.verdigris);
    for (const s of sides) c.box(x + 0.204 * s, 0.211, 0.463, 0.029, 0.181, 0.019, iron);
    oxidation(c, x - 0.113, 0.122, 0.427, 0.167, 0.041, dirt);
    if (index === 2 || index === 0) seasonal(c, 0.663, 0.083, 0.644, 0.447);
  }
}
