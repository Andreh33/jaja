import type { Front } from './facades';
import { inside, edge, segments, type Valley, type Shell } from './data';
import type { Part } from '../city';
import { bazarOpening, parkingId, portalSala } from './bazar-entrada';
import { porchCut, sanAntonio } from './paso-san-antonio';

// Door offset from the retail fascia (not always the whole cadastral edge),
// inside width and depth. The warehouse at the corner has two shop signs.
export const stationShells = new Set([13331, 13332, 13333]);
export const forecourtShells = new Set([4055, 4056, 4057, 4058]);
export const landmarks = new Set([...stationShells, ...forecourtShells, 13927, 13928, 13993, 13911]);
const rooms: Record<number, [number, number, number]> = {
  15695: [0, 10, 9],
  16697: [0, 6.12, 7.7],
  16985: [-4.65, 3.8, 5.3],
  4455: [0, 9, 9.3],
  4446: [-2.65, 3.86, 7],
  5054: [0, 10, 6.6],
  8616: [0, 5.55, 5.75],
  9826: [1.34, 4, 6.7],
  9088: [0, 8.5, 4.92],
  10700: [0, 6.1, 7.9],
  11681: [-1, 4.71, 6.5],
};
export function roomFor(f: Front) {
  if (!f.project || f.shellId === undefined || (f.shellId === 10700 && f.edgeId !== 9)) return;
  return rooms[f.shellId];
}
export type Shop = {
  id: number;
  project: string;
  x: number;
  z: number;
  yaw: number;
  s: number;
  c: number;
  depth: number;
  width: number;
  face: number;
};
type Cut = [number, number, number];
const sites = new WeakMap<Valley, Shop[]>();
const cuts = new WeakMap<Shell, Map<number, Cut>>();
type Entry = { face: number; x: number; z: number; yaw: number; half: number };
const entries = new WeakMap<Shell, Entry | null>();
// The neighbouring cadastral wall blocks the central threshold in these
// three lots. Only shift the cut and street trim, leaving the seeded room
// layout, stair position and persistent structural addresses unchanged.
export function thresholdOffset(id?: number) {
  // Ronda del Valle. The black arched entrance sits to the right of the
  // barred window, well clear of the large green garage gate on its left.
  if (id === 6481) return 3.22;
  return id === 17237 || id === 7033 ? -1 : id === 11426 ? 0.61 : 0;
}
export function entry(row: Shell): Entry | undefined {
  if (entries.has(row)) return entries.get(row) ?? undefined;
  let door: Entry | undefined,
    longest = 2.14;
  if (!landmarks.has(row[4]) && row[1] < 4 && row[0] >= 250 && !rooms[row[4]])
    for (const [i, p] of row[8]) {
      if ((p >= 0 && row[1] === 2) || p < -1 || (row[4] === 13483 && i !== 2)) continue;
      const f = edge(row, i, (i + 1) % row[5][0]);
      if (f.w <= longest || cuts.get(row)?.has(i)) continue;
      const c = Math.cos(f.yaw),
        s = Math.sin(f.yaw),
        half = row[1] === 3 ? 0.85 : 0.71;
      if (
        ![0.5, 1.71].every((d) =>
          [-half, half].every((u) => inside(row, f.x + u * c - d * s, f.z - u * s - d * c)),
        )
      )
        continue;
      door = { face: i, x: f.x, z: f.z, yaw: f.yaw, half };
      longest = f.w;
    }
  entries.set(row, door ?? null);
  return door;
}
export function containsShop(p: Shop, x: number, z: number) {
  const depth = -(x - p.x) * p.s - (z - p.z) * p.c;
  return (
    depth >= -0.16 && depth < p.depth + 0.01 && Math.abs((x - p.x) * p.c - (z - p.z) * p.s) < p.width * 0.5
  );
}
export function portals(data: Valley) {
  const known = sites.get(data);
  if (known) return known;
  const shops: Shop[] = [];
  const volumes = Object.values(data.tiles).flatMap((t) => t[0]);
  for (const row of volumes) {
    const room = rooms[row[4]];
    if (!room) continue;
    for (const [i, index] of row[8]) {
      const b = data.places[index]?.[6];
      if (!b || (row[4] === 10700 && i !== 9)) continue;
      const f = edge(row, i, (i + 1) % row[5][0]),
        s = Math.sin(f.yaw),
        c = Math.cos(f.yaw);
      const [u, width, depth] = room;
      const x = f.x + c * (b.offset + u),
        z = f.z - s * (b.offset + u);
      shops.push({ id: row[4], face: i, project: b.project, x, z, s, c, yaw: f.yaw, width, depth });
    }
  }
  // Clip party walls, too. Some shops span two contiguous cadastral volumes.
  for (const row of volumes) {
    const xy = row[6];
    for (const shop of shops) {
      if (
        row[4] !== shop.id &&
        (Math.abs(xy[0] * 0.01 - shop.x) > 120 || Math.abs(xy[1] * 0.01 - shop.z) > 120)
      )
        continue;
      segments(row, (i, j) => {
        const f = edge(row, i, j),
          dx = f.x - shop.x,
          dz = f.z - shop.z;
        const main = row[4] === shop.id && i === shop.face;
        let a = -f.w * 0.5,
          b = f.w * 0.5;
        const clip = (origin: number, dir: number, lo: number, hi: number) => {
          if (Math.abs(dir) < 0.000001) return origin >= lo && origin <= hi;
          const l = (lo - origin) / dir,
            r = (hi - origin) / dir;
          a = Math.max(a, Math.min(l, r));
          b = Math.min(b, Math.max(l, r));
          return b > a + 0.002;
        };
        const t = f.yaw - shop.yaw;
        if (
          !clip(
            dx * shop.c - dz * shop.s,
            Math.cos(t),
            main ? -1 : -shop.width * 0.5,
            main ? 1 : shop.width * 0.5,
          )
        )
          return;
        if (!clip(-dx * shop.s - dz * shop.c, Math.sin(t), main ? -0.2 : 0.09, shop.depth)) return;
        let set = cuts.get(row);
        if (!set) cuts.set(row, (set = new Map()));
        set.set(i, [a, b, main ? 2.36 : 3.1]);
      });
    }
  }
  for (const row of volumes) {
    const door = entry(row);
    if (!door) continue;
    let set = cuts.get(row);
    if (!set) cuts.set(row, (set = new Map()));
    const shift = thresholdOffset(row[4]);
    set.set(door.face, [shift - door.half, shift + door.half, 2.29]);
  }
  sites.set(data, shops);
  return shops;
}
export const opening = (row: Shell, i: number) =>
  (sanAntonio(row) ? porchCut(i) : bazarOpening(row[4],i)) ?? cuts.get(row)?.get(i);
export function walls(
  row: Shell,
  i: number,
  j: number,
  emit: (x: number, z: number, u: number, v: number, base: number, top: number) => void,
) {
  const xy = row[6],
    x = xy[i * 2] * 0.01,
    z = xy[i * 2 + 1] * 0.01,
    u = xy[j * 2] * 0.01,
    v = xy[j * 2 + 1] * 0.01,
    h = row[0] * 0.01;
  const cut = opening(row, i);
  if (!cut) {
    emit(x, z, u, v, 0, h);
    return;
  }
  const [lo, hi, lintel] = cut,
    len = Math.hypot(u - x, v - z);
  const a = 0.5 - hi / len,
    b = 0.5 - lo / len;
  const ax = x + (u - x) * a,
    az = z + (v - z) * a,
    bx = x + (u - x) * b,
    bz = z + (v - z) * b;
  if (a * len > 0.014) emit(x, z, ax, az, 0, h);
  if (h > lintel) emit(ax, az, bx, bz, lintel, h);
  if(row[4]===parkingId && i===10){
    const [left,right,height]=portalSala;
    const r=.5-right/len,l=.5-left/len;
    const rx=x+(u-x)*r,rz=z+(v-z)*r,lx=x+(u-x)*l,lz=z+(v-z)*l;
    emit(bx,bz,rx,rz,0,h);
    emit(rx,rz,lx,lz,height,h);
    emit(lx,lz,u,v,0,h);
  }else if ((1 - b) * len > 0.014) emit(bx, bz, u, v, 0, h);
}
export function shopFixtures(shop: Shop) {
  const { x, z, s, c, width: w, depth: d, yaw: ry } = shop;
  function item(u: number, v: number, w: number, d: number, h: number): Part {
    return {
      x: x + u * c - v * s,
      y: h * 0.5,
      z: z - u * s - v * c,
      w,
      d,
      h,
      ry,
      surface: 'wood',
      color: '#54453c',
      fixed: true,
      group: 'vega-casa',
    };
  }
  return [
    item(0, d, w, 0.08, 2.95),
    item(0, d - 0.41, Math.min(2.61, w - 0.96), 0.59, 1.04),
    ...[-1, 1].map((side) => item((w * 0.5 - 0.25) * side, d * 0.5, 0.53, d - 0.15, 2.7)),
  ];
}

import type { Bay } from './fracture';
// A damaged volume is rebuilt from its remaining bays. Keep the same clear
// opening in this representation, including half-bays on either jamb.
export function exposed(row: Shell, bay: Bay): Bay[] {
  const cut = opening(row, bay.face);
  if (!cut) return [bay];
  const [a, b, t] = cut,
    lo = bay.along - bay.w * 0.5,
    hi = bay.along + bay.w * 0.5,
    y = bay.y - bay.h * 0.5,
    top = y + bay.h;
  if (y >= t || hi <= a || lo >= b) return [bay];
  const parts: Bay[] = [];
  function part(l: number, r: number, base: number) {
    if (r - l <= 0.01 || base >= top - 0.01) return;
    const along = (l + r) * 0.5,
      delta = along - bay.along;
    parts.push({
      ...bay,
      along,
      w: r - l,
      h: top - base,
      y: (base + top) * 0.5,
      x: bay.x + Math.cos(bay.ry) * delta,
      z: bay.z - Math.sin(bay.ry) * delta,
    });
  }
  part(lo, a, y);
  part(b, hi, y);
  part(Math.max(lo, a), Math.min(hi, b), t);
  return parts;
}
