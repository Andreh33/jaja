import { Ray, Vector3 } from 'three';
import { edge, inside, type Shell } from './data';
import { soffitDepth } from './hogar-pisos';
import { casaPozoquebrao } from './casa-pozoquebrao';

// End gables (vertical), then two pairs of sloping triangles. Even on
// askew plots the shared diagonal is part of the shape, not an approximation.
export const roofIndices = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0] as const;
const cache = new WeakMap<Shell, { height: number; points?: Vector3[] }>();

function convex(p: number[]) {
  let sign = 0;
  for (let a = 0; a < 8; a += 2) {
    const b = (a + 2) % 8, c = (a + 4) % 8;
    const turn = Math.sign(
      (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]),
    );
    if (!turn || (sign && turn !== sign)) return false;
    sign = turn;
  }
  return true;
}

/** One source of vertices for the streamed tile, falling roof and physical surface.
 * Height surveys can update the same shell in place, keeping its damage IDs. */
export function roofPoints(row: Shell): readonly Vector3[] | undefined {
  const [height, kind, , , id, rings, xy] = row;
  if (kind >= 4 || rings.length !== 1 || xy.length !== 8 || id % 5 === 0 || casaPozoquebrao(id)) return;
  const previous = cache.get(row);
  if (previous?.height === height) return previous.points;
  if (!convex(xy)) {
    cache.set(row, { height });
    return;
  }
  const h = height * 0.01;
  const k = edge(row, 0, 1).w < edge(row, 1, 2).w ? 0 : 1;
  const a = edge(row, k, k + 1), b = edge(row, k + 2, (k + 3) % 4);
  const rise = Math.min(kind === 1 ? 2 : 1.35, Math.min(a.w, b.w) * 0.17);
  const points: Vector3[] = [];
  for (let j = 0; j < 4; j++) {
    const i = ((j + k) % 4) * 2;
    points.push(new Vector3(xy[i] * 0.01, h + 0.013, xy[i + 1] * 0.01));
  }
  points.push(new Vector3(a.x, h + rise + 0.02, a.z), new Vector3(b.x, h + rise + 0.02, b.z));
  cache.set(row, { height, points });
  return points;
}

// Height is requested inside the footprint. Skip the two vertical caps.
// Projected barycentric coordinates avoid a normalized ray per footstep.
export function roofHeight(row: Shell, x: number, z: number) {
  const points = roofPoints(row);
  if (points) {
    for (let i = 3; i < roofIndices.length; i += 3) {
      if (i === 9) continue;
      const a = points[roofIndices[i]], b = points[roofIndices[i+1]], c = points[roofIndices[i+2]];
      const bx = b.x - a.x, bz = b.z - a.z, cx = c.x - a.x, cz = c.z - a.z;
      const area = bx * cz - bz * cx;
      if (Math.abs(area) < 1e-10) continue;
      const dx = x - a.x, dz = z - a.z;
      const u = (dx * cz - dz * cx) / area, v = (bx * dz - bz * dx) / area;
      if (u >= -1e-8 && v >= -1e-8 && u+v <= 1+1e-8) return a.y + u*(b.y-a.y) + v*(c.y-a.y);
    }
  }
  return row[0] * 0.01;
}

const trace = new Ray(), hit = new Vector3();

/** Unit direction and distances in metres. Below the ceiling the only
 * interior contact is the soffit, above it the first exterior triangle. */
export function roofDistance(row: Shell, from: Vector3, dir: Vector3, limit: number) {
  const h = row[0] * 0.01;
  const endY = from.y + dir.y * limit;
  if (Math.max(from.y, endY) < h - soffitDepth || Math.min(from.y, endY) > h + 2.02) return limit;
  if (dir.y > 0) {
    const t = (h - soffitDepth - from.y) / dir.y;
    if (t >= 0.001 && t < limit && inside(row, from.x + dir.x * t, from.z + dir.z * t)) return t;
  }
  const points = roofPoints(row);
  if (!points) {
    if (dir.y >= 0) return limit;
    const t = (h - from.y) / dir.y;
    return t >= 0.001 && t < limit && inside(row, from.x + dir.x * t, from.z + dir.z * t) ? t : limit;
  }
  if (Math.min(from.y, endY) > points[4].y || Math.max(from.y, endY) < points[0].y) return limit;
  trace.set(from, dir);
  let nearest = limit;
  for (let i = 0; i < roofIndices.length; i += 3) {
    const a = points[roofIndices[i]], b = points[roofIndices[i+1]], c = points[roofIndices[i+2]];
    if (trace.intersectTriangle(a, b, c, false, hit)) {
      const t = hit.distanceTo(from);
      if (t >= 0.001 && t < nearest) nearest = t;
    }
  }
  return nearest;
}

/** Old saves and underside shots address the slab. The new surface and the
 * two exposed gables all map to the same roof key, never a new network ID. */
export function roofImpact(row: Shell, x: number, y: number, z: number) {
  const h = row[0] * 0.01;
  if (y < h - 0.19 || y > h + 2.21) return false;
  if (inside(row,x,z) && (Math.abs(y-h) < 0.19 || Math.abs(y-roofHeight(row,x,z)) < 0.19)) return true;
  const points = roofPoints(row);
  if (!points) return false;
  // A ray terminating on a vertical face can sit just outside inside()'s
  // half-open footprint. Accept the actual triangular end, not its whole box.
  for (let i = 0; i < 4; i += 2) {
    const a = points[i], b = points[i+1], top = points[4+i/2];
    const dx = b.x-a.x, dz = b.z-a.z;
    const u = ((x-a.x)*dx + (z-a.z)*dz) / (dx*dx + dz*dz);
    if (u < 0 || u > 1 || Math.hypot(x-a.x-u*dx,z-a.z-u*dz) > 0.025) continue;
    if (y <= a.y + (top.y-a.y)*(1-Math.abs(2*u-1)) + 0.19) return true;
  }
  return false;
}
