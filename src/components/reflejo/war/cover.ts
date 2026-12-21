import { Vector3 } from 'three';
import type { Ground, Piece } from '../ground';
import { localSight } from './grade';
import type { Position } from '../navigation';

const { abs, max, min, hypot } = Math;
const eye = new Vector3(), ray = new Vector3();

export type Cover = {
  hide: Position;
  aim: Position;
  piece: Piece;
  phase: 'run' | 'hide' | 'peek';
  time: number;
  volleys: number;
  duration: number;
};

const solid = (piece: Piece) => piece.part.solid !== false || piece.part.surface === 'glass';

function blocked(ground: Ground, point: Position, height: number, target: Vector3) {
  eye.set(point.x, point.y + height, point.z);
  ray.subVectors(target, eye);
  const reach = ray.length();
  if (reach < .25) return;
  return localSight(ground, eye, target, .12, solid).item;
}

// A removed cadastral fixture can have id -1 and never be marked dead.
// Recheck the sight line against the live grid, including after a repair.
export function sheltered(ground: Ground, slot: Cover, target: Vector3) {
  return !slot.piece.dead && !!blocked(ground, slot.hide, 1.09, target);
}

function footing(ground: Ground, from: Position, x: number, z: number) {
  const y = ground.footHeight(x, z, from.y);
  if (abs(y - from.y) > .31) return;
  const point = { x, y, z };
  if (ground.safe(point, true)) return point;
}

function route(ground: Ground, a: Position, b: Position) {
  const steps = Math.ceil(hypot(a.x - b.x, a.z - b.z) / .56);
  for (let i = 1; i < steps; i++) {
    if (!footing(ground, a, a.x + (b.x - a.x) * i / steps, a.z + (b.z - a.z) * i / steps)) return false;
  }
  return true;
}

/** Find a protected spot and its paired firing position, never a blind
 * dead end. Low walls permit a vertical peek. Taller walls need an open
 * corner. The four checks use the piece's actual oriented footprint. */
export function coverSearch(ground: Ground) {
  const options: Piece[] = [];
  return function find(
    actor: Position, target: Vector3, prefer: number,
    others: readonly { cover?: Cover }[],
  ): Cover | undefined {
    options.length = 0;
    // Ground.local, Ground.safe and Ground.ray share one scratch array.
    // Retain a bounded shortlist before doing any further ground queries.
    let nearest = Infinity;
    for (const piece of ground.local(actor.x, actor.z, 6)) {
      const { part: p, box } = piece;
      if (piece.dead || p.solid === false || p.tread || p.motion || p.traffic !== undefined ||
          p.surface === 'plant' || p.surface === 'glass' || p.automobile || p.carrier !== undefined ||
          box.max.y < actor.y + 1.09 || box.min.y > actor.y + .58 || max(p.w, p.d) < .91) continue;
      const d = max(0, box.min.x - actor.x, actor.x - box.max.x) ** 2 +
                max(0, box.min.z - actor.z, actor.z - box.max.z) ** 2;
      if (d > 36) continue;
      if (d < nearest) {
        nearest = d;
        options.unshift(piece);
        if (options.length > 10) options.pop();
      } else if (options.length < 10) options.push(piece);
    }
    let attempts = 0;
    for (const piece of options) {
      const { x, z, w, d, ry = 0 } = piece.part;
      const turn = ry + (d > w ? Math.PI / 2 : 0);
      const c = Math.cos(turn), s = Math.sin(turn);
      const front = Math.sign((target.x - x) * s + (target.z - z) * c) || 1;
      const back = -front * (min(w, d) * .5 + .55);
      const edge = max(w, d) * .5;
      const lateral = (actor.x - x) * c - (actor.z - z) * s;
      const side = Math.sign(lateral) || prefer;
      const at = (u: number) => footing(ground, actor, x + c * u + s * back, z - s * u + c * back);
      const low = piece.box.max.y - actor.y < 1.44;
      for (let i = low ? 0 : 1; i <= 2; i++) {
        const sign = i === 2 ? -side : side;
        const inset = max(0, edge - .56);
        const u = i ? sign * inset : max(-inset, min(inset, lateral));
        const approach = hypot(u - lateral, (actor.x - x) * s + (actor.z - z) * c - back);
        if (approach > 6.21) continue;
        if (++attempts > 9) return;
        const hide = at(u);
        if (!hide || hypot(hide.x - target.x, hide.z - target.z) < 4 ||
            others.some(o => o.cover && hypot(o.cover.hide.x - hide.x, o.cover.hide.z - hide.z) < 1.47) ||
            blocked(ground, hide, 1.09, target) !== piece) continue;
        let aim = hide;
        if (blocked(ground, aim, 1.32, target)) {
          if (!i) continue;
          const corner = at(sign * (edge + .79));
          if (!corner || blocked(ground, corner, 1.32, target) || !route(ground, hide, corner)) continue;
          aim = corner;
        }
        if (!route(ground, actor, hide)) continue;
        return { hide, aim, piece, phase: 'run', time: 0, volleys: 0, duration: 0 };
      }
    }
  };
}
