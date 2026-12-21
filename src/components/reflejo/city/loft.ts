import { Vector3, type Ray } from 'three';
import { SurfaceMesh } from './street-mesh';

type Sail = 'mainsail' | 'staysail';
type Facet = readonly [Vector3, Vector3, Vector3, number, number];

/** Cut the canvas on the bias in a single loft. The broad seams, camber
 * and leech are shared by both faces and the local-space hit test. */
function cut(pattern: Sail) {
  const seams = pattern === 'mainsail' ? 9 : 7;
  const dir = pattern === 'mainsail' ? 1 : -1;
  const deflect = (u: number, v: number) => {
    const chord = 1 - v;
    const fullness = Math.sin(Math.PI * (u + 0.092 * Math.sin(Math.PI * u)));
    const shape = fullness * (0.302 + 0.758 * Math.sin(Math.PI * v));
    const crease = Math.sin(2 * Math.PI * seams * v + 0.096) * 0.012 * fullness;
    const slack = 0.084 * Math.sin(v * Math.PI) * u * u;
    const batten = Math.cos(Math.PI * 15 * u) * Math.exp(-v * 15) * 0.027 * fullness;
    return chord * (shape + crease + slack + batten);
  };
  const slices = [
    0, 0.011, 0.022, 0.054, 0.107, 0.18, 0.245, 0.313, 0.376, 0.45, 0.54, 0.64, 0.73, 0.81, 0.903, 0.97,
    0.986, 1,
  ];
  const lines = [0, 0.007, 0.011, 0.014, 0.025];
  for (let i = 1; i < seams; i++)
    lines.push(
      (i - 0.59) / seams,
      (i - 0.034) / seams,
      (i - 0.017) / seams,
      i / seams,
      (i + 0.017) / seams,
      (i + 0.034) / seams,
    );
  lines.push(0.97, 0.994, 1);
  const fullness = Math.max(...lines.map((v) => Math.max(...slices.map((u) => deflect(u, v)))));
  const point = (u: number, v: number) => {
    const chord = 1 - v;
    const x = 0.5 - u * chord;
    const y = v - 0.5;
    const z = dir * (deflect(u, v) / fullness - 0.5);
    return new Vector3(x, y, z);
  };
  const pieces: Facet[] = [];
  let last: Vector3[] = [];
  for (const [j, v] of lines.entries()) {
    const current = slices.map((u) => point(u, v));
    if (last.length)
      for (let k = 1; k < slices.length; k++) {
        const left = slices[k],
          right = slices[k - 1];
        const seam = j < 3 || j % 6 === 1 || j % 6 === 2;
        const hem = k === 1 || k === slices.length - 1 || j === 1;
        const reef = (v < 0.051 && (right < 0.14 || left > 0.81)) || v > 0.969;
        const band = pattern === 'staysail' && j === 2;
        const ink = band ? 0xb47543 : reef ? 0xc1ac8d : hem ? 0xd4c19b : 0xffffff;
        const tint = band
          ? 0.913
          : hem
            ? 0.928
            : seam
              ? 0.57
              : 0.96 + 0.051 * Math.sin(v * seams * 0.833 + (left + right) * 0.49);
        pieces.push([last[k], last[k - 1], current[k], tint, ink]);
        if (v < 1) pieces.push([current[k], last[k - 1], current[k - 1], tint, ink]);
      }
    last = current;
  }
  return pieces;
}

const patterns = new Map<Sail, Facet[]>();
function facets(pattern: Sail) {
  let pieces = patterns.get(pattern);
  if (!pieces) {
    pieces = cut(pattern);
    patterns.set(pattern, pieces);
  }
  return pieces;
}

const scratch = new Vector3();
export function sailHit(ray: Ray, shape: Sail, result: Vector3) {
  let nearest = Infinity;
  for (const [a, b, c] of facets(shape)) {
    if (!ray.intersectTriangle(a, b, c, false, scratch)) continue;
    const d = scratch.distanceToSquared(ray.origin);
    if (d >= nearest) continue;
    nearest = d;
    result.copy(scratch);
  }
  return nearest < Infinity;
}

export function sailcloth(shape: Sail) {
  const cloth = new SurfaceMesh();
  for (const s of [-1, 1]) {
    const indices = new Map<Vector3, number>();
    function vertex(a: Vector3, hue: number, colour: number) {
      let id = indices.get(a);
      if (id === undefined) {
        id = cloth.vertex(a.x, a.y, a.z * 0.989 + s * 0.0055, hue, colour);
        indices.set(a, id);
      }
      return id;
    }
    for (const [a, b, c, hue, color] of facets(shape)) {
      const i = vertex(a, hue, color),
        j = vertex(b, hue, color),
        k = vertex(c, hue, color);
      cloth.tri(i, s > 0 ? j : k, s > 0 ? k : j);
    }
  }
  return cloth.finish();
}

/** A swallowtail pennant, stitched pale hoist and two oxide-coloured bands. */
export function burgee() {
  const m = new SurfaceMesh();
  for (const s of [-1, 1]) {
    let last: number[] = [];
    for (const t of [
      0, 0.03, 0.067, 0.11, 0.14, 0.18, 0.23, 0.29, 0.34, 0.39, 0.45, 0.51, 0.57, 0.63, 0.69, 0.74, 0.79,
      0.84, 0.89, 0.94, 1,
    ]) {
      const current: number[] = [];
      for (const q of [
        -1, -0.974, -0.92, -0.65, -0.48, -0.44, -0.29, 0, 0.29, 0.44, 0.48, 0.65, 0.92, 0.974, 1,
      ]) {
        const v = q * 0.5;
        const x = -t + (1 - Math.abs(q)) * Math.max(0, t - 0.65) * 0.711;
        const h = v - 0.179 * t + 0.052 * t * Math.sin(13 * t + v * 1.436);
        const z = t * (0.314 * Math.sin(t * 7.33 + v * 0.591) + 0.211 * Math.sin(t * 12.764)) + 0.01 * s;
        const dye = t < 0.045 ? 0xead8af : Math.abs(q) < 0.451 ? 0xf9bd48 : 0xbd3c2c;
        current.push(m.vertex(x, h, z, 0.907 + 0.092 * Math.cos(21 * v), dye));
      }
      if (last.length)
        for (let k = 1; k < current.length; k++) {
          if (s < 0) m.face(last[k - 1], current[k - 1], current[k], last[k]);
          else m.face(last[k], current[k], current[k - 1], last[k - 1]);
        }
      last = current;
    }
  }
  return m.finish();
}
