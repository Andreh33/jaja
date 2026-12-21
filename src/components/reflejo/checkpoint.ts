import { activeLayout } from './network/layout';
import { MAX_PARTS, MAX_VEHICLES } from './network/wire';
import { validCar, compactCar } from './network/fleet';
import { compactPose, validPose } from './network/movement';
import type { Avatar, Pose, VehiclePose } from './network/types';
import { figurines, glazes } from './figures/catalog';
import { powers } from './powers/catalog';

export type Parking = {
  recent?: number[];
  active: number | null;
  special: boolean;
  outside: boolean;
  cars: VehiclePose[];
};
type State = {
  pose: Pose;
  avatar: Avatar;
  night: boolean;
  rain: boolean;
  bridge: number;
  broken: number[];
  perk: string;
  timer: number;
  home?: Pose;
  fleet: Parking;
};
export type Bookmark = State & { version: 1; layout: string; date: number };
export const slot = 'latech:reflejo:partida:1';
const validId = (n: number) => Number.isInteger(n) && n >= 0 && n < MAX_PARTS;
function valid(b: Bookmark) {
  const f = b?.fleet;
  return (
    b?.version === 1 &&
    typeof b.layout === 'string' &&
    b.layout.length <= 32 &&
    Number.isSafeInteger(b.date) &&
    b.date > 0 &&
    b.date < 8.64e15 &&
    validPose(b.pose) &&
    (!b.home || validPose(b.home)) &&
    Number.isInteger(b.avatar?.kind) &&
    !!figurines[b.avatar.kind] &&
    Number.isInteger(b.avatar?.color) &&
    !!glazes[b.avatar.color] &&
    typeof b.night === 'boolean' &&
    typeof b.rain === 'boolean' &&
    (b.bridge === 0 || b.bridge === 1) &&
    (b.perk === '' || (typeof b.perk === 'string' && Object.hasOwn(powers, b.perk))) &&
    Number.isFinite(b.timer) &&
    b.timer >= 0 &&
    b.timer <= 3600 &&
    Array.isArray(b.broken) &&
    b.broken.length <= MAX_PARTS &&
    b.broken.every(validId) &&
    !!f &&
    typeof f.special === 'boolean' &&
    typeof f.outside === 'boolean' &&
    Array.isArray(f.cars) &&
    f.cars.length <= MAX_VEHICLES &&
    f.cars.every(validCar) &&
    new Set(f.cars.map((c) => c.id)).size === f.cars.length &&
    (f.recent === undefined ||
      (Array.isArray(f.recent) &&
        f.recent.length <= 5 &&
        f.recent.every((id) => f.cars.some((v) => v.id === id)))) &&
    (f.active === null || f.cars.some((c) => c.id === f.active))
  );
}
export function readBookmark(): Bookmark | undefined {
  try {
    const raw = localStorage.getItem(slot);
    if (!raw || raw.length > 500000) return;
    const b: Bookmark = JSON.parse(raw);
    if (valid(b)) return b;
  } catch {}
}
export function checkpoint(data: State) {
  try {
    const b: Bookmark = {
      ...data,
      date: Date.now(),
      layout: activeLayout(),
      version: 1,
      pose: compactPose(data.pose),
      fleet: {
        ...data.fleet,
        cars: data.fleet.cars.map((v) => ({ ...compactCar(v), speed: 0, lights: v.lights & 1 })),
      },
    };
    if (!valid(b)) return false;
    localStorage.setItem(slot, JSON.stringify(b));
    return b.date;
  } catch {
    return false;
  }
}
