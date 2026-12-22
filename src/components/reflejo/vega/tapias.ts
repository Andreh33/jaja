import type { Yard } from './puebla';
import type { Box, Site } from './linderos';
import { block, brick, plaster, sheet, tile, zinc } from './avenidas-acabados';
import { solares } from './solares';
import { escaparates } from './herradores';
import { botica, fruteria } from './valle-tiendas';

const cream = 0xeee9df, stone = 0xb5a497, clay = 0xa4553a, iron = 0x292c30, steel = 0x999e9d;
const blue = 0x325785, chocolate = 0x624434;
type Detail = (f: Yard, width: number, mobile: boolean) => void;

// Midpoint, outward normal and span of an observed break in a street wall.
// Basic runs are split in short bays for the same height correction as the
// pavement. A decorative finish never creates an invisible second barrier.
function run(name: string, x: number, z: number, yaw: number, w: number,
  height: number, tint: number, coat: number, trim?: Detail): Site {
  return {
    name, x, z, yaw, custom: true,
    blocks: [[0, height / 2, -.084, w, height, .168, tint]],
    dress(f, _, mobile) {
      const count = Math.ceil(w / 2.4);
      for (let i = 0; i < count; i++) {
        const u = w * ((i + .5) / count - .5);
        f.box(u, (height - .08) / 2, -.084, w / count, height + .08, .168, tint, coat);
      }
      trim?.(f, w, mobile);
    },
  };
}

function cap(f: Yard, w: number, y: number, tint: number, center = 0) {
  f.box(center, y - .038, -.075, w, .102, .246, tint, plaster);
  f.box(center, y + .021, -.075, w + .012, .041, .297, tint);
}

function shutter(f: Yard, x: number, w: number, h: number, tint: number, double = false) {
  f.box(x, h / 2, .015, w + .086, h + .044, .044, 0x423e38);
  f.box(x, h / 2, .043, w, h, .028, tint, sheet);
  for (const sign of [-1, 1]) {
    f.box(x + sign * (w / 2 - .029), h / 2, .072, .057, h, .048, tint, zinc);
    f.box(x, h / 2 + sign * (h / 2 - .061), .071, w, .113, .034, tint, zinc);
  }
  if (double) f.box(x, h / 2, .074, .034, h, .041, 0x3c3935, zinc);
  const u = x + (double ? .103 : w * .329);
  f.box(u, 1.046, .101, .064, .147, .04, 0x393735, zinc);
  f.box(u + .036, 1.08, .132, .119, .024, .031, steel, zinc);
}

function cabinet(f: Yard, x: number, y: number, w: number, h: number) {
  f.box(x, y, .047, w, h, .098, 0x827c72);
  f.panel(x, y, .099, w - .035, h - .036, 0xcac6b9);
  f.box(x + w * .346, y, .107, .026, .035, .019, iron, zinc);
  for (let i = 0; i < 3; i++)
    f.panel(x, y + h * .33 - i * .023, .103, w * .346, .01, 0x79786f);
}

function arenal(f: Yard, w: number) {
  cap(f, w, 2.91, 0xb7afa1);
  f.box(-3.64, 1.453, .018, 2.803, 2.899, .06, 0xd4ad67, plaster);
  f.box(-3.57, 1.52, .073, 1.09, 1.28, .106, 0xe9e0ca);
  f.panel(-3.57, 1.52, .128, .98, 1.15, 0x443f3a);
  for (let i = -4; i <= 4; i++) f.box(-3.57 + .114 * i, 1.52, .175, .023, 1.24, .025, iron, zinc);
  for (const y of [1.124, 1.903]) f.box(-3.57, y, .185, 1.07, .027, .028, iron, zinc);
  shutter(f, 2.813, 2.84, 2.403, chocolate, true);
  f.box(2.813, 2.512, .043, 3.14, .117, .174, cream);
  f.rod([.52, .034, .054], [.52, 2.91, .062], .038, 0x807b72, zinc);
}

function paz(f: Yard, w: number, mobile: boolean) {
  shutter(f, -3.482, 1.427, 2.162, 0xe7e2d9, true);
  const start = -1.343, len = w / 2 - start, x = start + len / 2;
  f.box(x, 1.44, .014, len, 2.88, .045, cream, plaster);
  f.box(x, .41, .062, len, .82, .054, 0xc1b8a6, plaster);
  f.box(x, .824, .077, len, .033, .079, 0xddd4c6);
  f.box(x, 2.838, -.052, len, .102, .23, clay, brick);
  cabinet(f, 4.12, 1.014, .541, .359);
  if (!mobile) {
    for (let u = start + .08; u < w / 2; u += .166)
      f.rod([u, 2.91, -.16], [u, 2.841, .128], .064, clay, 0, .079, 6);
  }
}

function wire(f: Yard, x: number, w: number, h: number, z: number, color: number, step: number) {
  const count = Math.round(w / step);
  for (let i = 0; i <= count; i++) f.panel(x + w * (i / count - .5), h / 2, z, .011, h, color, zinc);
  for (let y = .123; y < h; y += step) f.panel(x, y, z + .004, w, .012, color, zinc);
}

function lot(f: Yard, w: number) {
  wire(f, 0, w, 1.615, -.052, 0x746044, .207);
  for (let i = 0; i <= 4; i++) {
    const x = (w - .097) * (i / 4 - .5);
    f.rod([x, -.043, -.075], [x + Math.sin(i * 3.8) * .084, 1.68, -.055], .031, 0x765741, zinc);
  }
  for (const y of [.147, 1.603]) f.box(0, y, -.043, w, .018, .017, 0x6a513e, zinc);
}

function pinero(f: Yard, w: number) {
  shutter(f, -2.985, 3.126, 2.397, blue, true);
  shutter(f, -.546, 1.026, 2.245, blue);
  cabinet(f, 3.916, 1.34, .652, .461);
  f.box(0, 2.47, -.053, w, .093, .25, 0x776b5b);
  for (let i = 0; i < 17; i++)
    f.box(0, 2.536 + i * .102, .016, w, .088, .102, i % 2 ? 0xb0b1aa : 0xb8b8b2, zinc);
  for (let i = 0; i <= 5; i++)
    f.box((w - .068) * (i / 5 - .5), 3.356, .042, .065, 1.835, .161, 0x666762, zinc);
  f.box(0, 4.26, -.006, w, .066, .161, 0x888781, zinc);
}

function lobon(f: Yard, w: number) {
  cap(f, w, 3.085, 0x9b9586);
  f.box(0, .29, .011, w, .58, .046, 0xc4a086, plaster);
  shutter(f, .985, 2.101, 2.489, 0x413b39, true);
  f.panel(.371, 2.102, .09, .243, .38, 0xf3cb71);
  f.panel(.371, 2.133, .092, .19, .189, 0x933124);
  f.panel(.371, 2.133, .094, .139, .123, 0x3a537a);
  f.rod([-2.544, .074, .067], [-2.544, 3.11, .069], .039, stone, zinc);
}

function chapa(f: Yard, w: number) {
  shutter(f, -3.117, 3.32, 2.667, 0x99583e, true);
  for (let k = 0; k < 18; k++) {
    const u = w * (k / 18 - .5), v = u + w / 18;
    const pipe = (t: number) => 2.634 + .088 * Math.cos(2.91 * t);
    f.rod([u, pipe(u), .123], [v, pipe(v), .123], .041, 0x8e3932, 0, .041, 5);
    if (k % 3 === 0) f.box(u, 2.681, .063, .036, .211, .206, steel, zinc);
  }
}

function roble(f: Yard, w: number) {
  f.box(0, 3.064, -.048, w, .217, .231, clay, brick);
  const x = w / 2 - 1.48;
  shutter(f, x, 2.384, 2.524, 0xa3a5a0);
  f.box(x, 2.682, .022, 2.391, .271, .048, iron);
  for (let i = 0; i < 5; i++) f.box(x, 2.568 + i * .056, .064, 2.382, .035, .035, steel, zinc);
  for (const u of [-2.501, .016, 2.474]) {
    f.box(u, 4.472, -.089, .131, 2.713, .135, 0x757346, zinc);
    f.box(u, 4.472, -.014, .064, 2.713, .049, 0x52523a, zinc);
  }
}

function gres(f: Yard, w: number) {
  cap(f, w, 3.58, 0xb07850);
  f.box(0, .436, .016, w, .872, .043, 0x94684c);
  const cols = Math.round(w / .544);
  for (let y = 0; y < 3; y++) for (let i = 0; i < cols; i++) {
    f.panel(((i + .5) / cols - .5) * w, .15 + y * .286, .043, w / cols - .007, .278,
      f.random() < .5 ? 0xc0987b : 0xb79174, plaster);
  }
  f.box(0, .874, .058, w, .034, .082, 0xd9c4aa);
  f.box(0, 2.731, .018, w, .018, .038, 0x867869);
  cabinet(f, -2.6, .463, .449, .28);
  f.rod([1.54, 2.315, .093], [1.54, 3.641, .093], .065, cream);
}

function terraza(f: Yard, w: number) {
  f.box(0, .522, .028, w, 1.044, .086, 0x7d777a, block);
  f.box(0, 3.726, -.074, w, .096, .337, cream);
  f.box(0, 4.545, -.063, w, .108, .24, cream);
  for (const s of [-1, 1]) f.box(s * (w / 2 - .118), 4.081, -.063, .234, .911, .237, cream);
  const count = 19;
  for (let i = 0; i < count; i++) {
    const u = (w - .407) * ((i + .5) / count - .5);
    f.rod([u, 3.751, -.063], [u, 4.013, -.063], .076, cream, 0, .093);
    f.rod([u, 4.013, -.063], [u, 4.377, -.063], .093, cream, 0, .042);
    f.rod([u, 4.377, -.063], [u, 4.502, -.063], .043, cream, 0, .081);
  }
  f.box(0, 2.184, .024, .817, .172, .057, cream);
  for (let i = -2; i <= 2; i++) f.panel(i * .123, 2.184, .056, .076, .081, 0x1d324a);
}

// In Puente the existing playable door is at the back, 8.39 m from
// the kerbside facade. Keep its axis clear under the raised roller shutter.
const passage: Box[] = [
  [-1.976, 1.353, -.177, .832, 2.706, .354, cream],
  [1.874, 1.353, -.177, 1.037, 2.706, .354, cream],
  [0, 4.643, -.207, 4.785, 3.874, .414, cream],
  [.479, 4.643, -4.196, 4.644, 3.874, 7.565, cream],
];

function puente(f: Yard) {
  for (const piece of passage.slice(0, 2)) f.box(...piece);
  // Side wall follows the angle of the party wall on the west.
  const outer = [-2.388, 0, 2.388, 0, 3.345, -8.018, -1.395, -8.018];
  f.prism(outer, 2.695, 6.579, cream, plaster);
  f.ground(outer, 2.694, 0xaaa79f);
  for (let k = 0; k < 46; k++) f.panel(0, 2.802 + k * .081, .012, 4.781, .009, 0xccc9c2);
  f.box(-.103, 2.589, .016, 2.921, .282, .126, 0xdddcd5);
  for (let i = 0; i < 4; i++) f.panel(-.103, 2.484 + .069 * i, .086, 2.899, .01, 0xaba9a6);
  for (const s of [-1, 1]) {
    const x = s * .994;
    f.box(x, 4.741, .025, 1.797, .934, .073, 0xc3bfb9);
    f.panel(x, 4.741, .065, 1.672, .81, 0x344351);
    f.box(x, 4.741, .087, .054, .816, .062, cream);
    f.box(x, 4.999, .103, 1.68, .343, .055, 0xe9e9e5);
    f.box(x, 4.294, .081, 1.869, .064, .213, cream);
    const u = -.103 + 1.461 * s;
    f.box(u, 1.305, .074, .089, 2.61, .137, 0xd8d7ce, zinc);
    f.box(u, 1.305, -.33, .058, 2.61, .074, 0x94948e, zinc);
  }
  f.box(0, 6.605, .018, 4.79, .069, .227, 0xdad7ce);
  f.box(1.909, 1.147, .039, .715, 2.304, .083, 0xc2bdb2);
  f.panel(1.909, 1.147, .085, .635, 2.218, cream);
  f.box(2.121, 1.068, .112, .046, .127, .045, steel, zinc);
  cabinet(f, -1.98, 1.378, .378, .492);
}

// Two different front gardens share a short party wall. The folded
// left leaf clears the path to 18589. The adjacent gate remains closed.
const patios: Box[] = [
  [-2.793, .795, -.112, .271, 1.59, .231, stone],
  [-2.547, .591, -.601, .061, 1.182, 1.143, iron],
  [-.094, .974, -.118, .322, 1.948, .267, cream],
  [-.101, .641, -1.18, .16, 1.282, 1.986, cream],
  [1.427, 1.003, -.116, 2.721, 2.006, .091, iron],
  [2.782, .974, -.112, .288, 1.948, .23, cream],
];

function romana(f: Yard) {
  for (const i of [0, 2, 3, 5]) {
    const [x,y,z,w,h,d,c] = patios[i];
    f.box(x,y,z,w,h,d,c,i === 0 ? block : plaster);
    f.box(x,h + .031,z,w + .066,.062,d + .057,c);
  }
  f.box(-1.51, .066, -1.128, 2.718, .074, 2.061, 0xb57360, tile);
  f.place(-2.547, -.601, Math.PI / 2);
  for (const x of [-.557, 0, .557]) f.box(x, .666, 0, .033, 1.13, .047, iron, zinc);
  for (const y of [.147, .296, 1.23]) f.box(0, y, 0, 1.143, .038, .046, iron, zinc);
  wire(f, 0, 1.143, 1.229, 0, iron, .093);
  f.place();
  f.box(1.427, .793, -.116, 2.721, 1.586, .071, iron, sheet);
  for (const y of [.127, 1.551, 1.87]) f.box(1.427,y,-.066,2.724,.046,.039,iron,zinc);
  for (let i = 0; i < 19; i++) {
    const x = .115 + .146 * i;
    f.box(x, 1.081, -.069, .019, 1.861, .029, iron, zinc);
    f.rod([x,1.975,-.069], [x,2.088,-.069], .039, iron, zinc, .002, 4);
  }
  f.box(1.427, .861, -.046, .053, 1.488, .048, iron, zinc);
}

// Widths stop at the two adjoining house corners. The plots at Santo
// Toribio, Francisco Pizarro and Alcornoque intentionally stay open.
export const tapias: Site[] = [
  run('Arenal · sur', 3284.935, -347.045, -1.8514339, 6.463, 2.851, 0xad9b7f, plaster,
    (f, w) => cap(f, w, 2.85, 0x756858)),
  run('Arenal · norte', 3453.43, -441.58, .129275, 10.084, 2.91, 0xd7d1c1, plaster, arenal),
  run('Paz · bloque', 2890.965, -1134.265, 1.0575441, 11.996, 2.807, 0x99978c, block,
    (f, w) => { cap(f, w, 2.803, 0x918a7f); shutter(f, 0, 2.647, 2.458, 0x413f41, true); }),
  run('Paz · encalado', 2821.175, -1008.255, 1.0666115, 16.001, 2.548, 0xab9a84, block, paz),
  { name: 'Estrebedes', x: 3091.08, z: -1295.27, yaw: -2.8185715, custom: true,
    blocks: [[0, .805, -.056, 9.955, 1.61, .064, iron]], dress: f => lot(f, 9.955) },
  run('Piñero · lamas', 2720.97, 613.33, 1.5335586, 10.207, 4.222, 0xb29b7a, block, pinero),
  { name: 'Calzada Romana · patios', x: 3247.53, z: 1215.43, yaw: -3.0663923,
    blocks: patios, custom: true, dress: romana },
  run('Lobón · frente al parque', 2865.615, 1282.625, 1.7615601, 8.28, 3.085, 0xd8d2c3, plaster, lobon),
  run('Puente · obra', 2725.695, 697.905, -1.6681932, 11.826, 2.702, 0xe3e0d8, sheet, chapa),
  run('Roble · portón', 3195.05, 591.52, -1.4876551, 5.298, 3.026, 0xb1957b, block, roble),
  run('Piñero · gres', 2733.74, 586.85, -1.6453566, 8.323, 3.58, 0xe1d8ce, plaster, gres),
  { name: 'Puente · cochera', x: 2724.11, z: 720.1, yaw: -1.5248037,
    blocks: passage, custom: true, dress: puente },
  run('Pozo Quebrado · terraza', 2580.86, 547.89, -2.9976144, 5.436, 3.723, 0xd1ae69, plaster, terraza),
  botica, fruteria, ...escaparates, ...solares,
];
