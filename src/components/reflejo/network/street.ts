import { onMap } from './wire';
import type { CrowdHit } from '../paseantes';
import type { Pose } from './types';

// Unlike throws, a hold is transient. A silent tab must never leave an NPC suspended.
export const HOLD_LIFETIME = 2100;
export function validHold(pose: Pose) {
  const h = pose.hold;
  if (h === undefined) return true;
  if (!h || !(pose.action & 16) || !Number.isInteger(h.id) || h.id < 0 ||
      (h.id >= 130 && (h.id < 256 || h.id >= 512))) return false;
  return [h.x,h.y,h.z,h.yaw].every(Number.isFinite) && Math.abs(h.y) <= 180 &&
    Math.abs(h.yaw) <= Math.PI * 2 && Math.hypot(h.x-pose.x,h.y-pose.y,h.z-pose.z) <= 10 &&
    (h.id >= 256 ? h.x > 350 && onMap(h.x,h.z) : Math.abs(h.x) <= 223 && h.z >= -177 && h.z <= 165);
}

export type Sky = { night?: boolean; rain?: boolean };
export type Volley = { by: string; seq: number; at: number; hits: CrowdHit[] };
export const MAX_HITS = 32;
export const MAX_VOLLEYS = 12;
export const HIT_LIFETIME = 2400;

export function validSky(s: Sky | undefined): s is Sky {
  return !!s && (s.night !== undefined || s.rain !== undefined) &&
    (s.night === undefined || typeof s.night === 'boolean') &&
    (s.rain === undefined || typeof s.rain === 'boolean');
}
export function validHit(h: CrowdHit) {
  if (!h || !Number.isInteger(h.id) || h.id < 0 || (h.id >= 130 && (h.id < 256 || h.id >= 512))) return false;
  const { x, y, z, yaw, vx, vy, vz, dx, dy, dz } = h;
  const speed = vx * vx + vy * vy + vz * vz;
  return [x, y, z, yaw, vx, vy, vz, dx, dy, dz].every(Number.isFinite) &&
    (h.id>=256 ? x>350 && onMap(x,z) : Math.abs(x) <= 223 && z >= -177 && z <= 165) &&
    Math.abs(y) <= 180 && Math.abs(yaw) <= 6.29 &&
    speed >= .01 && speed <= 1600 && dx * dx + dy * dy + dz * dz <= 16;
}
const round = (n: number) => Math.round(n * 1000) / 1000;
export function compactHit(hit: CrowdHit): CrowdHit {
  const { id, x, y, z, yaw, vx, vy, vz, dx, dy, dz } = hit;
  return { id, x: round(x), y: round(y), z: round(z), yaw: round(yaw),
    vx: round(vx), vy: round(vy), vz: round(vz), dx: round(dx), dy: round(dy), dz: round(dz) };
}

// Each writer owns an immutable, monotonically numbered command stream.
// A retransmission, a join or a fresh bitmap must never throw the same walker twice.
export class StreetInbox {
  private latest = new Map<string, number>();
  accept(groups: Volley[] | undefined, quiet: boolean, launch: (hit: CrowdHit) => unknown) {
    if (quiet) this.latest.clear();
    for (const group of groups ?? []) {
      if ((this.latest.get(group.by) ?? 0) >= group.seq) continue;
      this.latest.set(group.by, group.seq);
      if (!quiet) for (const hit of group.hits) if (validHit(hit)) launch(hit);
    }
  }
}
