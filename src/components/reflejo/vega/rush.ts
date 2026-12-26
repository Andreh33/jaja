import {molinoLevel,roadGrade} from './molino-bridge';
import type {TrafficSound} from '../road-audio';
import * as T from 'three';
import { buildCommuterCars, commutersCars } from '../traffic/cars';
import { recoil,overlapsCar } from '../traffic/recoil';
import { complaints } from '../traffic/complaints';
import { buildFleet, fleet } from '../transit';
import { commuterBase, wear, terminal, type Target } from '../vehicles/force-impact';
import { decodeStyle, encodeStyle } from '../vehicles/custom/catalog';
import type { Ground } from '../ground';
import type { Player } from '../network/types';
import { field, sector, type Valley } from './data';
import { sample, schedules, scheduleBatches, type Arrival, type Trip } from './rush-routes';
import { circularState } from './circular';
import { circulantes } from './circulantes';

const { abs, min, max, sqrt, sin, cos } = Math;
const pose = (): Arrival => ({ x: 0, z: 0, yaw: 0, speed: 0, arc: 0, steer: 0 });
type Unit = {
  trip: Trip;
  index: number;
  group: T.Group;
  p: Arrival;
  s: number;
  c: number;
  w: number;
  d: number;
  lag: number;
  pace: number;
  next: number;
  gap: number;
  spin: number;
  neighbours?: ReturnType<typeof circulantes>;
  recoil: ReturnType<typeof recoil>;
  lookahead: { p: Arrival; s: number; c: number; w: number; d: number }[];
};
type Position = { x: number; z: number; y: number };
export type Horses = () => readonly (Position & {yaw:number})[];

// Sweep the moving box against both axes of the obstacle too. Testing
// just one pair of axes would turn long diagonal facades into roadblocks.
export function clearance(
  u: Pick<Unit, 'p' | 's' | 'c' | 'w' | 'd'>,
  x: number,
  z: number,
  w: number,
  d: number,
  s: number,
  c: number,
) {
  const dx = x - u.p.x,
    dz = z - u.p.z;
  const along = dx * u.s + dz * u.c,
    side = dx * u.c - dz * u.s;
  const dot = u.s * s + u.c * c,
    cross = u.c * s - u.s * c;
  const reach = u.d + w * abs(cross) + d * abs(dot);
  if (along + reach <= 0 || along - reach > 18 || abs(side) > u.w + w * abs(dot) + d * abs(cross) + 0.08)
    return Infinity;
  let enter = along - reach,
    leave = along + reach;
  const a = dx * s + dz * c,
    r = d + u.w * abs(cross) + u.d * abs(dot) + 0.08;
  if (abs(dot) > 0.0001) {
    enter = max(enter, (a - Math.sign(dot) * r) / dot);
    leave = min(leave, (a + Math.sign(dot) * r) / dot);
  } else if (abs(a) > r) return Infinity;
  const b = dx * c - dz * s,
    t = w + u.w * abs(dot) + u.d * abs(cross) + 0.08;
  if (abs(cross) > 0.0001) {
    enter = max(enter, (-Math.sign(cross) * t - b) / cross);
    leave = min(leave, (Math.sign(cross) * t - b) / cross);
  } else if (abs(b) > t) return Infinity;
  return leave >= max(0, enter) && leave > -enter ? enter : Infinity;
}

function person(u: Unit, body: Position) {
  if (body.y < u.group.position.y - 1.6 || body.y > u.group.position.y + (u.trip.bus ? 3.1 : 1.55))
    return Infinity;
  return clearance(u, body.x, body.z, 0.38, 0.38, u.s, u.c);
}
// A horse crossing side-on occupies more of the lane than its rider.
// Check the actual deck height to avoid braking for somebody under a bridge.
export function horseGap(u: Pick<Unit,'p'|'s'|'c'|'w'|'d'>, y: number, horse: Position & {yaw:number}) {
  if (Math.abs(horse.y-y)>2.35) return Infinity;
  return clearance(u, horse.x, horse.z, .59, 1.53, sin(horse.yaw), cos(horse.yaw)) - .64;
}
function ahead(u: Unit, ground: Ground, seconds: number) {
  const range = min(14, 3 + u.p.speed ** 2 * 0.145);
  let gap = Infinity;
  let probed = false;
  for (const o of ground.local(u.p.x + u.s * range * 0.5, u.p.z + u.c * range * 0.5, u.d + range * 0.5 + 1)) {
    if (
      o.dead ||
      o.part.solid === false ||
      o.box.max.y < u.group.position.y + 0.16 ||
      o.box.min.y > u.group.position.y + (u.trip.bus ? 3 : 1.5)
    )
      continue;
    const e = o.matrix.elements;
    const yaw = Math.atan2(e[8], e[10]);
    const s = sin(yaw),
      c = cos(yaw);
    // At a roundabout the corners of a box enclosing the island are live
    // traffic lanes. Project the cylinder onto the actual swept footprint.
    const gapTo = (car:Pick<Unit,'p'|'s'|'c'|'w'|'d'>) => {
      if(o.part.shape!=='cylinder') return clearance(car,e[12],e[14],o.part.w*.5,o.part.d*.5,s,c);
      const dx=e[12]-car.p.x, dz=e[14]-car.p.z;
      const along=dx*car.s+dz*car.c;
      const lateral=max(0,abs(dx*car.c-dz*car.s)-car.w);
      const r=max(o.part.w,o.part.d)*.5+.08;
      return lateral>=r || along<0 ? Infinity : along-car.d-sqrt(r*r-lateral*lateral);
    };
    const distance = gapTo(u);
    if (distance >= range) continue;
    // At a T-junction a straight ray sees the building across the road.
    // Check the swept route before stopping at a facade, not the tangent.
    if (!o.part.automobile && distance > 0.1) {
      if (!probed) {
        for (let j = 0; j < u.lookahead.length; j++) {
          const future = u.lookahead[j];
          const p = sample(
            u.trip,
            seconds - u.lag + (range * (j + 1)) / (max(1.2, u.p.speed) * u.lookahead.length),
            future.p,
          );
          future.s = sin(p.yaw);
          future.c = cos(p.yaw);
        }
        probed = true;
      }
      if (
        !u.lookahead.some(
          (future) => gapTo(future) < 0.19,
        )
      )
        continue;
    }
    if (distance < range) gap = min(gap, distance);
  }
  return gap;
}

// Visual commuters are independent of the finite set of persistent,
// network-owned vehicles. Only nearby timetables are evaluated per frame.
export function rush(scene: T.Scene, ground: Ground, data: Valley, mobile: boolean, sound?:TrafficSound) {
  const drivers = complaints(scene, ground, mobile);
  let cars: ReturnType<typeof commutersCars> | undefined;
  let coaches: ReturnType<typeof fleet> | undefined;
  const root = new T.Group();
  root.name = 'Tráfico comarcal';
  scene.add(root);
  const active = new Map<Trip, Unit>();
  const withdrawn = new Set<Trip>();
  let headlamps = 0;
  function align(group:T.Group,p:Arrival) {
    // The east-west street at the northern junction goes under the bridge.
    const c=cos(p.yaw);
    const level=abs(c)>.65?molinoLevel(p.x,p.z):undefined;
    group.position.set(p.x,level??max(.026,ground.surfaceHeight(p.x,p.z,0)),p.z);
    const pitch=level===undefined?0:Math.atan2(roadGrade(p.z-c)-roadGrade(p.z+c),2);
    group.rotation.set(pitch,p.yaw,0,'YXZ');
  }
  const undamaged = new Set<number>();
  let state = () => undamaged;
  function* targets(): Iterable<Target> {
    for (const u of active.values()) {
      const { x, y, z } = u.group.position;
      yield {
        x,
        y,
        z,
        id: commuterBase + u.trip.id,
        bus: u.trip.bus,
        speed: u.recoil.speed(u.p.speed*u.pace,u.p.yaw),
        onImpact: u.recoil.onImpact,
        w: u.w * 2,
        d: u.d * 2,
        h: u.trip.bus ? 3.164 : 1.532,
        yaw: u.p.yaw,
      };
    }
  }
  const nearby = new Set<Trip>();
  const radius = mobile ? 93 : 142;
  let grid: ReturnType<typeof schedules> | undefined;
  // Never finish the entire fleet synchronously on a direct arrival. Use
  // the same iterator in idle time and on browsers without idle callbacks.
  function* prepare() {
    grid = yield* scheduleBatches(data);
    yield;
    cars = yield* buildCommuterCars(mobile);
    yield;
    coaches = yield* buildFleet(true);
  }
  const setup = prepare();
  let ready = false;
  function warm(ms:number) {
    const until = performance.now() + ms;
    do {
      if (setup.next().done) { ready = true; break; }
    } while (performance.now() < until);
  }
  let pending: number | undefined;
  function idle(deadline:IdleDeadline) {
    if (deadline.timeRemaining() > 1) warm(min(4,deadline.timeRemaining()-1));
    pending = ready ? undefined : requestIdleCallback(idle);
  }
  if (typeof requestIdleCallback === 'function') pending = requestIdleCallback(idle);
  let last = -Infinity,
    refresh = 0,
    cx = Infinity,
    cz = Infinity;
  const p = pose();
  function remove(u: Unit) {
    u.neighbours?.dispose();
    if (drivers.out(u.group)) {
      drivers.remove(u.group);
      cars!.pilot(u.index, true);
    }
    active.delete(u.trip);
    u.group.removeFromParent();
  }
  // Solo play can exchange one visible commuter for a persistent fleet
  // slot. Keep its timetable out of view until it leaves the loaded area.
  function withdraw(id: number) {
    for (const u of active.values()) {
      if (u.trip.bus || commuterBase + u.trip.id !== id) continue;
      const damage = wear(state(), id, false) / terminal(false);
      if (damage >= 1) return;
      const { x, y, z } = u.group.position;
      const paint = [1, 3, 0, 2, 4, 6, 20, 8][u.index];
      const tuning = encodeStyle({ ...decodeStyle(), paint });
      withdrawn.add(u.trip);
      remove(u);
      return { x, y, z, yaw:u.p.yaw, speed:0, steer:u.p.steer, damage, lights:headlamps, tuning };
    }
  }
  function select(x: number, z: number, t: number, jump: boolean) {
    if (!grid) grid = schedules(data);
    if (cx !== field(x) || cz !== field(z)) {
      cx = field(x);
      cz = field(z);
      nearby.clear();
      for (let i = cx - 2; i <= cx + 2; i++)
        for (let j = cz - 2; j <= cz + 2; j++) {
          const local = grid.get(sector(i, j));
          if (local) for (const trip of local) nearby.add(trip);
        }
    }
    const candidates: { trip: Trip; score: number }[] = [];
    for (const trip of nearby) {
      if (wear(state(), commuterBase + trip.id, trip.bus) >= terminal(trip.bus)) continue;
      const u = active.get(trip);
      const pos = u?.p ?? sample(trip, t, p);
      const d2 = (pos.x - x) ** 2 + (pos.z - z) ** 2;
      if (withdrawn.has(trip)) {
        if (d2 <= radius ** 2) continue;
        withdrawn.delete(trip);
      }
      if (d2 > (radius + (u ? 14 : 0)) ** 2 || (!u && !jump && d2 < 26 ** 2)) continue;
      candidates.push({ trip, score: d2 * (u ? 0.59 : 1) * (trip.track.main ? 0.81 : 1) });
    }
    candidates.sort((a, b) => a.score - b.score || a.trip.id - b.trip.id);
    let carCount = mobile ? 5 : 8,
      busCount = mobile ? 1 : 2;
    const keep = new Set<Trip>();
    let circular=false;
    for (const { trip } of candidates) {
      if(trip.track.calls && circular)continue;
      if (trip.bus ? busCount-- <= 0 : carCount-- <= 0) continue;
      if(trip.track.calls)circular=true;
      keep.add(trip);
    }
    for (const u of active.values()) if (!keep.has(u.trip)) remove(u);
    for (const trip of keep) {
      if (active.has(trip)) continue;
      const bus = trip.bus;
      const spot = sample(trip, t, pose());
      if ((spot.x - x) ** 2 + (spot.z - z) ** 2 < (bus ? 7 : 4) ** 2) continue;
      const groups = bus ? (coaches ??= fleet(true)).buses : (cars ??= commutersCars(mobile)).cars;
      // The local Montijo livery has an unoccupied front seat next to
      // the boarding door. Reserve it for the circular.
      let index = trip.track.calls ? 1 : trip.id % groups.length;
      while (groups[index].parent || (bus && !trip.track.calls && index===1)) index = (index + 1) % groups.length;
      const group = groups[index];
      align(group,spot);
      const u: Unit = {
        group,
        index,
        trip,
        p: spot,
        lag: 0,
        pace: 1,
        s: sin(spot.yaw),
        c: cos(spot.yaw),
        w: bus ? 1.23 : 0.9,
        d: bus ? 4.91 : 2.11,
        next: 0,
        gap: Infinity,
        spin: spot.arc,
        recoil: recoil(bus,bus?2.46:1.8,bus?9.82:4.22,bus?3.164:1.532),
        lookahead: Array.from({ length: 6 }, () => ({
          p: pose(),
          s: 0,
          c: 1,
          d: bus ? 4.91 : 2.11,
          w: bus ? 1.23 : 0.9,
        })),
      };
      let safe = ahead(u, ground, t) > 1;
      for (const v of active.values())
        if (
          abs(u.group.position.y-v.group.position.y)<3.15 && (clearance(u, v.p.x, v.p.z, v.w, v.d, v.s, v.c) < 1 ||
          clearance(v, spot.x, spot.z, u.w, u.d, u.s, u.c) < 0.35)
        )
          safe = false;
      if (!safe) continue;
      active.set(trip, u);
      root.add(group);
    }
  }
  function update(x: number, z: number, epochMs: number, dusk: number, peers: readonly Player[] = [], y = 0, watch?: Horses) {
    if (!Number.isFinite(epochMs)) return;
    headlamps = dusk > .45 ? 1 : 0;
    const t = epochMs * 0.001,
      dt = t - last;
    last = t;
    const jump = dt < 0 || dt > 0.65 || abs(field(x) - cx) > 1 || abs(field(z) - cz) > 1;
    if (jump || x < 350) for (const u of active.values()) remove(u);
    if (x < 350) return;
    if (!ready) {
      if (pending !== undefined) { cancelIdleCallback(pending); pending = undefined; }
      warm(mobile ? 2 : 3);
      if (!ready) return;
    }
    if (jump || t >= refresh) {
      select(x, z, t, jump);
      refresh = t + (mobile ? 0.29 : 0.19);
    }
    const local = { x, y, z };
    const horses = active.size && watch ? watch() : undefined;
    for (const u of active.values()) {
      const { trip, p, group, index } = u;
      const damage = wear(state(), commuterBase + trip.id, trip.bus) / terminal(trip.bus);
      if (damage >= 1) {
        remove(u);
        continue;
      }
      if (t >= u.next) {
        u.gap = ahead(u, ground, t);
        u.next = t + (mobile ? 0.128 : 0.084);
      }
      let gap = min(u.gap, person(u, local));
      if (horses) for (const horse of horses) gap = min(gap, horseGap(u,group.position.y,horse));
      for (const peer of peers) if (peer.online) gap = min(gap, person(u, peer.pose));
      for (const v of active.values())
        if (u !== v && abs(group.position.y-v.group.position.y)<3.15) {
          const dist = clearance(u, v.p.x, v.p.z, v.w, v.d, v.s, v.c);
          if (dist < gap) {
            const reverse = clearance(v, p.x, p.z, u.w, u.d, u.s, u.c);
            if (dist > 0 && reverse < Infinity && reverse > 0 && u.trip.id < v.trip.id) continue;
            gap = dist;
          }
        }
      const brake = sqrt(8 * max(0, gap - 0.88)) / max(0.7, p.speed);
      const goal = min(brake, 1 + min(0.16, u.lag * 0.31));
      const delta = jump ? 0 : dt;
      const {recoil:r}=u;
      const previousLag=u.lag;
      const entrySpeed=p.speed*u.pace;
      u.pace = r.pace(min(goal, u.pace + 0.52 * delta),u.pace,delta);
      u.lag = max(0, u.lag + (1 - u.pace) * delta);
      const arc = p.arc,
        velocity = p.speed;
      const dx=r.x, dz=r.z;
      sample(trip,t-u.lag,p);
      const from=r.active?{x:group.position.x,y:group.position.y-r.flip.lift,z:group.position.z}:group.position;
      const occupied=r.active?(x:number,z:number,yaw:number)=>{
        const s=sin(yaw),c=cos(yaw);
        for(const v of active.values()){
          if(v===u||abs(v.group.position.y-v.recoil.flip.lift-from.y)>1.6)continue;
          if(overlapsCar(x-v.p.x,z-v.p.z,s,c,u.w,u.d,v.c,-v.s,v.w,v.d))return true;
        }
        return false;
      }:undefined;
      if (!r.advance(ground,from,group.rotation.y,p,delta,entrySpeed,occupied)) {
        u.lag=previousLag+delta;
        u.pace=0;
        sample(trip, t - u.lag, p);
      }
      p.x+=r.x; p.z+=r.z; p.yaw+=r.yaw;
      p.steer=max(-1,min(1,p.steer-.15*r.rate));
      const travel = max(0, p.arc - arc + (p.arc + 0.001 < arc ? trip.track.length : 0));
      u.spin += travel+(r.x-dx)*u.s+(r.z-dz)*u.c;
      u.gap -= travel;
      u.s = sin(p.yaw);
      u.c = cos(p.yaw);
      align(group,p);
      group.position.y+=r.flip.lift;
      group.rotation.z=r.flip.angle;
      if (r.hold || drivers.out(group)) {
        const out = drivers.update(group, r.flip.active ? 0 : r.hold, u.w * 2, index, local);
        cars!.pilot(index, out === undefined);
      }
      const speed=r.speed(p.speed*u.pace,p.yaw);
      if((p.x-x)**2+(p.z-z)**2<44**2)sound?.road?.(commuterBase+trip.id,group.position,speed,trip.bus);
      const braking = r.hold>0 || r.brake>.09 || u.pace < 0.94 || p.speed < velocity - 0.002 || p.speed < 2.1;
      if (trip.bus) {
        const service = circularState(trip,t-u.lag);
        const door = service && Math.abs(speed)<.05 && !r.active ? service.door : 0;
        if(service) {
          const close=!r.active && (p.x-x)**2+(p.z-z)**2 < (mobile ? 41 : 66)**2;
          if(close) u.neighbours??=circulantes(group,ground,mobile);
          u.neighbours?.update(trip,t-u.lag,close);
        }
        coaches!.motion(index, u.spin / 0.46, door, -p.steer * 0.7, braking, dusk, speed, damage);
      } else cars!.motion(index, u.spin / 0.338, p.steer, braking, Math.hypot(p.x - x, p.z - z), dusk, damage);
    }
  }
  return {
    targets,
    ready: () => ready,
    withdraw,
    bind(get: () => Set<number>) {
      state = get;
    },
    update,
    dispose() {
      if (pending !== undefined) cancelIdleCallback(pending);
      setup.return();
      drivers.dispose();
      for (const u of active.values()) u.neighbours?.dispose();
      root.removeFromParent();
      cars?.dispose();
      coaches?.dispose();
      active.clear();
      withdrawn.clear();
      nearby.clear();
      grid?.clear();
    },
  };
}
