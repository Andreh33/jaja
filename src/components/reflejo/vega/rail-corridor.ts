import { molinoBridge } from './molino-bridge';
import * as T from 'three';
import type { Part } from '../city';
import { field, sector, valleyReady } from './data';
import { Batch } from './geometry';

// Obra derivada de IGR-RT 2026 CC-BY 4.0 scne.es. RailwayLink and
// RailwayStationNode from https://servicios.idee.es/wfs-inspire/transportes
// in bbox 38.905,-6.653,38.922,-6.57 (EPSG:4258). X=E-703200, Z=4308633-N
// in ETRS89 / UTM 29N. Regional passenger alignment, west to east.
// Platform endpoints checked against the PNOA-MA orthophoto on 2026-12-21.
// https://www.adif.es/w/37608-montijo-el-molino (38.914056,-6.618211)
// https://www.adif.es/w/37603-montijo (38.913618,-6.598568)
type Control = [number, number, number?];
const controls: Control[] = [
  [1751.8, -1479.87, 0.114],
  [2362.38, -1409.98],
  [2439.93, -1400.67],
  [2615.81, -1380.93],
  [2702.85, -1370.64],
  [2964.1, -1341.14],
  [3036.35, -1332.36],
  [3211.63, -1312.39],
  [3250.2, -1308.39, 0.09091],
  [3305.2, -1303.39, 0.09091],
  [3360.2, -1298.39, 0.09091],
  [3457.72, -1292.16],
  [3579.71, -1286.14],
  [3647.09, -1284.23],
  [3720.17, -1283.59],
  [3910.93, -1285.7],
  [4300.63, -1292.03],
  [4457.13, -1293.7],
  [4547.23, -1295.85],
  // Blend the switch junctions instead of snapping to the adjoining
  // sidings: a rigid train must keep its wheels over the through route.
  [4658.43, -1297.15, -0.006],
  [4749.76, -1295.28, 0],
  [4919.8, -1297.972, -0.0162],
  [5009.8, -1299.43, -0.0162],
  [5099.8, -1300.888, -0.0162],
  [5125.95, -1301.31],
  [5269.23, -1303.64],
  [5506.26, -1307.72, -0.022],
  [5619.99, -1313.01],
  [6061.64, -1320.58],
];
const { hypot, atan2, sin, cos, min, max, ceil, floor, abs, PI } = Math;
const lengthAt: number[] = [0];
const xAt: number[] = [controls[0][0]];
const slopes = controls.map(([, , m], i) => {
  const right = controls[min(i + 1, controls.length - 1)],
    left = controls[max(i - 1, 0)];
  return m ?? (right[1] - left[1]) / (right[0] - left[0]);
});
function segment(xs: number[], x: number) {
  let i = 0,
    j = xs.length - 1;
  while (i + 1 < j) {
    const m = (i + j) >>> 1;
    if (xs[m] <= x) i = m;
    else j = m;
  }
  return i;
}
const east = controls.map((a) => a[0]);
function curve(x: number) {
  const i = segment(east, x),
    [a, p] = controls[i],
    [b, q] = controls[i + 1];
  const t = (x - a) / (b - a),
    m = slopes[i],
    n = slopes[i + 1];
  if (t <= 0) return { z: p + (x - a) * m, dz: m };
  if (t >= 1) return { z: q + (x - b) * n, dz: n };
  const chord = (q - p) / (b - a),
    c = 3 * chord - 2 * m - n,
    d = m + n - 2 * chord;
  return { z: p + (x - a) * (m + t * (c + t * d)), dz: m + t * (2 * c + 3 * t * d) };
}
let distance = 0;
for (let i = 1; i < controls.length; i++) {
  const [a, z] = controls[i - 1],
    span = controls[i][0] - a,
    steps = ceil(span / 2),
    step = span / steps;
  let last = z;
  for (let j = 1; j <= steps; j++) {
    const x = a + step * j,
      value = curve(x).z;
    distance += hypot(step, value - last);
    lengthAt.push(distance);
    xAt.push(x);
    last = value;
  }
}
export const railLength = distance;
function along(x: number) {
  const k = segment(xAt, x);
  return lengthAt[k] + ((x - xAt[k]) * (lengthAt[k + 1] - lengthAt[k])) / (xAt[k + 1] - xAt[k]);
}
/** Metres from the western tunnel, positive lateral displacement to the
 * south regardless of direction. Yaw follows +Z; local +X uses yaw - PI/2.
 * Positions beyond either end continue the tangent for the last coach. */
export function railPoint(distance: number, direction = 1, lateral = 0) {
  const k = segment(lengthAt, distance);
  const x = xAt[k] + ((distance - lengthAt[k]) * (xAt[k + 1] - xAt[k])) / (lengthAt[k + 1] - lengthAt[k]);
  const { z, dz } = curve(x),
    yaw = atan2(1, dz);
  return {
    x: x - lateral * cos(yaw),
    z: z + lateral * sin(yaw),
    y: 0,
    yaw: direction < 0 ? yaw + PI : yaw,
  };
}
function stop(id: 'molino' | 'montijo', x: number, length: number) {
  const distance = along(x);
  return {
    id,
    ...railPoint(distance),
    distance,
    start: distance - length / 2,
    end: distance + length / 2,
    side: 1 as const,
  };
}
export const stops = [stop('molino', 3305.2, 100), stop('montijo', 5009.8, 168)] as const;

// The loop west of the halt provides clearance for the returning train.
export function siding(d: number) {
  const west = stops[0].distance - d;
  const blend = (v: number) => {
    const a = min(1, max(0, v));
    return a * a * (3 - 2 * a);
  };
  return -4.75 * blend((west - 33) / 65) * blend((380 - west) / 100);
}
type Station = (typeof stops)[number];
export type RailStop = Station;
const crossings = [
  { distance: along(4436.12), left: 8, right: 8, width: 7.4 },
  { distance: along(4534.96), left: 9, right: 16, width: 5.7 },
];
// Rubber panels only at the two remaining level crossings.
const entrance = 95;
const sleeperGap = 0.616;
const steel = 0xa9a6a0,
  rust = 0x774938,
  chalk = 0xe6decb;
const railBlue = 0x365367;
const contactPosts = [-8, 43, 94, 152, 196];
const key = (n: number) => (Math.imul(n ^ (n >>> 9), 2654435761) >>> 0) / 4294967296;
const trackTop = 0.245;
const deck = 0.226;
const near = 126;
const ballast = 0x837d73;
const roadDeck = (d: number) =>
  crossings.some((a) => d >= a.distance - a.left && d <= a.distance + a.right);
function rect(d: number, s: number, w: number, l: number, base: number, top: number): Part {
  const p = railPoint(d, 1, s);
  return {
    x: p.x,
    z: p.z,
    y: (base + top) / 2,
    w: l,
    d: w,
    h: top - base,
    ry: p.yaw - PI / 2,
    surface: 'stone',
    color: '#998c7b',
    fixed: true,
  };
}

function solids() {
  const parts: Part[] = [];
  const molino = stops[0].distance;
  for (const offset of contactPosts) {
    parts.push(rect(molino + offset, -3.88, 0.38, 0.38, 0, 7.24));
  }
  for (let offset = 16; offset < 130; offset += 3)
    parts.push(rect(molino + offset + 1.5, -6.54, 0.15, 3.01, 0, 2.38));
  for (const a of crossings) {
    const center = a.distance + (a.right - a.left) / 2;
    for (let i = 0; i < 2; i++) {
      for (const side of [-1, 1]) {
        parts.push(rect(center, side * (3.46 + i * 0.79), 0.81, a.left + a.right, 0, 0.172 - i * 0.065));
      }
    }
    parts.push(rect(center, 0, 6.11, a.left + a.right, 0, deck));
  }
  for (const v of [-1, 1]) {
    parts.push(rect(25, 3.91 * v, 0.68, 140, 0, 7.234));
    for (const d of [entrance, -45]) parts.push(rect(d, 6.212 * v, 3.92, 0.261, 0, 3.46));
  }
  parts.push(rect(25, 0, 7.35, 140, 5.37, 7.234));
  // A dark transverse screen behind the curve hides spawn/despawn. It
  // blocks players on foot; the train follows the independent centreline.
  parts.push(rect(40, 0, 7.4, 0.22, 0, 5.53), rect(-44, 0, 7.4, 0.22, 0, 5.53));
  return parts;
}
function tunnel(batch: Batch) {
  const at = (d: number, s: number, y: number): [number, number, number] => {
    const p = railPoint(d, 1, s);
    return [p.x, y, p.z];
  };
  const face = (points: [number, number, number][], colour: number, map = 16) => {
    const k = batch.pts.length / 3;
    for (const [i, p] of points.entries()) batch.point(...p, colour, +(i === 1 || i === 2), +(i >= 2), map);
    batch.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const arc = (a: number, r: number, d: number) => at(d, r * cos(a), 2.18 + r * sin(a));
  const annulus = (d: number, lo: number, hi: number, tone: number) => {
    const recess = d === entrance ? d - 0.12 : d + 0.12;
    for (let j = 0; j < 20; j++) {
      const a = (j * PI) / 20,
        b = ((j + 1) * PI) / 20;
      face([arc(a, lo, d), arc(a, hi, d), arc(b, hi, d), arc(b, lo, d)], j % 3 ? tone : 0x958b7c, 14);
      face([arc(a, hi, d), arc(a, hi, recess), arc(b, hi, recess), arc(b, hi, d)], 0x736750, 14);
      face(
        [
          arc(a, hi, recess),
          at(recess, hi * cos(a), 7.04),
          at(recess, hi * cos(b), 7.04),
          arc(b, hi, recess),
        ],
        0x897f70,
        14,
      );
    }
  };
  face([at(-44, -3.78, 0), at(-44, 3.78, 0), at(-44, 3.78, 6), at(-44, -3.78, 6)], 0x040505);
  for (let d = -45; d < entrance; d += 5) {
    const colour = d < 70 ? 0x171b1c : d < 85 ? 0x3e403d : 0x7d746a;
    const f = max(-44.88, d),
      t = min(94.88, d + 5);
    face([at(f, -4.25, 7.23), at(t, -4.25, 7.23), at(t, 4.25, 7.23), at(f, 4.25, 7.23)], 0x827a63, 14);
    for (const s of [-1, 1]) {
      const a = railPoint(d, 1, s * 3.57),
        b = railPoint(d + 5, 1, s * 3.57);
      batch.wall(a.x, a.z, b.x, b.z, 0, 2.18, colour, 14);
      const p = railPoint(d + 2.5, 1, s * 3.46);
      if (d >= 50) batch.column(p.x, p.z, 1.815, 0.088, 0.091, 0.109, 0xf5c686, 17);
      face(
        [at(f, s * 4.25, 0), at(t, s * 4.25, 0), at(t, s * 4.25, 7.23), at(f, s * 4.25, 7.23)],
        0x8c8275,
        14,
      );
      const pier = railPoint(d + 2.5, 1, s * 4.254);
      batch.column(pier.x, pier.z, 0, 6.99, 0.23, 0.201, 0x908679, 14, 5);
      const u = railPoint(f, 1, s * 4.25),
        v = railPoint(t, 1, s * 4.25);
      batch.wall(u.x, u.z, v.x, v.z, 6.92, 7.24, 0xb6ac9c, 14);
    }
    for (let j = 0; j < 10; j++) {
      const a = (j * PI) / 10,
        b = ((j + 1) * PI) / 10;
      face([arc(a, 3.57, d), arc(a, 3.57, d + 5), arc(b, 3.57, d + 5), arc(b, 3.57, d)], colour, 14);
    }
  }
  for (const d of [-45, entrance]) {
    annulus(d, 3.57, 4.25, 0xb7afa4);
    const recessed = d === entrance ? d - 0.12 : d + 0.12;
    face(
      [at(recessed, -4.25, 7), at(recessed, 4.25, 7), at(recessed, 4.25, 7.24), at(recessed, -4.25, 7.24)],
      0xbbb19f,
      14,
    );
    for (const s of [-1, 1]) {
      face(
        [at(d, s * 4.25, 0), at(recessed, s * 4.25, 0), at(recessed, s * 4.25, 2.2), at(d, s * 4.25, 2.2)],
        0x958b7c,
        14,
      );
      face(
        [at(d, s * 3.57, 0), at(d, s * 4.25, 0), at(d, s * 4.25, 2.19), at(d, s * 3.57, 2.19)],
        0xc1b8a7,
        14,
      );
      face(
        [
          at(recessed, s * 4.24, 0),
          at(recessed, s * 8.15, 0),
          at(recessed, s * 8.15, 1.01),
          at(recessed, s * 4.24, 5.16),
        ],
        0x9c9284,
        14,
      );
      face(
        [at(d, s * 4.24, 5.04), at(d, s * 8.15, 0.89), at(d, s * 8.15, 1.08), at(d, s * 4.24, 5.23)],
        0xcac1b2,
        14,
      );
      const post = railPoint(d, 1, s * 4.152);
      batch.column(post.x, post.z, 0, 6.978, 0.183, 0.16, 0xb9ae9d, 14, 6);
      batch.column(post.x, post.z, 0.025, 0.767, 0.236, 0.203, 0x847b6c, 14, 6);
      batch.column(post.x, post.z, 6.757, 0.207, 0.238, 0.238, 0xcac1b2, 14, 6);
      face(
        [at(d, s * 3.556, 2.135), at(d, s * 4.205, 2.135), at(d, s * 4.205, 2.26), at(d, s * 3.556, 2.26)],
        0x685f53,
        14,
      );
    }
  }
}

// Northern track from the separate RailwayLink features (IGR-RT 821,
// 801 and 1129). A short local easement keeps the cadastral hut at
// X=4002 clear. This is scenery; only the southern local line carries FENFE.
const expressNodes = [
  [1175.8, -1561.69],
  [2285.28, -1435.41],
  [2296.59, -1434.04],
  [3025.01, -1351.39],
  [3179.71, -1335.1],
  [3342.53, -1320.36],
  [3439.92, -1312.69],
  [3589.89, -1305.06],
  [3687.51, -1301.4],
  [3759.06, -1299.6],
  [3886.57, -1297.84],
  [3954.44, -1297.61],
  [4050.3, -1298.24],
  [4238.35, -1301.06],
  [4418.44, -1303.13],
  [5013.51, -1313.56],
  [5250.55, -1317.81],
  [5463.5, -1320.76],
  [5746.23, -1326.56],
  [5852.71, -1329.49],
  [5900.77, -1330.1],
  [6469.01, -1341.71],
];
const expressX = expressNodes.map((p) => p[0]);
function expressPoint(x: number) {
  const i = segment(expressX, x),
    [a, m] = expressNodes[i],
    [b, n] = expressNodes[i + 1];
  const t = max(0, 1 - ((x - 4002.5) / 169) ** 2);
  return { x, z: m + ((x - a) * (n - m)) / (b - a) - 13.4 * t * t };
}
function express(batch: Batch, start: number, end: number, detailed: boolean) {
  const west = railPoint(start).x,
    east = railPoint(end).x;
  function road(x: number) {
    return abs(x - 4435.92) < 8 || abs(x - 4544.03) < 9;
  }
  const n = ceil((east - west) / 4.21);
  for (let i = 0; i < n; i++) {
    const p = expressPoint(west + ((east - west) * i) / n),
      q = expressPoint(west + ((east - west) * (i + 1)) / n);
    const crossing = road((p.x + q.x) / 2);
    batch.strip(
      p.x,
      p.z,
      q.x,
      q.z,
      crossing ? 0.062 : 0.086,
      crossing ? 4.7 : 5.82,
      crossing ? 0x5e5c54 : 0xa69b85,
      crossing ? 3 : 14,
    );
    for (const s of [-1, 1]) {
      batch.strip(p.x, p.z, q.x, q.z, 0.124, 0.091, steel, 16, 0.014, 0.014, s * 0.874);
      batch.strip(p.x, p.z, q.x, q.z, 0.105, 0.156, rust, 16, 0.009, 0.009, s * 0.874);
      if (!crossing) batch.strip(p.x, p.z, q.x, q.z, 0.091, 0.096, 0xcac1b2, 16, 0.012, 0.012, s * 2.761);
    }
    // Restrained electricity gantries and overhead contact lines along the
    // northern line. Their foundations never sit in the passenger platform.
    const a = floor(p.x / 48),
      b = floor(q.x / 48);
    for (const y of [5.716, 6.372]) batch.strip(p.x, p.z, q.x, q.z, y, 0.034, 0x423e38, 16, 0.016, 0.016);
    if (a === b || road(b * 48) || abs(b * 48 - 4002) < 15) continue;
    const mast = expressPoint(b * 48);
    batch.column(mast.x, mast.z - 3.393, 0.014, 0.522, 0.308, 0.259, 0x928979, 14, 6);
    batch.column(mast.x, mast.z - 3.393, 0.435, 6.947, 0.131, 0.086, 0x645f55, 16, 6);
    batch.wall(mast.x, mast.z - 3.393, mast.x, mast.z + 0.367, 6.491, 6.61, 0x68665e, 16);
    batch.column(mast.x, mast.z, 5.696, 0.822, 0.026, 0.026, 0x514b44, 16, 4);
    for (let j = 0; j < 4; j++)
      batch.column(mast.x, mast.z, 6.247 + j * 0.062, 0.03, 0.072, 0.089, 0x9f9e89, 16, 6);
    const k = batch.pts.length / 3;
    for (const [z, y] of [
      [-3.393, 5.204],
      [-0.832, 6.494],
      [-0.832, 6.578],
      [-3.393, 5.297],
    ])
      batch.point(mast.x, y, mast.z + z, 0x514d45, 0, 0, 16);
    batch.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  if (detailed)
    for (let i = ceil(west / sleeperGap); i * sleeperGap < east; i++) {
      const x = i * sleeperGap;
      if (road(x)) continue;
      const a = expressPoint(x - 0.111),
        b = expressPoint(x + 0.111);
      batch.strip(a.x, a.z, b.x, b.z, 0.099, 2.652, 0xb7b0a1, 6);
    }
}
function track(batch: Batch, start: number, end: number, detailed: boolean) {
  const line = (d: number, s: number = 0) => railPoint(d, 1, s);
  const ribbon = (d: number, next: number, s: number, y: number, w: number, col: number, map = 16) => {
    const a = line(d, s),
      b = line(next, s);
    batch.strip(a.x, a.z, b.x, b.z, y, w, col, map, 0.006, 0.006);
  };
  const flank = (d: number, next: number, s: number, lo: number, hi: number, col: number, map = 16) => {
    const a = line(d, s),
      b = line(next, s);
    batch.wall(a.x, a.z, b.x, b.z, lo, hi, col, map, 0.479, 0.95);
  };
  const slope = (
    d: number,
    next: number,
    s: number,
    t: number,
    y: number,
    h: number,
    tone: number,
    map = 14,
  ) => {
    const k = batch.pts.length / 3;
    for (const [a, side, z] of [
      [d, s, y],
      [d, t, h],
      [next, t, h],
      [next, s, y],
    ]) {
      const p = line(a, side);
      batch.point(p.x, z, p.z, tone, a / 1.53, side / 1.53, map, z < h ? 0.735 : 1);
    }
    batch.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const intervals = [start, end];
  for (const a of crossings)
    for (const d of [a.distance - a.left, a.distance + a.right])
      if (d > start && d < end) intervals.push(d);
  intervals.sort((a, b) => a - b);
  for (let i = 1; i < intervals.length; i++) {
    const a = intervals[i - 1],
      b = intervals[i],
      count = ceil((b - a) / (detailed ? 3 : 5.83)),
      step = (b - a) / count;
    const crossing = roadDeck((a + b) * 0.5);
    for (let n = 0; n < count; n++) {
      const d = a + n * step,
        next = d + step;
      if (crossing) {
        ribbon(d, next, 0, deck, 6.1, 0x444442, 3);
        for (const s of [-1, 1]) {
          slope(d, next, s * 3.035, s * 5.22, deck, 0.042, 0x6a6862, 3);
          ribbon(d, next, s * 2.83, deck + 0.008, 0.093, chalk);
          ribbon(d, next, s * 2.722, deck + 0.008, 0.056, 0xefaf52);
        }
      } else {
        ribbon(d, next, 0, 0.097, 3.54, ballast, 14);
        for (const s of [-1, 1]) {
          slope(d, next, s * 1.71, s * 2.718, 0.096, 0.014, 0x756e65);
          ribbon(d, next, s * 1.503, 0.098, 0.091, 0xaba498, 14);
        }
      }
      for (const s of [-1, 1]) {
        const offset = s * 0.8735;
        ribbon(
          d,
          next,
          offset,
          crossing ? deck + 0.001 : 0.158,
          crossing ? 0.175 : 0.128,
          crossing ? 0x252326 : rust,
        );
        flank(d, next, offset + s * 0.017, 0.151, 0.239, rust);
        if (detailed) {
          flank(d, next, offset - s * 0.014, 0.151, 0.239, 0x6e5141);
          flank(d, next, offset + s * 0.036, 0.215, 0.245, 0x8c8275);
          flank(d, next, offset - s * 0.036, 0.215, 0.245, 0x655a52);
        }
        ribbon(d, next, offset, trackTop, 0.079, steel);
        ribbon(d, next, offset - s * 0.017, trackTop + 0.002, 0.026, 0xdedbc8);
      }
    }
    if (!crossing) {
      for (let j = ceil(a / sleeperGap); j * sleeperGap < b; j++) {
        const d = j * sleeperGap;
        const k = key(j),
          shade = k < 0.167 ? 0x8a8377 : k < 0.57 ? 0xb7ac9f : 0xaca294;
        ribbon(d - 0.112, d + 0.112, 0, 0.153, 2.638, shade, 6);
        if (!detailed) continue;
        for (const s of [-1, 1]) {
          const left = line(d + s * 0.109, -1.318),
            right = line(d + s * 0.109, 1.318);
          batch.wall(left.x, left.z, right.x, right.z, 0.088, 0.153, 0x756e61, 14);
          ribbon(d - 0.08, d + 0.08, s * 0.875, 0.162, 0.393, 0x554539);
          ribbon(d - 0.048, d + 0.048, s * 0.741, 0.18, 0.069, 0x9d7353);
          ribbon(d - 0.048, d + 0.048, s * 1.007, 0.18, 0.069, 0xb38a5f);
        }
      }
    }
  }
  // Along the halt the local line has its own contact wire. Keep the
  // lattice supports off the platform and clear of the return siding.
  const west = stops[0].distance;
  const entry = max(west - 43, start),
    exit = min(along(3515), end);
  for (let d = entry; d < exit;) {
    const e = min(d + 4, exit, d < west + 16 ? west + 16 : d < west + 130 ? west + 130 : exit);
    for (const y of [5.66, 6.21]) ribbon(d, e, 0, y, 0.031, 0x353934);
    if (d >= west + 16 && d < west + 130) {
      flank(d, e, -6.54, 0.02, 2.38, 0x838689, 14);
      const p = line(d, -6.54);
      batch.column(p.x, p.z, 0, 2.43, 0.108, 0.094, 0x3e4646);
      ribbon(d, e, -6.54, 2.38, 0.13, 0x525457);
    }
    d = e;
  }
  for (const offset of contactPosts) {
    const d = west + offset;
    if (d < start || d >= end) continue;
    const p = line(d, -3.88),
      q = line(d, 0.45);
    batch.column(p.x, p.z, 0, 0.4, 0.325, 0.302, 0x99978c, 14);
    for (const dir of [-1, 1]) batch.column(p.x + dir * 0.169, p.z, 0.33, 6.91, 0.039, 0.037, 0x46534d);
    for (let i = 0; i < 10; i++) {
      const sign = i % 2 === 0 ? 1 : -1,
        y = 0.39 + i * 0.68;
      const k = batch.pts.length / 3;
      for (const [x, h] of [
        [-0.17, y],
        [0.17, y + 0.68],
        [0.17, y + 0.731],
        [-0.17, y + 0.05],
      ])
        batch.point(p.x + x * sign, h, p.z, 0x59645f, 0, 0, 16);
      batch.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    batch.wall(p.x, p.z, q.x, q.z, 6.4, 6.48, 0x6a726e, 16);
    const mid = line(d);
    batch.column(mid.x, mid.z, 5.63, 0.8, 0.034, 0.034, 0x656963);
  }
  // Passing track on approach and the existing loop at Montijo.
  for (const [lo, hi, offset] of [
    [stops[0].distance - 380, stops[0].distance - 33, siding],
    [
      along(4700.24),
      along(5619.99),
      (d: number) => {
        const x = railPoint(d).x;
        const shift = min(1, max(0, (x - 4700.24) / 89), max(0, (5619.99 - x) / 143));
        return -4.641 * shift * shift * (3 - 2 * shift);
      },
    ],
  ] as const) {
    if (end <= lo || start >= hi) continue;
    const shape = (d: number) => railPoint(d, 1, offset(d));
    const last = min(end, hi);
    for (let d = max(start, lo); d < last; d += 3.8) {
      const a = shape(d),
        b = shape(min(last, d + 3.8));
      batch.strip(a.x, a.z, b.x, b.z, 0.089, 3.46, 0x7d746a, 14);
      for (const s of [-1, 1])
        batch.strip(a.x, a.z, b.x, b.z, 0.233, 0.092, 0x988977, 16, 0.003, 0.003, s * 0.874);
    }
    for (let j = ceil(max(start, lo) / sleeperGap); j * sleeperGap < last; j++) {
      const a = shape(j * sleeperGap - 0.111),
        b = shape(j * sleeperGap + 0.111);
      batch.strip(a.x, a.z, b.x, b.z, 0.143, 2.61, 0xa59a8b, 6);
    }
  }
  express(batch, start, end, detailed);
  if (start <= along(3446.17) && end > along(3446.17)) molinoBridge(batch, detailed);
  if (start <= 0) tunnel(batch);
  for (const a of crossings) {
    if (a.distance < start || a.distance >= end) continue;
    for (const sign of [-1, 1]) {
      const d = a.distance + sign * (a.width * 0.5 + 0.872);
      const p = line(d, sign * 5.98);
      batch.column(p.x, p.z, 0.019, 2.399, 0.047, 0.036, 0x626963);
      batch.column(p.x, p.z, 0.021, 0.267, 0.115, 0.084, 0x908679, 14);
      for (const s of [-1, 1]) {
        const c = line(d + s * 0.223, sign * 5.98);
        batch.column(c.x, c.z, 1.611, 0.474, 0.164, 0.161, 0x3c3934);
        batch.column(c.x, c.z, 1.771, 0.136, 0.172, 0.177, s === 1 ? 0x8f3931 : 0x75392e);
      }
      const a1 = line(d - 0.513, sign * 5.98),
        a2 = line(d + 0.513, sign * 5.98);
      batch.wall(a1.x, a1.z, a2.x, a2.z, 2.109, 2.49, railBlue, 16);
      batch.wall(a1.x, a1.z, a2.x, a2.z, 2.49, 2.531, chalk, 16);
    }
  }
}

// Reuse the valley's instanced, textured fruit trees. The district owns
// their geometry and paint; here only the per-stop matrices are allocated.
function margins(s: RailStop, source: T.InstancedMesh, mobile: boolean) {
  const data = valleyReady();
  if (!data) return;
  const trees = new T.InstancedMesh(source.geometry, source.material, mobile ? 46 : 72);
  const m = new T.Matrix4(),
    scale = new T.Vector3(),
    colour = new T.Color();
  let count = 0;
  const clear = (x: number, z: number) => {
    for (let i = field(x) - 1; i <= field(x) + 1; i++)
      for (let j = field(z) - 1; j <= field(z) + 1; j++) {
        const tile = data.tiles[sector(i, j)];
        if (!tile) continue;
        for (const [a, b, c, d, w] of tile[1]) {
          const u = x - a * 0.01,
            v = z - b * 0.01,
            dx = (c - a) * 0.01,
            dz = (d - b) * 0.01;
          const t = max(0, min(1, (u * dx + v * dz) / max(0.001, dx * dx + dz * dz)));
          if (hypot(u - dx * t, v - dz * t) < w * 0.005 + 6.5) return false;
        }
        for (const row of tile[0]) {
          const p = row[6];
          let left = Infinity,
            right = -Infinity,
            north = Infinity,
            south = -Infinity;
          for (let k = 0; k < p.length; k += 2) {
            left = min(left, p[k]);
            right = max(right, p[k]);
            north = min(north, p[k + 1]);
            south = max(south, p[k + 1]);
          }
          if (
            x * 100 >= left - 560 &&
            x * 100 <= right + 560 &&
            z * 100 >= north - 560 &&
            z * 100 <= south + 560
          )
            return false;
        }
      }
    return true;
  };
  for (let row = 0; row < 3; row++)
    for (let i = -16; i <= 16; i++) {
      const seed = floor(s.x) * 111 + i + row * 121;
      if (key(seed + 1111) < 0.22 || count >= trees.instanceMatrix.count) continue;
      const x = s.x + i * (mobile ? 11 : 8.6) + key(seed * 39) * 4;
      const z = expressPoint(x).z - 16 - row * 36 - key(seed * 61) * 5 - 5 * sin(i * 0.27 + row);
      if (!clear(x, z)) continue;
      const width = 3.2 + key(seed * 31) * 3.2;
      const h = row === 1 ? 6 + key(seed * 89) * 5 : width * (row === 0 ? 0.37 : 1.04);
      trees.setMatrixAt(
        count,
        m
          .makeRotationY(key(seed * 11) * PI)
          .scale(scale.set(width, h, width * 0.92))
          .setPosition(x, h * 0.38, z),
      );
      trees.setColorAt(count++, colour.setHex(row === 0 ? 0x9ca060 : row === 1 ? 0xacc298 : 0xe9ce94));
    }
  trees.count = count;
  trees.name = 'Lindes de secano · ' + s.id;
  trees.receiveShadow = true;
  return trees;
}

export function railCorridor(root: T.Group, material: T.Material, mobile: boolean) {
  let hedges: T.InstancedMesh | undefined;
  let orchard: RailStop | undefined;
  const active = new Map<number, { mesh: T.Mesh; detailed: boolean }>();
  const parts = solids();
  const maximum = floor(railLength / near);
  const blackout = railPoint(40);
  let previousX = Infinity,
    previousZ = Infinity;
  function remove(index: number) {
    const piece = active.get(index);
    if (!piece) return;
    piece.mesh.removeFromParent();
    piece.mesh.geometry.dispose();
    active.delete(index);
  }
  function update(x: number, z: number, onboard = false) {
    if (!Number.isFinite(x + z)) return;
    const site = stops.find((s) => hypot(s.x - x, s.z - z) < (mobile ? 315 : 405));
    if (site !== orchard) {
      hedges?.removeFromParent();
      hedges?.dispose();
      hedges = undefined;
      orchard = undefined;
      if (site) {
        // Some countryside tiles have no fruit trees of their own. The
        // district batches in the scene share the same canopy in that case.
        const orange = (p: T.Object3D): p is T.InstancedMesh => {
          if (!(p instanceof T.InstancedMesh) || !p.geometry.hasAttribute('flex')) return false;
          const uv = p.geometry.getAttribute('uv');
          return !!uv && uv.getX(0) < 0.5 && uv.getY(0) > 0.5;
        };
        const source = root.children.find(orange) ?? root.parent?.children.find(orange);
        if (source) {
          hedges = margins(site, source, mobile);
          if (hedges) {
            root.add(hedges);
            orchard = site;
          }
        }
      }
    }
    // The occluder is the first quad in the first batch. Omit it while the
    // camera is inside a passing coach, including a cut back from Central.
    const hideScreen = onboard && hypot(x - blackout.x, z - blackout.z) < 36;
    const bore = active.get(0)?.mesh.geometry;
    if (bore) bore.setDrawRange(hideScreen ? 6 : 0, Infinity);
    if (hypot(x - previousX, z - previousZ) < 13) return;
    previousX = x;
    previousZ = z;
    const far = mobile ? 426 : 639;
    for (let i = 0; i <= maximum; i++) {
      const a = i === 0 ? -45 : i * near,
        b = min(railLength, (i + 1) * near);
      const center = railPoint((a + b) * 0.5);
      const range = hypot(center.x - x, center.z - z) - (b - a) * 0.5;
      if (range >= far) {
        remove(i);
        continue;
      }
      const item = active.get(i);
      const detailed = range < (mobile ? 56 : 101) + (item?.detailed ? 24 : 0);
      if (item?.detailed === detailed) continue;
      remove(i);
      const batch = new Batch();
      if (i === 0) {
        const p = railPoint(40, 1, -3.78),
          q = railPoint(40, 1, 3.78);
        batch.wall(p.x, p.z, q.x, q.z, 0, 6, 0x040505, 16);
      }
      track(batch, a, b, detailed);
      const mesh = batch.build(material);
      if (i === 0) mesh.geometry.setDrawRange(hideScreen ? 6 : 0, Infinity);
      mesh.name = 'Vía regional · ' + i;
      // Near contact wires, piers and the overpass share the town shadow map.
      mesh.castShadow = detailed;
      root.add(mesh);
      active.set(i, { mesh, detailed });
    }
  }
  return {
    parts,
    update,
    dispose() {
      hedges?.removeFromParent();
      hedges?.dispose();
      for (const key of active.keys()) remove(key);
    },
  };
}
