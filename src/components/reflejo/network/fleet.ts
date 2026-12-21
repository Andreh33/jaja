import type { Vehicle, VehiclePose } from './types';
import { HORIZONTAL_LIMIT, MAX_PARTS, VERTICAL_LIMIT, type Drive, type FleetState, type Peer } from './wire';

const full = Math.PI * 2;
const wrap = (value: number) => value - Math.round(value / full) * full;
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const round = (n: number) => Math.round(n * 1000) / 1000;

export function compactCar(v: VehiclePose): VehiclePose {
  return {
    id: v.id, x: round(v.x), y: round(v.y), z: round(v.z), yaw: round(wrap(v.yaw)),
    steer: Math.round(v.steer * 100) / 100, speed: Math.round(v.speed * 10) / 10, lights: v.lights,
  };
}

export function validCar(v: VehiclePose) {
  return !!v && Number.isInteger(v.id) && v.id >= 0 && v.id < MAX_PARTS &&
    Number.isFinite(v.x) && Math.abs(v.x) <= HORIZONTAL_LIMIT &&
    Number.isFinite(v.z) && Math.abs(v.z) <= HORIZONTAL_LIMIT &&
    Number.isFinite(v.y) && Math.abs(v.y) <= VERTICAL_LIMIT &&
    Number.isFinite(v.yaw) && Math.abs(v.yaw) <= full &&
    Number.isFinite(v.steer) && Math.abs(v.steer) <= 1 &&
    Number.isFinite(v.speed) && v.speed >= -22 && v.speed <= 72 &&
    Number.isInteger(v.lights) && v.lights >= 0 && v.lights <= 15;
}

function differs(v: VehiclePose, b: VehiclePose) {
  return v.id !== b.id || v.x !== b.x || v.z !== b.z || v.y !== b.y || v.yaw !== b.yaw ||
    v.speed !== b.speed || v.steer !== b.steer || v.lights !== b.lights;
}

function stopped(v: VehiclePose): VehiclePose {
  return { ...compactCar(v), speed: 0, lights: v.lights & 1 };
}

type Entry = {
  source?: string;
  driver: string | null;
  car: VehiclePose;
  shown: VehiclePose;
  tick: number;
  arrival: number;
  sampled: number;
  direct: number;
  expires: number;
};

function sample(e: Entry, now: number): Vehicle {
  const latest = e.car;
  const dt = clamp(now - e.sampled, 0, 1000);
  e.sampled = now;
  const age = Math.max(0, now - e.arrival);
  const local = now - e.direct < 450;
  const owner = e.expires > now ? e.driver : null;
  const speed = owner && age < 600 ? latest.speed : 0;
  // Position follows the authored +Z axis. A short prediction evens out gaps
  // between HTTP samples. Damping reduces visible corrections when turning.
  const seconds = Math.min(age, local ? 75 : 370) / 1000;
  const x = latest.x + Math.sin(latest.yaw) * speed * seconds;
  const z = latest.z + Math.cos(latest.yaw) * speed * seconds;
  const d = e.shown;
  const reset = dt > 700 || Math.hypot(x - d.x, z - d.z) > Math.max(12, Math.abs(speed) * .55);
  const t = reset ? 1 : 1 - Math.exp(-dt / (local ? 46 : 102));
  e.shown = {
    ...latest,
    x: clamp(d.x + (x - d.x) * t, -HORIZONTAL_LIMIT, HORIZONTAL_LIMIT),
    y: d.y + (latest.y - d.y) * t,
    z: clamp(d.z + (z - d.z) * t, -HORIZONTAL_LIMIT, HORIZONTAL_LIMIT),
    yaw: d.yaw + wrap(latest.yaw - d.yaw) * t, steer: d.steer + (latest.steer - d.steer) * t,
    speed, lights: owner ? latest.lights : latest.lights & 1,
  };
  if (!owner && Math.hypot(d.x - x, d.y - latest.y, d.z - z) < .001) e.shown = stopped(latest);
  return { ...e.shown, driver: owner };
}

/** The server grants seats. A datagram may update only that exact car and driver. */
export class Fleet {
  private entries = new Map<number, Entry>();
  private acquiring?: { car: VehiclePose; resolve: (value: Vehicle | null) => void; expires: number };
  private parking?: VehiclePose;
  private mine?: VehiclePose;
  private until = 0;
  private last = -Infinity;
  private dirty = false;

  constructor(private readonly self: string, private wake: () => void) {}

  get driving() {
    this.expire(performance.now());
    return this.mine?.id ?? null;
  }

  get immediate() { return !!this.parking || !!this.acquiring; }
  get moving() { return !!this.mine && this.dirty; }
  get local() { return this.mine; }

  private expire(now: number) {
    if (this.mine && this.until <= now) {
      this.mine = undefined;
      this.dirty = false;
    }
    if (this.acquiring && this.acquiring.expires <= now) this.cancel();
  }

  take(value: VehiclePose) {
    const car = compactCar(value);
    this.expire(performance.now());
    if (this.mine || this.immediate || !validCar(car)) return Promise.resolve(null);
    const current = this.entries.get(car.id);
    if (current?.driver && current.expires > performance.now()) return Promise.resolve(null);
    return new Promise<Vehicle | null>(resolve => {
      this.acquiring = { car, resolve, expires: performance.now() + 5500 };
      this.wake();
    });
  }

  drive(value: VehiclePose) {
    this.expire(performance.now());
    if (this.mine?.id !== value.id) return;
    const car = compactCar(value);
    if (!validCar(car) || !differs(this.mine, car)) return;
    this.mine = car;
    this.dirty = true;
  }

  park(value: VehiclePose) {
    if (this.mine?.id !== value.id) return;
    this.parking = stopped(validCar(value) ? value : this.mine);
    this.mine = undefined;
    this.dirty = false;
    this.wake();
  }

  cancel() {
    this.acquiring?.resolve(null);
    this.acquiring = undefined;
  }

  request(tick: number, now: number, http: boolean, closing?: 'pause' | 'leave'): Drive | undefined {
    this.expire(now);
    if (this.parking) return { kind: 'park', car: this.parking, tick };
    if (this.acquiring && !closing) return { kind: 'take', car: this.acquiring.car, tick };
    if (!this.mine) return;
    if (closing === 'leave') return { kind: 'park', car: stopped(this.mine), tick };
    if (closing || now - this.last > 2100 || (http && this.dirty)) {
      return { kind: 'drive', car: this.mine, tick };
    }
  }

  update(list: FleetState[] = [], peers: Peer[], now: number, latency: number, sent?: Drive, initial = false) {
    this.expire(now);
    for (const [id] of this.entries) if (!list.some(v => v.id === id)) this.entries.delete(id);
    for (const car of list) {
      const current = this.entries.get(car.id);
      const source = peers.find(p => p.id === car.driver)?.connection;
      const expires = now + car.lease - latency;
      if (!current || current.driver !== car.driver || current.source !== source) {
        this.entries.set(car.id, {
          source, driver: car.driver, tick: car.tick, car: compactCar(car), shown: compactCar(car),
          sampled: now, arrival: now, direct: -Infinity, expires,
        });
      } else {
        current.expires = expires;
        if (car.tick >= current.tick && now - current.direct > 400) {
          if (car.tick > current.tick || differs(current.car, car)) current.arrival = now;
          current.car = compactCar(car);
          current.tick = car.tick;
        }
      }
    }
    const owned = list.find(v => v.driver === this.self);
    if (!owned || owned.lease <= latency) {
      this.mine = undefined;
      this.dirty = false;
    } else {
      this.until = now + owned.lease - latency;
      if (initial || this.acquiring && sent?.kind === 'take' && this.acquiring.car.id === owned.id) {
        this.mine = compactCar(owned);
      }
      if (!this.mine && !this.parking) this.parking = stopped(owned);
    }
    if (sent) {
      this.last = now;
      if (sent.kind === 'park' && sent.car === this.parking) this.parking = undefined;
      if (sent.kind === 'drive' && sent.car === this.mine) this.dirty = false;
      if (sent.kind === 'take' && sent.car === this.acquiring?.car) {
        this.acquiring.resolve(this.mine ? { ...this.mine, driver: this.self } : null);
        this.acquiring = undefined;
      }
    }
  }

  /** A change of seat gets one prompt check on the primary. Remote datagrams
   * are never sufficient to grant or release a steering wheel. */
  needsCheck(driver: string, car?: VehiclePose) {
    if (car) return this.entries.get(car.id)?.driver !== driver;
    for (const entry of this.entries.values()) if (entry.driver === driver) return true;
    return false;
  }

  direct(id: string, source: string, car: VehiclePose, tick: number, now: number) {
    const entry = this.entries.get(car.id);
    if (!entry || entry.driver !== id || entry.source !== source || entry.tick >= tick || entry.expires <= now) return;
    entry.car = car;
    entry.direct = entry.arrival = now;
    entry.tick = tick;
  }

  vehicles(now: number): Vehicle[] {
    this.expire(now);
    return Array.from(this.entries.values(), entry => {
      if (this.mine?.id === entry.car.id) return { ...this.mine, driver: this.self };
      if (this.parking?.id === entry.car.id) return { ...this.parking, driver: null };
      return sample(entry, now);
    });
  }
}
