import * as T from 'three';
import { bodyAt, type Ground } from '../ground';
import { wardrobe } from '../paseantes/wardrobe';
import { motion } from '../paseantes/motion';
import { contact } from '../paseantes/contact';
import { traffic } from '../paseantes/traffic';
import type { Person, Detail } from '../paseantes/rig';
import { valleyReady } from './data';
import { avoidCars, stroll, walksNear, type Stroll } from './promenade';
import { shoppingBags } from './shopping-bags';
import { plazaBarbano } from './barbano';

type Plan = [count: number, speed: number, points: number[]];
const { sin, cos, hypot, PI, min, max, atan2 } = Math;
// Meter offsets from the origin of the compiled valley (703200, 4308633).
// Montijo's bandstand, Puebla's fountain, Campo de la Iglesia and Barbaño.
const locations = [
  [3469.19, -675.32],
  [2722.25, 876.75],
  [3390, -847],
  plazaBarbano.at,
];

function alongIsland(x: number, z: number) {
  const c = cos(.343), s = sin(.343);
  return [x * c - z * s, z * c + x * s];
}

// Walks are in plaza coordinates. Positive counts describe loops, negative
// counts stagger return trips and a zero is a conversation at two fixed marks.
const walks: Plan[][] = [
  [
    [
      4,
      1.16,
      [
        -12.6, -4, -9.6, -9, -3, -9.5, 4, -9, 10, -7.7, 13.4, -3.3, 13.7, 1.85, 10, 6.52, 5, 8, 1, 9.3, -4.7,
        9, -10, 6.2, -12.4, 2,
      ],
    ],
    [
      3,
      1.31,
      [
        6.68, -2.8, 3.8, -5.7, -2, -6.6, -6.4, -4.8, -7.4, 0, -6.3, 4.1, -3.1, 6.2, 2.1, 6.35, 6.96, 3.4,
        7.53, 0.1,
      ],
    ],
    [-1, 1.23, [-54.9, 6.1, -48.18, 3.8, -41.24, 0.96, -35.42, -0.22, -31.12, -0.54]],
    [-2, 1.1, [-31.4, 19.74, -21.6, 20.25, -13.7, 21.91, -8.4, 22.17, 0, 23.12, 9.4, 23.38, 15.95, 22.93]],
    [-2, 1.34, [19.8, 14.7, 23.1, 9.02, 25.24, 2.06, 29.4, -0.17, 38.3, -3.86, 48.9, -7.6, 55, -9.46]],
    [
      -1,
      1.14,
      [18.3, -7.32, 17.92, -13.65, 17.3, -19.04, 7.6, -19.07, 1.03, -19.23, -4.5, -21.79, -7.36, -36.7],
    ],
    [-1, 1.29, [15.06, 13.13, 18.3, 17.95, 20.9, 24.8, 22.83, 33.2, 24.7, 40.5]],
    [0, 0, [8.91, 2.42, 10.02, 2.71]],
    [0, 0, [-9.35, -1.23, -9.52, -2.45]],
    [0, 0, [7.85, 17.83, 8.94, 18.18]],
  ],
  [
    [
      4,
      1.19,
      [
        -11, -5, -9, -9, -2, -10.51, 4.56, -9.28, 8.04, -6.01, 9.81, -1.4, 8.65, 4.9, 3.49, 8.71, -2.8, 9.34,
        -8.4, 6.92, -11.24, 2.01,
      ],
    ],
    [
      3,
      1.28,
      [
        6.47, 1.45, 5.47, -3.42, 2.45, -6.11, -3.12, -6.24, -6.43, -3.18, -6.82, 1.61, -4.98, 5.07, -1.19,
        6.52, 4.47, 5.07,
      ],
    ],
    [-1, 1.14, [-56, 6.58, -45, 6.62, -35.79, 6.37, -27.1, 6.4, -21.6, 7.96, -18.48, 12.37, -16.89, 14.55]],
    [
      -2,
      1.28,
      [
        -21.74, 16.05, -20.4, 21.96, -16.6, 24.75, -10.01, 26.7, -3.63, 27.23, 5.29, 26.2, 10.01, 29, 10.8,
        39.21,
      ],
    ],
    [
      -2,
      1.37,
      [
        20.07, -12.3, 24.99, -14.45, 28.24, -11, 29.42, -3.98, 30.99, 4.81, 31.35, 9.2, 38.26, 10.81, 43.89,
        10.32,
      ],
    ],
    [
      -1,
      1.09,
      [
        -17.18, -39.76, -19.32, -26.91, -15.58, -23.32, -8.02, -23.89, 1.94, -23.49, 12, -22.3, 20.66,
        -20.67,
      ],
    ],
    [-1, 1.31, [12.2, 15.86, 16.23, 16.53, 21.27, 18.29, 29.49, 19.85, 37.5, 20.33, 43.69, 21.03]],
    [0, 0, [0.4, -8.23, 1.62, -8.02]],
    [0, 0, [-8.37, 1.15, -9.23, 1.97]],
    [0, 0, [18.74, 0.44, 18.56, 1.62]],
  ],
  [
    [
      3,
      1.227,
      [
        -31.55, 17.5, -25.66, 20.72, -17.35, 27.56, -8.6, 30.23, 1.61, 25.44, 11.551, 17.247, 17.245, 14.07,
        29.24, 5.9, 25.61, 4.355, 10.384, 13.43, 4.381, 18.86, -2.62, 21.04, -10.65, 23.09, -20.56, 18.55,
        -25.36, 13.09,
      ],
    ],
    [-2, 1.17, [-16.52, 57.6, -8.28, 62.12, -4.91, 65.72, -2.035, 63.69, -6.76, 58.74, -11.41, 52]],
    [
      -1,
      1.18,
      [
        -34.02, 14.37, -35.28, 9.96, -30.01, 2.77, -24.12, -4.32, -18.45, -10.68, -11.87, -15.38, -1.23,
        -21.24, 9.15, -29.65,
      ],
    ],
    [0, 0, [-10.9, 35.18, -9.6, 34.79]],
    [0, 0, [4.31, 15.11, 5.14, 14.25]],
  ],
  [
    [0, 0, [...alongIsland(-4.3, -.92), ...alongIsland(-5.42, -1.12)]],
    [0, 0, [...alongIsland(4.04, 1.17), ...alongIsland(5.31, .76)]],
  ],
];

function sample(town: number, plan: Plan) {
  const [count, speed, path] = plan;
  const knots: T.Vector3[] = [];
  for (let i = 0; i < path.length; i += 2) knots.push(new T.Vector3(path[i], 0, path[i + 1]));
  const curve = new T.CatmullRomCurve3(knots, count > 0);
  const steps = Math.ceil(curve.getLength() * 3.2);
  const line = curve.getSpacedPoints(steps);
  const length = curve.getLength(),
    span = length / (speed || 1);
  const pause = 2.86,
    period = count > 0 ? span : 2 * (span + pause);
  const closed = count > 0;
  const move = new T.Vector3(),
    ahead = new T.Vector3();
  function point(t: number, out: T.Vector3) {
    const k = steps * (closed ? (t + 1) % 1 : max(0, min(1, t)));
    const j = min(Math.floor(k), steps - 1);
    out.lerpVectors(line[j], line[j + 1], k - j);
  }
  function at(seconds: number, person: Person, slot: number) {
    const { body, id } = person;
    if (count === 0) {
      const other = 1 - slot;
      body.x = locations[town][0] + path[slot * 2];
      body.z = locations[town][1] + path[slot * 2 + 1];
      const facing = atan2(path[slot * 2] - path[other * 2], path[slot * 2 + 1] - path[other * 2 + 1]);
      person.yaw = facing + (slot ? 0.142 : -0.142);
      const phrase = sin(seconds * 1.14 + id - slot + 0.6 * cos(seconds * 0.91));
      person.talk = min(1, max(0.032, (slot ? -phrase : phrase) * 1.44));
      person.look = facing - person.yaw;
      return;
    }
    const elapsed = (seconds + period * (slot / Math.abs(count) + 0.137)) % period;
    const back = !closed && elapsed >= span + pause;
    const time = back ? elapsed - span - pause : elapsed;
    // A short easing window removes the sudden stop at a turnaround.
    const ramp = 0.51;
    const travel = closed
      ? time
      : time < ramp
        ? (0.5 * time * time) / ramp
        : time > span - ramp
          ? span - ramp - (0.5 * max(0, span - time) ** 2) / ramp
          : time - 0.5 * ramp;
    const t = min(1, travel / (closed ? span : span - ramp));
    const u = back ? 1 - t : t;
    point(u, move);
    point(u + 0.25 / length, ahead);
    const dx = ahead.x - move.x,
      dz = ahead.z - move.z;
    point(u - 0.25 / length, ahead);
    const angle = atan2(ahead.x - move.x - dx, ahead.z - move.z - dz);
    const turn = closed ? 0 : T.MathUtils.smoothstep(time - span, 0.41, pause - 0.31);
    const lane = count < -1 ? (back ? -0.55 : 0.55) * cos(turn * PI) : 0;
    body.x = locations[town][0] + move.x + cos(angle) * lane;
    body.z = locations[town][1] + move.z - sin(angle) * lane;
    person.yaw = angle + (back ? 1 + turn : turn) * PI;
    person.speed = closed ? speed : speed * max(0, min(time / ramp, 1, (span - time) / ramp));
    person.look = 0.17 * sin(seconds * 0.661 + id) + 0.43 * sin(seconds * 2.7) * sin(PI * turn);
    person.talk = 0;
  }
  return { count, at };
}

// Pavement is a visual overlay in this part of the world. Sample the walking
// surface at each ankle, including the two different slopes of the kerbs.
function localFloor(x: number, z: number) {
  if (z > 2500) return .113;
  const town = z > 0 ? 1 : z < -764 ? 2 : 0;
  const a = x - locations[town][0],
    b = z - locations[town][1];
  if (town === 2) {
    if (b > 50) return b > 57 ? 0.05 : 0.028;
    if ((a < -29 && b < 5) || b < 0) return 0.036;
    return 0.071;
  }
  const angle = town ? 0.114 : 0.22;
  const u = Math.abs(a * cos(angle) + b * sin(angle));
  const v = Math.abs(b * cos(angle) - a * sin(angle));
  if (!town) return max(0.028, 0.071 - 0.13 * max(0, u - 20.12, v - 13.99));
  return max(0.022, 0.071 - 0.13 * max(0, u - 17.28, v - 17.79, u + v - 30.5));
}

export function neighbours(scene: T.Scene, ground: Ground, mobile: boolean) {
  const root = new T.Group();
  root.name = 'Vecinos de las Vegas Bajas';
  root.visible = false;
  scene.add(root);
  const cast: Person[] = [];
  const roles: { town: number; slot: number; route: ReturnType<typeof sample>; allowance: number }[] = [];
  for (const [town, plans] of walks.entries())
    for (const p of plans) {
      const route = sample(town, p);
      const count = route.count === 0 ? 2 : Math.abs(route.count);
      for (let slot = 0; slot < count; slot++) {
        const id = cast.length;
        const person: Person = {
          id,
          body: bodyAt(),
          scale: 0.991 + 0.076 * sin(id * 2.849),
          yaw: 0,
          speed: 0,
          distance: 0,
          talk: 0,
          look: 0,
          stunned: false,
        };
        route.at(0, person, slot);
        person.body.y = localFloor(person.body.x, person.body.z);
        cast.push(person);
        roles.push({ town, slot, route, allowance: route.count > 0 ? 0.74 : route.count < 0 ? 0.31 : 0.21 });
      }
    }
  // Street slots share the same skin, pose texture and three draw calls as the
  // main plazas. Do not allocate a character per street in the cadastral map.
  const streetStart = cast.length, capacity = mobile ? 11 : 18;
  const routes = new Map<number, Stroll>();
  const cars = traffic(ground);
  const bags = shoppingBags(root, capacity);
  let centerX = Infinity, centerZ = Infinity;
  for (let i = 0; i < capacity; i++) {
    const id = cast.length;
    cast.push({
      id, body: bodyAt(), scale: .994 + .081 * sin(id * 2.849),
      yaw: 0, speed: 0, distance: 0, talk: 0, look: 0, stunned: false,
    });
  }
  // Street slots are on continuous paving and the four main plazas have a
  // local height sampler for each ankle and its contact shadow.
  const paving: Ground = Object.create(ground);
  let streetHeight: number | undefined;
  paving.footHeight = (x, z) => streetHeight ?? localFloor(x, z);
  // Ray queries use Ground's own sequence counter, shared by every collider.
  // Binding keeps the shadow ray from stamping a second copy of that counter.
  paving.ray = ground.ray.bind(ground);
  const sun = mobile
    ? scene.children.find((o): o is T.DirectionalLight => o instanceof T.DirectionalLight && o.castShadow)
    : undefined;
  const clothing = wardrobe(cast, root, undefined, !!sun);
  const shadow = contact(paving, root, cast.length, sun);
  const figures = cast.map((p) => motion(paving, p));
  const view = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere(new T.Vector3(), 1.19);
  const viewer = new T.Vector3();
  const far = mobile ? 57 : 86;
  const seen = new Float64Array(cast.length);
  const lateral = new Float32Array(cast.length);
  const waited = new Float64Array(cast.length);
  const levels = new Int8Array(cast.length).fill(-1);
  function populate() {
    const data = valleyReady();
    if (!data || !ground.extension || hypot(viewer.x - centerX, viewer.z - centerZ) < 11) return;
    centerX = viewer.x;
    centerZ = viewer.z;
    const chosen = walksNear(data, ground, viewer, far).slice(0, capacity);
    const keep = new Set(chosen.map(p => p.key));
    for (const [id, route] of routes) {
      if (keep.delete(route.key)) continue;
      routes.delete(id);
      clothing.show(id, -1);
      levels[id] = -1;
      seen[id] = lateral[id] = waited[id] = 0;
    }
    let slot = streetStart;
    for (const path of chosen) {
      if (!keep.delete(path.key)) continue;
      while (routes.has(slot)) slot++;
      routes.set(slot++, path);
    }
  }
  let last = 0,
    disposed = false;
  function update(epochMs: number, camera: T.Camera) {
    if (disposed || !Number.isFinite(epochMs)) return;
    camera.updateMatrixWorld();
    viewer.setFromMatrixPosition(camera.matrixWorld);
    root.visible = viewer.x > 350 && viewer.y >= -.72 && !!ground.extension;
    if (!root.visible) return;
    populate();
    view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(view);
    const dt = min(0.12, max(0.001, (epochMs - last) * 0.001));
    const seconds = epochMs * 0.001;
    last = epochMs;
    cars.sample(dt);
    // Float32 shadow cache times need a small local epoch, not Unix time.
    shadow.begin(dt, seconds % 4096);
    bags.begin();
    for (const person of cast) {
      const { id, body } = person;
      const path = routes.get(id), px = body.x, pz = body.z;
      const role = roles[id];
      if (path) {
        stroll(path, seconds - waited[id], person);
      } else {
        if (!role) continue;
        const [cx, cz] = locations[role.town];
        if (Math.abs(viewer.x - cx) > far + 63 || Math.abs(viewer.z - cz) > far + 72) {
          clothing.show(id, -1);
          continue;
        }
        role.route.at(seconds - waited[id], person, role.slot);
        body.y = localFloor(body.x, body.z);
      }
      const dx = body.x - viewer.x,
        dz = body.z - viewer.z;
      const d = hypot(dx, dz);
      if (d > far) {
        clothing.show(id, -1);
        continue;
      }
      const side = dx * cos(person.yaw) - dz * sin(person.yaw);
      const near = d < 2.8 && viewer.y < 2.51;
      const away = near
        ? (Math.abs(side) < 0.16 ? (lateral[id] < 0 ? -1 : 1) : Math.sign(side)) *
          max(0, min(path ? .54 : role.allowance, 0.85 - Math.abs(side))) *
          (1 - T.MathUtils.smoothstep(d, 0.66, 2.38))
        : 0;
      const dodge = avoidCars(body, cars.cars, person.yaw, person.speed);
      lateral[id] += ((dodge || away) - lateral[id]) * (1 - Math.exp(-dt * (dodge ? 13 : 9.3)));
      const x = body.x, z = body.z;
      const recent = seen[id] > 0 && epochMs - seen[id] < 220 && epochMs >= seen[id];
      if (Math.abs(lateral[id]) > .001) {
        // Sweep from the last valid position. A thin fence cannot be jumped
        // by a full-width sidestep on a slow frame.
        const tx = x + cos(person.yaw) * lateral[id], tz = z - sin(person.yaw) * lateral[id];
        const x0 = recent ? px : x, z0 = recent ? pz : z;
        const steps = max(1, Math.ceil(hypot(tx - x0, tz - z0) / .23));
        for (let k = 1; k <= steps; k++) {
          body.x = x0 + (tx - x0) * k / steps;
          body.z = z0 + (tz - z0) * k / steps;
          if (ground.safe(body)) continue;
          body.x = x;
          body.z = z;
          break;
        }
      }
      // When both sides of a narrow pavement are blocked, wait for the car.
      // Holding the walk clock here avoids a jump through the other side.
      if (recent && !ground.safe(body)) {
        body.x = px;
        body.z = pz;
        person.speed = 0;
        waited[id] += dt;
      }
      if (near) {
        const forward = dx * sin(person.yaw) + dz * cos(person.yaw);
        if (forward > -.4) {
          person.look += T.MathUtils.clamp(atan2(side, forward), -.82, .82);
          if (path && id % 4 === 1) person.talk = .31 * (1 + sin(seconds * 3.7));
        }
      } else if (dodge) person.look -= Math.sign(dodge) * .54;
      sphere.center.set(body.x, body.y + 0.96, body.z);
      if (
        (near && hypot(body.x - viewer.x, body.z - viewer.z) < 0.24) ||
        !frustum.intersectsSphere(sphere) || !ground.safe(body)
      ) {
        clothing.show(id, -1);
        continue;
      }
      const close = (mobile ? 7 : 11) + (levels[id] === 0 ? 1.66 : 0);
      const mid = (mobile ? 19 : 31) + (levels[id] === 1 ? 2.54 : 0);
      const level: Detail = d < close ? 0 : d < mid ? 1 : 2;
      const age = (epochMs - seen[id]) * 0.001;
      const figure = figures[id];
      streetHeight = path?.y;
      if (age > 0.38 || age < 0) figure.reset();
      if (level !== levels[id] || level < 2 || age > 0.055 || age < 0) {
        figure.update(age > 0.38 || age <= 0 ? dt : age, seconds, level);
        levels[id] = level;
        seen[id] = epochMs;
        clothing.pose(person, figure.rig, seconds);
      }
      clothing.show(id, level);
      if (path?.bag && d < 36) bags.draw(person, figure.rig, seconds);
      shadow.draw(person, figure.rig, d);
    }
    shadow.end();
    bags.end();
    clothing.update(0, 0);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    clothing.dispose();
    bags.dispose();
    shadow.dispose();
  }
  return { update, dispose };
}
