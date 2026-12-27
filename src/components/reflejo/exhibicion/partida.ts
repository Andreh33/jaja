import type { Place } from '../city/types';
import type { Player, Pose } from '../network/types';

// Centre of the 16-point granite compass in city/town/garden.ts.
export const rose = {x: 0, z: -103 + 12.841, y: 2.45};
export const expo: Place = {
  id: 'latech-pulso', name: 'Pulso · Laboratorio Latech', zone: 'Plaza Mayor',
  x: rose.x, z: rose.z + 5.85, yaw: 0,
  hint: 'Pulsa al encajar los aros. Si un amigo mira el núcleo desde la plaza, sumáis un bonus.',
};

type Position = Pick<Pose,'x'|'y'|'z'>;
export const distance = (p: Position) => Math.hypot(p.x - rose.x, p.z - rose.z);
export function station(p: Position) {
  const d = distance(p);
  return p.y >= -.15 && p.y < .65 && d >= 3.2 && d <= 8;
}

// Existing, interpolated positions are enough to activate the other mirrors.
// No position packet, points, or spectator actions are written to the room.
export function mirrors(players: readonly Pick<Player,'online'|'pose'>[]) {
  let n = 0;
  for (const {online,pose:p} of players) {
    if (!online || !station(p)) continue;
    const facing = (p.x-rose.x)*Math.sin(p.yaw)+(p.z-rose.z)*Math.cos(p.yaw);
    const pitch = Math.atan2(rose.y-p.y-1.6,distance(p));
    if (facing > .91*distance(p) && Math.abs(p.pitch-pitch)<.42) n++;
  }
  return Math.min(4,n);
}

export const rounds = 8;
export const period = 1840;

// A signal crosses the fixed gold rim once a cycle. Every client sees the same
// changing offset, including a spectator who arrived midway through a round.
export function signal(ms: number) {
  const beat = Math.floor(ms/period);
  const phase = ms-beat*period;
  const mix = Math.imul(beat ^ (beat >>> 16), 0x9e3779b1) >>> 0;
  const target = 810 + (mix % 441);
  const error = phase - target;
  return {beat, error, radius: 1 - error/960, gauge: Math.max(0, 1-Math.abs(error)/target)};
}

export function match(at: number) {
  let first = signal(at).beat;
  // Joining on the last frames of a pulse must not cost an attempt.
  if (signal(at).error > -670) first++;
  let next = first, score = 0, chain = 0, hits = 0, message = '';
  let lastTap = -Infinity;
  function tick(ms: number) {
    const beat = signal(ms).beat;
    if (beat > next && next < first + rounds) {
      next = Math.min(beat,first + rounds);
      chain = 0;
      message = 'Se escapó el pulso';
    }
  }
  function tap(ms: number, partners: number) {
    tick(ms);
    const {beat,error} = signal(ms);
    if (beat !== next || next >= first + rounds || ms - lastTap < 290) return;
    next++;
    lastTap = ms;
    const offset = Math.abs(error);
    const precise = offset <= 75;
    const base = precise ? 100 : offset <= 160 ? 70 : offset <= 250 ? 40 : 0;
    if (!base) {
      chain = 0;
      message = error < 0 ? 'Antes de tiempo' : 'Demasiado tarde';
      return 0;
    }
    const bonus = Math.max(0, Math.min(4,partners))*10;
    const earned = base + Math.min(chain,4)*10 + bonus;
    hits++;
    score += earned;
    chain++;
    message = (precise ? '¡Perfecto!' : '¡En fase!') + ' +' + earned + (bonus ? ' · En equipo' : '');
    return earned;
  }
  function view(ms: number) {
    const beat = signal(ms).beat;
    const done = next === first + rounds;
    return {
      score,hits,done,message,waiting:beat < first,locked:beat < next,
      round: Math.max(1,Math.min(rounds,beat-first+1))
    };
  }
  return {tick,tap,view};
}
