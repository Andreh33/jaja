import type { Part } from '../city';
import { rosarioPaving, rosarioDeck, rosarioLevel, rosarioWalls } from './rosario';
import type { Yard } from './puebla';

// All coordinates are metres from the fountain, +X east, +Z south. The outline
// follows PNOA MA. The Diputación's accessibility guide (sitio_3142) documents
// the guarded ramp, the 2025 municipal photo P1000099 shows the stone retaining
// wall. The metre-scale IGN surface confirms the raised centre but cannot
// resolve individual steps. Rises, counts and ramp placement are estimates.
export const plazaLevel = 0.626;
export const plazaLift = plazaLevel - 0.07;
export const fountainSides = (mobile: boolean) => (mobile ? 48 : 84);
const kerb = 0.095;
const platform = [
  [-13.7, -20.4],
  [15.3, -17.2],
  [19.1, -13.1],
  [16.3, 14.4],
  [12.3, 18.75],
  [-15.1, 15.8],
  [-19.7, 10.8],
  [-16.81, -16.87],
];
const walks = [
  [
    -53.43, 8.979, -53.43, 7.523, -26.44, 7.295, -25.03, 8.902, -27.871, 27.991, -29.46, 29.194, -36.817,
    28.234, -36.722, 27.078, -29.27, 27.899, -26.51, 8.995,
  ],
  [
    -27.77, 61.234, -28.739, 61.082, -24.713, 26.957, -23.433, 25.573, -15.521, 25.605, -9.655, 27.121,
    -0.637, 27.817, 7.412, 27.331, 8.565, 28.846, 9.306, 36.191, 7.917, 36.316, 7.446, 28.879, -0.638, 29.571,
    -9.613, 28.712, -23.445, 27.133,
  ],
  [
    17.618, 28.145, 16.228, 28.133, 16.546, 22.415, 19.67, 19.057, 35.105, 20.358, 36.219, 21.905, 35.545,
    28.912, 34.442, 28.922, 34.882, 21.928, 20.456, 20.649, 17.868, 23.109,
  ],
  [
    38.23, 29.045, 36.997, 29.088, 37.75, 22.239, 39.136, 20.982, 49.234, 21.968, 52.528, 24.734, 51.611,
    25.568, 49.181, 23.449, 39.174, 22.481,
  ],
  [
    54.363, 16.033, 52.177, 17.345, 42.92, 16.458, 34.83, 11.449, 31.623, 9.33, 30.284, -3.907, 28.087,
    -17.057, 29.598, -17.265, 31.837, -4.19, 33.8, 8.125, 39.287, 7.578, 39.277, 8.292, 44.811, 7.457, 46.552,
    7.153, 48.441, 12.973, 50.066, 12.417, 51.122, 16.402,
  ],
  [
    -14.443, -40.87, -15.724, -26.931, 3.442, -25.289, 25.779, -22.422, 42.878, -22.345, 42.906, -20.806,
    25.729, -20.899, 3.353, -23.622, -15.985, -25.283, -17.014, -26.817, -15.763, -41.023,
  ],
  [
    -57.891, 2.354, -30.464, 2.033, -28.277, 1.362, -27.632, 0.008, -27.728, -4.72, -25.571, -17.703, -22.132,
    -33.145, -20.695, -32.953, -24.186, -17.483, -26.21, -4.633, -26.121, 0.189, -27.107, 2.307, -30.306,
    3.399, -57.899, 3.773,
  ],
];

type Step = readonly [width: number, front: number, top: number, bottom: number];
function axis(a: number, b: number, u: number, v: number) {
  const yaw = Math.atan2(v - b, u - a);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return {
    a,
    b,
    yaw,
    c,
    s,
    point(x: number, z: number): [number, number] {
      return [a + c * x - s * z, b + s * x + c * z];
    },
    along(x: number, z: number) {
      return (x - a) * c + (z - b) * s;
    },
    depth(x: number, z: number) {
      return (z - b) * c - (x - a) * s;
    },
  };
}
function entry(face: [number, number, number, number], steps: Step[]) {
  const [a, b, u, v] = face;
  return { ...axis((a + u) / 2, (b + v) / 2, u, v), face, steps };
}
export const townHall = entry(
  [-29.21, 27.85, -26.44, 8.86],
  [
    [2.81, 1.269, 0.2075, 0.04],
    [2.67, 0.789, 0.3225, 0.2075],
  ],
);
export const churchDoor = entry([46.605, 7.389, 48.456, 13.088], [[3.607, 0.768, 0.1825, 0.0095]]);
const stairDepth = 0.42;
const landing = 0.046;
const rise = (plazaLevel - landing) / 4;
const rampLength = 7.3;
const sides = platform.map(([x, z], i) => {
  const [u, v] = platform[(i + 1) % platform.length];
  const length = Math.hypot(u - x, v - z);
  const openings =
    i === 1
      ? [
          [0.26, 2.01, rampLength],
          [2.28, 5.25, 3 * stairDepth],
        ]
      : i === 3
        ? [[0.62, 5.25, 3 * stairDepth]]
        : i === 5
          ? [[2, 6.17, 3 * stairDepth]]
          : i === 7
            ? [[0.25, 2.41, 3 * stairDepth]]
            : [];
  return { ...axis(x, z, u, v), length, openings };
});
const outline: number[] = [];
for (const side of sides) {
  outline.push(side.a, side.b);
  for (const [u, v, length] of side.openings)
    outline.push(
      ...side.point(u, 0),
      ...side.point(u, length),
      ...side.point(v, length),
      ...side.point(v, 0),
    );
}

function contains(p: number[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i])
      inside = !inside;
  return inside;
}
function level(length: number, d: number) {
  return length === rampLength
    ? landing + ((plazaLevel - landing) * d) / length
    : landing + (1 + Math.floor(d / stairDepth)) * rise;
}
export function sueloPuebla(x: number, z: number): number {
  if (x > 55) return rosarioLevel(x,z);
  if (x < -58 || z < -42 || z > 62) return 0;
  if (Math.abs(x) < 20 && Math.abs(z) < 21) {
    for (const s of sides) {
      const d = s.depth(x, z);
      if (d < 0) return 0;
      if (d >= rampLength || !s.openings.length) continue;
      const u = s.along(x, z);
      for (const [left, right, length] of s.openings)
        if (u >= left && u <= right && d < length) return level(length, d);
    }
    const radius2 = x * x + z * z;
    if (radius2 < 5.08 ** 2 && radius2 > 4.46 ** 2) return plazaLift + (radius2 > 4.86 ** 2 ? 0.149 : 0.136);
    return plazaLevel;
  }
  const entry = x < 0 ? townHall : churchDoor;
  const d = entry.depth(x, z),
    u = Math.abs(entry.along(x, z));
  if (d > 0)
    for (let i = entry.steps.length - 1; i >= 0; i--) {
      const [width, depth, top] = entry.steps[i];
      if (u <= width / 2 && d <= depth) return top;
    }
  const shared = rosarioLevel(x,z);
  if(shared) return shared;
  return walks.some((path) => contains(path, x, z)) ? kerb : 0;
}

// Leave the four chamfered entrances open. This also keeps cars from
// silently driving through the raised gardens along the long sides.
export function murosPuebla(x: number, z: number): Part[] {
  const result: Part[] = [];
  for (const side of sides) {
    function wall(u: number, d: number, w: number, b: number, h: number) {
      const [px, pz] = side.point(u, d);
      result.push({
        x: x + px,
        z: z + pz,
        y: h / 2,
        w,
        d: b,
        h,
        ry: -side.yaw,
        color: '#aaa095',
        surface: 'stone',
        fixed: true,
      });
    }
    let at = 0;
    for (const [left, right, length] of side.openings) {
      if(side===sides[3]) for (const u of [left-.224,right+.224])
        wall(u,.21,.418,.418,plazaLevel+.73);
      wall((at + left) / 2, 0.087, left - at, 0.175, plazaLevel);
      for (const u of [left - 0.045, right + 0.045])
        wall(u, length / 2, 0.095, length, length === rampLength ? plazaLevel + 0.865 : plazaLevel);
      at = right;
    }
    wall((at + side.length) / 2, 0.087, side.length - at, 0.175, plazaLevel);
  }
  result.push(...rosarioWalls(x,z));
  return result;
}

// Granite nosings use an actual bevel. The fillets and joints are part of
// the tread, never a decal competing with its depth buffer.
function tread(
  f: Yard,
  left: number,
  right: number,
  front: number,
  back: number,
  top: number,
  bottom: number,
) {
  const bevel = 0.016;
  const ridge = 0.042;
  const span = (z: number, h: number, b: number, y: number, col: number, k = 17) =>
    f.quad([right, h, z], [left, h, z], [left, y, b], [right, y, b], col, k);
  span(front, bottom, front, top - ridge, 0xa09481);
  span(front, top - ridge, front, top - ridge + 0.011, 0x645d51);
  span(front, top - ridge + 0.011, front, top - bevel, 0xb3a99a);
  span(front, top - bevel, front + bevel, top, 0xd4cbbd);
  span(front + bevel, top, front + ridge, top, 0xcac1b2);
  span(front + ridge, top, back, top, 0xb9ad9b);
}
export function thresholdSteps(f: Yard, entry: typeof townHall) {
  // Façade local +Z faces the street; reverse to construct an inward stair.
  f.place(entry.a, entry.b, entry.yaw + Math.PI);
  for (const [width, depth, top, bottom] of entry.steps) {
    const x = width * 0.5;
    tread(f, -x, x, -depth, 0, top, bottom);
    for (const u of [-x, x])
      f.quad(
        [u, bottom, -depth],
        [u, top - 0.016, -depth],
        [u, top, -depth + 0.016],
        [u, top, 0],
        0xafa591,
        17,
      );
    for (const u of [-x, x])
      f.quad([u, bottom, -depth], [u, top, 0], [u, bottom, 0], [u, bottom, -depth], 0xafa591, 17);
  }
  f.face(...entry.face);
}
function retaining(f: Yard, left: number, right: number) {
  const stone = plazaLevel - 0.076;
  f.panel((left + right) * 0.5, (stone - 0.035) * 0.5, 0, right - left, stone + 0.035, 0x9b9182, 16);
  f.panel((left + right) * 0.5, stone + 0.038, 0, right - left, 0.076, 0xc7c0b2, 17);
}
// Stone newel posts flanking the stair opposite Rosario. P50 shows
// inset polychrome tiles and low coping extending back to the gardens.
function stairPiers(f:Yard,left:number,right:number) {
  for (const u of [left-.224,right+.224]){
    const stone=0xb7aa96;
    f.box(u,plazaLevel+.065,.221,.436,.154,.456,0xd4c9b4,17);
    f.box(u,plazaLevel+.362,.218,.392,.496,.398,stone,16);
    f.box(u,plazaLevel+.612,.214,.451,.065,.454,0xcac1b2,17);
    const top=plazaLevel+.639;
    const edge=.226;
    for (let i=0;i<4;i++){
      const points=[[u-edge,.214-edge],[u+edge,.214-edge],[u+edge,.214+edge],[u-edge,.214+edge]];
      const [x,z]=points[i], [s,t]=points[(i+1)%4];
      f.quad([x,top,z],[s,top,t],[u,top+.121,.214],[u,top+.121,.214],stone,17);
    }
    const y=plazaLevel+.362;
    f.panel(u,y,.007,.277,.358,0x64666a);
    f.panel(u,y,.001,.258,.334,0xf4f0e2);
    f.panel(u,y,-.002,.175,.172,0x344c89);
    f.panel(u,y+.041,-.005,.168,.081,0x9d2935);
    f.panel(u,y+.115,-.009,.143,.029,0xd9a34b);
    f.panel(u,y-.024,-.009,.051,.097,0xecc75e);
    for(const s of [-1,1]) f.panel(u+s*.061,y+.03,-.008,.032,.066,0xe7d994);
    f.box(u,plazaLevel+.034,.946,.436,.072,1.097,0xcdbfa9,17);
  }
}

function access(f: Yard, left: number, right: number, length: number) {
  const ramp = length === rampLength;
  const col = 0xbcb2a3;
  if (ramp) {
    f.quad(
      [right, landing, 0],
      [left, landing, 0],
      [left, plazaLevel, length],
      [right, plazaLevel, length],
      col,
      19,
    );
    f.panel((left + right) / 2, landing / 2, 0, right - left, landing, col, 17);
  } else {
    for (let i = 0; i < 3; i++)
      tread(
        f,
        left,
        right,
        i * stairDepth,
        (i + 1) * stairDepth,
        landing + rise * (i + 1),
        i === 0 ? -0.035 : landing + rise * i,
      );
    f.panel((left + right) / 2, plazaLevel - rise / 2, length, right - left, rise, 0xa09481, 17);
  }
  for (const x of [left, right]) {
    f.quad([x, 0, 0], [x, plazaLevel, 0], [x, plazaLevel, length], [x, 0, length], 0x9b9182, 16);
    if (!ramp) continue;
    const u = x + (x === left ? -0.065 : 0.065);
    const iron = 0x6a6b63;
    for (let i = 0; i <= 7; i++) {
      const d = (i * (length - 0.22)) / 7 + 0.11;
      f.rod([u, plazaLevel, d], [u, plazaLevel + 0.865, d], 0.027, iron, 11, 0.026, 7);
      f.rod([u, plazaLevel + 0.86, d], [u, plazaLevel + 0.928, d], 0.044, iron, 11, 0.008, 7);
    }
    for (const y of [0.11, 0.43, 0.84])
      f.rod(
        [u, plazaLevel + y, 0.11],
        [u, plazaLevel + y, length - 0.11],
        y === 0.84 ? 0.032 : 0.019,
        iron,
        11,
      );
    for (let i = 1; i < 42; i++) {
      if (i % 6 === 0) continue;
      const d = (i * (length - 0.22)) / 42 + 0.11;
      f.rod([u, plazaLevel + 0.11, d], [u, plazaLevel + 0.84, d], 0.011, iron, 11, 0.011, 4);
    }
    for (const y of [0.69, 0.905]) {
      const h = x + (x === left ? 0.073 : -0.073);
      f.rod([h, landing + y, 0.11], [h, plazaLevel + y, length - 0.11], 0.026, 0x9c9b92, 11, 0.026, 8);
      for (const [d, b] of [
        [0.11, landing],
        [length - 0.11, plazaLevel],
      ])
        f.rod([h, b + y, d], [u, b + y, d], 0.026, iron, 11);
    }
  }
}
export function plazaPaving(f: Yard, mobile = false) {
  f.place();
  for (const w of walks) f.prism(w, -0.04, kerb, 0xc3b9ab, 18);
  rosarioPaving(f);
  const n = fountainSides(mobile);
  const hole = Array.from({ length: n }, (_, i) => {
    const angle = (i * 2 * Math.PI) / n;
    return [5.08 * Math.cos(angle), 5.08 * Math.sin(angle)];
  }).flat();
  f.ground(outline, plazaLevel, 0xc69b89, 7, [hole]);
  for (const edge of sides) {
    f.place(edge.a, edge.b, edge.yaw);
    let u = 0;
    for (const [left, right, length] of edge.openings) {
      retaining(f, u, left);
      access(f, left, right, length);
      if(edge===sides[3])stairPiers(f,left,right);
      u = right;
    }
    retaining(f, u, edge.length);
  }
  for (const [x, z, r, w, top = .039] of [
    [-13.64, -20.52, 1.73, 9.3],
    [20.18, -16.95, -0.71, 8.86],
    [14.78, 18.6, -0.72, 6.4],
    [-20.39, 12.7, 0.194, 9.32],
    [-32.08, 4.52, 1.566, 4.65],
    [33.74, 16.19, 1.823, 6.26, rosarioDeck+.006],
  ]) {
    f.place(x, z, r);
    for (let i = 0.47; i < w; i += 0.872) {
      const x = i - w * 0.5 - 0.214;
      f.ground([x, -1.995, x + 0.427, -1.995, x + 0.427, 1.995, x, 1.995], top, 0xe3dece, 20);
    }
  }
}
