import type { Front } from './facades';
import type { Bay } from './fracture';

// Choose once per cadastral shell. The distant mass, close-up fronts, side
// elevations and broken pieces must agree even if they stream independently.
type Coat = {
  col: number;
  base: number;
  groundCoat?: number;
  skirt: 'wash' | 'granite' | 'rubble' | 'ceramic' | 'brick' | 'checker' | 'mosaic';
  trim?: number;
  gate?: number;
  blind?: number;
  iron?: number;
  frieze?: 'diamond' | 'lattice';
  brick?: boolean;
  stone?: boolean;
};

const chalk: Coat = { col: 0xf3f1ea, base: 0x9a9892, skirt: 'granite' };
const slate: Coat = { col: 0xf1f0eb, base: 0x686b70, skirt: 'wash', trim: 0x5d6169 };
const sand: Coat = { col: 0xeee2cf, base: 0x766a62, skirt: 'granite', trim: 0xaca092 };
const pebble: Coat = { col: 0xefe9dc, base: 0xb9a892, skirt: 'rubble', gate: 0x303636 };
const wheat: Coat = { col: 0xeec296, base: 0x938683, skirt: 'granite', trim: 0xf6e3ba, gate: 0x393030 };
const cream: Coat = { col: 0xefe1c9, base: 0xc3ac98, skirt: 'granite', trim: 0xc99c6b };
const exposed: Coat = { col: 0xb66b51, base: 0xa9998c, skirt: 'granite', trim: 0xebe1ca, brick: true };
const clay: Coat = { col: 0xeee9e2, base: 0xac5035, skirt: 'brick', trim: 0xa4482d };
const rose: Coat = { col: 0xf5f2e9, base: 0xa28072, skirt: 'ceramic', trim: 0xece7da };
const biscuit: Coat = { col: 0xe8d3b1, base: 0x90685d, skirt: 'ceramic', trim: 0xb38468 };
const ochre: Coat = { col: 0xf3eddc, base: 0xbf7751, skirt: 'ceramic', trim: 0xd8a24e };
const fieldstone: Coat = { col: 0xe4c6a3, base: 0xc59d68, skirt: 'rubble', trim: 0xb47153, gate: 0x305739 };
const white: Coat = { col: 0xf3f0e9, base: 0x9c978f, skirt: 'wash', gate: 0x3c5143 };
const cork: Coat = { col: 0xead8bf, base: 0x998474, skirt: 'mosaic', trim: 0x918c89, iron: 0x272731 };
const blush: Coat = { col: 0xeecab0, base: 0x534239, skirt: 'wash', trim: 0xf0edde, blind: 0x8eaa76, iron: 0x384438 };
const russet: Coat = { col: 0xf4ebd9, base: 0xc07b58, skirt: 'checker', trim: 0xb46a48 };
const lozenge: Coat = { col: 0xeee1cd, base: 0xa39e98, skirt: 'granite', trim: 0x978e84, frieze: 'diamond', iron: 0x343032 };
const lattice: Coat = { col: 0xe8c999, base: 0xba8969, skirt: 'ceramic', trim: 0xc9845d, frieze: 'lattice' };

// Material landmarks from the local street survey. The keys identify
// existing shells, with no change to the openings or their use.
const observed: Partial<Record<number, Coat>> = {
  // Montijo · Zurbarán, Luis Chamizo, Teide, José Alarcón and Reyes Católicos.
  9634: slate,
  7401: wheat,
  8101: { ...sand, base: 0x544e4f, trim: 0x645b5c },
  8062: { ...white, base: 0x44567c, trim: 0x394977 },
  6522: cream,
  8359: { ...white, base: 0x8e969f, gate: 0x704638 },
  8365: wheat,
  // Hernán Cortés, Travesía and Santa Ana.
  10360: { ...cork, frieze: 'diamond', gate: 0x28272f },
  12382: { ...cork, col: 0xf3f0e7, gate: 0x91a7af },
  9964: blush,
  // Carreras and Elvira Quintana. Their blind returns have separate coats.
  9027: { ...white, base: 0x395886 },
  12687: { ...chalk, gate: 0x282b2a },
  12686: chalk,
  12948: { ...chalk, base: 0x818386, trim: 0xeee9df, iron: 0x252928 },
  // Diego Caballero · the corner and its return overlook the tree walk.
  9586: { ...white, base: 0x918a87, trim: 0xcbbba4 },
  9588: { ...white, base: 0x918a87, trim: 0xcbbba4, iron: 0x28292b, blind: 0xe7e6df },
  9585: { ...white, base: 0x918a87, trim: 0xcbbba4 },
  // Puebla · Silos, San Juan, Marqués de la Vega, Luna and Guadiana.
  15462: { ...cream, col: 0xc4734c, trim: 0xe9d9bc, gate: 0x342c28 },
  18198: fieldstone,
  17587: rose,
  17589: clay,
  15516: { ...rose, base: 0x674f44 },
  15518: { ...white, base: 0x377966, trim: 0x3d7c6d },
  15405: { ...pebble, base: 0x997e55 },
  15407: biscuit,
  // María Auxiliadora, Emigrante, Conde Vallellano and Badajoz.
  17296: russet,
  17300: russet,
  17784: lattice,
  17787: lattice,
  17469: lozenge,
  16890: clay,
  16889: { ...pebble, base: 0xc6966c, trim: 0xc6966c },
  16239: { ...pebble, col: 0xe0c7a2, base: 0xe0c7a2, stone: true },
  // José Manuel Carrasco, Pablo Neruda and Pintor Murillo.
  18190: { ...chalk, base: 0x78797b },
  16545: { ...rose, base: 0xb65a41, trim: 0xac5035 },
  16604: { ...clay, col: 0xf1dfbc, base: 0xcf9169, trim: 0xc98d72, gate: 0x9a623b, blind: 0x36563d, iron: 0x293830 },
  15460: { ...sand, col: 0xd8875b, trim: 0xf0e9dd, gate: 0x52654d },
  15464: { ...chalk, col: 0xd8875b, gate: 0x52654d },
  15445: { ...white, col: 0xc47654, groundCoat: 0xb93539, base: 0x858587, trim: 0xf6ede5, blind: 0xe7e2db, iron: 0x26262a },
  15442: { ...cream, trim: 0xd8ae6d },
  // Rosario · the bank opposite the side entrance of the church.
  17018: { ...chalk, col: 0xeee4d6, base: 0x858889, trim: 0xf6f2e8, blind: 0xe7e6e2, iron: 0x272825 },
};

// Elsewhere the combinations are representative, not a survey of each home.
// Keep some common lime and granite in both towns, and reserve most exposed
// brick for taller blocks. No draw from the stream shared with interior bays.
const montijo = [chalk, sand, white, slate, pebble, chalk, wheat, sand, cream, rose, white, exposed, cork, blush, chalk, slate];
const puebla = [white, rose, chalk, clay, biscuit, white, ochre, slate, fieldstone, rose, sand, exposed, russet, lozenge, white, lattice];
export function streetCoat(town: 0 | 1, id: number, floors: number): Coat {
  const fixed = observed[id];
  if (fixed) return fixed;
  const key = Math.imul(id ^ (id >>> 9), 0x9e3779b1) >>> 0;
  if (floors > 2 && key / 4294967296 < (town ? .23 : .34)) return exposed;
  const set = town ? puebla : montijo;
  return set[((key ^ (key >>> 16)) >>> 0) % set.length];
}

export type Rect = { left: number; right: number; bottom: number; top: number };
const eps = 0.002;

// Work in the same facade coordinates as the unbroken panel. A shop may
// occupy just one part of a cadastral edge, with a different local origin.
export function cutsFor(front: Pick<Front, 'x' | 'z' | 'yaw' | 'edgeId'>, holes: readonly Bay[]) {
  const c = Math.cos(front.yaw),
    s = Math.sin(front.yaw);
  const cuts: Rect[] = [];
  for (const bay of holes) {
    if (bay.face !== front.edgeId) continue;
    const x = (bay.x - front.x) * c - (bay.z - front.z) * s;
    const left = x - bay.w * 0.5,
      right = x + bay.w * 0.5;
    const bottom = bay.y - bay.h * 0.5,
      top = bay.y + bay.h * 0.5;
    const prior = cuts[cuts.length - 1];
    // Bays arrive in storey and column order. Coalesce each run of holes,
    // leaving a single break edge through a multi-bay opening.
    if (
      prior &&
      Math.abs(prior.bottom - bottom) < eps &&
      Math.abs(prior.top - top) < eps &&
      Math.abs(prior.left - right) < eps
    )
      prior.left = left;
    else cuts.push({ left, right, bottom, top });
  }
  return cuts;
}

function overlaps(a: Rect, b: Rect) {
  return (
    a.left < b.right - eps && a.right > b.left + eps && a.bottom < b.top - eps && a.top > b.bottom + eps
  );
}
// Clip only the existing instance. Never cover an opening with a new wall.
// A photograph, label or non-planar fitting is removed as one object.
export function retained(
  cuts: readonly Rect[],
  x: number,
  y: number,
  w: number,
  h: number,
  split: boolean,
): boolean | Rect[] {
  const original = { left: x - w * 0.5, right: x + w * 0.5, bottom: y - h * 0.5, top: y + h * 0.5 };
  let pieces: Rect[] | undefined;
  for (const cut of cuts) {
    if (!overlaps(original, cut)) continue;
    if (!split) return false;
    const next: Rect[] = [];
    for (const a of pieces ?? [original]) {
      if (!overlaps(a, cut)) {
        next.push(a);
        continue;
      }
      const { left, right, bottom, top } = a;
      const lo = Math.max(left, cut.left),
        hi = Math.min(right, cut.right);
      if (lo - left > eps) next.push({ left, right: lo, bottom, top });
      if (right - hi > eps) next.push({ left: hi, right, bottom, top });
      if (cut.bottom - bottom > eps) next.push({ left: lo, right: hi, bottom, top: cut.bottom });
      if (top - cut.top > eps) next.push({ left: lo, right: hi, bottom: cut.top, top });
    }
    if (!next.length) return false;
    pieces = next;
  }
  return pieces ?? true;
}
