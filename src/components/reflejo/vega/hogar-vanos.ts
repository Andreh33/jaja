import type { Front } from './facades';

const { min, max, floor, round } = Math;

export function randomFor(seed: number) {
  let state = Math.imul(seed ^ 0x98751357, 0x732f9f93);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0;
    let value = Math.imul(state ^ (state >>> 16), 0x21f0aaad);
    value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
    return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
  };
}

// Both sides of the same wall must agree on the centre of every opening.
// Keep the two random streams at precisely the old facade offsets.
export function windowGrid(f: Pick<Front, 'seed' | 'w' | 'h' | 'floors' | 'town' | 'kind'>) {
  const { w, h, kind, town } = f;
  const rng = randomFor(f.seed), habit = randomFor(f.seed + 49823);
  const rooms = max(1, min(7, round(f.floors || 1), floor(h / 2.39)));
  const formal = kind === 2 || (kind !== 1 && rooms <= 2 && w > 6.56 && rng() < (town ? .297 : .224));
  const modern = kind === 1 || (!formal && (rooms > 2 || rng() < (town ? .231 : .286)));
  const rhythm = habit(), border = min(.181, w * .069);
  const inner = w - 2 * border;
  const bay = modern ? 2.922 + rhythm * .639 : formal ? 3.26 : 2.56 + rhythm * .554;
  let count = min(rooms > 4 ? 9 : rooms > 2 ? 11 : 9, max(1, round(inner / bay)));
  if (formal && count > 1 && count % 2 === 0) count += inner / (count + 1) > 2.04 ? 1 : -1;
  return { rng, habit, rooms, formal, modern, rhythm, border, inner, bay, count };
}

export function groundBays(inner: number, jamb: number, centre: number, span: number, shed: boolean,
  add: (x: number, pitch: number, bay: number) => void) {
  const margin = jamb + .331;
  for (const sign of [-1, 1]) {
    const available = inner * .5 - margin - sign * centre;
    if (available < 1.064) continue;
    const n = max(1, min(shed ? 2 : 5, round(available / span)));
    const pitch = available / n;
    for (let i = 0; i < n; i++) add(centre + sign * (margin + pitch * (i + .5)), pitch, sign * (i + 1));
  }
}
