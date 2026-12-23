import { Vector3 } from 'three';
import { propel } from '../force';
import type { Ground } from '../ground';
import type { Crossings, WallHit } from './crossings';
import type { Person } from './rig';

export const flightTime = 1.8;
export type CrowdContact = (from: Vector3, to: Vector3, speed: Vector3, radius: number) => Vector3 | undefined;
type ContactPeer = (...args: Parameters<CrowdContact>) => boolean;
type Launch = (p: Person, v: Vector3, at: Vector3, local: boolean, wall?: WallHit, contact?: CrowdContact) => void;

// Only the client which threw the first walker searches for contacts. Remote
// clients replay ordinary launch events for the successive walkers.
export function chainReactions(ground: Ground, people: readonly Person[], held: (p: Person) => boolean,
  launch: Launch, road: () => Crossings | undefined) {
  const pending = new Map<Person, { impulse: Vector3; at: Vector3 }>();
  const standing: Person[] = [];
  const ray = new Vector3(), reaction = new Vector3();
  let time = 0, peer: ContactPeer | undefined;
  const wall: WallHit = (point,piece,speed) => road()?.wall(point,piece,speed,true);
  const available = (p: Person) => !p.stunned && !p.body.swimming && !held(p);
  const contact: CrowdContact = (from,to,v,radius) => {
    const dx = to.x - from.x, dz = to.z - from.z, span = dx*dx + dz*dz;
    let best = Infinity, hit: Person | undefined, closing = 0;
    for (const p of standing) {
      const {x,y,z} = p.body;
      const ox = x - from.x, oz = z - from.z, distance = ox*ox + oz*oz;
      if (distance > 1 || distance >= best || pending.has(p) || !available(p)) continue;
      const t = Math.min(1, Math.max(0, (ox*dx + oz*dz) / Math.max(1e-8,span)));
      const h = from.y + (to.y - from.y)*t;
      const height = Math.max(y + .2*p.scale, Math.min(h, y + 1.53*p.scale));
      if ((ox-t*dx)**2 + (oz-t*dz)**2 + (height-h)**2 > (radius + .22*p.scale)**2) continue;
      const normalSpeed = (v.x*ox + v.z*oz) / Math.max(.001,Math.sqrt(distance));
      if (normalSpeed < 2.4) continue;
      // Colliding volumes may overlap on opposite sides of a thin wall.
      ray.set(ox,height-from.y,oz);
      const length = ray.length();
      if (ground.ray(from,ray.normalize(),length,'aim',o=>o.part.solid!==false).length < length - .004) continue;
      hit = p; best = distance; closing = normalSpeed;
    }
    if (!hit) {
      if (peer?.(from,to,v,radius)) return reaction.copy(v).multiplyScalar(.52);
      return;
    }
    // Nearly equal masses, little restitution. Deflect a glancing blow along
    // the contact normal and take the transferred momentum from the thrower.
    const force = Math.min(18,closing*.57);
    const impulse = new Vector3(hit.body.x-from.x,0,hit.body.z-from.z).setLength(force);
    impulse.y = Math.min(3.1,force*.22);
    pending.set(hit,{impulse,at:to.clone()});
    return impulse;
  };
  function fling(p: Person, v: Vector3, at: Vector3, local = true) {
    if (!local || v.lengthSq() <= 1) return launch(p,v,at,local);
    time = flightTime;
    propel(v);
    launch(p,v,at,true,wall,contact);
  }
  function begin(dt: number) {
    if (time <= 0) return;
    time -= dt;
    // Town populations rebuild their list during posing. Keep the references
    // stable until the last solver step, only while a throw is in flight.
    standing.length = 0;
    for (const p of people) if (available(p)) standing.push(p);
  }
  function flush() {
    // Changing another pose mid-solver would give different results depending
    // on whether the victim appeared before or after the thrower in the list.
    standing.length = 0;
    if (!pending.size) return;
    for (const [p,{impulse,at}] of pending) {
      if (!available(p) || !people.includes(p) || at.distanceToSquared(p.body)>4**2) continue;
      time = flightTime;
      launch(p,impulse,at,true,wall,contact);
    }
    pending.clear();
  }
  function reset() { time = standing.length = 0; pending.clear(); }
  function onThrown(callback?: ContactPeer) { peer = callback; }
  return { fling, begin, flush, reset, onThrown };
}
