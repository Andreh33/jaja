import * as T from 'three';
import type { Part } from '../city';
import type { Valley } from './data';
import { Yard } from './puebla';
import { townDetails } from './carrasco';
import type { Masking, Slice } from './masking';
import { eli } from './herradores';
import { tapias } from './tapias';
import { leon } from './leon';
import { puenteCalzada } from './puente-calzada';
import { bark, furnish, stone, timber, zinc, type Spray } from './avenidas-acabados';

export const almagroId = 19179;
const lime = 0xe7e2d6, granite = 0x89847e, bone = 0xd7d4ca, pine = 0x345748;
export type Box = [x: number, y: number, z: number, w: number, h: number, d: number, tint: number];
export type Site = {
  name: string;
  x: number;
  z: number;
  yaw: number;
  blocks: Box[];
  custom?: boolean;
  distant?: (f: Yard) => void;
  blind?: [x: number, lintel: number, z: number, width: number];
  shell?: number;
  breakaway?: (index: number) => number | undefined;
  dress: (f: Yard, heads: Spray[], mobile: boolean, slices: Slice[]) => void;
};

// +Z faces the street. Projecting each existing entrance onto the street
// gives the origin of its passage. Coordinates are in metres, independent
// of the render LOD. The small returns follow the steps in the BU outline.
function wing(left: number, right: number, front: number, back: number, h: number): Box {
  return [(left + right) / 2, h / 2, -(front + back) / 2, right - left, h, back - front, lime];
}

const sites: Site[] = [
  eli, ...townDetails,
  {
    name: 'Puente · Carolina Coronado', x: 2709.945, z: 766.83, yaw: 1.5113426675,
    blocks: [], dress: (f, _, mobile) => puenteCalzada(f, mobile),
  },
  {
    name: 'Panamá', x: 2604.096, z: -892.195, yaw: 1.086775,
    blocks: [
      [-1.76, .825, -.065, 4.42, 1.65, .09, pine],
      [2.83, .825, -.065, 2.26, 1.65, .09, pine],
      [.32, .825, -.69, .075, 1.65, 1.2, pine],
      [.35, 1.16, -17.91, 7.72, 2.32, .17, lime],
      [-2.26, .8, -4.13, .39, 1.6, .39, 0x695343],
      [2.71, .8, -7.86, .34, 1.6, .34, 0x695343],
    ],
    dress: garden,
  },
  {
    name: 'Almagro', x: 2836.965, z: -837.395, yaw: -.510315,
    blocks: [], dress: almagro,
  },
  {
    name: 'Salmerón', x: 2985.973, z: -603.214, yaw: -2.635418,
    blocks: [
      wing(-8.88, -5.42, 0, 3.28, 3.63),
      wing(-5.42, -1.08, 0, 5.42, 3.63),
      wing(1.05, 6.78, 0, 5.49, 2.98),
      [0, 2.81, -.12, 2.15, .66, .24, lime],
    ],
    dress: salmeron,
  },
  {
    name: 'La Vega · norte', x: 2437.509, z: 1377.473, yaw: -1.503899,
    blocks: [wing(1.04, 3.94, 0, 7.65, 3.23)],
    dress: (f) => garageWall(f, 1.04, 3.94, 0, 7.65, 3.23, pine),
  },
  {
    name: 'La Vega · sur', x: 2438.525, z: 1392.378, yaw: -1.502552,
    blocks: [
      wing(-6.34, -1.08, 0, 5.39, 3.24),
      wing(2.34, 8.08, .83, 5.39, 2.97),
      wing(1.08, 2.34, 2.14, 5.39, 2.97),
    ],
    dress: (f) => {
      garageWall(f, -6.34, -1.08, 0, 5.39, 3.24, bone);
      garageWall(f, 2.34, 8.08, .83, 5.39, 2.97, pine);
      f.box(1.71, .285, -2.12, 1.26, .57, .06, granite);
      f.box(1.71, 3, -2.15, 1.32, .085, .27, bone);
    },
  },
];

export function linderosSolids(): Part[] {
  return sites.concat(tapias,leon).flatMap(({ x, z, yaw, blocks, breakaway }) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return blocks.map(([u, y, v, w, h, d], index): Part => ({
      x: x + c * u + s * v, z: z - s * u + c * v, y, w, h, d, ry: yaw,
      fixed: true, color: '#dedacd', surface: 'stone',
      breakaway: breakaway?.(index),
    }));
  });
}

export function linderos(data: Valley, mobile: boolean, canopy: T.Texture, masks?: Masking): T.Group[] {
  const groups: T.Group[] = [];
  for (const { name, x, z, yaw, blocks, dress, custom, shell, distant, blind } of sites.concat(tapias,leon)) {
    const root = new T.Group(), f = new Yard(), leaves: Spray[] = [];
    if (dress === almagro) {
      if (!data.tiles[35489]?.[0].some((row) => row[4] === almagroId)) continue;
      root.userData.shellId = almagroId;
    }
    root.name = 'Linderos · ' + name;
    root.position.set(x, 0, z);
    root.rotation.y = yaw;
    if (shell !== undefined) root.userData.shellId = shell;
    if (!custom && dress !== garden) for (const block of blocks) f.box(...block);
    const slices: Slice[] = [];
    dress(f, leaves, mobile, slices);
    // Place the moving leaf at the end of the detailed range. The same
    // vertex buffer, material and shadow pass also hold the cheap silhouette.
    const leafStart=f.pos.length/3;
    if (blind) {
      f.place();
      const [x,lintel,z,width]=blind;
      f.box(x,lintel*.5,z,width,lintel,.038,0xa9aea3,16);
      f.box(x,.034,z+.013,width,.059,.079,0x535751,zinc);
    }
    const leafEnd=f.pos.length/3;
    const detailed=f.ids.length;
    distant?.(f);
    const furniture = furnish(root, f, leaves, canopy, mobile, custom);
    masks?.indexed(furniture, slices);
    if (distant) {
      const sparse=f.ids.length-detailed;
      furniture.geometry.setDrawRange(0,detailed);
      root.userData.silhouette = (near:boolean) => {
        furniture.geometry.setDrawRange(near ? 0 : detailed, near ? detailed : sparse);
      };
    }
    if (blind) {
      const top=blind[1], phase=root.userData.tick;
      const pos=furniture.geometry.getAttribute('position') as T.BufferAttribute;
      const original=Float32Array.from({length:leafEnd-leafStart},(_,i)=>pos.getY(leafStart+i));
      let last=-1;
      root.userData.tick = (time:number, dusk:number) => {
        phase(time,dusk);
        if(furniture.geometry.drawRange.start!==0)return;
        const closed = T.MathUtils.smoothstep(dusk,.48,.68);
        if(last===closed)return;
        last=closed;
        for(let i=leafStart;i<leafEnd;i++) pos.setY(i,top+(original[i-leafStart]-top)*closed);
        pos.clearUpdateRanges();
        pos.addUpdateRange(leafStart*3,(leafEnd-leafStart)*3);
        pos.needsUpdate=true;
      };
      root.userData.tick(0,0);
    }
    groups.push(root);
  }
  return groups;
}

function garage(f: Yard, x: number, z: number, w: number, colour: number) {
  f.box(x, 1.21, z + .021, w + .105, 2.42, .05, 0x534f46);
  f.box(x, 1.19, z + .057, w, 2.33, .036, colour, zinc);
  for (let i = 1; i < 17; i++)
    f.box(x + w * (i / 17 - .5), 1.19, z + .082, .022, 2.28, .025, colour, zinc);
  for (const y of [.109, 1.82, 2.315]) f.box(x, y, z + .097, w, .059, .037, colour, zinc);
  f.box(x + w * .297, 1.02, z + .11, .129, .064, .052, 0x393e3b, zinc);
  f.box(x, 2.485, z + .072, w + .239, .079, .241, bone);
}

function coping(f: Yard, left: number, right: number, z: number, h: number, d: number) {
  const x = (left + right) / 2, w = right - left;
  f.box(x, h + .018, z - d / 2, w, .04, d, 0xa57b63, stone);
  f.box(x, h - .056, z + .024, w, .112, .062, 0xb9b2a6);
  f.box(x, h + .109, z, w, .227, .168, lime);
  f.box(x, h + .232, z, w + .033, .058, .253, bone);
}

function garageWall(f: Yard, left: number, right: number, d: number, back: number, h: number, tint: number) {
  const x = (left + right) / 2, w = right - left;
  coping(f, left, right, -d, h, back - d);
  f.box(x, .286, -d + .005, w, .572, .046, granite);
  f.box(x, .575, -d + .024, w, .037, .033, 0xb8b7b0);
  garage(f, x, .026 - d, Math.min(3.13, w - .386), tint);
  if (w > 4) {
    const u = left + .407;
    f.panel(u, 2.34, .018 - d, .41, .242, 0x423e38);
    for (let i = 0; i < 4; i++) f.box(u, 2.23 + i * .061, .041 - d, .426, .029, .054, bone);
  }
}

function grille(f: Yard, x: number, y: number, z: number, w: number, h: number, bars: number) {
  // Deep reveals shade the translucent-looking glass without another pass.
  f.box(x, y, z, w + .157, h + .139, .069, 0x7d7771);
  f.panel(x, y, z + .037, w + .072, h + .066, 0x302e2c);
  for (const s of [-1, 1]) {
    const u = x + s * w * .25;
    f.panel(u, y, z + .044, w / 2 - .029, h, 0x455158);
    f.panel(u, y + h * .337, z + .05, w / 2 - .023, h * .322, bone);
    f.box(x + s * (w * .5 + .032), y, z + .074, .059, h + .089, .111, bone);
    f.box(x, y + s * h * .334, z + .169, w + .113, .035, .032, bars, zinc);
  }
  f.box(x, y - h / 2 - .048, z + .092, w + .262, .076, .312, bone);
  const count = Math.ceil(w / .122);
  for (let i = 0; i <= count; i++) {
    const u = x + w * (i / count - .5);
    f.box(u, y, z + .157, .018, h + .061, .018, bars, zinc);
    if (i % 2) f.box(u, y, z + .157, .043, .075, .043, bars, zinc);
  }
}

function almagro(f: Yard) {
  // The cut, lintel and load-bearing walls belong to the destructible
  // shell. Keep all applied finishes outside its 1.42 m open threshold.
  const grey = 0xb4b3ad, sand = 0xc6b399, white = 0xf1eee2;
  for (const s of [-1, 1]) {
    const x = s * 1.868;
    f.box(x, 1.145, .05, 2.295, 2.29, .101, grey);
    f.box(x, .393, .113, 2.295, .786, .059, sand);
    f.box(x, .786, .143, 2.295, .049, .063, 0xd8c6ae);
    for (let i = 0; i < 3; i++)
      f.panel(s * (1.11 + .758 * i), .402, .144, .743, .694, i === 1 ? 0xbfab93 : 0xcbb89d);
    f.box(.751 * s, 1.159, .143, .075, 2.318, .253, 0xb1a190);
    f.box(.786 * s, 1.161, .275, .083, 2.322, .043, bone);
    f.box(.714 * s, 1.143, .047, .035, 2.276, .086, 0x584737, timber);
    grille(f, s * 1.508, 4.473, .137, 1.19, 1.214, white);
  }
  f.box(0, 4.195, .05, 6.03, 3.81, .101, grey);
  f.box(0, 2.357, .157, 1.687, .119, .263, bone);
  f.box(0, .084, .268, 1.563, .168, .564, 0xc8bcac);
  f.box(0, .157, .279, 1.614, .041, .614, 0xe7dcca);
  f.box(0, 3.018, .117, 6.046, .114, .134, bone);
  f.box(0, 6.073, .06, 6.114, .147, .342, white);
  f.box(0, 5.943, .123, 6.056, .076, .152, 0x867f76);
  garage(f, -1.888, .154, 1.914, white);
  grille(f, 1.861, 1.623, .139, 1.273, 1.294, white);
  f.box(1.02, 1.34, .164, .095, .188, .047, 0x69625b, zinc);
  f.box(1.02, 1.3, .193, .039, .035, .012, bone);
  f.rod([2.894, .047, .197], [2.894, 5.952, .197], .054, 0x928e87, zinc);
}

function salmeron(f: Yard) {
  const black = 0x262725, walnut = 0x6a422d;
  for (const [left, right, h, depth] of [[-8.88, -1.08, 3.63, 3.28], [1.05, 6.78, 2.98, 5.49]]) {
    const x = (left + right) / 2;
    coping(f, left, right, 0, h, depth);
    f.box(x, .414, .018, right - left, .828, .044, granite);
    f.box(x, .842, .042, right - left, .05, .054, 0xbbb8ae);
    f.box(x, .116, .053, right - left, .232, .044, 0x706f6a);
  }
  f.box(-3.25, 3.648, -4.35, 4.34, .04, 2.14, 0xa57b63, stone);
  for (const x of [-7.21, -3.384, 2.508, 5.297])
    grille(f, x, 1.718, .027, 1.31, 1.451, black);
  f.box(0, .079, .091, 2.122, .158, .61, 0xafa396);
  f.box(0, 2.504, .01, 2.157, .12, .286, walnut, timber);
  f.box(0, 2.861, .027, 2.142, .067, .209, bone);
  for (const s of [-1, 1]) {
    // Fold the leaves back against the jambs to lead to the old door.
    const x = s * .999;
    f.box(x, 1.292, -.43, .074, 2.284, .976, walnut, timber);
    f.box(x, 1.293, .066, .116, 2.3, .12, 0x88563b, timber);
    for (const y of [.612, 1.794]) {
      f.box(.949 * s, y, -.426, .031, .793, .739, 0x513627, timber);
      f.box(.928 * s, y, -.426, .021, .697, .655, 0x865637, timber);
    }
    f.box(.904 * s, 1.19, -.821, .079, .047, .19, 0xc5a367, zinc);
    f.box(1.011 * s, 1.344, -3.165, .023, 2.688, 4.492, 0xd2c7af);
  }
}

function meshPanel(f: Yard, width: number, bottom: number, mobile: boolean) {
  const pitch = mobile ? .218 : .134, top = 1.64, length = (top - bottom) * .685;
  const wire = 0x637466;
  for (const y of [bottom, top])
    f.box(0, y, 0, width, .032, .034, pine, zinc);
  // Clip the two families of diamond wires at the four frame edges.
  for (const s of [-1, 1]) for (let start = -length; start < width; start += pitch) {
    const a = Math.max(0, start), b = Math.min(width, start + length);
    if (b - a < .005) continue;
    const x = s * (a - width / 2), u = s * (b - width / 2);
    const y = bottom + (a - start) / .685, v = bottom + (b - start) / .685;
    const z = .004 * s, r = mobile ? .0055 : .0039;
    f.quad([x-r,y,z], [x+r,y,z], [u+r,v,z], [u-r,v,z], wire, zinc);
  }
  const spans = Math.ceil(width / 2.24);
  for (let i = 0; i <= spans; i++) {
    const x = width * (i / spans - .5);
    f.rod([x, bottom - .012, 0], [x, 1.666, 0], .032, pine, zinc);
    f.rod([x, 1.661, 0], [x, 1.703, 0], .041, 0x587362, zinc, .018);
  }
}

function garden(f: Yard, heads: Spray[], mobile: boolean) {
  f.box(.35, 1.16, -17.91, 7.72, 2.32, .17, lime);
  f.box(.35, 2.328, -17.91, 7.8, .079, .252, bone);
  f.box(.074, .039, -8.986, 7.24, .081, 17.65, 0x757949);
  f.box(1.079, .087, -8.969, 1.188, .039, 17.562, 0xb1a190, stone);
  for (const [x, w] of [[-1.76, 4.42], [2.83, 2.26]]) {
    f.place(x, -.065);
    f.box(0, .159, 0, w, .318, .157, 0x264f3e);
    f.box(0, .32, 0, w, .048, .195, 0x506959);
    meshPanel(f, w, .348, mobile);
  }
  f.place(.32, -.69, Math.PI / 2);
  meshPanel(f, 1.2, .14, mobile);
  f.rod([-.57, .15, .017], [.57, 1.63, .017], .017, pine, zinc);
  f.box(-.526, 1.021, -.06, .193, .033, .094, 0xa1987a, zinc);
  f.place();

  for (const [x, z, h, r] of [[-2.26, -4.13, 6.93, .196], [2.71, -7.86, 8.19, .172]]) {
    f.rod([x, .058, z], [x + .082, h * .826, z], r, 0x6a543f, bark, .048, 8);
    const count = mobile ? 6 : 9;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1), a = i * 2.4 + z;
      const w = 1.942 - 1.29 * t * t, y = 1.61 + (h - 2.16) * t;
      const dx = Math.cos(a) * w, dz = Math.sin(a) * w;
      heads.push([x + dx * .089, y, z + dz * .087, w, w * 1.239, w * .935, a, i % 2 ? 0x8db69a : 0x749e86]);
      if (!mobile && i < count - 2) {
        f.rod([x, y - .42, z], [x + dx * .32, y, z + dz * .32], .044, 0x6e5542, bark, .012, 5);
        heads.push([x + dx * .346, y, z + dz * .346, w * .494, w * .809, w * .507, a, 0xb0cb89]);
      }
    }
  }
  for (const [a, b] of [[-3.68, -.181], [2.27, 3.787]]) {
    for (let x = a; x < b; x += mobile ? .572 : .37) {
      const h = 1.067 + .758 * Math.sin(x * 2.62 + .61);
      heads.push([x, .651, -.493, .957, .87, .87, x, 0xa7c873]);
      heads.push([x, h + .245, -.113, .772, .795, .422, .27, 0xbad18b]);
      f.rod([x, .249, -.295], [x + .077, h + .23, -.079], .023, 0x755b37, bark, .007, 4);
    }
  }
}
