import type { Part } from '../city';
import type { Plan, Failure } from './fracture';
import type { Batch } from './geometry';
import { deckPanel } from './forjados';
import { homeFloor, lining, opal } from './hogar-acabados';
import { world, overlap, type Rect, type Storeys, type Divider, type Stair } from './hogar-planta';

const { cos, sin, min, max, atan2, PI } = Math;
const plaster = [0xdbceb6, 0xc0c6b7, 0xc9bca6, 0xe3dbc6, 0xc7d1cf];
const walnut = 0x875b3f,
  oak = 0xab8155;
export const floorY = 0.085;
const slabH = 0.173;
// The last floor ends at the soffit, all others at the next slab underside.
export const soffitDepth = 0.137;
export function clearHeight(rooms: Storeys, level: number) {
  return rooms.rise - (level + 1 < rooms.levels ? slabH : soffitDepth);
}
export const bathroomOpening = (h: number) => min(2.12, h - 0.055);
// The shop authors the ground-floor aisles. Stairs and upper floors still
// use the same supports, including during a partial collapse.
export const openShopFloor = (plan: Plan, level: number) => plan.row[4] === 7146 && level === 0;
export function anchor(plan: Plan, rooms: Storeys, level: number, column: number) {
  const band = min(plan.levels - 1, max(0, Math.floor((level * rooms.rise - 0.04) / plan.base[0].h)));
  return plan.base[column].key + plan.n * band;
}

export function falling(plan: Plan, rooms: Storeys, state: Failure, level: number, column: number) {
  // Roof loss alone (a direct roof hit) does not erase the load-bearing
  // floors. A structural collapse already marks every failed bay as gone.
  for (let k = level; k >= 0; k--) if (state.gone.has(anchor(plan, rooms, k, column))) return true;
  return false;
}

export function aboveGap(plan: Plan, rooms: Storeys, state: Failure, level: number, f: Rect) {
  return (
    level > 0 &&
    rooms.panels.some((tile) => overlap(tile, f, -0.04) && falling(plan, rooms, state, level, tile.column))
  );
}

function box(
  r: Rect,
  u: number,
  v: number,
  w: number,
  d: number,
  base: number,
  h: number,
  surface: Part['surface'],
): Part {
  return {
    ...world(r, u, v),
    w,
    d,
    y: base + h * 0.5,
    h,
    ry: atan2(r.s, r.c),
    fixed: true,
    group: 'vega-casa',
    surface,
    color: surface === 'wood' ? '#835637' : '#c6b292',
  };
}

function draw(b: Batch, p: Part, top: number, map: number, side = top, jamb = 0) {
  const { x, z, w, d, y, h } = p;
  const c = cos(p.ry!),
    s = sin(p.ry!);
  const a = c * w * 0.5,
    v = s * w * 0.5,
    j = s * d * 0.5,
    k = c * d * 0.5;
  const hi = y + h * 0.5,
    lo = y - h * 0.5;
  b.strip(x - a, z + v, x + a, z - v, hi, d, top, map);
  b.strip(x - a, z + v, x + a, z - v, lo, d, side, 0);
  if (jamb) {
    // Both sides use distances measured from their own door trim.
    b.wall(x - a + j, z + v + k, x + a + j, z - v + k, lo, hi, side, lining, .65, .99, jamb < 0 ? -w : 0, 0, 1);
    b.wall(x + a - j, z - v - k, x - a - j, z + v - k, lo, hi, side, lining, .65, .99, jamb < 0 ? 0 : -w, 0, 1);
  } else {
    b.wall(x - a + j, z + v + k, x + a + j, z - v + k, lo, hi, side, map);
    b.wall(x + a - j, z - v - k, x - a - j, z + v - k, lo, hi, side, map);
  }
  b.wall(x - a - j, z + v - k, x - a + j, z + v + k, lo, hi, side, map);
  b.wall(x + a + j, z - v + k, x + a - j, z - v - k, lo, hi, side, map);
}
function door(
  r: Divider,
  base: number,
  h: number,
  part: (p: Part) => void,
  b?: Batch,
  detail = false,
  index = 0,
  home = false,
) {
  const gap = 1.2,
    top = min(2.24, h - 0.085),
    tint = plaster[index % plaster.length];
  for (const sign of [-1, 1]) {
    const span = r.w * 0.5 - sign * r.gap - gap * 0.5;
    const side = box(r, r.gap + sign * (span + gap) * 0.5, 0, span, r.d, base, h, 'stone');
    part(side);
    if (!b) continue;
    const lamp = home && h > 2.08 && span > .727 && (sign === (index % 2 ? 1 : -1) || span > 3.5);
    draw(b, side, tint, 0, tint, lamp ? sign : 0);
    if (lamp) {
      const u = r.gap + sign * (gap * .5 + .433);
      draw(b, box(r, u, 0, .142, r.d + .054, base + 1.666, .3, 'wood'), 0x59402e, 4);
      draw(b, box(r, u, 0, .118, r.d + .119, base + 1.704, .224, 'glass'), 0xffe6bc, opal);
    }
    draw(b, box(r, r.gap + sign * (gap * 0.5 + 0.021), 0, 0.085, r.d + 0.071, base, top, 'wood'), walnut, 4);
    if (!detail) continue;
    draw(
      b,
      box(r, r.gap + sign * (gap * 0.5 + span * 0.5), 0, span, r.d + 0.033, base, 0.124, 'wood'),
      walnut,
      4,
    );
    draw(b, box(r, r.gap + sign * (gap * 0.5 - 0.007), 0, 0.019, r.d + 0.082, base, top, 'wood'), oak, 4);
    const switchPos = r.gap + sign * (gap * 0.5 + 0.19);
    if (span > 0.27)
      draw(b, box(r, switchPos, 0, 0.074, r.d + 0.024, base + 1.12, 0.112, 'wood'), 0xeee7d9, 0);
  }
  const beam = box(r, r.gap, 0, gap, r.d, base + top, h - top, 'stone');
  part(beam);
  if (!b) return;
  draw(b, beam, tint, 0);
  draw(b, box(r, r.gap, 0, gap + 0.128, r.d + 0.071, base + top - 0.025, 0.091, 'wood'), walnut, 4);
}
function steps(r: Stair, base: number, rise: number, part: (p: Part) => void, b?: Batch, detail = false) {
  const step = r.run / r.count,
    height = rise / (r.straight ? r.count : 2 * r.count);
  const start = -r.d * 0.5;
  // A step approached directly from the street can begin below the
  // threshold. Keep even that approach below Ground's 34.5 cm step.
  const relief = base < 0.1 ? max(0, base + height - 0.331) : 0;
  if (!r.straight) {
    const landing = box(
      r,
      0,
      start + r.run + r.pad * 0.5,
      r.w,
      r.pad,
      base + rise * 0.5 - slabH,
      slabH,
      'stone',
    );
    part(landing);
    if (b) draw(b, landing, oak, 4, 0xb6ab99);
  }
  for (let leg = 0; leg < (r.straight ? 1 : 2); leg++) {
    const sign = leg ? -1 : 1,
      span = r.straight ? r.w : r.w * 0.5;
    const offset = r.straight ? 0 : -sign * span * 0.5;
    for (let i = 0; i < r.count; i++) {
      const u = leg ? r.count - 1 - i : i;
      const v = start + (u + 0.5) * step,
        y = base + (leg * r.count + i) * height - (leg === 0 && i === 1 ? relief : 0);
      const tread = height + (leg === 0 ? (i === 0 ? -relief : i === 1 ? relief : 0) : 0);
      const block = box(r, offset, v, span, step, y, tread, 'wood');
      if (!leg) block.ry! += PI;
      block.tread = tread;
      part(block);
      if (!b) continue;
      draw(b, block, oak, 4, walnut);
      if (detail)
        draw(
          b,
          box(
            r,
            offset,
            v - sign * (step * 0.5 - 0.018),
            span - 0.012,
            0.036,
            y + tread - 0.021,
            0.026,
            'wood',
          ),
          0xcfab74,
          4,
        );
      if (!r.straight && leg === 0 && i % 2 === 0) {
        const pole = world(r, 0, v);
        b.column(pole.x, pole.z, y + tread, 0.878 + height - tread, 0.027, 0.027, 0x423e38, 5, 6);
      }
    }
  }
  if (!b || r.straight) return;
  const top = base + height + 0.878;
  const a = world(r, 0, start + step * 0.5),
    end = world(r, 0, start + r.run - step * 0.5);
  const finish = base + rise * 0.5 + 0.878;
  for (const direction of [-1, 1]) {
    const k = b.pts.length / 3,
      dx = r.c * 0.031 * direction,
      dz = -r.s * 0.031 * direction;
    for (const [p, h] of [
      [a, top],
      [end, finish],
    ] as const) {
      b.point(p.x + dx, h, p.z + dz, walnut, 0, 0, 4);
      b.point(p.x + dx, h + 0.057, p.z + dz, oak, 1, 1, 4);
    }
    b.ids.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    if (direction > 0) b.ids.push(k - 3, k - 1, k + 1, k + 1, k - 1, k + 3);
  }
}

// Only the arrival side of each flight is open on the upper floor.
function balustrade(r: Stair, y: number, last: boolean, part: (p: Part) => void, b?: Batch, detail = false) {
  function rail(u: number, v: number, w: number, d: number) {
    part(box(r, u, v, w, d, y, 0.96, 'steel'));
    if (!b) return;
    draw(b, box(r, u, v, w + 0.013, d + 0.013, y + 0.911, 0.057, 'wood'), walnut, 4);
    const count = Math.ceil(max(w, d) / (detail ? 0.34 : 0.59));
    for (let i = 0; i <= count; i++) {
      const t = i / count - 0.5;
      const p = world(r, u + (w > 0.2 ? t * w : 0), v + (d > 0.2 ? t * d : 0));
      b.column(p.x, p.z, y, 0.923, 0.022, 0.022, 0x423e38, 5, 6);
    }
  }
  for (const side of [-1, 1]) rail(side * (r.w * 0.5 - 0.008), 0, 0.05, r.d);
  rail(0, (r.straight ? -1 : 1) * (r.d * 0.5 - 0.007), r.w, 0.05);
  if (!r.straight && last) rail(-r.w * 0.25, -r.d * 0.5, r.w * 0.5, 0.05);
}

export function roomsAt(
  plan: Plan,
  rooms: Storeys,
  state: Failure,
  level: number,
  receive?: (p: Part, id: number) => void,
  b?: Batch,
  detail = false,
  after?: Failure,
) {
  const { rise, panels, dividers, stair, levels } = rooms;
  const y = floorY + level * rise;
  const finish = level && b ? homeFloor(plan.row, level) : undefined;
  const emit = (column: number) => (p: Part) => receive?.(p, anchor(plan, rooms, level, column));
  const survives = (column: number) =>
    !falling(plan, rooms, state, level, column) && (!after || falling(plan, rooms, after, level, column));
  if (level > 0)
    for (const panel of panels) {
      if (!survives(panel.column)) continue;
      const slab = box(panel, 0, 0, panel.w, panel.d, y - slabH, slabH, 'stone');
      receive?.(slab, anchor(plan, rooms, level, panel.column));
      if (b) deckPanel(b, panel, y, slabH, level % 2 ? 0xb59171 : 0xbba47b, finish);
    }
  const active = (f: Divider | Stair, status: Failure) =>
    !falling(plan, rooms, status, level, f.column) && !aboveGap(plan, rooms, status, level, f);
  for (const d of openShopFloor(plan, level) ? [] : dividers) {
    if (!active(d, state) || (after && active(d, after))) continue;
    door(
      d,
      y,
      clearHeight(rooms, level),
      emit(d.column),
      b,
      detail,
      plan.row[4] + level + d.column,
      plan.row[1] === 0,
    );
  }
  if (!stair) return;
  if (level > 0 && active(stair, state) && (!after || !active(stair, after)))
    balustrade(stair, y, level + 1 === levels, emit(stair.column), b, detail);
  if (level + 1 === levels) return;
  const holds = (status: Failure) =>
    active(stair, status) && !falling(plan, rooms, status, level + 1, stair.column);
  if (holds(state) && (!after || !holds(after))) steps(stair, y, rise, emit(stair.column), b, detail);
}

// Cast chipped concrete and splintered parquet inside each lost floor
// footprint. The lot and panel IDs seed the final piles for later reloads.
export function floorRubble(plan: Plan, rooms: Storeys, state: Failure, b: Batch, mobile: boolean) {
  if (!state.gone.size) return;
  const stone = [0xafa08b, 0x89796a, 0xac9678, 0x8c8580, 0x998e84];
  for (let i = 0; i < rooms.panels.length; i++) {
    const slab = rooms.panels[i];
    let lost = 0;
    for (let j = 1; j < rooms.levels; j++) if (falling(plan, rooms, state, j, slab.column)) lost++;
    if (!lost || slab.w < 0.23 || slab.d < 0.19) continue;
    let seed = (Math.imul(plan.row[4] + 1, 23917) + Math.imul(i + 1, 5279)) >>> 0;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const n = min(mobile ? 4 : 7, Math.ceil(slab.w * slab.d * 0.63) + min(3, lost));
    for (let j = 0; j < n; j++) {
      const x = (random() - 0.5) * slab.w * 0.68,
        z = (random() - 0.5) * slab.d * 0.68;
      const w = min(0.35, slab.w * 0.16) * (0.4 + random() * 0.6),
        d = min(0.41, slab.d * 0.16) * (0.41 + random() * 0.59);
      const h = min(0.147, 0.044 + lost * 0.018 + random() * 0.054);
      const col = stone[Math.floor(random() * stone.length)];
      const k = b.pts.length / 3,
        center = world(slab, x + w * 0.29, z + d * 0.19);
      b.point(center.x, floorY + h, center.z, col, 0.23, 0.17, 14, 0.91);
      const angle = random() * PI;
      for (let q = 0; q < 5; q++) {
        const t = angle + q * PI * 0.4,
          r = 0.61 + random() * 0.39;
        const p = world(slab, x + w * cos(t) * r, z + d * sin(t) * r);
        b.point(p.x, floorY, p.z, col, 0.5 + 0.48 * cos(t), 0.5 + 0.48 * sin(t), 14, 0.47);
        b.point(
          p.x,
          floorY + h * (0.37 + random() * 0.36),
          p.z,
          col,
          0.5 + 0.48 * cos(t),
          0.5 + 0.48 * sin(t),
          14,
          0.85,
        );
        const u = k + 1 + q * 2,
          v = k + 1 + ((q + 1) % 5) * 2;
        b.ids.push(k, v + 1, u + 1, u, u + 1, v + 1, u, v + 1, v);
      }
      if (j % 3 === 0 && !mobile) {
        const size = min(w, d) * 0.91;
        const yaw = atan2(slab.s, slab.c) + (random() - 0.5) * PI;
        const splinter = box(slab, x, z, size * 1.7, size * 0.32, floorY + h * 0.47, 0.032, 'wood');
        splinter.ry = yaw;
        draw(b, splinter, j % 2 ? walnut : oak, 4);
      }
    }
  }
}
