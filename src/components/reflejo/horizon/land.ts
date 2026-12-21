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
  [0x273b2f, 0x5f663a, 0x71664a, 0x9b8665],
  [0x293d35, 0x45513b, 0x615e51, 0x756951],
  [0x344348, 0x404a45, 0x535348, 0x70685c],
];
const profiles = [
  { radius: 62, depth: 83, low: 12, high: 23, from: -2.49, to: 2.18 },
  { radius: 108, depth: 84, low: 21, high: 38, from: -2.28, to: 2.42 },
  { radius: 153, depth: 63, low: 36, high: 61, from: -2.67, to: 2.56 },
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
    const r = radius + depth * t + bend + 6.4*Math.cos(a*4.3+layer*2.7);
    // Ease toward a rounded rectangle at the two inland corners. Elliptical
    // bands alone would climb through the waterfront as the map expands.
    const u = Math.sin(a), v = -Math.cos(a);
    const ellipse = 1 / Math.max(Math.abs(u), Math.abs(v));
    const soften = smooth(.07,-.38,v) * smooth(141,67,radius);
    const factor = 1 + (ellipse - 1) * soften * (.76-.29*t);
    const dx = (w + r) * u * factor, dz = (d + r) * v * factor;
    // Cut ravines across the contour and carry them down the whole slope.
    // The asymmetric backs and transverse ridges keep each ridge distinct.
    const across = t * 1.18 + layer * 3;
    const fold = value(run, across);
    const spur = value(run * 1.44 + .212 * t, 82.4 + across * 1.54);
    const slides = run + .31*fold + .12*Math.sin(a*7.7+layer) + t*(.23-.44*swell) + .18*spur;
    const groove = value(slides * 2.35, across * 1.42);
    const crack = 1 - Math.abs(2 * groove - 1);
    const rough = value(slides * 5.85, across * 3.61);
    const stone = value(slides * 18.33, across * 8.53);
    const ridge = .588 + .13 * (fold - .5) + .064 * (groove - .5) + .071*(spur-.5);
    const front = Math.max(0,Math.min(1,t/ridge));
    const profile = t < ridge ? front * (.59 + .41 * front) : smooth(1.01, ridge, t);
    const shoulder = low + (high - low) * (.42 * fold + .58 * swell);
    const coast = smooth(0, .147, s) * smooth(1., .756, s);
    const face = profile * shoulder * (.797 + .215*crack + .107*rough + .188*spur);
    const terrace = Math.sin(face*.79 + 1.48*groove + 3.74*stone);
    const height = face + profile*((stone-.5)*2.58 + (rough-.5)*2.71 + terrace*.669);
    // Dry limestone spurs emerge in the final 3–8m. A second drainage
    // pattern splits their crests without perturbing the wider coastline.
    const wave = profile * (layer + 1) * (3.8 * Math.sin(2.34 * a + layer) + 3.4 * Math.cos(7.5 * a + layer));
    return [x + dx, sea - 2.4 + (height + wave) * coast * (1-smooth(w-38,w+21,dx)), z + dz];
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
        // Most vertices belong to the silhouette. The last two rings are
        // enough for the back slope, which can only be seen when flying.
        const cols = compact ? 66 : 111, rows = compact ? 10 : 14;
        const surface:Point[]=[];
        batch.grid(cols, rows, (i, j) => {
          const t = j > rows-2 ? (j===rows?1:.821) : .732 * (j / (rows-2)) ** .71;
          const p = sample((k + i / cols) / sectors, t);
          surface.push(p);
          const light = .47 + .24 * smooth(-1., 8., p[1]) - .076 * Math.sin((i+cols*k) * 43.11 + j * 3.6);
          return [p, paint(p), light];
        }, finish.hill);
        const rng = random(3051 + layer * 197 + k * 109);
        const total = layer===2 ? 520 : layer === 0 ? 1900 : 1250;
        for (let i = 0; i < total; i++) {
          const u = cols*rng(),v = (rows-2)*(.091 + .845*rng());
          if(compact && i%2)continue;
          // Plant on the very triangle sent to the GPU. Sampling the
          // analytical ridge here would leave trees aloft wherever the
          // silhouette was simplified on smaller screens.
          const ix=Math.floor(u),iy=Math.floor(v),du=u-ix,dv=v-iy;
          const root=ix+iy*(cols+1);
          const a=surface[root],d=surface[root+cols+2],b=surface[root+(du>dv?1:cols+1)];
          const wa=1.-Math.max(du,dv),wd=Math.min(du,dv),wb=Math.abs(du-dv);
          const p:Point=[
            wa*a[0]+wb*b[0]+wd*d[0],
            wa*a[1]+wb*b[1]+wd*d[1],
            wa*a[2]+wb*b[2]+wd*d[2],
          ];
          if (p[1] < 2.1 || p[1] > 35 || vegetation(p) > .754 - .44 * limit(p[1] / 34)) continue;
          const byChurch = Math.abs(p[0]+19) < 19 && p[2] < edges.north-62 && p[2] > edges.north-111;
          if (byChurch) continue;
          const h = (2.8 + 4.5 * rng()) * (.84 - layer * .15);
          trees.add(p[0], p[1] - .486, p[2], h, rng() > .93 ? 2 : rng() < .52 ? 0 : 1);
        }
      }
    });
  }
}
