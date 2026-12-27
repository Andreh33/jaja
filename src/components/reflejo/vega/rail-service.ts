import type { Group, Material } from 'three';
import type { Ground } from '../ground';
import type { instrument } from '../sound';
import { timetable, dwell, run, visitMs, lines } from '../metro-tags';
import { fenfeTrain } from '../fenfe';
import { railCorridor, railPoint, siding, stops, type RailStop } from './rail-corridor';
import { railStops } from './rail-stops';
import { surfaceDoors } from './boarding';
import { railGlint } from './rail-glint';

const { min } = Math;
const period = visitMs / 1000;
const start = dwell + run,
  end = period - run;
const molino = stops.find((s) => s.id === 'molino')!;
const montijo = stops.find((s) => s.id === 'montijo')!;
const halt = 10,
  reverse = 24,
  approach = 49;
const first = start + approach;
const turn = (start + end - reverse) / 2;
const calls = [
  { stop: molino, arrival: first, departure: first + halt },
  { stop: montijo, arrival: turn, departure: turn + reverse },
  { stop: molino, arrival: start + end - first - halt, departure: start + end - first },
];
const clock = (epoch: number, index = 0) => timetable(epoch, index).age / 1000;
export function callAt(epoch: number, index: number) {
  const t = clock(epoch, index);
  if (t < dwell) return { stop: 'central', time: dwell - t, here: true, next: 'molino' };
  for (const [i, c] of calls.entries()) {
    if (t < c.arrival) return { stop: c.stop.id, time: c.arrival - t, here: false, next: c.stop.id };
    if (t < c.departure)
      return {
        stop: c.stop.id,
        time: c.departure - t,
        here: true,
        next: calls[i + 1]?.stop.id ?? 'central',
      };
  }
  return { stop: 'central', time: period - t, here: false, next: 'central' };
}
export function nextService(id: RailStop['id'], epoch: number) {
  function eta(index: number) {
    const t = clock(epoch, index),
      c = calls.find((c) => c.stop.id === id && t < c.departure);
    return c ? c.arrival - t : period + calls.find((c) => c.stop.id === id)!.arrival - t;
  }
  return eta(0) <= eta(1) ? 0 : 1;
}
const two = (n: number) => String(n).padStart(2, '0');
// El Molino is served twice per run. Use the actual next call, including
// the train that arrives first on the other half-cycle.
export function railNotice(id: RailStop['id'], epoch: number, index = nextService(id, epoch)) {
  const t = clock(epoch, index);
  const next = calls.find(c => c.stop.id === id && t < c.departure);
  const call = next ?? calls.find(c => c.stop.id === id)!;
  const now = next ? t : t - period;
  const destination = call === calls[0] ? 'Montijo' : call === calls[1] ? 'El Molino' : 'Central';
  return '→ ' + destination + ' · ' + surfaceDoors.notice(now - call.arrival, call.departure - now);
}
// Evaluate the actual calls before mirroring the motion for the return run.
// Both directions include the arrival instant and exclude departure.
export function railCountdown(id: RailStop['id'], epoch: number, index = 0) {
  const t = clock(epoch, index);
  const next = calls.find((c) => c.stop.id === id && t < c.departure);
  const here = next && t >= next.arrival;
  const due = next
    ? here
      ? next.departure
      : next.arrival
    : period + calls.find((c) => c.stop.id === id)!.arrival;
  const seconds = Math.ceil(due - t);
  return (
    'Fenfe · ' +
    (here ? 'Sale' : 'Llega') +
    ' en ' +
    two(Math.floor(seconds / 60)) +
    ':' +
    two(seconds % 60)
  );
}
// Follow the full length of the platform including the steps, the open
// shelter and the station hall, without leaking into neighbouring streets.
export function railPlatform(x: number, z: number) {
  for (const s of stops) {
    const dx = x - s.x,
      dz = z - s.z;
    if (Math.abs(dx) > 100 || Math.abs(dz) > 29) continue;
    const along = Math.abs(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw));
    if (along > (s.end - s.start) / 2 + 5) continue;
    const offset = -dx * Math.cos(s.yaw) + dz * Math.sin(s.yaw);
    const limit = s.id === 'montijo' ? (along < 18 ? 23 : 10) : 13;
    if (offset >= -3 && offset <= limit) return s;
  }
}

// Integrate a trapezoidal speed profile. The cab changes at the terminus,
// so the consist never has to flip its geometry, even with both doors open.
function ride(t: number, duration: number) {
  const ramp = min(8, duration * 0.38);
  const area = duration - ramp;
  if (t < ramp) return (0.5 * t * t) / (ramp * area);
  if (t > duration - ramp) return 1 - (0.5 * (duration - t) ** 2) / (ramp * area);
  return (t - ramp * 0.5) / area;
}
export function service(epoch: number, index = 0) {
  const t = clock(epoch, index);
  const heading = t < turn + reverse * 0.5 ? 1 : -1;
  const time = heading > 0 ? t : start + end - t;
  const phase = (d: number, station = '', open = 0) => ({
    d,
    station,
    open,
    heading,
    visible: t >= start && t <= end,
  });
  const call = calls.find((c) => t >= c.arrival && t < c.departure);
  if (call)
    return phase(call.stop.distance, call.stop.id, surfaceDoors.amount(t - call.arrival, call.departure - t));
  if (time < start) return phase(0);
  if (time <= first) return phase(molino.distance * ride(time - start, approach));
  return phase(
    molino.distance + (montijo.distance - molino.distance) * ride(time - first - halt, turn - first - halt),
  );
}

// Use the very same curve for the wheels, the passenger and the track.
export function trainPoint(status: ReturnType<typeof service>) {
  const d = status.d,
    offset = status.heading < 0 ? siding(d) : 0;
  const p = railPoint(d, 1, offset);
  if (offset) p.yaw -= Math.atan((siding(d + 0.1) - siding(d - 0.1)) * 5);
  return p;
}
export function regional(
  root: Group,
  ground: Ground,
  main: Material,
  mobile: boolean,
  sunset: { value: number },
  release: (g: Group) => void,
  sound?: Pick<ReturnType<typeof instrument>, 'emit'>,
  wet?: {value:number},
) {
  let line: ReturnType<typeof railCorridor> | undefined;
  const platforms = new Map<RailStop,Group>();
  let unmount: (() => void) | undefined;
  const units = lines.map(() => ({
    train: undefined as ReturnType<typeof fenfeTrain> | undefined,
    glint: undefined as ReturnType<typeof railGlint> | undefined,
    heard: -Infinity,
    opened: -Infinity,
    closed: -Infinity,
    nearby: false,
    prevDoors: false,
  }));
  return {
    update(x: number, z: number, epoch: number, onboard = false) {
      const area = x > 1100 && x < 6710 && z > -2160 && z < -550;
      if (area && !line) {
        line = railCorridor(root, main, mobile);
        unmount = ground.fixtures(line.parts);
      }
      line?.update(x, z, onboard);
      // The stations are over a kilometre apart. Do not construct both
      // platforms, forecourts and label atlases on the same arrival frame.
      for (const stop of stops) {
        const visit = area && Math.hypot(x - stop.x, z - stop.z) < 565;
        let platform = platforms.get(stop);
        if (visit && !platform) {
          platform = railStops(mobile,sunset,wet,stop);
          root.add(platform);
          platforms.set(stop,platform);
        }
        if (platform) platform.visible = visit;
      }
      for (const [index, unit] of units.entries()) {
        const status = service(epoch, index);
        const pose = trainPoint(status);
        const dist = Math.hypot(x - pose.x, z - pose.z);
        if (!area || !status.visible || dist > (mobile ? 400 : 615)) {
          if (unit.train) unit.train.root.visible = false;
          unit.nearby = false;
          continue;
        }
        if (!unit.train) {
          unit.train = fenfeTrain(false);
          unit.glint = railGlint(unit.train.root);
          root.add(unit.train.root);
        }
        const train = unit.train;
        train.root.visible = true;
        train.root.position.set(pose.x, pose.y, pose.z);
        train.root.rotation.y = pose.yaw - Math.PI * 0.5;
        const c = Math.cos(train.root.rotation.y), s = Math.sin(train.root.rotation.y);
        const dx = x - pose.x, dz = z - pose.z;
        const platform = stops.find(p=>Math.abs(p.distance-status.d)<64);
        const canopy = platform ? Math.min(1,(64-Math.abs(platform.distance-status.d))/26) : 0;
        train.update(status.open, status.heading, dx*c-dz*s, dx*s+dz*c, canopy);
        unit.glint?.update(status.d, status.heading, sunset.value, dist);
        const open = status.open > 0.05;
        // The same stop can be mounted repeatedly, and the cab reverses
        // while standing at Montijo. Identify a cue by its scheduled call.
        const t = timetable(epoch,index);
        const stop = calls.find(a => a.stop === platform && (a.stop===montijo ||
          (status.heading===1 ? a===calls[0] : a===calls[2])));
        const visitAt = Math.round(epoch - t.age) + (stop?.arrival ?? 0)*1000;
        if (dist < 98 && !unit.nearby && visitAt !== unit.heard) {
          if (!onboard && !status.station) sound?.emit('train',pose,.74,.87);
          unit.heard = visitAt;
        }
        if (dist < 54 && unit.nearby && open !== unit.prevDoors && stop) {
          const cue = open ? 'opened' : 'closed';
          if (unit[cue] !== visitAt) sound?.emit('door',pose,.54,open?.82:.74);
          unit[cue] = visitAt;
        }
        unit.nearby = dist < (unit.nearby ? 125 : 98);
        unit.prevDoors = open;
      }
    },
    dispose() {
      unmount?.();
      for (const unit of units) { unit.glint?.dispose(); unit.train?.dispose(); }
      for (const platform of platforms.values()) release(platform);
      platforms.clear();
      line?.dispose();
    },
  };
}
