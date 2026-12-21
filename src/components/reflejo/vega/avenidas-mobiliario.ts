import { brick, lens, timber, zinc, type Spray } from './avenidas-acabados';
import type { Yard } from './puebla';

type Point = [number, number, number];
const { sin, cos, PI } = Math;
const iron = 0x324143, recess = 0x273033, steel = 0x838e91, edge = 0xaab3b0;
const sides = [-1, 1];

// A tapered twin arm standard, suspended luminaires and tie rods. The cable
// tangent and rod elbow converge at the collar just above each drop stem.
export function standard(f: Yard, x: number, z: number, mobile: boolean) {
  f.place(x, z);
  const steps = mobile ? 7 : 11;
  const shaft = (lo: number, hi: number, a: number, b: number, tint: number) =>
    f.rod([0, lo, 0], [0, hi, 0], a, tint, zinc, b, steps);
  f.box(0, .119, 0, .416, .081, .416, 0x9d9787);
  shaft(.154, .194, .192, .192, iron);
  shaft(.194, .243, .16, .139, steel);
  shaft(.243, 1.012, .139, .116, steel);
  shaft(1.012, 1.133, .116, .101, edge);
  shaft(1.133, 5.689, .101, .067, steel);
  shaft(5.689, 5.826, .089, .089, iron);
  shaft(5.826, 7.781, .071, .054, edge);
  shaft(7.781, 7.895, .074, .054, iron);
  if (!mobile) {
    for (const a of sides) for (const b of sides)
      f.rod([a * .121, .175, b * .121], [a * .121, .226, b * .121], .019, iron, zinc, .019, 6);
    f.box(.126, .563, 0, .024, .471, .124, recess);
    f.box(.143, .563, 0, .017, .451, .108, 0x738080, zinc);
    f.rod([.147, .717, 0], [.165, .717, 0], .014, iron, zinc, .014, 5);
  }
  for (const side of sides) {
    const arm = (t: number): Point => [0, 5.747 + 1.348 * t - .426 * t * t, side * (.041 + 3.752 * t)];
    const n = mobile ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const t = i / n, u = (i + 1) / n;
      f.rod(arm(t), arm(u), .077 - .032 * t, steel, zinc, .077 - .032 * u, mobile ? 5 : 7);
    }
    const a = arm(.89);
    f.rod([0, 7.823, 0], a, .018, iron, zinc, .018, 4);
    f.rod(arm(.858), arm(.924), .068, iron, zinc, .068, 6);
    const tip = side * 3.763;
    f.rod([0, 6.69, tip], [0, 6.297, tip], .034, steel, zinc, .032, 6);
    f.rod([0, 6.366, tip], [0, 6.268, tip], .059, iron, zinc, .083, 7);
    // Flattened spun aluminium canopy, dark retaining lip and milk glass.
    const shade = (bottom: number, top: number, r1: number, r2: number, color: number, coat: number) => {
      const start = f.pos.length;
      f.rod([0, bottom, tip], [0, top, tip], r1, color, coat, r2, steps);
      const centre = f.z + tip;
      for (let j = start; j < f.pos.length; j += 3) {
        f.pos[j + 2] = centre + (f.pos[j + 2] - centre) * 1.59;
        const nz = f.normal[j + 2] / 1.59;
        const inv = 1 / Math.hypot(f.normal[j], f.normal[j + 1], nz);
        f.normal[j] *= inv;
        f.normal[j + 1] *= inv;
        f.normal[j + 2] = nz * inv;
      }
    };
    shade(6.149, 6.29, .244, .081, steel, zinc);
    shade(6.112, 6.149, .249, .246, iron, zinc);
    shade(6.051, 6.112, .125, .203, 0xffedc4, lens);
    if (!mobile) for (const offset of sides)
      f.rod([offset * .168, 6.127, tip], [offset * .094, 6.289, tip], .012, edge, zinc, .012, 4);
  }
}

// Slightly reclined timber slats, rounded arm rests, two cast-iron shoes.
export function banco(f: Yard, x: number, z: number, reverse: boolean, mobile: boolean) {
  f.place(x, z, reverse ? PI : 0);
  const sideRail = (a: number, b: number, c: number, d: number, r: number) => {
    for (const s of sides) f.rod([s * .722, a, b], [s * .722, c, d], r, iron, zinc, r, mobile ? 4 : 6);
  };
  const wood = [0x925332, 0x9f6138, 0x8a492b, 0xb37449];
  for (const s of sides) {
    f.box(s * .722, .119, 0, .117, .086, .525, recess, zinc);
    f.box(s * .722, .433, .014, .078, .073, .526, iron, zinc);
  }
  sideRail(.142, .203, .441, .122, .042);
  sideRail(.142, -.203, .441, -.143, .042);
  sideRail(.387, -.176, 1.016, -.338, .034);
  sideRail(.438, .239, .649, .214, .027);
  sideRail(.649, .214, .696, .184, .027);
  sideRail(.696, .184, .713, .137, .027);
  sideRail(.713, .137, .708, -.261, .027);
  if (!mobile) {
    f.rod([-.728, .355, -.162], [.728, .355, -.162], .021, iron, zinc, .021, 6);
    f.rod([-.971, .516, .247], [.971, .516, .247], .024, wood[0], timber, .024, 7);
    f.rod([-.971, 1.008, -.287], [.971, 1.008, -.287], .019, wood[1], timber, .019, 7);
    for (const s of sides) {
      const x = s * .722;
      f.rod([x, .711, .113], [x, .708, -.164], .031, 0x966345, timber, .031, 7);
      f.rod([x, .426, -.199], [x, .452, -.161], .062, recess, zinc, .052, 6);
    }
  }
  for (let i = 0; i < 5; i++) {
    const dx = .205 - i * .098;
    const y = .499 + .014 * cos(i * 1.03);
    f.box(0, y, dx, 1.942, .054, .084, wood[i % 4], timber);
    if (!mobile) for (const side of sides)
      f.rod([side * .722, y + .021, dx], [side * .722, y + .031, dx], .009, edge, zinc, .007, 4);
  }
  for (let i = 0; i < 4; i++) {
    const y = .637 + i * .11, d = -.196 - i * .029;
    f.box(0, y, d, 1.946, .092, .046, wood[(i + 2) % 4], timber);
    if (!mobile) for (const side of sides)
      f.rod([side * .722, y, d + .017], [side * .722, y, d + .032], .011, edge, zinc, .009, 5);
  }
}

// Limewashed plinths carry two courses of deep-red brick capped with tile.
// Their open ends and rounded planting leave space behind the seat.
export function arriate(f: Yard, heads: Spray[], x: number, z: number) {
  f.place(x, z);
  f.box(0, .244, 0, 2.77, .329, .756, 0xf2eee0);
  f.box(0, .488, 0, 2.822, .169, .806, 0xa75137, brick);
  for (const sign of sides) {
    f.box(0, .605, sign * .361, 2.871, .065, .132, 0x873f2a);
    f.box(1.374 * sign, .605, 0, .123, .065, .591, 0x914930);
  }
  f.box(0, .584, 0, 2.609, .029, .582, 0x4c3b2b);
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * .495;
    heads.push([x + a, .729, z + .046 * cos(i * 2), .718, .419 + .172 * sin(i + x), .584, .8 * i, 0xb2bb6c]);
    if (i % 2 !== 0) continue;
    const c = cos(a + x), u = a + .098 * c, v = .125 * sin(x + i * 7.61);
    const y = 1.008 + .063 * c;
    f.rod([a, .65, 0], [u, y, v], .009, 0x47632e, 0, .006, 4);
    // Two staggered rings of petals keep each geranium legible from a
    // low pavement viewpoint as well as from the balconies above.
    for (let j = 0; j < 10; j++) {
      const t = 2.399963 * j + a;
      const p = sin(t), q = cos(t);
      const h = y + (j % 2 === 0 ? .025 : -.007);
      const r = j % 2 === 0 ? .052 : .091;
      const base: Point = [u, y - .022, v];
      const tip: Point = [u + p * r, h + .034, v + q * r];
      const leaf: Point = [u + p * r * .8 + q * .029, h, v + q * r * .8 - p * .029];
      const back: Point = [u + p * r * .8 - q * .029, h, v + q * r * .8 + p * .029];
      f.quad(base, leaf, tip, back, j % 2 === 0 ? 0xc52c24 : 0xa91e25);
    }
  }
}
