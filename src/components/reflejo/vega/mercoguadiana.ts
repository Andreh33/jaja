import type * as T from 'three';
import type { Valley } from './data';
import type { Part } from '../city';
import { Yard } from './puebla';
import { brick, lens, stone, zinc, type Spray } from './avenidas-acabados';
import { bake, board, fixture, folded, glazing, groupAt, surveyed } from './mercoguadiana-kit';

const axis = { x: 3076.525, z: 416.87, yaw: -1.9014699043302563 };
const iron = 0x393e42, zincGrey = 0x9ca3a4, slate = 0x51565a;
const cream = 0xd8d2c7, trim = 0xb7b0a5, sheet = 0xdce0de;
const sides = [-1, 1] as const;
const runs = [
  [-26.535, -11.482, -17, 11.2],
  [-10.4, 11.2, 15.14, 11.2],
  [17.26, 11.2, 52.15, 11.2],
  [52.15, 11.2, 52.15, -3.4],
] as const;
const piers = [-17, -10.4, 15.14, 17.26];

export function mercoguadianaSolids(): Part[] {
  const fixtures = runs.map(([x, z, u, v]) =>
    fixture(axis, (x + u) / 2, (z + v) / 2, Math.hypot(u - x, v - z), .186, 2.31, Math.atan2(z - v, u - x)));
  for (const x of piers) fixtures.push(fixture(axis, x, 11.2, .592, .592, 3.08));
  fixtures.push(fixture(axis, -13.7, 11.2, 6.05, .119, 2.28));
  return fixtures;
}

function portal(f: Yard, w: number, h: number, tone: number, depth: number, coat = 0) {
  // All three original doors have a 1.42 m opening centred on their
  // cadastral face. The passage remains clear through each new return.
  for (const s of sides) {
    f.box(s * (w * .25 + .355), 1.145, depth / 2, w * .5 - .71, 2.29, depth, tone, coat);
    f.box(s * .778, 1.15, depth + .045, .122, 2.3, .106, slate, zinc);
    f.box(s * .646, 1.077, -.225, .033, 2.15, .55, iron, zinc);
    f.box(s * .646, 1.074, -.238, .039, 1.628, .437, 0x46525b, glazing);
    for (const y of [.302, 1.97]) f.box(s * .644, y, -.213, .042, .061, .546, zincGrey, zinc);
  }
  f.box(0, (h + 2.29) / 2, depth / 2, w, h - 2.29, depth, tone, coat);
  f.box(0, 2.34, depth + .053, 1.69, .112, .153, slate, zinc);
  f.box(0, .057, depth, 1.46, .094, .616, 0xbdb9ad, stone);
  f.panel(0, 2.495, depth + .013, .467, .053, 0xfff0d7, lens);
}

function mill(f: Yard, w: number, h: number, mobile: boolean) {
  const top = h + .93;
  portal(f, w, top, cream, .16);
  f.box(0, h + .465, -7.18, w - .51, .93, 14.37, 0xbab5ac);
  for (const s of sides) {
    f.box(s * (w / 2 - .33), top / 2, .226, .64, top, .263, trim);
    f.box(s * (w / 2 - .68), top / 2, .199, .048, top, .101, 0x978e84);
    f.box(s * (w * .25 + .5), .414, .182, w * .5 - 1, .822, .085, 0x787874);
  }
  f.box(0, top, .215, w + .185, .241, .512, 0x9c978e);
  f.box(0, top + .143, .208, w + .304, .062, .594, 0x64615a, zinc);
  // Narrow continuous window ribbons with alternating translucent panes,
  // shadowed jambs and galvanised mullions. The entrance occupies bay four.
  for (const [k, x] of [-9.89, -6.03, -2.18, 5.57, 9.63].entries()) {
    const base = 1.066, pitch = (top - 3.18) / 11;
    f.panel(x, base + pitch * 5.5, .173, 1.263, pitch * 11 + .148, slate);
    for (const s of sides) f.box(x + s * .592, base + pitch * 5.5, .215, .087, pitch * 11 + .133, .116, zincGrey, zinc);
    for (let j = 0; j < 11; j++) {
      const col = [0x637886, 0x87949d, 0xadb4b5, 0x86929a, 0x95a3ab, 0x566776][(j + k * 5) % 6];
      const y = base + j * pitch;
      f.panel(x, y + pitch * .5, .184, 1.091, pitch - .046, j < 2 ? 0x465055 : col, glazing);
      f.panel(x, y, .21, 1.158, .058, 0xc3c6c2);
      if (!mobile) f.box(x, y + .021, .24, 1.238, .032, .127, zincGrey, zinc);
    }
    f.box(x, base - .055, .271, 1.293, .103, .34, trim);
    f.box(x, base + pitch * 11, .219, 1.276, .074, .2, 0xc9cbc6);
  }
  // Recessed ceremonial portal with the little stone niche above it.
  for (const s of sides) {
    f.box(s * 1.718, 2.404, .296, .485, 4.81, .369, 0xb0a79b);
    f.box(s * 1.465, 2.188, .344, .058, 4.38, .213, 0x81796e);
    f.box(s * 1.01, 1.546, .264, .33, 3.079, .188, 0x887f73);
  }
  f.box(0, 4.742, .348, 3.938, .431, .472, 0xaca394);
  f.box(0, 4.944, .48, 4.092, .128, .857, 0x797267);
  f.box(0, 3.051, .279, 2.317, .286, .221, 0x9c968b);
  f.panel(0, 2.63, .202, 1.644, .464, 0x424945, glazing);
  f.box(0, 6.96, .24, 1.16, 1.834, .139, 0xb4a690);
  f.panel(0, 6.96, .316, .794, 1.521, 0x756954);
  f.rod([0, 6.255, .37], [0, 7.333, .374], .216, 0xcbbca3, 0, .096, 7);
  f.rod([0, 7.328, .376], [0, 7.528, .376], .113, 0xead8b8, 0, .089, 7);
  for (const y of [6.037, 7.844]) f.box(0, y, .426, 1.374, .143, .537, 0x998e7a);
  f.box(-3.76, top + .58, -4.13, 10.384, 1.201, 4.21, 0xcecfca, folded);
  f.box(-3.76, top + 1.181, -4.13, 10.474, .084, 4.305, zincGrey);
  f.rod([1.51, top, -2.07], [1.51, top + 4.013, -2.07], .044, slate, zinc, .018);
  for (const x of [6.09, 9.99]) {
    f.rod([x, top, -3.6], [x, top + .728, -3.6], .382, zincGrey, zinc, .382, 8);
    f.rod([x, top + .73, -3.6], [x, top + .96, -3.6], .669, 0x888c89, 0, .162, 8);
  }
}

function gallery(group: T.Group, f: Yard, w: number, h: number) {
  portal(f, w, h, sheet, .109);
  for (const s of sides)
    f.box(s * (w * .25 + .355), .247, .114, w * .5 - .71, .415, .02, slate);
  f.panel(0, 5.726, .127, w, 2.482, 0x3e4444, glazing);
  for (let i = 0; i <= 69; i++) {
    const x = w * (i / 69 - .5);
    f.quad([x - .046, 4.475, .142], [x + .046, 4.475, .299], [x + .046, 6.982, .299], [x - .046, 6.982, .142], 0xc6c7bf);
  }
  for (const y of [4.459, 6.977, h]) f.box(0, y, .181, w + .018, .137, .4, 0xe7e5df);
  for (const x of [-7.944, -3.99, 0, 3.99, 7.944]) f.box(x, 5.701, .29, .146, 2.474, .14, sheet);
  f.box(0, 8.545, .174, w, 3.029, .243, 0xe7e8e4);
  board(group, 0, 8.537, .31, 10.37, 1.92, ctx => {
    ctx.fillStyle = '#357732';
    ctx.beginPath();
    for (const [x, y] of [[11, 222], [57, 33], [201, 33], [156, 222]]) ctx.lineTo(x, y);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 27;
    ctx.beginPath(); ctx.moveTo(160, 71); ctx.lineTo(99, 76); ctx.lineTo(77, 116);
    ctx.lineTo(132, 130); ctx.lineTo(112, 172); ctx.lineTo(54, 180); ctx.stroke();
    ctx.fillStyle = '#202b30'; ctx.font = 'italic bold 163px Arial';
    ctx.fillText('Mercoguadiana', 204, 177, 810);
  });
}

function elevator(f: Yard, w: number, h: number) {
  const top = 18.93;
  portal(f, w, top, 0xd5d9d9, .18, folded);
  f.box(0, (top + h) * .5, -6.97, w - .061, top - h, 14, sheet, folded);
  f.box(0, top + .024, -6.9, w + .193, .146, 14.31, 0xe5e4de);
  for (const s of sides) {
    f.box(s * (w * .5 - .044), top * .5, .187, .095, top, .19, 0xb6b8b7);
    f.box(s * (w * .25 + .421), .354, .192, w * .5 - .85, .708, .051, 0xacaaa4);
  }
  f.box(0, 2.634, .298, 2.066, .116, .632, sheet);
}

function railing(f: Yard, length: number, gate: boolean, mobile: boolean) {
  const count = Math.max(1, Math.round(length / 3.86));
  const span = length / count;
  // Use the same pier stations for the sill, coping and rails. A single
  // 35 m footing can separate from its pickets as the road falls away.
  for (let i = 0; i <= count; i++) {
    const a = i * span - length / 2;
    f.box(a, 1.383, 0, .073, 2.211, .071, iron);
    f.rod([a, 2.45, 0], [a, 2.679, 0], .052, 0xada178, zinc, .006, 5);
    if (i === count) break;
    const mid = a + span * .5;
    if (!gate) {
      f.box(mid, .211, 0, span, .422, .213, 0xeee9db);
      f.box(mid, .439, 0, span, .071, .268, 0xb86146, brick);
    }
    for (const y of gate ? [.149, .58, 1.733] : [.589, 1.733]) f.box(mid, y, 0, span, .037, .047, iron);
    const rise = (u: number) => 2.331 - .223 * Math.sin(Math.PI * u);
    const n = Math.round(span / (mobile ? .196 : .158));
    for (let j = 1; j < n; j++) {
      const x = a + j * span / n, top = rise(j / n);
      const base = gate ? .126 : .467;
      f.panel(x, (base + top) / 2, 0, .029, top - base, iron);
      f.quad([x, base, -.017], [x, base, .017], [x, top, .017], [x, top, -.017], iron);
      f.quad([x - .038, top, 0], [x, top - .041, 0], [x + .038, top, 0], [x, top + .125, 0], 0x545045);
    }
    for (let j = 0; j < 7; j++) {
      const x = a + span * j / 7, u = x + span / 7;
      const y = rise(j / 7), t = rise((j + 1) / 7);
      f.quad([x, y - .083, .009], [u, t - .083, .009], [u, t - .044, .009], [x, y - .044, .009], iron);
    }
  }
}

function grounds(f: Yard, shrubs: Spray[], mobile: boolean) {
  for (const [x, z, u, v] of runs) {
    const w = f.face(x, z, u, v);
    railing(f, w, false, mobile);
  }
  f.place(-13.7, 11.2);
  railing(f, 6.06, true, mobile);
  f.box(0, .437, 0, 6.042, .531, .048, slate);
  f.place();
  for (const x of piers) {
    f.box(x, 1.45, 11.2, .59, 2.899, .59, 0xb65f42, brick);
    f.box(x, 2.843, 11.2, .673, .171, .681, 0xbf714c, brick);
    f.box(x, 3.012, 11.2, .797, .164, .785, 0xba6346, brick);
    f.box(x, 3.116, 11.2, .842, .05, .831, 0xcd855d);
  }
  f.box(14.98, 1.318, 11.2, .027, 2.384, 1.557, iron);
  for (let i = 0; i < 10; i++) f.box(14.987, 1.335, 10.798 - i * .115, .034, 2.091, .043, slate);
  for (const x of [-7.33, -4.73, 4.66, 9.5, 12.21, 21.4, 27.01, 31.32, 34.68, 40.94, 45.18]) {
    f.box(x, .109, 9.362, 1.693, .215, .821, 0xab9a84);
    shrubs.push([x, .611, 9.362, 1.538, .972, .95, x, 0xd1d4a3]);
  }
  f.box(16.2, .033, 5.49, 1.699, .058, 11.155, 0xb1a692, stone);
}

export function mercoguadiana(data: Valley, mobile: boolean, canopy: T.Texture): T.Group[] {
  const groups: T.Group[] = [];
  for (const [tile, id, face] of [[38505, 18548, 0], [38505, 18547, 1], [39505, 18543, 17]]) {
    const site = surveyed(data, tile, id, face);
    if (!site) continue;
    const group = groupAt('Mercoguadiana · ' + (id === 18548 ? 'Molino' : id === 18547 ? 'Galería' : 'Silo'), site, id);
    const f = new Yard();
    if (id === 18548) mill(f, site.w, site.h, mobile);
    else if (id === 18547) gallery(group, f, site.w, site.h);
    else elevator(f, site.w, site.h);
    bake(group, f, [], canopy, mobile);
    groups.push(group);
  }
  if (groups.length) {
    const group = groupAt('Mercoguadiana · Accesos', axis);
    const f = new Yard(), shrubs: Spray[] = [];
    grounds(f, shrubs, mobile);
    bake(group, f, shrubs, canopy, mobile);
    groups.push(group);
  }
  return groups;
}
