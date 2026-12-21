import * as T from 'three';
import type { Valley } from './data';
import { Yard } from './puebla';
import { bark, furnish, stone, tile, zinc, type Spray } from './avenidas-acabados';
import { arriate, banco, standard } from './avenidas-mobiliario';

const { cos, sin, PI } = Math;
type Point = [number, number, number];
const ash = 0xbeb39b, bole = 0x746046;

// The granite surround, the slots in the cast tree grate and a chamfered
// inner edge are modelled separately so the roots can emerge above them.
function well(f: Yard, mobile: boolean) {
  const segments = mobile ? 10 : 16;
  const ring = (a: number, b: number, r: number, d: number, tint: number, coat = 0) =>
    f.rod([0, a, 0], [0, b, 0], r, tint, coat, d, segments);
  ring(.079, .131, .711, .687, 0xb7ad9b);
  ring(.131, .139, .601, .612, 0x645541);
  ring(.139, .15, .582, .577, 0x322d29);
  for (let i = 0; i < segments; i++) {
    const a = 2 * PI * i / segments, b = a + .107;
    f.quad([.331 * cos(a), .154, .331 * sin(a)], [.331 * cos(b), .154, .331 * sin(b)],
      [.58 * cos(b), .154, .58 * sin(b)], [.58 * cos(a), .154, .58 * sin(a)], 0x5b5750, zinc);
  }
  f.ring(0, .157, 0, .346, .023, 0x69625b, zinc, segments);
  f.ring(0, .156, 0, .578, .021, 0x686460, zinc, segments);
}

function tree(f: Yard, heads: Spray[], x: number, z: number, pruned: boolean, mobile: boolean) {
  f.place(x, z);
  well(f, mobile);
  const a = x * 2.621 + z * .815, beat = sin(a);
  const base = pruned ? ash : bole, pale = pruned ? 0xcdc0a5 : 0x826d54;
  const radius = pruned ? .171 : .144;
  const joints = mobile ? 6 : 9;
  const fork: Point = [.093 * beat, 2.095 + .18 * cos(a), .072 * cos(a)];
  const knee: Point = [-.036 * beat, .983, .047 * cos(a)];
  f.rod([0, .146, 0], [0, .352, 0], radius * 1.52, base, bark, radius * 1.06, joints);
  f.rod([0, .316, 0], knee, radius * 1.085, base, bark, radius, joints);
  f.rod(knee, fork, radius, pale, bark, radius * .839, joints);
  const count = pruned ? 4 : 3;
  for (let i = 0; i < count; i++) {
    const t = a + 2 * PI * i / count + .17 * cos(i + a), c = cos(t), s = sin(t);
    const bend = .467 + .137 * sin(1.71 * a + i);
    const joint: Point = [fork[0] + bend * c, fork[1] + .439 + .133 * cos(2 * t), fork[2] + bend * s];
    const tip: Point = [joint[0] + .269 * cos(t + .43), joint[1] + .419 + .16 * sin(a + i), joint[2] + .269 * sin(t + .43)];
    f.rod(fork, joint, radius * .786, base, bark, radius * .515, joints);
    f.rod(joint, tip, radius * .54, pale, bark, radius * (pruned ? .423 : .207), mobile ? 5 : 7);
    if (!mobile) f.rod([.331 * c, .153, .331 * s], [.064 * c, .393, .064 * s], .026, base, bark, .074, 5);
    if (pruned) {
      // A healed knuckle, a visible saw cut and new growth emerging to one side.
      f.rod([tip[0] - .041 * c, tip[1] - .084, tip[2] - .041 * s], tip, .093, base, bark, .11, 7);
      f.rod(tip, [tip[0] + .008 * c, tip[1] + .016, tip[2] + .008 * s], .087, 0x8e704f, 0, .081, 7);
      const shoot: Point = [tip[0] + .263 * cos(t - .65), tip[1] + .399 + .107 * cos(a + i), tip[2] + .172 * sin(t - .65)];
      f.rod([tip[0], tip[1] - .092, tip[2]], shoot, .03, pale, bark, .012, 4);
      if (i !== 3 || beat > .71) heads.push([x + shoot[0], shoot[1] + .087, z + shoot[2], .994, .807, .973, t, 0xdbe4a9]);
    } else {
      const end: Point = [tip[0] + .429 * c, tip[1] + .755, tip[2] + .429 * s];
      f.rod(tip, end, .045, base, bark, .018, 5);
      const size = 2.431 + .248 * sin(t + z);
      heads.push([x + end[0], end[1] + .249, z + end[2], size, 2.152 + .137 * beat, size * .928, t, 0xc6d8a1]);
    }
  }
  if (!pruned) heads.push([x - .238 * beat, 4.987 + .343 * beat, z, 3.376, 2.728, 3.251, a, 0xf8ffdb]);
  if (!mobile) {
    const t = PI * .5 + a * .741, c = cos(t), s = sin(t);
    f.rod([0, 1.675, 0], [.218 * c, 1.793, .218 * s], .103, base, bark, .088, 7);
    f.rod([.213 * c, 1.792, .213 * s], [.23 * c, 1.805, .23 * s], .067, 0x685340, 0, .061, 7);
  }
}

function panel(f: Yard, a: number, b: number, left: number, right: number, col: number, coat = stone) {
  const y = .084;
  f.quad([a, y, left], [a, y, right], [b, y, right], [b, y, left], col, coat);
}

function carmen(f: Yard, heads: Spray[], mobile: boolean) {
  // Carmen Amigo 62. The carriageways lie at local z=13.18, 26.92 and
  // 40.4 m. Stop before Zurbarán and the crossover between the two lanes.
  const red = 0xb36a54, cream = 0xcebea4;
  for (const [a, b] of [[-71, -3.18], [3.18, 73]]) {
    panel(f, a, b, .264, .553, cream);
    panel(f, a, b, .553, 5.357, red, tile);
    panel(f, a, b, 5.357, 5.563, cream);
    panel(f, a, b, 5.563, 9.951, 0xaa5944, tile);
  }
  // The reinforced light-coloured delivery crossing is flush with the
  // red paving. It is intentionally wider than the recessed folding gate.
  panel(f, -3.18, 3.18, .264, 9.951, 0xb9a893);
  for (const s of [-1, 1]) {
    const x = s * 3.07;
    f.quad([x - .061, .087, .264], [x - .061, .087, 9.951], [x + .061, .087, 9.951], [x + .061, .087, .264], 0x847565);
  }
  for (const [a, b, z] of [[-71, 76, 20.05], [-71, 41, 33.52]]) {
    panel(f, a, b, z - 1.416, z - 1.223, cream);
    panel(f, a, b, z - 1.223, z + 1.223, 0xb76954, tile);
    panel(f, a, b, z + 1.223, z + 1.416, cream);
  }
  for (let i = -2; i <= 3; i++) {
    const x = 2.474 + i * 26.686;
    standard(f, x, 20.052 + .001 * x, mobile);
  }
  for (const x of [-64.1, -50.5, -37.32, -23.88, -8.49, 8.66, 15.87, 29.62, 42.92, 56.14, 69.72])
    tree(f, heads, x, 7.901 - .001 * x, false, mobile);
  for (const s of [-1, 1]) tree(f, heads, s * 4.867, 6.949, false, mobile);
  for (const x of [-4.02, 16.21, 42.91, 69.5]) tree(f, heads, x, 20.055 + .001 * x, false, mobile);
  for (const x of [-61.52, -34.2, -17.12, 17.92, 44.38]) tree(f, heads, x, 33.34 + .007 * x, false, mobile);
}

function colon(f: Yard, heads: Spray[], mobile: boolean) {
  // Colón 24. Protect the entire line of sight from the street arrival
  // to the shopfronts. The opposite walk is split by Calle Córdoba.
  panel(f, -12.88, 12.88, .419, 7.116, 0xcabda9);
  panel(f, -12.88, 12.88, 7.116, 7.425, 0x9e7660, tile);
  panel(f, -12.88, 12.88, 7.425, 11.925, 0xb9ad9c);
  // The opposite block beyond Córdoba starts farther along the avenue.
  // Split the seats around its approach, clear of the streetlight and bin.
  panel(f, -82.75, -61, 20.37, 20.71, 0xb7aa98);
  panel(f, -82.75, -61, 20.71, 25.72, 0xc6b79f);
  panel(f, -82.75, -61, 25.72, 26.03, 0x9e7660, tile);
  panel(f, -82.75, -61, 26.03, 31.32, 0xcabda9);
  for (const x of [-80.26, -63.24]) tree(f, heads, x, 22.265, true, mobile);
  for (const x of [-76.38, -66.92]) {
    arriate(f, heads, x, 23.166);
    banco(f, x, 22.327, true, mobile);
  }
  for (const s of [-1, 1]) {
    tree(f, heads, s * 7.688, 8.243, true, mobile);
    arriate(f, heads, s * 5.161, 10.367);
    banco(f, s * 5.161, 9.547, true, mobile);
    tree(f, heads, s * 8.46, 21.499, true, mobile);
    arriate(f, heads, s * 11.174, 22.693);
    banco(f, s * 11.174, 21.87, true, mobile);
  }
  for (const [x, z] of [[14.18, 10.79], [49.731, 10.53], [-50.12, 10.65],
  [-64.62, 10.641], [-16.453, 21.634], [-48.57, 21.927], [-37.47, 22.58]])
    tree(f, heads, x, z, true, mobile);
  for (const [x, z] of [[-45.631, 21.72], [-46.947, 9.35], [29.147, 9.121], [48.341, 9.267]])
    banco(f, x, z, true, mobile);
}

export function avenidas(data: Valley, mobile: boolean, canopy: T.Texture): T.Group[] {
  const groups: T.Group[] = [];
  for (const [, , , , yaw, , shop] of data.places) {
    if (!shop) continue;
    const panelex = shop.project === 'panelex' && shop.address.includes('Carmen Amigo');
    const ferreteria = shop.project === 'gonzalez-del-viejo' && shop.address.includes('Colón');
    if (!panelex && !ferreteria) continue;
    const group = new T.Group(), yard = new Yard(), leaves: Spray[] = [];
    group.name = panelex ? 'Puebla · Avenida Carmen Amigo' : 'Montijo · Avenida Colón';
    group.position.set(shop.x, 0, shop.z);
    group.rotation.y = yaw;
    if (panelex) carmen(yard, leaves, mobile);
    else colon(yard, leaves, mobile);
    furnish(group, yard, leaves, canopy, mobile);
    groups.push(group);
  }
  return groups;
}
