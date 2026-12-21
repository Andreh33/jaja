import { onMap } from './wire';
import type { SquadEvent, SquadState } from '../war/protocol';
import type { SquadInput } from './wire';

export const EVENT_LIMIT = 12;
const int = (n: number, min = 0, max = 2147483647) => Number.isInteger(n) && n >= min && n <= max;
const point = (x: number, y: number, z: number) => Number.isInteger(x) && int(y,-18000,18000) && Number.isInteger(z) && onMap(x/100,z/100);
const record = (value: unknown, length: number) => !!value && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === length;

export function validState(value: unknown): value is SquadState {
  const s = value as SquadState;
  if (!record(value, s?.lob === undefined ? 9 : 10)) return false;
  if (s.lob !== undefined) {
    if (!Array.isArray(s.lob) || s.lob.length !== 10) return false;
    const [id, thrower, x, y, z, u, v, w, flight, left] = s.lob;
    if (!int(id, 1) || !int(thrower, 1) || !point(x, y, z) || !point(u, v, w) ||
        !int(flight, 550, 1850) || !int(left, -1000, 4000) || Math.hypot(u-x,v-y,w-z)>3550) return false;
  }
  if (!int(s.match,1) || !int(s.tick,1) || !int(s.round) || !int(s.pending,0,500) ||
      !int(s.wait,0,10000) || !int(s.kills) || !int(s.health,0,400) ||
      !Array.isArray(s.ack) || s.ack.length !== 5 || !s.ack.every(n => int(n)) ||
      !Array.isArray(s.units) || s.units.length > 32) return false;
  const ids = new Set<number>();
  for (const unit of s.units) {
    if (!Array.isArray(unit) || (unit.length !== 12 && (unit.length !== 13 || !int(unit[12]!,0,100)))) return false;
    const [id,x,y,z,yaw,pitch,speed,life,kind,shot,fall,hurt] = unit;
    if (!int(id) || ids.has(id) || !point(x,y,z) || !int(yaw,-315,315) || !int(pitch,-315,315) ||
      !int(speed,0,2000) || !int(life,0,400) || !int(kind,0,2) ||
      !int(shot,0,100) || !int(fall,0,100) || !int(hurt,0,100)) return false;
    ids.add(id);
  }
  return true;
}

export function validEvent(value: unknown): value is SquadEvent {
  if (!record(value, 7)) return false;
  const e = value as SquadEvent;
  return int(e.match,1) && int(e.seq,1) && int(e.gun,0,6) && point(e.x,e.y,e.z) &&
    Array.isArray(e.hits) && e.hits.length <= 26 &&
    e.hits.every(pair => Array.isArray(pair) && pair.length === 2 && int(pair[0]) && int(pair[1],0,5000));
}

export function validSquad(value: unknown): value is SquadInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const { previous, state, events } = value as SquadInput;
  if (!int(previous) || !Object.keys(value).every(k => k === 'previous' || k === 'state' || k === 'events') ||
      (state === undefined && !events) || (state != null && !validState(state))) return false;
  const match = state?.match ?? previous;
  return events === undefined || (Array.isArray(events) && events.length > 0 && events.length <= EVENT_LIMIT &&
    events.every((e, i) => validEvent(e) && e.match === match && (!i || e.seq > events[i-1].seq)));
}
