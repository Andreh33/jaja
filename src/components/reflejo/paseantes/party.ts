import { Frustum, Matrix4, Sphere, Vector3, type PerspectiveCamera } from 'three';
import { mouth, waterAt } from '../geography';
import { bodyAt, clamp, type Ground } from '../ground';
import { angle, heading, rejoin, type Walker } from './route-cast';

type Mode = 'chase' | 'mayor' | 'normal';
type Point = { x: number; y: number; z: number };
type Step = (w: Walker, x: number, z: number, dt: number) => boolean;

const { abs, cos, sin, hypot, min, max, exp, round } = Math;
const steps = [0, 0.61, -0.61, 1.37, -1.37];

// Walk a single reverse flood per destination; the same short detour around
// a kiosk or parked vehicle is then available to every approaching walker.
function approach(ground: Ground) {
  const size = 97,
    half = 48,
    pitch = 0.78;
  const value = new Int16Array(size * size);
  const queue = new Int32Array(value.length);
  const probe = bodyAt();
  let next = 0,
    end = 0,
    ox = Infinity,
    oz = Infinity,
    revision = 0;
  const index = (x: number, z: number) =>
    round((x - ox) / pitch) + half + (round((z - oz) / pitch) + half) * size;
  const dx = (k: number) => ox + ((k % size) - half) * pitch;
  const dz = (k: number) => oz + (Math.floor(k / size) - half) * pitch;
  const offsets = [-size, 1, size, -1];
  function update(x: number, z: number) {
    if (abs(x - ox) > 1.72 || abs(z - oz) > 1.72 || (revision !== ground.revision && next === end)) {
      ox = x;
      oz = z;
      revision = ground.revision;
      value.fill(0);
      next = end = 0;
      const source = index(x, z);
      value[source] = 1;
      queue[end++] = source;
    }
    const limit = next + 82;
    while (next < end && next < limit) {
      const current = queue[next++];
      if (
        current % size === 0 ||
        current % size === size - 1 ||
        current < size ||
        current >= value.length - size
      )
        continue;
      for (const offset of offsets) {
        const j = current + offset;
        if (value[j]) continue;
        const x = (probe.x = dx(j)),
          z = (probe.z = dz(j));
        probe.y = ground.surfaceHeight(x, z, 0);
        if (waterAt(x, z) || mouth(x, z) || !ground.safe(probe, true)) {
          value[j] = -1;
          continue;
        }
        value[j] = value[current] + 1;
        queue[end++] = j;
      }
    }
  }
  function detour(p: Point, out: { x: number; z: number }) {
    if (abs(p.x - ox) > 35 || abs(p.z - oz) > 35) return;
    const start = index(p.x, p.z);
    let cost = Infinity,
      k = start;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const candidate = start + i + j * size;
        if (value[candidate] <= 0) continue;
        const score = value[candidate] + 0.53 * ((p.x - dx(candidate)) ** 2 + (p.z - dz(candidate)) ** 2);
        if (score < cost) {
          cost = score;
          k = candidate;
        }
      }
    if (k === start) return;
    out.x = dx(k);
    out.z = dz(k);
  }
  function reset() {
    ox = oz = Infinity;
  }
  return { update, detour, reset };
}

export function festival(ground: Ground, cast: Walker[], step: Step) {
  let mode: Mode = 'normal',
    clock = 0,
    scan = 0;
  const target = new Vector3(),
    from = new Vector3(),
    ray = new Vector3();
  const summoned = new Uint8Array(cast.length);
  const stuck = new Float32Array(cast.length);
  const via = new Float32Array(cast.length);
  const route = approach(ground);
  const goal = { x: 0, z: 0 };
  const frustum = new Frustum(),
    matrix = new Matrix4(),
    bubble = new Sphere(new Vector3(), 2.3);
  const arrival = bodyAt();
  // Stagger the rows and bend their ends towards the balcony. The centre
  // aisle and the two station entrances stay clear through the celebration.
  const seats = cast.map(({ person: { id } }) => {
    const lane = (id * 9) % 14;
    const row = Math.floor(id / 14);
    const x = (lane - 6.5) * 1.24 + (row % 2 ? 0.24 : -0.24) + (lane >= 7 ? 0.55 : -0.55);
    const z = -97.34 + row * 1.23 - 0.019 * x * x + 0.14 * sin(id * 3.79);
    return { x, z };
  });
  function reset() {
    if (mode === 'normal') return;
    for (const w of cast) {
      if (summoned[w.person.id] && !w.person.stunned) rejoin(w);
      delete w.person.applause;
      delete w.person.admire;
    }
    mode = 'normal';
    clock = scan = 0;
    summoned.fill(0);
    stuck.fill(0);
    via.fill(0);
    route.reset();
  }
  function party(value: Mode, point: Point) {
    if (mode !== value) {
      reset();
      mode = value;
    }
    if (mode !== 'normal') target.copy(point);
  }
  function active(id: number) {
    return summoned[id] === 1;
  }
  function visible(p: Point) {
    bubble.center.set(p.x, p.y + 0.91, p.z);
    return frustum.intersectsSphere(bubble);
  }
  // Only stream a distant walker between out-of-view approaches. If the
  // user looks down the avenue, the visitor continues physically on foot.
  function enter(w: Walker, camera: PerspectiveCamera) {
    const person = w.person,
      id = person.id,
      b = person.body;
    if (person.stunned || !b.grounded) return false;
    const source = (b.x - camera.position.x) ** 2 + (b.z - camera.position.z) ** 2;
    if (source < 31 ** 2) return false;
    if (source < 90 ** 2 && visible(b)) {
      from.copy(camera.position);
      ray.set(b.x, b.y + 1.79, b.z).sub(from);
      const limit = ray.length() - 4;
      if (ground.ray(from, ray.normalize(), limit, 'camera').length >= limit) return false;
    }
    for (let j = 0; j < 12; j++) {
      const n = (id * 137 + scan * 7 + j * 51) % 227;
      const side = n % 2 ? 1 : -1;
      const x = side * (10.78 + ((n >> 1) % 10) * 1.19);
      const z = -99.1 + ((n >> 3) % 5) * 1.31;
      arrival.x = x;
      arrival.z = z;
      arrival.y = ground.surfaceHeight(x, z, 0);
      if (visible(arrival) || !ground.safe(arrival, true)) continue;
      if (cast.some((o) => (o.person.body.x - x) ** 2 + (o.person.body.z - z) ** 2 < 1.38)) continue;
      Object.assign(b, arrival);
      person.yaw = heading(-x, -92 - z);
      person.speed = 0;
      return true;
    }
    return false;
  }
  function sees(w: Walker) {
    const { body: b, yaw, look } = w.person;
    const x = target.x - b.x,
      z = target.z - b.z;
    const d = x * x + z * z;
    if (d > 36 * 36 || (d > 3.61 && abs(angle(heading(x, z) - yaw - look)) > 1.41)) return false;
    from.set(b.x, b.y + 1.54 * w.person.scale, b.z);
    ray.set(target.x, target.y + 1.11, target.z).sub(from);
    const length = ray.length() - 0.25;
    return length <= 0 || ground.ray(from, ray.normalize(), length, 'camera').length >= length;
  }
  function invite(w: Walker) {
    if (w.partner) {
      w.partner.partner = undefined;
      w.partner = undefined;
    }
    w.wait = w.alarm = 0;
    w.checking = false;
    w.bypass = undefined;
    w.quiet = 90;
    summoned[w.person.id] = 1;
  }
  function prepare(dt: number, time: number, camera: PerspectiveCamera) {
    if (mode === 'normal') return;
    clock += dt;
    scan++;
    if (mode === 'mayor') {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      route.update(0, -91);
    } else route.update(target.x, target.z);
    let moved = 0,
      attempts = 0;
    for (let i = 0; i < cast.length; i++) {
      const w = cast[(i + scan * 7) % cast.length];
      const { id, body: b, stunned } = w.person;
      if (stunned) continue;
      if (active(id)) {
        if (
          mode === 'mayor' &&
          (stuck[id] > 1.31 || (clock > 4 && hypot(b.x, b.z + 92) > 32)) &&
          (scan + id) % 11 === 0 &&
          enter(w, camera)
        )
          stuck[id] = via[id] = 0;
        continue;
      }
      if (mode === 'chase') {
        if ((id + scan) % 5 === 0 && sees(w)) invite(w);
        continue;
      }
      const nearby = b.x * b.x + (b.z + 92) ** 2 < 35 * 35;
      if (nearby || (moved < 4 && clock > 0.029 * (id % 31) && attempts++ < 7 && enter(w, camera))) {
        invite(w);
        if (!nearby) moved++;
      } else if ((id + scan) % 15 === 0 && visible(b) && hypot(b.x, b.z + 92) < 82) invite(w);
    }
    void time;
  }
  function follow(w: Walker, dt: number, time: number, near: Walker[]) {
    const p = w.person,
      id = p.id,
      b = p.body;
    if (!active(id)) return false;
    const mayor = mode === 'mayor';
    const x = target.x - b.x,
      z = target.z - b.z,
      range = hypot(x, z);
    if (!mayor && (range > 52 || abs(target.y - b.y) > 23)) {
      summoned[id] = 0;
      rejoin(w);
      return false;
    }
    const rank = id % 5,
      space = 1.43 + 0.34 * rank;
    const place = seats[id];
    goal.x = mayor ? place.x : target.x;
    goal.z = mayor ? place.z : target.z;
    // Citizens already visible down the long streets stay on foot. Use the
    // nearest northbound street, then the uninterrupted southern promenade
    // around the subway openings. No cut through the back of a shop.
    if (mayor && b.z > -78.3) {
      const lane = (abs(b.x) < 45 ? 25 : 65) * (b.x < 0 ? -1 : 1);
      if (b.z > -42 && abs(b.x - lane) > 1.38) {
        goal.x = lane;
        goal.z = -31.5;
      } else if (b.z > -72 && abs(b.x - lane) > 3.1) {
        goal.x = lane;
        goal.z = -61;
      } else {
        goal.x = lane;
        goal.z = -80.92;
      }
    } else if (mayor && abs(b.x) > 13 && b.z > -92.08) {
      goal.x = 6.9 * Math.sign(b.x);
      goal.z = -81.87;
    }
    const distance = hypot(goal.x - b.x, goal.z - b.z);
    const stop = mayor ? 0.37 : space;
    if (via[id] > 0 && distance > (mayor ? 4 : 2.1)) {
      via[id] -= dt;
      route.detour(b, goal);
    }
    let fx = goal.x - b.x,
      fz = goal.z - b.z;
    const r = hypot(fx, fz) || 1;
    fx /= r;
    fz /= r;
    let pushX = 0,
      pushZ = 0;
    for (const other of near) {
      if (other === w) continue;
      const q = other.person.body,
        dx = b.x - q.x,
        dz = b.z - q.z;
      const d2 = dx * dx + dz * dz;
      if (d2 >= 1.43 || abs(q.y - b.y) > 1.62) continue;
      const force = (1.43 - d2) * 1.36;
      pushX += dx * force;
      pushZ += dz * force;
    }
    const inSquare = abs(b.x) < 16.9 && b.z < -82.6 && b.z > -100;
    const cheer = mayor && inSquare && (distance < 1.3 || clock > 1.3 + rank * 0.24);
    const rest =
      distance < stop || (cheer && (stuck[id] > 0.86 || (clock > 9.23 + rank * 0.41 && inSquare)));
    const face = heading(x, z);
    const want = rest ? face : heading(fx + pushX, fz + pushZ);
    const turn = angle(want - p.yaw);
    p.yaw += clamp(turn, -dt * 5.7, dt * 5.7);
    p.look += dt * 8 * (clamp(angle(face - p.yaw), -0.67, 0.67) - p.look);
    const chant = cheer ? 0.5 + 0.48 * sin(time * 8.6 + id) : 0;
    p.talk += (chant - p.talk) * min(1, dt * 10);
    if (mayor) {
      p.applause = (p.applause ?? 0) + (Number(cheer) - (p.applause ?? 0)) * (1 - exp(-dt * 5));
      p.admire = clamp(Math.atan2(target.y - b.y, max(0.2, range)), -0.12, 0.62);
    }
    const run = mayor ? 4.4 + rank * 0.23 : 4.99 + rank * 0.3;
    const wanted = rest ? 0 : min(run, max(0.48, (distance - stop) * 2.1)) * clamp(1.7 - abs(turn), 0, 1);
    const speed = p.speed + clamp(wanted - p.speed, -dt * 9, dt * 6.32);
    const px = b.x,
      pz = b.z;
    if (speed > 0.021) {
      const dy = id % 2 ? 1 : -1;
      for (let j = 0; j < 5; j++) {
        const a = p.yaw + dy * steps[j];
        const nx = px - sin(a) * speed * dt,
          nz = pz - cos(a) * speed * dt;
        if (!mayor && (nx - target.x) ** 2 + (nz - target.z) ** 2 < 1.16) continue;
        if (step(w, nx, nz, dt)) break;
      }
    }
    b.vx = (b.x - px) / dt;
    b.vz = (b.z - pz) / dt;
    p.speed = hypot(b.vx, b.vz);
    p.distance += p.speed * dt;
    if (!rest && wanted > 0.23 && p.speed < 0.31) stuck[id] += dt;
    else if (!rest) stuck[id] = 0;
    if (!b.grounded && p.speed < 0.01) step(w, b.x, b.z, dt);
    if (stuck[id] > 0.22 || (p.speed > 0.5 && b.vx * fx + b.vz * fz < p.speed * 0.5)) via[id] = 2.4;
    return true;
  }
  return { reset, party, prepare, follow, active };
}
