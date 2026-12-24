import * as T from 'three';
import type { Body, Ground } from '../ground';
import { assembly, recycle } from '../pistas-formas';
import type { Target } from '../vehicles/force-impact';
import type { Talk } from './guion';

type Seat = { x: number; y: number; z: number; yaw: number };
type Car = Pick<Target, 'id' | 'x' | 'y' | 'z' | 'w' | 'h' | 'd' | 'speed' | 'yaw' | 'bus'>;
const { sin, cos, hypot, abs, max } = Math;
const gap = (p: { x: number; z: number }, q: { x: number; z: number }) => hypot(p.x - q.x, p.z - q.z);

export function monobloc() {
  const root = new T.Group(),
    shell = assembly();
  const plastic = 0xe7ede6,
    edge = 0xd4e1da,
    feet = 0x9ca99e;
  root.name = 'Iván · Silla de la terraza';
  // A contoured shell with five slits, tapered legs and integral armrests.
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = 0.263 * s,
        z = 0.258 * t;
      shell.bar([x, 0.013, z], [0.212 * s, 0.423, 0.197 * t], 0.017, edge, 8, 0.032);
      shell.bar([x, 0.004, z], [x, 0.026, z], 0.021, feet, 8);
      shell.bar([0.23 * s, 0.392, 0.198 * t], [0.239 * s, 0.622, 0.19 * t], 0.026, plastic, 9, 0.022);
    }
    shell.bar([0.239 * s, 0.617, 0.219], [0.239 * s, 0.617, -0.225], 0.026, plastic, 12);
    shell.box(0.239 * s, 0.622, 0, 0.052, 0.025, 0.413, plastic);
    shell.bar([0.222 * s, 0.406, 0.201], [0.261 * s, 0.93, 0.319], 0.031, plastic, 10, 0.034);
    shell.bar([0.218 * s, 0.426, 0.21], [0.218 * s, 0.423, -0.207], 0.026, edge, 10);
    shell.bar([0.238 * s, 0.434, -0.214], [0.215 * s, 0.43, -0.23], 0.021, plastic, 10);
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 7 - 0.5,
      offset = t * 0.4;
    shell.box(offset, 0.433 + 0.036 * t * t, 0, 0.058, 0.032, 0.457, plastic);
  }
  for (let i = 0; i < 6; i++) {
    const q = (i / 5 - 0.5) * 0.873;
    shell.bar([0.46 * q, 0.462, 0.214], [0.55 * q, 0.89, 0.329 - 0.167 * q * q], 0.021, plastic, 9, 0.028);
  }
  shell.box(0, 0.438, -0.218, 0.428, 0.059, 0.044, edge);
  shell.box(0, 0.485, 0.221, 0.442, 0.084, 0.042, plastic);
  for (let i = -5; i <= 5; i++) {
    const q = i * 0.048;
    shell.box(q, 0.899 - 0.66 * q * q, 0.333 - 0.54 * q * q, 0.053, 0.098, 0.044, plastic);
  }
  root.add(shell.mesh('Resina blanca', 0.34, 0.04));
  root.visible = false;
  return root;
}

export function silla(
  scene: T.Scene,
  ground: Ground,
  body: Body,
  traffic: () => Iterable<Car>,
  talk: Talk,
) {
  const root = monobloc();
  scene.add(root);
  let frame: Seat | undefined,
    ride: number | undefined,
    elapsed = 0,
    dist = 0,
    speed = 0,
    offset = 0;
  let previous: Car | undefined;
  const from = new T.Vector3(),
    direction = new T.Vector3();
  function visible(car: Car) {
    from.set(body.x, body.y + 1.23, body.z);
    direction.set(car.x - from.x, car.y + car.h + 0.18 - from.y, car.z - from.z);
    const length = direction.length();
    return (
      ground.ray(
        from,
        direction.normalize(),
        length,
        'camera',
        (p) => !p.part.automobile && p.part.traffic === undefined,
      ).length >
      length - 0.25
    );
  }
  function place(x: number, y: number, z: number, yaw: number, car?: Car) {
    frame = { x, y: y + 1.246, z, yaw };
    root.visible = true;
    root.position.set(x, y + 0.005, z);
    root.rotation.y = yaw;
    if (car) {
      // Keep above pedestrian collision height so the vehicle doesn't
      // stop when its passenger is directly over the lane.
      Object.assign(body, { x, y: y + 0.113, z, vx: 0, vy: 0, vz: 0, grounded: true, swimming: false });
    }
  }
  function deploy(yaw: number) {
    if (frame) return 'Ya estás sentado';
    if (!body.grounded || body.swimming || !Number.isFinite(yaw)) return 'Busca suelo firme para la silla';
    let best: Car | undefined,
      radius = 4.8;
    for (const car of traffic()) {
      const d = gap(car, body);
      if (
        car.bus ||
        car.h < 0.75 ||
        car.w < 0.71 ||
        d >= radius ||
        abs(car.y - body.y) > 0.68 ||
        !visible(car)
      )
        continue;
      if (d > 2.65 && (body.x - car.x) * sin(yaw) + (body.z - car.z) * cos(yaw) < 0) continue;
      if (!ground.safe({ x: car.x, y: car.y + car.h + 0.11, z: car.z, tall: 1.55 })) continue;
      radius = d;
      best = car;
    }
    elapsed = dist = speed = 0;
    if (best) {
      ride = best.id;
      previous = { ...best };
      offset = yaw - best.yaw;
      place(best.x, best.y + best.h, best.z, yaw, best);
    } else {
      if (!ground.safe(body, true)) return 'Hace falta espacio para desplegar la silla';
      for (const side of [-0.26, 0.26])
        for (const end of [-0.26, 0.26]) {
          const x = body.x + cos(yaw) * side + sin(yaw) * end,
            z = body.z - sin(yaw) * side + cos(yaw) * end;
          if (abs(ground.footHeight(x, z, body.y) - body.y) > 0.138)
            return 'Las cuatro patas necesitan apoyo';
        }
      place(body.x, body.y, body.z, yaw);
    }
    talk('chair', body.x, body.z);
  }
  function dismount(car: Car) {
    const cars = Array.from(traffic());
    for (const reach of [1.32, 2.4, 3.54])
      for (const side of [1, -1])
        for (const along of [0, -1.26, 1.26]) {
          const lateral = side * (car.w / 2 + reach),
            x = car.x + lateral * cos(car.yaw) + along * sin(car.yaw),
            z = car.z - lateral * sin(car.yaw) + along * cos(car.yaw);
          const y = ground.footHeight(x, z, car.y);
          if (abs(y - car.y) > 0.64 || ground.inWater(x, z, y) || !ground.safe({ x, y, z }, true)) continue;
          if (
            cars.some((c) => {
              const ax = x - c.x,
                az = z - c.z;
              return (
                abs(ax * cos(c.yaw) - az * sin(c.yaw)) < c.w / 2 + 0.63 &&
                abs(ax * sin(c.yaw) + az * cos(c.yaw)) < c.d / 2 + 0.87
              );
            })
          )
            continue;
          Object.assign(body, { x, y, z, grounded: true, vx: 0, vy: 0, vz: 0 });
          return;
        }
    body.grounded = false;
    ground.reconcile(body);
  }
  function stop() {
    if (!frame) return;
    if (previous && gap(body, previous) < 2.57) dismount(previous);
    frame = previous = ride = undefined;
    root.visible = false;
  }
  function update(dt: number) {
    if (!frame || dt <= 0) return;
    elapsed += dt;
    if (!previous || ride === undefined) {
      if (gap(body, frame) > 0.61 || abs(body.y + 1.246 - frame.y) > 0.34) stop();
      return;
    }
    const car = Array.from(traffic()).find((c) => c.id === ride);
    if (
      !car ||
      gap(body, previous) > 2.57 ||
      gap(car, previous) > max(3, dt * 51) ||
      !ground.safe({ x: car.x, y: car.y + car.h + 0.11, z: car.z, tall: 1.55 })
    ) {
      stop();
      return;
    }
    const step = gap(previous, car);
    dist += step;
    speed = abs(car.speed ?? step / max(0.001, dt));
    previous = { ...car };
    place(car.x, car.y + car.h, car.z, car.yaw + offset, car);
  }
  return {
    deploy,
    stop,
    update,
    get active() {
      return !!frame;
    },
    get placement() {
      return frame;
    },
    get button() {
      return 'Levantarse';
    },
    cue() {
      return frame ? 'Recoger la silla' : undefined;
    },
    start() {
      if (frame) stop();
    },
    pulse(down: boolean) {
      if (down) stop();
    },
    status() {
      return {
        title: previous ? 'Iván sobre ruedas' : 'Iván · Terraza',
        score: previous
          ? Math.round(speed * 3.6) + ' km/h'
          : Math.floor(elapsed / 60) + ':' + String(Math.floor(elapsed % 60)).padStart(2, '0'),
        hint: previous ? Math.round(dist) + ' m · Bajar del coche' : 'Levantarse',
      };
    },
    dispose() {
      stop();
      recycle(root);
    },
  };
}
