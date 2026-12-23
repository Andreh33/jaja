import { edition } from '../vega/edition';
import { stationOriginals } from '../metro-tags';
import { extraCarSlot, trafficSize } from '../vehicles/traffic-physics';
import { MAX_PARTS } from './wire';

type LayoutPart = {
  x: number; y: number; z: number; w: number; h: number; d: number;
  rx?: number; ry?: number; rz?: number; solid?: boolean; fixed?: boolean;
  group?: string; shape?: string; carrier?: number; surface: string; rope?: boolean;
  automobile?: string; traffic?: number;
};

let current = '';
let shared = '';
let prior = '';
const stationSaves = new Set<string>();

/** Hash only the authored, ordered collider list. CSS, quality, paint, art and LOD are irrelevant.
 * Round to millimetres after removing sub-micrometre trig noise across JS engines. */
function layoutKeys(pieces: readonly { id: number; part: LayoutPart }[]) {
  let a = 0x811c9dc5;
  let b = 0x239b961b;
  function put(n: number) {
    a = Math.imul(a ^ n, 16777619);
    b = Math.imul((b ^ (b >>> 15)) + n, 0x85ebca6b);
  }
  function metric(n: number) {
    put(Math.round(Math.round(n * 1e6) / 1000));
  }
  function label(s: string) {
    put(s.length);
    for (let i = 0; i < s.length; i++) put(s.charCodeAt(i));
  }
  label(edition);
  put(pieces.length);
  for (const { id, part: p } of pieces) {
    put(id);
    metric(p.x); metric(p.y); metric(p.z);
    metric(p.w); metric(p.h); metric(p.d);
    metric(p.rx ?? 0); metric(p.ry ?? 0); metric(p.rz ?? 0);
    put(p.fixed ? 1 : 0); put(p.solid === false ? 0 : 1);
    put(p.carrier ?? -1);
    if (p.automobile) label(p.automobile);
    if (p.traffic !== undefined) { label('traffic'); put(p.traffic); }
    if (p.rope) label('rope');
    label(p.group ?? ''); label(p.shape ?? 'box'); label(p.surface);
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  const solo = hex(a) + hex(b);
  // Existing solo saves still refer to identical district parts and parked cars.
  // Multiplayer additionally requires a shared numbering scheme for town walls.
  label('vega-cells-v1');
  return { solo, room: hex(a) + hex(b) };
}

export function layoutKey(pieces: readonly { id: number; part: LayoutPart }[]) {
  return layoutKeys(pieces).solo;
}

// Before the seven-car range, the same traffic IDs cycled over five hulls.
// Recreate only that known change when checking an old solo checkpoint.
// Room peers must still agree on the live colliders.
function originalCars(pieces: readonly { id: number; part: LayoutPart }[]) {
  return pieces.map(entry => {
    const { id, part } = entry;
    const slot = part.traffic;
    if (slot === undefined || slot < 10 || part.automobile !== 'occasion') return entry;
    const size = trafficSize(slot);
    if (part.w !== size.w || part.h !== size.h || part.d !== size.d) return entry;
    const priorSize = trafficSize(5 + (slot - 5) % 5);
    return { id, part: { ...part, ...priorSize, y: part.y - size.y + priorSize.y } };
  });
}

export function registerLayout(pieces: readonly { id: number; part: LayoutPart }[], beforeMotorcycles?: readonly LayoutPart[]) {
  if (pieces.length > MAX_PARTS) {
    current = shared = 'oversize';
    return;
  }
  // Cars added at the end of the list have no effect on existing piece IDs.
  const previous=beforeMotorcycles?.map((part,id)=>({part,id}))??pieces;
  const appended=previous.findIndex(o=>o.part.traffic===21);
  prior=appended>0 && previous.slice(appended).every((o,i)=>o.part.traffic===21+i)?layoutKey(previous.slice(0,appended)):'';
  const keys = layoutKeys(pieces);
  stationSaves.clear();
  if(pieces.at(-1)?.part.traffic===extraCarSlot+3)stationSaves.add(layoutKey(pieces.slice(0,-1)));
  // The ten-model range appends three services after the motorbikes.
  // Keep the exact old solo layout, including all owned car and cargo IDs.
  const extra = pieces.findIndex(o => o.part.traffic === extraCarSlot);
  const seven = extra > 0 && pieces.slice(extra).every((o, i) => o.part.traffic === extraCarSlot + i)
    ? pieces.slice(0, extra) : pieces;
  if (seven !== pieces) stationSaves.add(layoutKey(seven));
  const sevenCars = pieces.some(o => o.part.traffic === 10);
  if (sevenCars) {
    stationSaves.add(layoutKey(originalCars(seven)));
    if (beforeMotorcycles) stationSaves.add(layoutKey(originalCars(previous)));
    if (prior) stationSaves.add(layoutKey(originalCars(previous.slice(0, appended))));
  }
  if(beforeMotorcycles)stationSaves.add(layoutKey(previous));
  // The station now has tunnel mouths, but its original piece IDs, saved
  // breakages and vehicle slots are unchanged. Only migrate that exact layout.
  if(previous.some(o=>stationOriginals.has(o.part))){
    const former=previous.map(o=>({id:o.id,part:stationOriginals.get(o.part)??o.part}));
    stationSaves.add(layoutKey(former));
    if(prior)stationSaves.add(layoutKey(former.slice(0,appended)));
    if (sevenCars) {
      const old = originalCars(former);
      stationSaves.add(layoutKey(old));
      if (prior) stationSaves.add(layoutKey(old.slice(0, appended)));
    }
  }
  current = keys.solo;
  shared = keys.room;
}

export function activeLayout() {
  return current;
}

export function roomLayout() {
  return shared;
}

export function compatibleSave(layout:string){
 return layout===current || (!!prior && layout===prior) || stationSaves.has(layout);
}
