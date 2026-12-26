import { Vector3 } from 'three';
import { bodyAt, dist, type Ground } from './ground';
import type { Player, Pose } from './network/types';

// Look for a free position inside the host's field of view. A narrow
// pavement, a stairwell or a broken floor can make the first spot unsafe.
export function rendezvous(ground: Ground, friend: Pose, seat: number, others: Player[]) {
  const trial = bodyAt();
  const eye = new Vector3(friend.x, friend.y + 1.48, friend.z),
    aim = new Vector3();
  const side = seat % 2 ? 1 : -1;
  const first = side * (seat <= 2 ? 0.31 : 0.63);
  for (const d of [3.65, 4.9, 2.42, 1.52, 6.7]) {
    for (const a of [first, -first, 0, side * 0.88, -side * 0.88, side * 1.6, -side * 1.6, Math.PI]) {
      const x = friend.x - Math.sin(friend.yaw + a) * d,
        z = friend.z - Math.cos(friend.yaw + a) * d;
      ground.recover(trial, { x, y: friend.y, z });
      if (
        Math.hypot(trial.x - x, trial.z - z) > 1.05 ||
        trial.swimming ||
        Math.abs(trial.y - friend.y) > 1.31
      )
        continue;
      if (others.some((other) => other.online && dist(other.pose, trial) < 1.02)) continue;
      aim.set(trial.x, trial.y + 1.35, trial.z).sub(eye);
      const length = aim.length();
      if (
        length < 1.12 ||
        ground.ray(eye, aim.normalize(), length - 0.24, 'camera').length < length - 0.241
      )
        continue;
      return {
        x: trial.x,
        y: trial.y,
        z: trial.z,
        yaw: Math.atan2(trial.x - friend.x, trial.z - friend.z),
      };
    }
  }
}
export type Signal = {
  id: string;
  seat: number;
  x: number;
  y: number;
  side: number;
  distance: number;
  colour: number;
};
const marker = new Vector3();
/** Collision-free edge badges. Keep the nearest player's colour and range. */
export function groupMarkers(signals:readonly Signal[], bonus=false){
  const result:(Signal & {more:number})[]=[];
  for (const mark of [...signals].sort((a,b)=>a.distance-b.distance||a.seat-b.seat)) {
    if (bonus && mark.y<=39 && Math.abs(mark.x-50)<=20) continue;
    const near=mark.side && result.find(s=>s.side===mark.side);
    if (near) {near.more++;continue}
    result.push({...mark,more:0});
  }
  return result;
}
export function markers(players: Player[], camera: import('three').PerspectiveCamera) {
  const signs: Signal[] = [];
  for (const p of players) {
    if (!p.online) continue;
    const { x, y, z } = p.pose;
    marker.set(x, y + 2.06, z).applyMatrix4(camera.matrixWorldInverse);
    const ahead = marker.z < -0.16;
    const right = marker.x >= 0 ? 1 : -1;
    marker.applyMatrix4(camera.projectionMatrix);
    const side = !ahead || Math.abs(marker.x) > 0.905 ? right : 0;
    signs.push({
      id: p.id,
      seat: p.seat,
      x: side ? 50 + side * 45.4 : 50 + marker.x * 50,
      y: side ? 45 : Math.min(73, Math.max(19, 50 - marker.y * 50)),
      side,
      colour: p.avatar.color,
      distance: Math.round(
        Math.hypot(x - camera.position.x, y + 1.58 - camera.position.y, z - camera.position.z),
      ),
    });
  }
  return signs;
}

/** Generate the same formation on every client before their next network tick.
 * Resolve the lower numbered seats first, including absent players. Otherwise
 * two friends choosing the same spot simultaneously can share a camera. */
export function mapArrival(ground: Ground, place: import('./city').Place, seat: number) {
  // Street coordinates carry a plan position. Anchor the first participant
  // on the same live pavement as the following four, without moving any
  // authored upper level or underground arrival down to street height.
  if (place.x > 350 && (place.y ?? 0) >= 0) {
    const floor = ground.floor(place.x, place.z, place.y ?? 0);
    if (floor > (place.y ?? 0)) place = { ...place, y: floor };
  }
  if (seat <= 0) return place;
  const c = Math.cos(place.yaw),
    s = Math.sin(place.yaw);
  const used = [place];
  const point = bodyAt();
  const origin = new Vector3(place.x, (place.y ?? 0) + 1.4, place.z);
  const line = new Vector3();
  for (let n = 1; n <= Math.min(4, seat); n++) {
    const sign = n % 2 ? 1 : -1;
    const lane = Math.ceil(n / 2);
    const options = [
      [1.14 * lane, place.id.startsWith('vega-plaza-') ? 1.98 * lane : 0.21 * lane],
      [1.14 * lane, 0],
      [1.14, 1.14],
      [0, 1.14],
      [2.28, 1.14],
      [1.14, -1.14],
      [0, -1.14],
      [0, 2.28],
    ];
    for (let i = 0; i < 24; i++)
      options.push([
        Math.cos(i * 2.4) * Math.sqrt(i + 1) * 0.71,
        Math.sin(i * 2.4) * Math.sqrt(i + 1) * 0.71,
      ]);
    for (const [across, forward] of options) {
      const x = place.x + sign * c * across - s * forward,
        z = place.z - sign * s * across - c * forward;
      ground.recover(point, { x, z, y: place.y });
      if (
        Math.hypot(point.x - x, point.z - z) > 0.12 ||
        point.swimming ||
        Math.abs(point.y - (place.y ?? 0)) > 0.41
      )
        continue;
      if (used.some((p) => dist(p, point) < 0.93)) continue;
      line.set(point.x, point.y + 1.4, point.z).sub(origin);
      const length = line.length();
      if (ground.ray(origin, line.normalize(), length, 'camera').length < length - 0.05) continue;
      const arrival = { ...place, x: point.x, y: point.y, z: point.z };
      if (n === seat) return arrival;
      used.push(arrival);
      break;
    }
  }
  return place;
}

/** The lens can also cross a remote avatar during a sprint or a reconnect. */
export function insidePeer(
  camera: { x: number; y: number; z: number },
  feet: { x: number; y: number; z: number },
) {
  const h = camera.y - feet.y;
  return h > -0.08 && h < 2.1 && (camera.x - feet.x) ** 2 + (camera.z - feet.z) ** 2 < 0.39 ** 2;
}
