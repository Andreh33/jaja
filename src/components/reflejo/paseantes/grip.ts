import { Vector3, type Camera } from 'three';
import type { Person } from './rig';
import type { Ground } from '../ground';
import type { Carry, Player } from '../network/types';

export function grip(
  ground: Ground,
  people: readonly Person[],
  launch: (p: Person, v: Vector3, at: Vector3, local?: boolean) => void,
  offset = 0,
  resolve: (id: number, sample: Carry) => Person | undefined = (id) => people[id],
) {
  let held: Person | undefined;
  const mirrors = new Map<string, { person: Person; id: number }>();
  const attached = new Set<Person>();
  function carries(p: Person) {
    return p === held || attached.has(p);
  }
  function mirrored(id: number) {
    for (const binding of mirrors.values()) if (binding.id === id) return binding.person;
  }
  function mirror(players: readonly Player[], dt: number) {
    if (!players.length && !mirrors.size) return;
    for (const [owner, binding] of mirrors) {
      const { person: p, id } = binding;
      if (!p.stunned && players.some((q) => q.online && q.id === owner && q.pose.hold?.id === id)) continue;
      mirrors.delete(owner);
      attached.delete(p);
      if (!p.stunned) {
        const { x, y, z } = p.body;
        // A dropped connection cannot strand a walker, or produce a new
        // network throw. A real hit, when present, supersedes this fallback.
        launch(p, velocity.set(0, -0.8, 0), at.set(x, y + 1.23 * p.scale, z), false);
      }
    }
    for (const player of players) {
      const h = player.pose.hold;
      if (!player.online || !h || (h.id >= 256) !== (offset === 256)) continue;
      let p = mirrors.get(player.id)?.person;
      if (!p) {
        p = resolve(h.id - offset, h);
        if (!p || p.stunned || carries(p)) continue;
        mirrors.set(player.id, { id: h.id, person: p });
        attached.add(p);
      }
      const b = p.body;
      const k = Math.hypot(b.x - h.x, b.y - h.y, b.z - h.z) > 7 ? 1 : 1 - Math.exp(-dt * 23);
      b.x += (h.x - b.x) * k;
      b.y += (h.y - b.y) * k;
      b.z += (h.z - b.z) * k;
      b.vx = b.vy = b.vz = 0;
      b.grounded = false;
      p.speed = p.talk = p.look = 0;
      p.yaw = h.yaw;
    }
  }
  const aim = new Vector3(),
    at = new Vector3(),
    velocity = new Vector3(),
    origin = new Vector3();
  function grab(from: Vector3, dir: Vector3) {
    if (held || dir.lengthSq() < 0.01) return false;
    aim.copy(dir).normalize();
    const limit = ground.ray(from, aim, 6.2, 'camera').length;
    let best = Infinity,
      target: Person | undefined;
    for (const p of people) {
      if (p.stunned || attached.has(p)) continue;
      const body = p.body;
      at.set(body.x, body.y + p.scale, body.z).sub(from);
      const along = at.dot(aim);
      if (along < 0.19 || along > limit + 0.07) continue;
      const miss = Math.hypot(
        at.x - along * aim.x,
        at.z - along * aim.z,
        Math.max(0, Math.abs(at.y - along * aim.y) - p.scale * 0.51),
      );
      const score = miss + along * 0.081;
      if (miss > 0.4 + along * 0.035 || score >= best) continue;
      const length = at.length();
      if (ground.ray(from, at.normalize(), length, 'camera').length < length - 0.07) continue;
      best = score;
      target = p;
    }
    held = target;
    return !!held;
  }
  function fling(dir?: Vector3, charge = 0) {
    if (!held) return false;
    const person = held;
    held = undefined;
    const { x, y, z } = person.body;
    if (dir) {
      velocity
        .copy(dir)
        .normalize()
        .multiplyScalar(15 + Math.min(1, Math.max(0, charge)) * 10);
      velocity.y += 5.4;
    } else velocity.set(0, -0.8, 0);
    launch(person, velocity, at.set(x, y + 1.23 * person.scale, z));
    return true;
  }
  function update(camera: Camera, dt: number) {
    if (!held) return;
    const p = held,
      body = p.body;
    if (p.stunned) {
      held = undefined;
      return;
    }
    camera.getWorldPosition(origin);
    camera.getWorldDirection(aim);
    const reach = ground.ray(origin, aim, 2.52, 'camera').length;
    if (reach < 0.89 || origin.distanceToSquared(body) > 90) {
      fling();
      return;
    }
    at.copy(origin).addScaledVector(aim, reach - 0.4);
    at.y = Math.max(ground.floor(at.x, at.z, at.y) + 0.08, at.y - 1.11 * p.scale);
    const t = 1 - Math.exp(-dt * 21);
    const { x, y, z } = body;
    // During a quick camera turn the new sightline may be clear even when
    // the arc from the previous hand position crosses a thin shop wall.
    const steps = Math.max(1, Math.ceil((at.distanceTo(body) * t) / 0.16));
    for (let i = 1; i <= steps; i++) {
      const k = (t * i) / steps;
      body.x = x + (at.x - x) * k;
      body.z = z + (at.z - z) * k;
      body.y = y + (at.y - y) * k;
      if (!ground.safe(body)) {
        body.x = x;
        body.y = y;
        body.z = z;
        fling();
        return;
      }
    }
    body.vx = body.vy = body.vz = 0;
    body.grounded = false;
    p.speed = p.talk = p.look = 0;
    p.yaw = Math.atan2(aim.x, aim.z);
  }
  return {
    get person() {
      return held;
    },
    get carried(): Carry | undefined {
      if (!held) return;
      const { x, y, z } = held.body;
      return { id: offset + held.id, x, y, z, yaw: held.yaw };
    },
    carries,
    mirror,
    mirrored,
    reset() {
      held = undefined;
      mirrors.clear();
      attached.clear();
    },
    grab,
    fling,
    update,
    clear() {
      held = undefined;
    },
  };
}
