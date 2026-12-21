import { Vector3 } from 'three';
import type { Ground, Piece } from '../ground';
import { contact } from './rules';

type Point = { x: number; y: number; z: number };
const aim = new Vector3(),
  start = new Vector3(),
  direction = new Vector3(),
  a = new Vector3(),
  ray = new Vector3();

// The network and colliders use local heights. Only the rendered scene
// includes regional relief, relative to the camera. Translate the shot
// back into that local frame at the target, preserving its crouch.
export function aimedContact(
  ground: Ground,
  eye: Vector3,
  direction: Vector3,
  enemy: Point & { kind: number; crouch?: number },
  limit: number,
  assist: number,
) {
  const offset = ground.extension?.relativeRise?.(enemy.x, enemy.z) ?? 0;
  aim.copy(eye);
  aim.y -= offset;
  return contact(aim, direction, enemy, enemy.kind, limit, assist);
}

export function shotEnd(ground: Ground, out: Vector3, eye: Vector3, dir: Vector3, length: number) {
  out.copy(eye).addScaledVector(dir, length);
  out.y -= ground.extension?.relativeRise?.(out.x, out.z) ?? 0;
  return out;
}

// On sloping streets a straight sightline is a curve in the simulation's
// local coordinates. Intersect short chords so a lower wall behind a crest
// cannot block a clear shot, and a higher one actually provides cover.
export function sightline(
  ground: Ground,
  eye: Vector3,
  dir: Vector3,
  limit: number,
  filter?: (o: Piece) => boolean,
) {
  const rise = ground.extension?.relativeRise;
  if (!rise || eye.x < 350 || !Number.isFinite(limit) || limit <= 0)
    return ground.ray(eye, dir, limit, 'aim', filter);
  const end = new Vector3();
  a.copy(eye);
  a.y -= rise(a.x, a.z);
  const span = 5 / Math.max(0.01, Math.hypot(dir.x, dir.z));
  for (let t = 0; t < limit; t += span) {
    const n = Math.min(t + span, limit);
    shotEnd(ground, end, eye, dir, n);
    ray.subVectors(end, a);
    const distance = ray.length();
    if (distance < 1e-8) break;
    ray.multiplyScalar(1 / distance);
    const hit = ground.ray(a, ray, distance, 'aim', filter);
    if (a.y >= 0 && end.y < 0 && end.x > 470) {
      const fraction = a.y / (a.y - end.y);
      if (fraction * distance <= hit.length) {
        end.lerpVectors(a, end, fraction);
        return { point: end, item: undefined, terrain: true, length: t + (n - t) * fraction };
      }
    }
    if (hit.item || hit.terrain) {
      hit.length = t + (n - t) * (hit.length / distance);
      return hit;
    }
    a.copy(end);
  }
  return { point: end, length: limit, item: undefined, terrain: false };
}

// AI endpoints are both local (including a remote teammate's eye height).
// Use exactly the player's visibility test between the rendered endpoints.
export function localSight(
  ground: Ground,
  from: Vector3,
  to: Vector3,
  trim: number,
  filter?: (o: Piece) => boolean,
) {
  const rise = ground.extension?.relativeRise;
  start.copy(from);
  direction.copy(to);
  if (rise && from.x >= 350) {
    start.y += rise(from.x, from.z);
    direction.y += rise(to.x, to.z);
  }
  direction.sub(start);
  const limit = Math.max(0, direction.length() - trim);
  return sightline(ground, start, direction.normalize(), limit, filter);
}
