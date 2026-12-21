import { sailHit } from './loft';
import type { Ray, Vector3 } from 'three';
import type { Part } from './types';
import type { Body, Piece } from '../ground';
import type { Contact } from '../contact';

// The dimensions belong to the same quarter-round and its extruded reveals
// as foundry.archSegment. Coordinates are normalized to the unit physics box.
const span = 1.007;
const rise = 1.117;
const segments = 16;
export const soffit = Array.from({ length: segments + 1 }, (_, i) => {
  const t = (i / segments) * Math.PI * 0.5;
  return { x: Math.sin(t) / span - 0.5, y: Math.cos(t) / rise - 0.5 };
});

const epsilon = 1e-8;

function within(p: Vector3) {
  return Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 0.5 + epsilon;
}

/** Called after ray.intersectBox in the local frame. out initially holds the
 * first positive intersection with the box. A camera may start inside that
 * box, in the open part of the arch or above the cloth of a triangular sail. */
export function refineSilhouette(ray: Ray, shape: Part['shape'], out: Vector3): boolean {
  if (shape === 'mainsail' || shape === 'staysail') return sailHit(ray, shape, out);
  if (shape !== 'spandrel' && shape !== 'wedge') return true;
  const { origin: p, direction: d } = ray;
  const inside = within(p);
  if (shape === 'wedge') {
    // Triangle vertices in XY: (-.5,-.5), (.5,-.5), (.5,.5).
    const struck = out.x + epsilon >= out.y;
    if (inside) {
      if (p.x >= p.y === struck) return struck;
    } else if (struck) return true;
    const gradient = d.x - d.y;
    if (Math.abs(gradient) < epsilon) return false;
    const t = (p.y - p.x) / gradient;
    if (t < 0) return false;
    return within(ray.at(t, out));
  }

  // Test the same facets as the visible underside. The deeper voussoir
  // moulding lays on this springing, but is not a second solid wall.
  const entranceX = out.x;
  let struck = entranceX >= soffit[segments].x;
  if (!struck) {
    for (let i = 0; i < segments; i++) {
      const a = soffit[i],
        b = soffit[i + 1];
      if (entranceX > b.x) continue;
      struck = (out.y - a.y) * (b.x - a.x) >= (entranceX - a.x) * (b.y - a.y) - epsilon;
      break;
    }
  }
  if (struck && !inside) return true;

  let nearest = Infinity;
  for (let i = 0; i < segments; i++) {
    const a = soffit[i],
      b = soffit[i + 1];
    const nx = a.y - b.y,
      ny = b.x - a.x;
    const gradient = d.x * nx + d.y * ny;
    if (Math.abs(gradient) < epsilon) continue;
    const t = ((a.x - p.x) * nx + (a.y - p.y) * ny) / gradient;
    if (t < 0 || t >= nearest) continue;
    const x = p.x + t * d.x,
      z = p.z + t * d.z;
    if (x < a.x - epsilon || x > b.x + epsilon || Math.abs(z) > 0.5 + epsilon) continue;
    nearest = t;
  }
  if (!Number.isFinite(nearest)) return struck;
  ray.at(nearest, out);
  return true;
}

/**
 * Head clearance under a quarter arch. The lowest point over the player's
 * circular footprint is the one furthest towards the support (+X locally).
 * When just skimming the wall, use the chord where the circle first enters
 * the masonry, not the full radius. This keeps both directions continuous.
 */
export function underside(piece: Piece, body: Pick<Body, 'x' | 'z'>, r: number) {
  const { part, box, inverse } = piece;
  const bottom = box.min.y;
  if (part.roof) {
    const e = inverse.elements,
      m = piece.matrix.elements;
    const z = Math.abs(e[2] * body.x + e[10] * body.z + e[14]);
    const gap = Math.max(0, z - 0.5) * part.d;
    const width = gap === 0 ? r : Math.sqrt(Math.max(0, r * r - gap * gap));
    const dx = m[4] * (body.x - part.x) + m[6] * (body.z - part.z);
    const reach = width * Math.sqrt(m[4] * m[4] + m[6] * m[6]);
    const level = part.y - (0.5 * part.h * part.h + dx + reach) / m[5];
    return Math.max(bottom, Math.min(box.max.y - m[5], level));
  }
  if (part.shape !== 'spandrel' || part.rx || part.rz) return bottom;
  const e = inverse.elements;
  const z = Math.abs(e[2] * body.x + e[10] * body.z + e[14]);
  const gap = Math.max(0, z - 0.5) * part.d;
  const width = gap === 0 ? r : Math.sqrt(Math.max(0, r * r - gap * gap));
  const x = e[0] * body.x + e[8] * body.z + e[12] + width / part.w;
  if (x >= soffit[segments].x) return bottom;
  if (x <= -0.5) return bottom + part.h / rise;
  let start = 0,
    end = segments;
  while (end > start + 1) {
    const mid = (end + start) >> 1;
    if (soffit[mid].x > x) end = mid;
    else start = mid;
  }
  const a = soffit[start],
    b = soffit[end];
  return bottom + part.h * (a.y + 0.5 + ((b.y - a.y) * (x - a.x)) / (b.x - a.x));
}

/**
 * Refine the previous planar contact to the section of wall at head height.
 * Climbing into an arch from its centre should meet the curved stone gently,
 * not be expelled through the full depth of the wall to either side.
 */
export function archContact(
  piece: Piece,
  body: Pick<Body, 'x' | 'z'>,
  r: number,
  head: number,
  hit: Contact,
) {
  const { part, inverse, matrix } = piece;
  if (part.roof) {
    const m = matrix.elements;
    if (head <= piece.box.min.y) return false;
    if (head >= piece.box.max.y - m[5]) return true;
    const slope = Math.sqrt(m[4] * m[4] + m[6] * m[6]);
    if (slope < 1e-8) return true;
    const dx = m[4] * (body.x - part.x) + m[6] * (body.z - part.z);
    const side = ((part.y - head) * m[5] - 0.5 * part.h * part.h - dx) / slope;
    return edgeContact(piece, body, side, -m[4] / slope, -m[6] / slope, r, hit);
  }
  if (part.shape !== 'spandrel' || part.rx || part.rz) return true;
  const v = (head - part.y) / part.h;
  if (v <= -0.5) return false;
  if (v >= soffit[0].y) return true;
  let start = 0,
    end = segments;
  while (end > start + 1) {
    const mid = (end + start) >> 1;
    if (soffit[mid].y < v) end = mid;
    else start = mid;
  }
  const a = soffit[start],
    b = soffit[end];
  const edge = a.x + ((v - a.y) * (b.x - a.x)) / (b.y - a.y);
  const t = inverse.elements;
  const side = (edge - t[0] * body.x - t[8] * body.z - t[12]) * part.w;
  const m = matrix.elements;
  return edgeContact(piece, body, side, -m[0] / part.w, -m[2] / part.w, r, hit);
}

function edgeContact(
  piece: Piece,
  body: Pick<Body, 'x' | 'z'>,
  side: number,
  gx: number,
  gz: number,
  r: number,
  hit: Contact,
) {
  const t = piece.inverse.elements;
  const { part } = piece;
  const z = t[2] * body.x + t[10] * body.z + t[14];
  const front = (Math.abs(z) - 0.5) * part.d;
  if (side >= r) return false;
  let nx = -1,
    nz = 0,
    distance = side;
  if (side > 0 && front > 0) {
    distance = Math.sqrt(side * side + front * front);
    if (distance >= r) return false;
    nx = -side / distance;
    nz = (Math.sign(z) * front) / distance;
  }
  const depth = r - distance;
  if (depth < hit.depth) {
    const m = piece.matrix.elements;
    hit.x = -gx * nx + (m[8] / part.d) * nz;
    hit.z = -gz * nx + (m[10] / part.d) * nz;
    hit.depth = depth;
  }
  return true;
}
