import * as T from 'three';
import type { Part, Place } from '../city';
import { acabadoExterior } from './oficinas-modelos';
import { Room, ink, wood, paper, brushed, lamp } from './retail-room';

const setback = 2.25;
const stalls = [
  { centre: -1.24, title: 'PESCADERÍA', trim: 0x086575 },
  { centre: 1.24, title: 'CARNICERÍA', trim: 0x992d31 },
];
const poles = [-2.4, 0, 2.4];
const steel = 0xb9c7cd;

export function puestosSolidos(site: Place) {
  const parts: Part[] = [];
  function solid(x: number, z: number, w: number, d: number, h: number) {
    parts.push({ x: site.x + x, z: site.z - setback + z, w, d, h,
      y: (site.y ?? 0) + h / 2, color: '#b18871', surface: 'wood', fixed: true });
  }
  for (const { centre } of stalls) solid(centre, .25, 2.32, .84, 1.05);
  for (const x of poles) solid(x, .62, .08, .08, 2.36);
  solid(0, -.87, 4.86, .12, 2.36);
  return parts;
}

function catchOfDay(r: Room, x: number, i: number) {
  const tint = i % 2 ? 0x647e88 : 0x7d969c;
  r.rod([x, .99, .466], [x, 1.018, .326], .013, steel, brushed, .083);
  r.rod([x, 1.018, .326], [x, .983, .082], .083, tint, brushed, .019);
  r.quad([x-.078, .975, -.008], [x-.016, .99, .105], [x+.016, .99, .105], [x+.078, .975, -.008], tint);
  r.box(x, 1.061, .368, .025, .019, .025, ink);
  if (!r.mobile) r.rod([x, 1.102, .328], [x, 1.003, .099], .008, paper);
}

function butcherTray(r: Room, x: number, i: number) {
  for (const z of [.118, .389]) {
    r.box(x, .985, z, .201, .051, .217, 0xffdaba);
    r.box(x, 1.009, z, .163, .045, .18, i % 2 ? 0x95392e : 0xb95142);
    r.rod([x-.067, 1.032, z+.029], [x+.067, 1.033, z-.048], .008, 0xf6bdab);
  }
}

// Two adjacent counters use one opaque batch and one lettering atlas.
export function mercadillo(site: Place, mobile: boolean, plazaX: number, plazaZ: number) {
  const r = new Room({ x: 0, z: 0, w: 4.96, h: 2.85, yaw: 0, floors: 1,
    town: site.zone === 'Montijo' ? 0 : 1, seed: 1, kind: 0 }, 4.96, 2.1, mobile,
    { trim: ink, face: wood, wall: paper, tile: paper, words: [stalls[0].title, stalls[1].title] });
  for (const x of poles) for (const z of [-.87, .62])
    r.box(x, 1.18, z, .08, 2.36, .08, 0x463b32);
  for (const { centre: x, title, trim } of stalls) {
    const fish = x < 0;
    for (let i=0; i<10; i++) {
      const start = x - 1.24 + i * .248, end = start+.248;
      const tone = i%2 ? paper : trim;
      r.quad([start,2.38,.99], [end,2.38,.99], [end,2.76,-.07], [start,2.76,-.07], tone);
      r.quad([start,2.76,-.07], [end,2.76,-.07], [end,2.38,-1.06], [start,2.38,-1.06], tone);
      r.box(start+.124, 2.286, .98, .248, .192, .02, tone);
    }
    r.box(x, 2.236, .975, 1.97, .404, .094, trim);
    r.sign(x, 2.236, 1.028, 1.89, .354, title, trim);
    r.box(x, 2.238, .315, 1.49, .067, .12, 0xfff2d5, lamp);
    r.box(x, 1.16, -.87, 2.32, 2.32, .052, 0x684d38);
    for (let i=0; i<14; i++)
      r.box(x, .084+i*.164, -.823, 2.32, .15, .043, i%2 ? 0xad7e54 : 0xb58a63);
    r.box(x, .452, .25, 2.23, .904, .746, trim);
    r.box(x, .884, .25, 2.32, .071, .84, steel, brushed);
    r.box(x, .94, .25, 2.23, .042, .695, fish ? 0xc5dfe6 : paper);
    for (const sign of [-1, 1])
      r.box(x, .972, .25+sign*.366, 2.28, .116, .047, wood);
    for (let i=0; i<8; i++) {
      const u = x + (i-3.5)*.274;
      if (fish) catchOfDay(r,u,i);
      else butcherTray(r,u,i);
    }
    r.sign(x, .482, .63, 1.32, .259, fish ? 'PESCADO' : 'CARNE DE CAZA', trim);
  }
  const group = new T.Group();
  group.name = site.name;
  group.position.set(site.x - plazaX, site.y ?? 0, site.z - setback - plazaZ);
  const stand = new T.Mesh(r.finish(), acabadoExterior());
  stand.receiveShadow = stand.castShadow = true;
  group.add(stand);
  const print = r.printMesh();
  if (print) group.add(print);
  return group;
}
