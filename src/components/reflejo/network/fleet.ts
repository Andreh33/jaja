import type { Vehicle, VehiclePose } from './types';
import { tuningCode } from '../vehicles/custom/catalog';
import { onMap, HORIZONTAL_LIMIT, MAX_PARTS, VERTICAL_LIMIT, type Drive, type FleetState, type Peer } from './wire';

const full = Math.PI * 2;
const wrap = (value: number) => value - Math.round(value / full) * full;
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const round = (n: number) => Math.round(n * 1000) / 1000;

export function compactCar(v: VehiclePose): VehiclePose {
  return {
    id: v.id, x: round(v.x), y: round(v.y), z: round(v.z), yaw: round(wrap(v.yaw)),
    steer: Math.round(v.steer * 100) / 100, speed: Math.round(v.speed * 10) / 10, lights: v.lights,
    ...(v.pitch===undefined?{}:{pitch:round(v.pitch)}),
    ...(v.roll===undefined?{}:{roll:round(v.roll)}),
    ...(v.lift===undefined?{}:{lift:round(v.lift)}),
    ...(v.climb===undefined?{}:{climb:round(v.climb)}),
    ...(v.lockedBy ? { lockedBy:v.lockedBy } : {}),
    ...(v.plate ? { plate:v.plate } : {}),
    ...(v.tuning===undefined?{}:{tuning:v.tuning}),
    ...(v.damage === undefined ? {} : { damage: v.damage }),
  };
}

export function validCar(v: VehiclePose) {
  return !!v && Number.isInteger(v.id) && v.id >= 0 && v.id < MAX_PARTS &&
    (v.tuning===undefined||typeof v.tuning==='string'&&tuningCode.test(v.tuning))&&
    (v.lockedBy===undefined||typeof v.lockedBy==='string'&&/^[a-f0-9]{24}$/.test(v.lockedBy))&&
    (v.plate===undefined||typeof v.plate==='string'&&/^[A-Z0-9]{1,8}$/.test(v.plate))&&
    (v.pitch===undefined||Math.abs(v.pitch)<=1.6&&Number.isFinite(v.pitch))&&
    (v.roll===undefined||Math.abs(v.roll)<=7&&Number.isFinite(v.roll))&&
    (v.lift===undefined||v.lift>=0&&v.lift<=6&&Number.isFinite(v.lift))&&
    (v.climb===undefined||v.climb>=-55&&v.climb<=16&&Number.isFinite(v.climb))&&
    onMap(v.x,v.z) &&
    Number.isFinite(v.y) && Math.abs(v.y) <= VERTICAL_LIMIT &&
    Number.isFinite(v.yaw) && Math.abs(v.yaw) <= full &&
    Number.isFinite(v.steer) && Math.abs(v.steer) <= 1 &&
    Number.isFinite(v.speed) && v.speed >= -22 && v.speed <= 72 &&
    (v.damage === undefined || (Number.isFinite(v.damage) && v.damage >= 0 && v.damage <= 1)) &&
    Number.isInteger(v.lights) && v.lights >= 0 && v.lights <= 15;
}

function differs(v: VehiclePose, b: VehiclePose) {
  return v.id !== b.id || v.x !== b.x || v.z !== b.z || v.y !== b.y || v.yaw !== b.yaw ||
    v.pitch!==b.pitch||v.roll!==b.roll||v.lift!==b.lift||v.climb!==b.climb||
    v.speed !== b.speed || v.steer !== b.steer || v.lights !== b.lights || v.damage !== b.damage||v.tuning!==b.tuning||v.lockedBy!==b.lockedBy||v.plate!==b.plate;
}

// Older final-pose packets may lack the field. Only a deliberate zero is
// a repair. In particular, never turn .9999 into a broken engine by rounding.
function progress(previous: VehiclePose, car: VehiclePose): VehiclePose {
  if (previous.damage !== undefined && car.damage !== 0) {
    car.damage = Math.max(previous.damage, car.damage ?? 0);
  }
  return car;
}

function stopped(v: VehiclePose): VehiclePose {
  const parked={ ...compactCar(v), speed: 0, lights: v.lights & 1 };
  delete parked.climb;delete parked.lift;delete parked.roll;delete parked.pitch;
  return parked;
}

type Entry = {
  source?: string;
  passengers?: Vehicle['passengers'];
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
  const flight=owner&&latest.climb!==undefined&&age<500?Math.min(seconds,.17):0;
  const vertical=flight?Math.max(-.55,flight*((latest.climb??0)-4.905*flight)):0;
  const d = e.shown;
  const reset = dt > 700 || Math.hypot(x - d.x, z - d.z) > Math.max(12, Math.abs(speed) * .55);
  const t = reset ? 1 : 1 - Math.exp(-dt / (local ? 46 : 102));
  e.shown = {
    ...latest,
    x: clamp(d.x + (x - d.x) * t, -HORIZONTAL_LIMIT, HORIZONTAL_LIMIT),
    y: d.y + (latest.y + vertical - d.y) * t,
    ...(latest.pitch===undefined?{}:{pitch:(d.pitch??0)+((latest.pitch??0)-(d.pitch??0))*t}),
    ...(latest.roll===undefined?{}:{roll:wrap((d.roll??0)+wrap(latest.roll-(d.roll??0))*t)}),
    z: clamp(d.z + (z - d.z) * t, -HORIZONTAL_LIMIT, HORIZONTAL_LIMIT),
    yaw: d.yaw + wrap(latest.yaw - d.yaw) * t, steer: d.steer + (latest.steer - d.steer) * t,
    speed, lights: owner ? latest.lights : latest.lights & 1,
  };
  if (!owner && Math.hypot(d.x - x, d.y - latest.y, d.z - z) < .001) e.shown = stopped(latest);
  return { ...e.shown, driver: owner, ...(owner && e.passengers?.length ? {passengers:e.passengers} : {}) };
}

/** The server grants seats. A datagram may update only that exact car and driver. */
export class Fleet {
  private entries = new Map<number, Entry>();
  private acquiring?: { car: VehiclePose; places?:number; resolve: (value: Vehicle | null) => void; expires: number };
  private parking?: VehiclePose;
  private mine?: VehiclePose;
  private until = 0;
  private last = -Infinity;
  private dirty = false;
  private damageDirty = false;
  private stoppedForPickup=false;
  private repaired = false;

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
      this.dirty = this.damageDirty = this.stoppedForPickup = this.repaired = false;
    }
    if (this.acquiring && this.acquiring.expires <= now) this.cancel();
  }

  take(value: VehiclePose, places?:number) {
    const car = compactCar(value);
    this.expire(performance.now());
    if (this.mine || this.immediate || !validCar(car)) return Promise.resolve(null);
    const current = this.entries.get(car.id);
    if (current?.driver && current.expires > performance.now()) return Promise.resolve(null);
    return new Promise<Vehicle | null>(resolve => {
      this.acquiring = { car, places, resolve, expires: performance.now() + 5500 };
      this.wake();
    });
  }

  drive(value: VehiclePose) {
    this.expire(performance.now());
    if (this.mine?.id !== value.id) return;
    const compact = compactCar(value);
    if (!validCar(compact)) return;
    const car = progress(this.mine, compact);
    if (!differs(this.mine, car)) return;
    if (this.mine.damage && car.damage === 0) this.repaired = true;
    const report = !this.damageDirty && (car.damage !== this.mine.damage||car.tuning!==this.mine.tuning||car.lockedBy!==this.mine.lockedBy||car.plate!==this.mine.plate);
    if (report) this.damageDirty = true;
    // Stop updates must reach the database even while peers exchange motion directly.
    const stopped = Math.abs(car.speed)<=1 && Math.abs(this.mine.speed)>1;
    if(stopped)this.stoppedForPickup=true;
    this.mine = car;
    this.dirty = true;
    if (report||stopped) this.wake();
  }

  park(value: VehiclePose) {
    if (this.mine?.id !== value.id) return;
    const compact = compactCar(value);
    this.parking = stopped(validCar(compact) ? progress(this.mine, compact) : this.mine);
    this.mine = undefined;
    this.dirty = this.damageDirty = this.stoppedForPickup = false;
    this.wake();
  }

  cancel() {
    this.acquiring?.resolve(null);
    this.acquiring = undefined;
  }

  request(tick: number, now: number, http: boolean, closing?: 'pause' | 'leave'): Drive | undefined {
    this.expire(now);
    // A repair followed by a collision in the same HTTP interval must not
    // resurrect the former damage when the two poses are coalesced.
    const repair = this.repaired ? { repaired: true as const } : {};
    if (this.parking) return { kind: 'park', car: this.parking, tick, ...repair };
    if (this.acquiring && !closing) return { kind: 'take', car: this.acquiring.car, ...(this.acquiring.places ? {places:this.acquiring.places}:{}), tick };
    if (!this.mine) return;
    if (closing === 'leave') return { kind: 'park', car: stopped(this.mine), tick, ...repair };
    if (closing || this.damageDirty || this.stoppedForPickup || now - this.last > 2100 || (http && this.dirty)) {
      return { kind: 'drive', car: this.mine, tick, ...repair };
    }
  }

  update(list: FleetState[] = [], peers: Peer[], now: number, latency: number, sent?: Drive, initial = false) {
    this.expire(now);
    // Entries are permanent within a room. A delayed replica may not have
    // seen the first theft yet. Never re-spawn traffic in a partial reply.
    for (const car of list) {
      const current = this.entries.get(car.id);
      const source = peers.find(p => p.id === car.driver)?.connection;
      const expires = now + car.lease - latency;
      if (!current || current.driver !== car.driver || current.source !== source) {
        this.entries.set(car.id, {
          source, passengers:car.passengers, driver: car.driver, tick: car.tick, car: compactCar(car), shown: compactCar(car),
          sampled: now, arrival: now, direct: -Infinity, expires,
        });
      } else {
        current.expires = expires;
        current.passengers=car.passengers;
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
      this.dirty = this.damageDirty = this.stoppedForPickup = false;
      if (!this.parking) this.repaired = false;
    } else {
      this.until = now + owned.lease - latency;
      if (initial || this.acquiring && sent?.kind === 'take' && this.acquiring.car.id === owned.id) {
        this.mine = compactCar(owned);
      }
      if (!this.mine && !this.parking) this.parking = stopped(owned);
    }
    if (sent) {
      this.last = now;
      if (sent.kind === 'park' && sent.car === this.parking) { this.parking = undefined; this.repaired = false; }
      if (sent.kind === 'drive' && sent.car === this.mine) this.dirty = false;
      if (sent.kind === 'drive' && sent.car.id===this.mine?.id && Math.abs(sent.car.speed)<=1 &&
          Math.hypot(sent.car.x-this.mine.x,sent.car.z-this.mine.z)<1)this.stoppedForPickup=false;
      if (sent.kind === 'drive' && sent.car.id === this.mine?.id && sent.car.damage === this.mine.damage && sent.car.tuning===this.mine.tuning&&sent.car.lockedBy===this.mine.lockedBy&&sent.car.plate===this.mine.plate) {
        this.damageDirty = this.repaired = false;
      }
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
    if (!validCar(car)) return;
    // Occupancy comes only from the room response, never from direct motion.
    car=compactCar(car);
    if(!car.tuning&&entry.car.tuning)car={...car,tuning:entry.car.tuning};
    entry.car = car.damage === undefined && entry.car.damage !== undefined ? { ...car, damage: entry.car.damage } : car;
    entry.direct = entry.arrival = now;
    entry.tick = tick;
  }

  vehicles(now: number): Vehicle[] {
    this.expire(now);
    return Array.from(this.entries.values(), entry => {
      if (this.mine?.id === entry.car.id) return { ...this.mine, driver: this.self, ...(entry.passengers?.length ? {passengers:entry.passengers} : {}) };
      if (this.parking?.id === entry.car.id) return { ...this.parking, driver: null };
      return sample(entry, now);
    });
  }
}
