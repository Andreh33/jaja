import { Vector3 } from 'three';
import type { Ground, Piece } from '../ground';
import type { Position } from '../navigation';
import { onMap } from '../network/wire';
import type { SquadLob } from './protocol';
import type { BattleFrame } from './rules';

export const windup = .48;
const fuse = 1.36;
const { round, min, max, hypot, sin, cos } = Math;
const pass = (piece: Piece) => piece.part.solid !== false || piece.part.surface === 'glass';

export type Lob = {
  id: number;
  thrower: number;
  start: Vector3;
  end: Vector3;
  flight: number;
  left: number;
};

export function packLob(g: Lob): SquadLob {
  const { start: a, end: b } = g;
  return [g.id, g.thrower, round(a.x*100), round(a.y*100), round(a.z*100),
    round(b.x*100), round(b.y*100), round(b.z*100), round(g.flight*1000),
    g.left > 0 ? max(1,round(g.left*1000)) : round(g.left*1000)];
}

export function unpackLob(t: SquadLob): Lob {
  const [id, thrower, x, y, z, u, v, w, flight, left] = t;
  return { id, thrower, start: new Vector3(x*.01,y*.01,z*.01),
    end: new Vector3(u*.01,v*.01,w*.01), flight: flight*.001, left: left*.001 };
}

export const releaseIn = (g: Lob) => g.left - g.flight - fuse;
export const gesture = (g: Lob) => min(1,max(0,(windup - releaseIn(g)) / .83));

function arc(g: Lob, u: number, out: Vector3) {
  out.lerpVectors(g.start, g.end, u);
  out.y += 8.1*g.flight*g.flight*u*(1-u);
  return out;
}

export function position(g: Lob, out: Vector3) {
  const elapsed = -releaseIn(g);
  arc(g,min(1,max(0,elapsed/g.flight)),out);
  const t = elapsed - g.flight;
  if (t > 0 && t < .32) out.y += .18 * Math.sin(Math.PI * t / .32);
  if (t > .32 && t < .48) out.y += .042 * Math.sin(Math.PI * (t-.32) / .16);
  return out;
}

const from = new Vector3(), to = new Vector3(), ray = new Vector3();

/** Check a ballistic lane before committing to a throw. Feet and walls are in
 * the host's world units. The path is sent once as fixed endpoints and time,
 * so packet gaps cannot move an armed grenade after the warning appears. */
export function planLob(
  ground: Ground, id: number, unit: Position & { id: number }, target: Position,
): Lob | undefined {
  const dx = target.x - unit.x, dz = target.z - unit.z;
  const d = hypot(dx,dz);
  if (d < 8 || d > 28 || Math.abs(target.y-unit.y)>4.5) return;
  const offset = (unit.id % 2 ? 1 : -1) * (.57 + (id % 4) * .19);
  const x = target.x - (dx*.51 + dz*offset)/d;
  const z = target.z - (dz*.51 - dx*offset)/d;
  const y = ground.footHeight(x,z,target.y);
  if (Math.abs(y-target.y) > 1 || !onMap(x,z) || !ground.safe({x,y,z},true)) return;
  const start = new Vector3(unit.x + (dx*.34 + dz*.26)/d,
    unit.y + 1.73, unit.z + (dz*.34 - dx*.26)/d);
  if (!onMap(start.x,start.z)) return;
  const g = { id, thrower: unit.id, start, end: new Vector3(x,y+.105,z), flight: 0, left: 0 };
  // Check from shoulder as well, so the launch point cannot bypass a wall.
  from.set(unit.x,unit.y+1.41,unit.z);
  const launch = ray.subVectors(start,from).length();
  if (ground.ray(from,ray.normalize(),launch,'aim',pass).length < launch) return;
  for (const speed of [1, .71]) {
    g.flight = max(.58, (.57 + d*.036) * speed);
    if (d / g.flight > 21) continue;
    from.copy(g.start);
    const n = Math.ceil(8+g.flight*5);
    for (let j=1; j<=n; j++) {
      arc(g,j/n,to);
      const len = ray.subVectors(to,from).length()+.047;
      if (ground.ray(from,ray.normalize(),len,'aim',pass).length < len) break;
      if (j === n) {
        g.left = g.flight + windup + fuse;
        return g;
      }
      from.copy(to);
    }
  }
}

export function warning(g: Lob | undefined, at: Position, yaw: number): BattleFrame['danger'] {
  if (!g || g.left <= 0) return;
  const dx = g.end.x-at.x, dz = g.end.z-at.z;
  const distance = hypot(dx, dz, g.end.y-at.y);
  if (distance > 10.5) return;
  const azimuth = yaw - Math.atan2(-dx,-dz);
  return { distance, seconds: g.left, angle: Math.atan2(sin(azimuth),cos(azimuth)) };
}

// Squad health is shared. A blast uses the most exposed player, once.
// Test before applying masonry damage, so shelter works even if it breaks.
export function exposure(ground: Ground, endpoint: Vector3, eyes: readonly { eye: Vector3 }[]) {
  let damage = 0;
  from.copy(endpoint);
  from.y += .19;
  for (const { eye } of eyes) {
    const d = ray.subVectors(eye,from).length();
    if (d >= 5.38) continue;
    if (d > .15 && ground.ray(from,ray.normalize(),d-.05,'aim',pass).length < d-.06) continue;
    damage = max(damage,round(13*(1-d/5.38)));
  }
  return damage;
}
