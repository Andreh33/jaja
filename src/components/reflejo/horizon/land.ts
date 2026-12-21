import * as T from 'three';
import { bounds, sea } from '../ground';
import { Batch, finish, limit, random, smooth, type Point } from './batch';
import type { Orchard } from './trees';

export type Edge = Pick<typeof bounds, 'west' | 'east' | 'north' | 'south'>;
export type Scenery = {
  compact: boolean;
  edges: Edge;
  trees: Orchard;
  build: (name: string, draw: (batch: Batch) => void) => T.Mesh;
};

/** All additions are tied to the four shorelines. On a larger map the districts move
 * out from the city, without stretching houses or pinching an end of the harbour. */
export function shoreline(edges: Edge = bounds) {
  const { east, west, south, north } = edges;
  const x = (east + west) * .5, z = (north + south) * .5;
  const w = (east - west) * .5, d = (south - north) * .5;
  return { x, z, w, d, ...edges };
}

function value(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const a = hash(i, j) * (1 - u) + u * hash(i + 1, j);
  const b = hash(i, j + 1) * (1 - u) + u * hash(i + 1, j + 1);
  return a * (1 - v) + b * v;
}

function hash(x: number, y: number) {
  let tag = Math.imul(x, 0x341235) ^ Math.imul(y, 0x36f61b);
  tag = Math.imul(tag ^ (tag >>> 16), 0x85ebca6b);
  return ((tag ^ (tag >>> 15)) >>> 0) / 4294967296;
}

const faces = [
  [0x2a4639, 0x526040, 0x958261, 0x9e8d74],
  [0x334a43, 0x5b654e, 0x7d7862, 0xa59581],
  [0x3e5554, 0x55655f, 0x79796e, 0xa29d94],
];
const profiles = [
  { radius: 61, depth: 86, low: 16, high: 29, from: -2.35, to: 2.15 },
  { radius: 107, depth: 82, low: 26, high: 52, from: -2.6, to: 2.38 },
  { radius: 152, depth: 64, low: 40, high: 81, from: -2.29, to: 2.52 },
];

/** Fold whole ridges into the bay. Each fold slopes back down to sea level on the
 * reverse face. The same height function plants pines without a raycast. */
function makeRange(edges: Edge, layer: number) {
  const { x, z, w, d } = shoreline(edges);
  const { from, to, radius, depth, low, high } = profiles[layer];
  const colors = faces[layer].map(c => new T.Color(c));
  const color = new T.Color();
  const top = new T.Color();
  function sample(s: number, t: number): Point {
    const a = from + (to - from) * s;
    const run = a * (w + radius) / 44;
    const swell = value(run * .66, 112.6 + layer);
    const bend = 9 * (swell - .5) + 3.7 * Math.sin(run * 2.13) + 1.8 * Math.sin(run * 4.7);
    const r = radius + depth * t + bend;
    // Ease toward a rounded rectangle at the two inland corners. Elliptical
    // bands alone would climb through the waterfront as the map expands.
    const u = Math.sin(a), v = -Math.cos(a);
    const ellipse = 1 / Math.max(Math.abs(u), Math.abs(v));
    const soften = smooth(.07,-.38,v) * smooth(141,67,radius);
    const factor = 1 + (ellipse - 1) * soften * (.76-.29*t);
    const dx = (w + r) * u * factor, dz = (d + r) * v * factor;
    const across = t * 1.45 + layer * 3;
    const fold = value(run, across);
    const groove = value(run * 3.2, across * 2.7);
    const rough = value(run * 10, across * 7.3);
    const stone = value(run * 24, across * 15);
    const ridge = .61 + .16 * (fold - .5) + .09 * (groove - .5);
    const profile = t < ridge ? smooth(-.06, ridge, t) : smooth(1.05, ridge, t);
    const shoulder = low + (high - low) * (.54 * fold + .46 * swell);
    const crack = 1 - Math.abs(2 * groove - 1);
    const coast = smooth(0, .084, s) * smooth(1., .89, s);
    const height = profile * (shoulder + (crack - .56) * 13 + (rough - .5) * 8 + (stone - .5) * 3);
    const wave = profile * (layer + 1) * (6 * Math.sin(2.34 * a + layer) + 4 * Math.cos(7.5 * a + layer));
    return [x + dx, sea - 2.4 + (height + wave) * coast, z + dz];
  }
  function vegetation(p: Point) {
    return value(p[0] * .041, p[2] * .036) * .68 + value(.113 * p[0], .113 * p[2]) * .32;
  }
  function paint(p: Point) {
    const altitude = smooth(8., high * .94, p[1]);
    const v = vegetation(p);
    color.copy(colors[0]).lerp(colors[1], smooth(.23, .79, v));
    top.copy(colors[2]).lerp(colors[3], smooth(.3, .7, v));
    return color.lerp(top, smooth(.19, .9, altitude + v * .48));
  }
  return { sample, vegetation, paint };
}

export function foothills({ compact, edges, trees, build }: Scenery) {
  const scale = Math.max(1, (edges.east - edges.west) / 236);
  const sectors = Math.ceil(5 * scale);
  for (let k = 0; k < sectors; k++) {
    build('Sierra del Astillero · ' + (k + 1), batch => {
      for (let layer = 2; layer >= 0; layer--) {
        const { sample, paint, vegetation } = makeRange(edges, layer);
        const cols = compact ? 54 : 86, rows = compact ? 15 : 23;
        batch.grid(cols, rows, (i, j) => {
          const p = sample((k + i / cols) / sectors, j / rows);
          const light = .63 + .16 * smooth(-1., 8., p[1]) - .07 * Math.sin(i * 43.11 + j * 3.6);
          return [p, paint(p), light];
        }, finish.hill);
        if (layer === 2) continue;
        const rng = random(3051 + layer * 197 + k * 109);
        const total = layer === 0 ? 1900 : 1250;
        for (let i = 0; i < total; i++) {
          const s = (k + rng()) / sectors, t = .16 + .58 * rng();
          const p = sample(s, t);
          if (p[1] < 2.1 || p[1] > 45 || vegetation(p) > .69 - .31 * limit(p[1] / 49)) continue;
          if (compact && i % 2) continue;
          if (layer === 0 && p[2] < edges.north && p[2] > edges.north - 101) continue;
          const h = (2.7 + 4.2 * rng()) * (1.1 - layer * .13);
          trees.add(p[0], p[1] - .67, p[2], h, rng() > .83 ? 2 : rng() < .49 ? 0 : 1);
        }
      }
    });
  }
}
