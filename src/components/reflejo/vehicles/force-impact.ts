import { Box3, Ray, Vector3 } from 'three';
import { HOUSE_LIMIT } from '../network/wire';
import type { Ground, Piece } from '../ground';

// The sparse high bitmap travels with the save and room snapshot. Reserve
// four layers, keeping every existing building and fleet ID unchanged.
export const firstMotor = HOUSE_LIMIT - 8192;
export const stride = 2048;
export const commuterBase = 64;
export type Target = {
  id: number;
  bus: boolean;
  speed?: number;
  /** Local commuter only. World-space velocity increments (m/s, rad/s). */
  onImpact?: (vx:number, vz:number, yawRate:number) => void;
  x: number;
  y: number;
  z: number;
  yaw: number;
  w: number;
  h: number;
  d: number;
};
export const terminal = (bus: boolean) => (bus ? 3 : 2);
export function wear(damage: ReadonlySet<number>, index: number, bus: boolean) {
  const last = terminal(bus);
  for (let stage = last; stage >= 1; stage--)
    if (damage.has(firstMotor + index + (stage - 1) * stride)) return stage;
  return 0;
}
function wrecked(t: Target, damage: ReadonlySet<number>) {
  return wear(damage, t.id, t.bus) >= terminal(t.bus);
}
const origin = new Vector3(),
  direction = new Vector3(),
  contact = new Vector3(),
  trace = new Ray(),
  bounds = new Box3();
function frame(t: Target, p: Vector3) {
  const s = Math.sin(t.yaw),
    c = Math.cos(t.yaw),
    x = p.x - t.x,
    z = p.z - t.z;
  origin.set(x * c - z * s, p.y - t.y, x * s + z * c);
  bounds.min.set(-t.w * 0.5, 0, -t.d * 0.5);
  bounds.max.set(t.w * 0.5, t.h, t.d * 0.5);
}
export function rayDistance(t: Target, from: Vector3, dir: Vector3) {
  frame(t, from);
  const s = Math.sin(t.yaw),
    c = Math.cos(t.yaw);
  direction.set(dir.x * c - dir.z * s, dir.y, dir.x * s + dir.z * c);
  return trace.set(origin, direction).intersectBox(bounds, contact) ? contact.distanceTo(origin) : Infinity;
}
export type Flow = { ambient: () => Iterable<Target>; motorDamage: () => Set<number> };
type Change = (t: Target, dead: boolean) => void;
export function powerTraffic(ground: Ground, flow: Flow, effects: Change) {
  // Existing damage records index cars and buses by their original order.
  const vehicles = ground.pieces.filter((o) => o.part.automobile)
    .sort((a,b) => Number(a.part.automobile==='motorcycle')-Number(b.part.automobile==='motorcycle'));
  const byCar = new Map<number, Piece[]>();
  const poses: Target[] = [];
  const previous = new Map<number, number>();
  const ruined = new Map<number, Target>();
  for (const piece of ground.pieces) {
    const id = piece.part.automobile ? piece.id : piece.part.carrier;
    if (id === undefined) continue;
    if (!byCar.has(id)) byCar.set(id, []);
    byCar.get(id)!.push(piece);
  }
  for (let id = 0; id < vehicles.length; id++) {
    const p = vehicles[id].part,
      traffic = p.traffic !== undefined,
      bike = p.automobile === 'motorcycle',
      bus = traffic && p.traffic! < 5;
    poses.push({
      id,
      bus,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      w: traffic || bike ? p.w : 1.88,
      d: traffic || bike ? p.d : p.automobile === 'kuga' ? 4.67 : 4.29,
      h: traffic ? p.h + (bus ? 0.269 : 0.17) : bike ? p.h : 1.63,
    });
  }
  function* targets() {
    for (const t of poses) {
      const o = vehicles[t.id],
        e = o.matrix.elements;
      t.x = e[12];
      t.z = e[14];
      t.y = o.part.traffic !== undefined ? e[13] - t.h * 0.5 - (t.bus ? 0.1345 : 0.085) : e[13] - (o.part.automobile === 'motorcycle' ? t.h * .5 : .68);
      t.yaw = Math.atan2(e[8], e[10]);
      yield t;
    }
    yield* flow.ambient();
  }
  function nearest(from: Vector3, dir: Vector3, reach: number) {
    const damage = flow.motorDamage();
    let pick: Target | undefined;
    for (const t of targets()) {
      if (wrecked(t, damage) || (t.id < commuterBase && vehicles[t.id].dead)) continue;
      const d = rayDistance(t, from, dir);
      if (d <= reach + 0.003) {
        reach = d;
        pick = t;
      }
    }
    return pick ? { t: pick, reach } : undefined;
  }
  function paint(t: Target, n: number, quiet: boolean) {
    if (t.id < commuterBase) vehicles[t.id].handDamage = n / terminal(t.bus);
    if (!quiet && n > (previous.get(t.id) ?? 0)) effects(t, n === terminal(t.bus));
    if (n) previous.set(t.id, n);
    else previous.delete(t.id);
    if (n === terminal(t.bus)) ruined.set(t.id, { ...t });
    else ruined.delete(t.id);
  }
  function update(t: Target, n: number, ids: number[], panels: number[]) {
    const damage = flow.motorDamage();
    const old = wear(damage, t.id, t.bus);
    for (let i = 0; i < terminal(t.bus); i++) {
      const key = firstMotor + t.id + i * stride;
      if (i < n && !damage.has(key)) {
        damage.add(key);
        ids.push(key);
      }
      if (n === 0 && damage.delete(key)) ids.push(key);
    }
    if (t.id < commuterBase && (n === terminal(t.bus) || (!n && old === terminal(t.bus)))) {
      for (const p of byCar.get(vehicles[t.id].id)!) if (p.dead !== !!n) panels.push(p.id);
    }
    paint(t, n, !n);
  }
  function strike(point: Vector3, r: number, power: number, hit?: Target) {
    const ids: number[] = [],
      panels: number[] = [];
    const damage = flow.motorDamage();
    for (const t of targets()) {
      const old = wear(damage, t.id, t.bus),
        last = terminal(t.bus);
      if (old === last || (t.id < commuterBase && vehicles[t.id].dead)) continue;
      frame(t, point);
      const distance = bounds.distanceToPoint(origin);
      if (distance > r && hit?.id !== t.id) continue;
      const direct = hit?.id === t.id || distance < 0.09;
      const force = power * (direct ? 1 : Math.max(0.15, 1 - distance / r));
      const amount = force >= 0.68 ? 3 : force >= 0.42 ? 2 : 1;
      update(t, Math.min(last, old + amount), ids, panels);
    }
    return { ids, panels };
  }
  function mend(from: Vector3, dir: Vector3, reach: number) {
    const ids: number[] = [],
      panels: number[] = [];
    let chosen: Target | undefined;
    for (const t of [...targets(), ...ruined.values()]) {
      if (!wear(flow.motorDamage(), t.id, t.bus)) continue;
      const d = rayDistance(t, from, dir);
      if (d < reach + 0.01) {
        reach = d;
        chosen = t;
      }
    }
    if (chosen) update(chosen, 0, ids, panels);
    return { ids, panels };
  }
  function sync(quiet: boolean) {
    const damage = flow.motorDamage();
    if (quiet) {
      previous.clear();
      ruined.clear();
    }
    for (const t of targets()) {
      const n = wear(damage, t.id, t.bus);
      if (n || previous.has(t.id) || quiet) paint(t, n, quiet);
    }
    for (const [id, t] of ruined) if (!wear(damage, id, t.bus)) paint(t, 0, true);
  }
  // An area repair may touch a wheel or bumper indirectly. It must restore
  // the complete shell and retire its damage bits in the same room edit.
  function rebuild(parts: number[]) {
    const ids: number[] = [],
      panels: number[] = [];
    const touched = new Set<number>();
    for (const id of parts) {
      const p = ground.pieces[id]?.part;
      if (p?.automobile) touched.add(id);
      else if (p?.carrier !== undefined) touched.add(p.carrier);
    }
    if (touched.size)
      for (const t of poses) {
        if (touched.has(vehicles[t.id].id) && wrecked(t, flow.motorDamage())) update(t, 0, ids, panels);
      }
    return { ids, panels };
  }
  return { nearest, strike, mend, rebuild, sync };
}
