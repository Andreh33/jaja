import { activeLayout } from './network/layout';
import { FIRST_HOUSE, HOUSE_LIMIT, MAX_PARTS, MAX_VEHICLES, validDamageId } from './network/wire';
import { eachHouse, houseWords, validHouses } from './network/house-words';
import { validCar, compactCar } from './network/fleet';
import { compactPose, validPose } from './network/movement';
import type { Avatar, Pose, VehiclePose } from './network/types';
import { figurines, glazes } from './figures/catalog';
import { powers } from './powers/catalog';
import { models } from './vehicles/custom/catalog';

export type Parking = {
  panels?: [id:number,code:number][];
  recent?: number[];
  impounded?: number[];
  tanks?: [number,number][];
  stolen?: number[];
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
// An interrupted session must never overwrite a manually chosen save.
const interrupted = 'latech:reflejo:continuar:1';
const limit = 500000;
// Even if every possible 32-cell word is nonempty, 18 characters per pair
// plus the original district save is enough for the compact representation.
const compactLimit = limit + 18 * ((HOUSE_LIMIT - FIRST_HOUSE) / 32);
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
    b.broken.length <= MAX_PARTS + HOUSE_LIMIT - FIRST_HOUSE &&
    b.broken.every(validDamageId) &&
    !!f &&
    typeof f.special === 'boolean' &&
    typeof f.outside === 'boolean' &&
    Array.isArray(f.cars) &&
    f.cars.length <= MAX_VEHICLES &&
    f.cars.every(validCar) &&
    new Set(f.cars.map((c) => c.id)).size === f.cars.length &&
    (f.recent === undefined ||
      (Array.isArray(f.recent) &&
        f.recent.length <= models.length &&
        f.recent.every((id) => f.cars.some((v) => v.id === id)))) &&
    (f.panels === undefined || (Array.isArray(f.panels) && f.panels.length <= f.cars.length &&
      f.panels.every(pair => Array.isArray(pair) && pair.length === 2 && f.cars.some(v => v.id === pair[0]) &&
        Number.isSafeInteger(pair[1]) && pair[1] > 0 && pair[1] <= 0xffffff) &&
      new Set(f.panels.map(([id]) => id)).size === f.panels.length)) &&
    (f.tanks === undefined || (Array.isArray(f.tanks) && f.tanks.length <= f.cars.length &&
      f.tanks.every(pair => Array.isArray(pair) && pair.length === 2 && f.cars.some(v => v.id === pair[0]) &&
        Number.isFinite(pair[1]) && pair[1] >= 0 && pair[1] <= 50))) &&
    (f.stolen === undefined || (Array.isArray(f.stolen) && f.stolen.length <= f.cars.length &&
      f.stolen.every(id => f.cars.some(v => v.id === id)))) &&
    (f.impounded === undefined ||
      (Array.isArray(f.impounded) &&
        f.impounded.length <= f.cars.length &&
        new Set(f.impounded).size === f.impounded.length &&
        f.impounded.every((id) => id !== f.active && !f.recent?.includes(id) && f.cars.some((v) => v.id === id)))) &&
    (f.active === null || f.cars.some((c) => c.id === f.active))
  );
}
export function readBookmark(recovery = false): Bookmark | undefined {
  try {
    const raw = recovery ? sessionStorage.getItem(interrupted) : localStorage.getItem(slot);
    if (!raw || raw.length > compactLimit) return;
    const b: Bookmark & { houses?: number[] } = JSON.parse(raw);
    if (!valid(b) || b.broken.length > MAX_PARTS || !b.broken.every(id => id < MAX_PARTS)) return;
    if (b.houses === undefined) return raw.length <= limit ? b : undefined;
    if (!validHouses(b.houses) || raw.length > limit + b.houses.length * 9) return;
    eachHouse(b.houses, (id) => b.broken.push(id));
    delete b.houses;
    return b;
  } catch {}
}
export function checkpoint(data: State, recovery = false) {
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
    const masks: Record<number, number> = {};
    const broken: number[] = [];
    for (const id of b.broken) {
      if (id < FIRST_HOUSE) broken.push(id);
      else masks[id >>> 5] = (masks[id >>> 5] | (1 << (id & 31))) >>> 0;
    }
    if (broken.length > MAX_PARTS) return false;
    const houses = houseWords(masks);
    const raw = JSON.stringify({ ...b, broken, houses: houses.length ? houses : undefined });
    if (raw.length > limit + houses.length * 9) return false;
    if (recovery) sessionStorage.setItem(interrupted, raw);
    else localStorage.setItem(slot, raw);
    return b.date;
  } catch {
    return false;
  }
}
