import { entry, thresholdOffset } from './access';
import { edge, inside, segments } from './data';
import type { Failure, Plan } from './fracture';
import type { Batch } from './geometry';
import type { Fixture } from './hogar';
import { sheer, upholstery } from './hogar-acabados';
import { clearHeight, floorY } from './hogar-pisos';
import { overlap, touches, world, type Storeys } from './hogar-planta';
import { groundBays, windowGrid } from './hogar-vanos';
import { carriageAt } from './portones';

const { abs, sin, cos, min } = Math;
const drapes = [0x6a8984, 0x937560, 0xac9775, 0x586579, 0xa26448];

// A closed sheer on the room side needs neither a transparent pass nor
// a duplicate view of the street. Its support is the same bay as outside.
export function curtains(
  b: Batch, plan: Plan, rooms: Storeys, level: number, items: Fixture[], state: Failure, mobile: boolean,
) {
  const { row } = plan;
  const door = entry(row);
  if (!door || !row[8].some(([i, place]) => i === door.face && place === -1)) return;
  const { face } = door;
  const f = edge(row, face, (face + 1) % row[5][0]);
  const seed = row[4] * 127 + face;
  const grid = windowGrid({ ...f, seed, floors: row[3], town: row[2], kind: row[1] });
  if (level >= grid.rooms) return;
  const frame = { ...f, c: cos(f.yaw), s: sin(f.yaw) };
  const floor = floorY + level * rooms.rise;
  const sill = level ? floor + min(.885, rooms.rise * .284) : .842;
  const top = min(floor + clearHeight(rooms, level) - .18, level ? floor + rooms.rise * .769 : 2.393);
  if (top < sill + .56) return;
  const offset = state.gone.size || state.roof ? .244 : 0;
  const wall = (i: number) => ({ x: row[6][i * 2] * .01, z: row[6][i * 2 + 1] * .01 });
  function pane(x: number, pitch: number) {
    const w = min(pitch - .514, level ? pitch * .468 : 1.193);
    if (w < .52) return;
    const area = { ...frame, ...world(frame, x, -offset - .101), w: w + .245, d: .181 };
    if (!inside(row, area.x, area.z) || rooms.dividers.some(d => overlap(area, d, .044))) return;
    if (items.some(r => r.style !== 'stool' && r.style !== 'table' && overlap(area, r, .354))) return;
    let fit = true;
    segments(row, (i, j) => {
      if (fit && i !== face && touches(area, wall(i), wall(j), .012)) fit = false;
    });
    if (!fit) return;
    if (state.gone.size && plan.cells.some(c => c.face === face && state.gone.has(c.key)
      && abs(c.along - x) <= (c.w + area.w) * .5
      && c.y + c.h * .5 > sill - .15 && c.y - c.h * .5 < top + .1)) return;
    const pair = (u: number, a: number, h: number, depth: number, colour: number, map: number, ao: number) => {
      const p = world(frame, x + u, -offset - depth);
      b.point(p.x, a, p.z, colour, u, a - sill, map, .84 * ao);
      b.point(p.x, h, p.z, colour, u, h - sill, map, ao);
    };
    const link = () => {
      const k = b.pts.length / 3 - 4;
      b.ids.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    };
    const half = w * .5;
    for (const sign of [-1, 1]) pair(sign * half, sill, top, .031, 0xf2eee3, sheer, .96);
    link();
    const line = (y: number, h: number, r: number, depth: number, col: number) => {
      for (const sign of [-1, 1]) pair(sign * r, y, y + h, depth, col, 4, .94);
      link();
    };
    line(top, .047, half + .118, .096, 0x604531);
    line(sill - .054, .056, half + .086, .083, 0xbfa881);
    const a = world(frame, x - half - .086, -offset - .048);
    const e = world(frame, x + half + .086, -offset - .048);
    b.strip(a.x, a.z, e.x, e.z, sill, .087, 0xdac6a0, 4);
    // Alternate peaks and valleys at the two hems. Fewer folds on handheld.
    const colour = drapes[(seed + level) % drapes.length], folds = mobile ? 4 : 8;
    for (const sign of [-1, 1]) {
      const breadth = min(.303, w * .19);
      for (let i = 0; i <= folds; i++) {
        const u = sign * (half + .082 - i / folds * breadth);
        const crest = i % 2;
        pair(u, sill - .128 + crest * .012, top + .019, .113 + .053 * crest, colour, upholstery, crest ? 1 : .53);
        if (i) link();
      }
    }
  }
  if (level === 0) groundBays(grid.inner, door.half, thresholdOffset(row[4]), grid.bay, false, (x, pitch, bay) => {
    if (!carriageAt(row[4], face, bay, pitch)) pane(x, pitch);
  });
  else {
    const pitch = grid.inner / grid.count;
    for (let j = 0; j < grid.count; j++) pane((j + .5 - grid.count / 2) * pitch, pitch);
  }
}
