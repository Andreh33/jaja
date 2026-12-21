import * as T from 'three';
import type { Place, Part } from '../city';
import { Room, fittingsMaterial, ink, paper, wood, brushed, grain, glass, lamp, oak } from './retail-room';
import type { Front } from './facades';

// Locations cross-checked with business listings, the cadastral lots and
// October 2026 street views. The dining rooms are interpretations.
export const cafes = [
  {
    id: 13483,
    face: 2,
    name: 'El Corral del Rey · El Portu',
    address: 'Carretera de Circunvalación, 19',
    x: 6035.61,
    z: 2793.35,
    yaw: -3.05214,
    w: 10,
    d: 10,
    colour: 0x663428,
  },
  {
    id: 13786,
    face: 1,
    name: 'Bar La Argentina',
    address: 'Entorno de Calle Mayor',
    x: 6125.17,
    z: 3029.87,
    yaw: -0.34806,
    w: 4.39,
    d: 8.25,
    colour: 0x335361,
  },
];
export const cafePlaces: Place[] = cafes.map(({ id, name, address, x, z, yaw }) => ({
  id: 'vega-local-bar-' + id,
  zone: 'Barbaño',
  name,
  hint: address + ' · Acceso aproximado',
  x: x + Math.sin(yaw) * 3.2,
  z: z + Math.cos(yaw) * 3.2,
  yaw,
}));
export function taberna(f: Front, mobile: boolean) {
  const site = cafes.find((p) => p.id === f.shellId && p.face === f.edgeId);
  if (!site) return;
  const { name, w, d, colour } = site,
    half = w * 0.5,
    bar = w - 1.24;
  const r = new Room(f, w, d, mobile, {
    trim: colour,
    face: wood,
    wall: paper,
    tile: wood,
    warm: true,
    words: ['Barbaño', 'Café'],
  });
  const shell = 0xe0ceb0,
    brass = 0xc5985b;
  const parts: Part[] = [];
  function solid(x: number, z: number, width: number, depth: number, height: number) {
    parts.push({
      x: f.x + x * Math.cos(f.yaw) + z * Math.sin(f.yaw),
      z: f.z - x * Math.sin(f.yaw) + z * Math.cos(f.yaw),
      y: height * 0.5,
      w: width,
      d: depth,
      h: height,
      ry: f.yaw,
      color: '#654530',
      surface: 'wood',
      group: 'vega-casa',
      fixed: true,
    });
  }
  r.box(0, 0.01, -d * 0.5, w, 0.02, d, 0x966f4d, oak);
  r.box(0, 2.85, -d * 0.5, w, 0.05, d, shell);
  r.box(0, 1.42, -d, w, 2.84, 0.08, colour);
  solid(0, -d, w, 0.08, 2.85);
  for (const side of [-1, 1]) {
    const x = half * side;
    r.box(x, 1.42, -d * 0.5, 0.06, 2.84, d, shell);
    solid(x, -d * 0.5, 0.06, d, 2.84);
    r.box(x - side * 0.039, 0.48, -d * 0.5, 0.05, 0.95, d, colour);
    r.box(x - side * 0.06, 0.98, -d * 0.5, 0.094, 0.087, d, wood, grain);
    for (let i = 0; i < 3; i++) {
      const tz = -1.52 - 1.97 * i;
      const tx = side * (half - 0.74);
      r.box(tx, 0.759, tz, 0.94, 0.069, 0.86, wood, grain);
      r.rod([tx, 0.018, tz], [tx, 0.73, tz], 0.052, ink, brushed, 0.04, 10);
      r.rod([tx, 0.018, tz], [tx, 0.059, tz], 0.272, ink, brushed, 0.25, 16);
      solid(tx, tz, 0.94, 0.86, 0.8);
      for (const a of [-1, 1]) {
        const seat = tz + a * 0.641;
        r.box(tx, 0.448, seat, 0.41, 0.068, 0.418, colour);
        r.box(tx, 0.697, seat + a * 0.176, 0.41, 0.432, 0.045, wood, grain);
        for (const sx of [-0.173, 0.173])
          for (const sz of [-0.166, 0.166]) r.box(tx + sx, 0.217, seat + sz, 0.036, 0.424, 0.036, ink);
        r.rod([tx, 0.796, tz + a * 0.217], [tx, 0.823, tz + a * 0.217], 0.11, paper, 0, 0.123, 14);
      }
      r.rod([tx - 0.176, 0.792, tz], [tx - 0.176, 0.978, tz], 0.046, 0x57623d, glass, 0.037, 10);
      r.rod([tx - 0.176, 0.978, tz], [tx - 0.176, 1.095, tz], 0.019, 0x57623d, glass);
      r.rod([tx, 2.2, tz], [tx, 2.867, tz], 0.009, ink);
      r.rod([tx, 2.086, tz], [tx, 2.33, tz], 0.229, brass, brushed, 0.054, 16);
      r.rod([tx, 2.059, tz], [tx, 2.082, tz], 0.18, 0xffd999, lamp, 0.18, 12);
      r.box(0, 2.765, tz, w, 0.128, 0.16, 0x67452f, grain);
    }
  }
  r.box(0, 0.55, -d + 1.41, bar, 1.07, 0.6, colour);
  r.box(0, 1.113, -d + 1.41, bar + 0.09, 0.08, 0.72, wood, grain);
  solid(0, -d + 1.41, bar, 0.74, 1.15);
  r.box(0, 0.28, -d + 1.744, bar, 0.04, 0.05, brass, brushed);
  r.sign(0, 2.235, -d + 0.105, Math.min(bar, 4.2), 0.49, name, colour, 0xffdf9a);
  r.box(0, 1.44, -d + 0.214, bar, 0.055, 0.34, wood, grain);
  for (let i = 0; i < Math.floor(bar / 0.178); i++) {
    const x = -bar * 0.5 + 0.106 + 0.178 * i,
      col = [0x963c1e, 0x536444, 0x944f2e, 0x263628][i % 4];
    r.rod([x, 1.47, -d + 0.212], [x, 1.67, -d + 0.212], 0.053, col, glass, 0.046, 9);
    r.rod([x, 1.67, -d + 0.212], [x, 1.78, -d + 0.212], 0.022, col, glass);
    r.rod([x, 1.509, -d + 0.212], [x, 1.59, -d + 0.212], 0.054, paper, 0, 0.053, 9);
  }
  const group = new T.Group();
  group.position.set(f.x, 0.108, f.z);
  group.rotation.y = f.yaw;
  group.name = name;
  group.add(new T.Mesh(r.finish(), fittingsMaterial(r)));
  const art = r.printMesh();
  if (art) group.add(art);
  return { group, parts };
}
