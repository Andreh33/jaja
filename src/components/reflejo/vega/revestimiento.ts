import type { Front } from './facades';
import type { Bay } from './fracture';

export type Rect = { left: number; right: number; bottom: number; top: number };
const eps = 0.002;

// Work in the same facade coordinates as the unbroken panel. A shop may
// occupy just one part of a cadastral edge, with a different local origin.
export function cutsFor(front: Pick<Front, 'x' | 'z' | 'yaw' | 'edgeId'>, holes: readonly Bay[]) {
  const c = Math.cos(front.yaw),
    s = Math.sin(front.yaw);
  const cuts: Rect[] = [];
  for (const bay of holes) {
    if (bay.face !== front.edgeId) continue;
    const x = (bay.x - front.x) * c - (bay.z - front.z) * s;
    const left = x - bay.w * 0.5,
      right = x + bay.w * 0.5;
    const bottom = bay.y - bay.h * 0.5,
      top = bay.y + bay.h * 0.5;
    const prior = cuts[cuts.length - 1];
    // Bays arrive in storey and column order. Coalesce each run of holes,
    // leaving a single break edge through a multi-bay opening.
    if (
      prior &&
      Math.abs(prior.bottom - bottom) < eps &&
      Math.abs(prior.top - top) < eps &&
      Math.abs(prior.left - right) < eps
    )
      prior.left = left;
    else cuts.push({ left, right, bottom, top });
  }
  return cuts;
}

function overlaps(a: Rect, b: Rect) {
  return (
    a.left < b.right - eps && a.right > b.left + eps && a.bottom < b.top - eps && a.top > b.bottom + eps
  );
}
// Clip only the existing instance. Never cover an opening with a new wall.
// A photograph, label or non-planar fitting is removed as one object.
export function retained(
  cuts: readonly Rect[],
  x: number,
  y: number,
  w: number,
  h: number,
  split: boolean,
): boolean | Rect[] {
  const original = { left: x - w * 0.5, right: x + w * 0.5, bottom: y - h * 0.5, top: y + h * 0.5 };
  let pieces: Rect[] | undefined;
  for (const cut of cuts) {
    if (!overlaps(original, cut)) continue;
    if (!split) return false;
    const next: Rect[] = [];
    for (const a of pieces ?? [original]) {
      if (!overlaps(a, cut)) {
        next.push(a);
        continue;
      }
      const { left, right, bottom, top } = a;
      const lo = Math.max(left, cut.left),
        hi = Math.min(right, cut.right);
      if (lo - left > eps) next.push({ left, right: lo, bottom, top });
      if (right - hi > eps) next.push({ left: hi, right, bottom, top });
      if (cut.bottom - bottom > eps) next.push({ left: lo, right: hi, bottom, top: cut.bottom });
      if (top - cut.top > eps) next.push({ left: lo, right: hi, bottom: cut.top, top });
    }
    if (!next.length) return false;
    pieces = next;
  }
  return pieces ?? true;
}
