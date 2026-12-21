import type { Person } from '../paseantes/rig';
import type { Shop } from './access';
import type { Car } from '../paseantes/traffic';
const { PI, cos, sin, abs, min, max } = Math;
const smooth = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));

// Network ids are allocated before the cadastral tiles arrive. A fixed slot
// keeps a shopper's grip and impact state even when walking between towns.
// Never derive this ordering from the tile dictionary or the graphics preset.
export const customers = [15695, 16697, 16985, 4455, 4446, 5054, 8616, 9826, 9088, 10700, 11681];

export function shoppingTrip(shop: Shop) {
  const { id, x, z, s, c, depth } = shop;
  const side = shop.project === 'autos-rs-montijo' ? -1 : id % 2 ? 1 : -1;
  const pace = 1.074 + (id % 7) * 0.053;
  const start = 6.88 + (id % 6) * 0.423;
  const street = 0.962,
    radius = 0.524,
    arc = radius * PI * 0.5;
  const curb = start - radius;
  const end = curb + arc + street - radius + depth - 1.66;
  const ramp = 0.471,
    duration = end / pace + ramp;
  const pay = 3.12 + (id % 4) * 0.391,
    rest = 2.74 + (id % 3) * 0.517;
  const cycle = duration * 2 + pay + rest;
  const offset = (cycle * ((id * 37) % 233)) / 233;
  // The assembler uses -Z as the person's forward vector. In shop space
  // a quarter turn carries the walker from the pavement into the clear
  // centre of the jamb; all 11 paths are sampled against the actual solids.
  function at(seconds: number, person: Person) {
    const phase = (((seconds + offset) % cycle) + cycle) % cycle;
    const leaving = phase >= duration + pay;
    const u = leaving ? phase - duration - pay : phase;
    const t = min(duration, u);
    const metres =
      pace *
      (t < ramp
        ? (0.5 * t * t) / ramp
        : t > duration - ramp
          ? duration - ramp - (0.5 * (duration - t) ** 2) / ramp
          : t - 0.5 * ramp);
    const pos = leaving ? end - metres : metres;
    const a = min(PI * 0.5, max(0, (pos - curb) / radius));
    const across = side * (max(0, curb - pos) + radius * (1 - sin(a)));
    const out = street - radius * (1 - cos(a)) - max(0, pos - curb - arc);
    const body = person.body;
    body.x = x + across * c + out * s;
    body.z = z - across * s + out * c;
    body.y = 0.021 + 0.054 * smooth((out + 0.23) / 0.67);
    person.speed = pace * max(0, min(t / ramp, 1, (duration - t) / ramp));
    const pause = u - duration;
    const turn = smooth((pause - (leaving ? rest : pay) + 1.146) / 1.057);
    person.yaw = shop.yaw + side * (PI * 0.5 - a) + side * PI * (leaving ? 1 - turn : turn);
    const checkout = !leaving && pause > 0;
    person.look =
      0.166 * sin(seconds * 1.12 + id) + 0.07 * sin(2.48 * seconds) + 0.38 * side * sin(turn * PI);
    person.talk = checkout ? 0.26 * (1 + sin(pause * 5.25)) * (1 - turn) : 0;
    // Collect after the pause at the till. The package stays in the same
    // hand until the shopper stops at the far end of the pavement.
    return (leaving ? pause < rest - 0.82 : pause > pay - 1.29) ? shop.project : undefined;
  }
  return { shop, at, pace, duration, cycle, pay, offset };
}

// Ground.safe includes static bodies. Also check the rear axle of vehicles
// moved in the current simulation step, even when the broadphase is a tick old.
export function inTraffic(p: { x: number; z: number }, cars: readonly Car[]) {
  for (const car of cars) {
    if (!car.active || abs(car.y) > 2) continue;
    const dx = p.x - car.x,
      dz = p.z - car.z;
    if (abs(dx) > 7 || abs(dz) > 7) continue;
    const co = cos(car.yaw),
      si = sin(car.yaw);
    if (abs(dx * co - dz * si) < car.width * 0.5 + 0.325 && abs(dx * si + dz * co) < car.length * 0.5 + 0.325)
      return true;
  }
  return false;
}
