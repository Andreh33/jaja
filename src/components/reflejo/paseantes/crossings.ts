import { Vector3, type Camera, type Object3D } from 'three';
import { planarContact } from '../contact';
import { radius, type Body, type Ground, type Piece } from '../ground';
import type { Target } from '../vehicles/force-impact';
import { deflect, launchSpeed, swept, traffic, type Car } from './traffic';

type Crash = (point: Vector3, radius: number, energy: number, piece: Piece) => number;
export type WallHit = (point: Vector3, piece: Piece, closing: number) => void;
export type Crossings = ReturnType<typeof crossings>;

// The player retains the ordinary swept Ground controller while airborne.
// Only the authoritative impact source can ask the workshop to break a wall.
export function crossings(ground: Ground, body: Body, crash: Crash, targets: () => Iterable<Target>, localizedCrash: Crash = crash) {
  const flow = traffic(ground);
  const ambient: Car[] = [], pool: Car[] = [];
  const impulse = new Vector3(), point = new Vector3();
  const contact = { x: 0, z: 0, depth: 0 };
  let age = 0, cooldown = 0, landing = -1, power = 0, heavy = false;
  let ux = 0, uz = 0;
  function wall(at: Vector3, piece: Piece, closing: number, thrown = false) {
    const p = piece.part;
    if (piece.dead || closing < 7 || p.tread || p.automobile || p.carrier !== undefined) return;
    if (p.group !== 'vega-casa' &&
      (p.fixed || p.h < .63 || Math.max(p.w, p.d) < .7 || p.surface === 'plant')) return;
    const energy = Math.min(1.05, .34 + (closing - 7) * .039);
    const damage = thrown ? localizedCrash : crash;
    damage(at, .56 + energy * 1.27, energy, piece);
  }
  function clear() {
    age = cooldown = power = 0;
    landing = -1;
    heavy = false;
  }
  function reset() {
    clear();
    ambient.length = 0;
    flow.reset();
  }
  // The regional fleet is instanced, without Ground chassis. Reuse its
  // signed velocities and dimensions, never the gap between streamed slots.
  function sample(dt: number, enabled: boolean) {
    ambient.length = 0;
    if (body.x > 350) for (const t of targets()) {
      if ((body.x - t.x) ** 2 + (body.z - t.z) ** 2 > 96 ** 2) continue;
      const speed = t.speed ?? 0;
      const car = pool[ambient.length] ??= {
        id: 0, x: 0, y: 0, z: 0, yaw: 0, width: 0, length: 0, vx: 0, vz: 0, active: true,
      };
      car.id = -1 - t.id;
      car.x = t.x; car.y = t.y; car.z = t.z; car.yaw = t.yaw;
      car.width = t.w; car.length = t.d;
      car.vx = Math.sin(t.yaw) * speed; car.vz = Math.cos(t.yaw) * speed;
      ambient.push(car);
    }
    flow.sample(dt, ambient);
    if (!enabled) { clear(); return false; }
    cooldown = Math.max(0, cooldown - dt);
    if (dt <= 0 || cooldown || power || !body.grounded || body.swimming) return false;
    for (const car of flow.cars) {
      if (!car.active || Math.abs(car.x - body.x) + Math.abs(car.z - body.z) > 24) continue;
      const speed = Math.hypot(car.vx, car.vz);
      if (speed < 1.38 || !swept(car, body, dt, radius + .035)) continue;
      deflect(car, body, speed, 0, impulse);
      ux = car.vx / speed; uz = car.vz / speed;
      body.vx = impulse.x * 1.2; body.vy = impulse.y; body.vz = impulse.z * 1.2;
      body.grounded = false;
      power = Math.min(1, .21 + speed * .036);
      heavy = speed > launchSpeed;
      age = 0; landing = -1; cooldown = 1.35;
      return true;
    }
    return false;
  }
  // Use the same swept movement, camera response and recovery as a light
  // knockdown, without the car's heavy impact or wall damage.
  function bat(x:number,z:number){
    const length=Math.hypot(x,z);
    if(power||cooldown||body.swimming||!(length>.001))return false;
    ux=x/length;uz=z/length;
    body.vx=ux*5.7;body.vz=uz*5.7;body.vy=3.55;
    body.grounded=false;
    power=.81;heavy=false;age=0;landing=-1;cooldown=1.35;
    return true;
  }
  function step(dt: number) {
    if (!power) return false;
    const vx = body.vx, vz = body.vz;
    ground.advance(body, dt);
    // Test only after actual momentum loss. A high-speed pass alongside a
    // facade, a graze or an open doorway must not trigger demolition.
    if (heavy && (body.vx - vx) ** 2 + (body.vz - vz) ** 2 > 49) {
      heavy = false;
      for (const piece of ground.local(body.x, body.z, radius + .04)) {
        if (piece.dead || piece.part.solid === false || piece.box.max.y <= body.y ||
          piece.box.min.y >= body.y + 1.63 || !planarContact(body, piece, radius + .04, contact)) continue;
        const closing = -vx * contact.x - vz * contact.z;
        if (closing < 7) continue;
        point.set(body.x - radius * contact.x, Math.max(piece.box.min.y,
          Math.min(piece.box.max.y, body.y + .91)), body.z - radius * contact.z);
        wall(point, piece, closing);
        break;
      }
    }
    age += dt;
    if (body.grounded && landing < 0) landing = 0;
    if (landing >= 0) landing += dt;
    const drag = Math.exp(-dt * (landing >= 0 ? 11 : .32));
    body.vx *= drag; body.vz *= drag;
    if (body.swimming || landing > .32 || age > 2.45) power = 0;
    return true;
  }
  function reaction() {
    return power * Math.min(1, age * 12) * (1 - Math.max(0, landing) / .32);
  }
  function pose(root: Object3D, yaw: number) {
    const lean = reaction() * .96;
    const forward = ux * Math.sin(yaw) + uz * Math.cos(yaw);
    const right = ux * Math.cos(yaw) - uz * Math.sin(yaw);
    root.rotation.set(-forward * lean, yaw, right * lean, 'YXZ');
    // Tilt about the hips instead of tracing a large arc around the soles.
    root.position.x += ux * lean * .83;
    root.position.z += uz * lean * .83;
  }
  function camera(view: Camera, third: boolean) {
    if (!power) return;
    const weight = reaction() * (third ? .48 : 1);
    view.rotateX(weight * (landing >= 0 ? -.118 : .15 * Math.cos(age * 5)));
    view.rotateZ(weight * .105 * Math.sin(age * 8));
  }
  return { sample, step, pose, camera, reset, ambient, wall, bat };
}
