import * as T from 'three';
import type { Part, Place } from '../city';
import { hatch, varnish, wheelBase } from './mercadona';
import { Yard } from './puebla';
import { reflectedSky } from '../horizon/reflected';
import { stops } from './rail-corridor';
import { molinoCars, parking } from './molino-aparcamiento';

// PNOA Máxima Actualidad + Catastro 13331–13333. Architectural reference:
// Zarateman, 1 August 2024, Montijo Estación de Adif (1, 4) and Montijo-El
// Molino (2), Wikimedia Commons. No photographic surfaces are distributed.
// Coordinates in the station frame: X east along the rails, Z to the town.
type Stop = (typeof stops)[number];
export const railEdge = 1.79,
  railDeck = 0.608;
const { sin, cos, PI } = Math;
const H = railDeck,
  grey = 0x9ca4a7,
  cream = 0xf5f2e9,
  ochre = 0xc58b28,
  ink = 0x202c3b,
  iron = 0x363e48,
  glass = 0x42596a;
const sides = [-1, 1];
// Centred on the painted parking bays, facing the street entrance.
const forecourt = [
  [-4, 0x24303a],
  [-2, 0xa5a6a6],
  [-1, 0xe2c945],
  [2, 0xe3dfd6],
  [4, 0x71352f],
].map(([bay, tint]) => ({
  x: -0.88 + Math.sign(bay) * (6.6 + (Math.abs(bay) - 0.5) * 2.58),
  z: 18.91,
  tint,
}));
const east = (s: Stop) => s.yaw - PI * 0.5;
function world(s: Stop, u: number, v: number) {
  const a = east(s);
  return { x: s.x + u * cos(a) + v * sin(a), z: s.z - u * sin(a) + v * cos(a) };
}
export const railPlaces = (): Place[] =>
  stops.map((s) => ({
    id: 'vega-tren-' + s.id,
    name: s.id === 'molino' ? 'Montijo-El Molino' : 'Estación de Montijo',
    zone: 'Montijo',
    // Face down the platform so the full front cab is in view on arrival.
    ...world(s, -36, s.id === 'molino' ? 4.32 : 4.93),
    y: H,
    yaw: east(s) + (s.id === 'molino' ? -1.716 : -1.2),
    hint: s.id === 'montijo' ? 'Andén 1 · Regional a Central' : 'Andén 1 · Central y Montijo',
  }));

type Label = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  text: string;
  back?: boolean;
  clock?: boolean;
  across?: boolean;
};
// All signs including the enamel dial use one local atlas and one draw call.
function nameplates(parent: T.Group, labels: Label[], mobile: boolean) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  const width = mobile ? 512 : 1024,
    cell = width / 5;
  const rows = Array.from(new Set(labels.map((l) => l.text)));
  canvas.width = width;
  canvas.height = Math.ceil(cell * rows.length);
  const g = canvas.getContext('2d');
  if (!g) return;
  for (const [i, t] of rows.entries()) {
    g.save();
    g.translate(0, i * cell);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (t === 'clock') {
      g.translate(width / 2, cell / 2);
      g.scale(cell / 2, cell / 2);
      g.fillStyle = '#252e39';
      g.beginPath();
      g.arc(0, 0, 0.997, 0, 2 * PI);
      g.fill();
      g.fillStyle = '#f9f8ee';
      g.beginPath();
      g.arc(0, 0, 0.87, 0, 2 * PI);
      g.fill();
      g.fillStyle = '#1f2c37';
      g.font = 'bold .19px Arial';
      for (let q = 1; q <= 60; q++) {
        const a = (q * PI) / 30;
        g.save();
        g.rotate(a);
        g.fillRect(-0.01, -0.854, 0.02, q % 5 ? 0.046 : 0.1);
        g.restore();
        if (q % 5 === 0) g.fillText(String(q / 5), sin(a) * 0.64, -cos(a) * 0.64);
      }
      for (const [a, d] of [
        [-1.11, 0.48],
        [0.82, 0.77],
      ]) {
        g.save();
        g.rotate(a);
        g.fillRect(-0.032, -d, 0.064, d + 0.115);
        g.restore();
      }
    } else if (t === 'MONTIJO\nEL MOLINO') {
      g.fillStyle = '#414c58';
      g.fillRect(0, 0, width, cell);
      g.fillStyle = '#f9fbfe';
      g.font = 'bold ' + Math.floor(cell * 0.326) + 'px Arial';
      g.scale(1.95, 1);
      g.fillText('MONTIJO', width / 3.9, cell * 0.312);
      g.fillText('EL MOLINO', width / 3.9, cell * 0.69);
    } else {
      g.fillStyle = '#293a4b';
      g.fillRect(0, 0, width, cell);
      g.fillStyle = '#038674';
      g.fillRect(0, 0, 0.049 * width, cell);
      g.fillStyle = '#f9fbfe';
      g.font = 'bold ' + Math.floor(cell * 0.55) + 'px Arial';
      g.fillText(t, width * 0.521, cell * 0.522, width * 0.904);
    }
    g.restore();
  }
  const atlas = new T.CanvasTexture(canvas);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (const l of labels) {
    const i = rows.indexOf(l.text),
      k = pos.length / 3,
      a = l.back ? 1 : -1;
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      if (l.across) pos.push(l.x, l.y + (dy * l.h) / 2, l.z - (a * dx * l.w) / 2);
      else pos.push(l.x + (a * dx * l.w) / 2, l.y + (dy * l.h) / 2, l.z);
      uv.push(0.5 + dx * (l.clock ? 0.1 : 0.499), 1 - ((i + 0.5 - dy * 0.497) * cell) / canvas.height);
    }
    ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  parent.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map: atlas, alphaTest: 0.47, toneMapped: false })));
}
function kit(s: Stop, f: Yard | undefined, mobile: boolean) {
  const town = s.id === 'montijo',
    length = s.end - s.start,
    back = town ? 6.08 : 7.45;
  const labels: Label[] = [],
    parts: Part[] = [];
  const solid = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    base = H,
    surface: Part['surface'] = 'stone',
  ) => {
    parts.push({
      ...world(s, x, z),
      w,
      d,
      h,
      ry: east(s),
      y: base + h * 0.5,
      surface,
      color: '#aaa18c',
      fixed: true,
    });
  };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, m = 0) =>
    f?.box(x, y, z, w, h, d, c, m);
  // Match the terrain shader's 10 m sampling grid. Large single quads
  // would otherwise cut below the street between their four corners.
  const paving = (x: number, z: number, w: number, d: number, top: number, col: number, coat: number) => {
    if (!f) return;
    const nx = Math.ceil(w / 4),
      nz = Math.ceil(d / 4);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const a = x - w / 2 + (w * i) / nx,
          b = x - w / 2 + (w * (i + 1)) / nx;
        const c = z - d / 2 + (d * j) / nz,
          e = z - d / 2 + (d * (j + 1)) / nz;
        f.quad([a, top, c], [a, top, e], [b, top, e], [b, top, c], col, coat);
      }
  };
  const slab = (x: number, z: number, w: number, d: number, top: number) => {
    solid(x, z, w, d, top, 0);
    const n = Math.ceil(w / 4);
    for (let i = 0; i < n; i++)
      box(x - w / 2 + ((i + 0.5) * w) / n, top * 0.5, z, w / n, top, d, 0xb9ae9f, 7);
  };
  const sign = (x: number, y: number, z: number, w: number, h: number, text: string, reverse = false) => {
    box(x, y, z, w + 0.048, h + 0.042, 0.092, iron);
    labels.push({ x, y, z: z + (reverse ? 0.048 : -0.048), w, h, text, back: reverse });
  };
  const title = town ? 'MONTIJO' : 'MONTIJO-EL MOLINO';
  slab(0, (railEdge + back) * 0.5, length, back - railEdge, H);
  // Tactile course, warning line and the contrasting nosing at the edge.
  for (const [offset, w, color] of town
    ? [
        [0.095, 0.19, 0xe4cca8],
        [0.37, 0.362, 0xa46c61],
        [0.731, 0.36, 0xf0e3c9],
        [0.982, 0.143, 0xe3ae35],
      ]
    : [
        [0.131, 0.262, 0xe7bd62],
        [0.369, 0.214, 0xa66458],
        [0.594, 0.236, 0xe5cc8a],
        [0.862, 0.3, 0xf2e5cf],
        [1.095, 0.166, 0xb77767],
      ]) {
    paving(0, railEdge + offset, length, w, H + 0.014, color, 7);
  }
  for (const i of sides) {
    const u = i * (length * 0.5 - 5.8),
      z = back - 0.52;
    sign(u, H + 2.03, z, town ? 2.36 : 3.37, 0.454, title);
    for (const a of sides) {
      const v = u + a * (town ? 1 : 1.55);
      f?.rod([v, H, z], [v, H + 2.29, z], 0.05, grey, 11);
      solid(v, z, 0.1, 0.1, 2.29);
    }
    for (const j of [1, 2, 3])
      slab(
        i * (length * 0.5 + 0.7 * j - 0.35),
        (back + railEdge) * 0.5,
        0.7,
        back - railEdge - 0.13,
        (H * (4 - j)) / 4,
      );
  }
  function bench(x: number, z: number) {
    solid(x, z, 1.9, 0.61, 0.89, H, 'wood');
    for (const a of sides) {
      const u = x + a * 0.81;
      f?.rod([u, H, z - 0.28], [u, H + 0.459, z - 0.158], 0.043, iron, 11);
      f?.rod([u, H, z + 0.25], [u, H + 0.888, z + 0.298], 0.042, iron, 11);
      f?.rod([u, H + 0.407, z - 0.27], [u, H + 0.407, z + 0.257], 0.036, iron, 11);
      f?.rod([u, H + 0.42, z - 0.204], [u, H + 0.643, z - 0.129], 0.024, grey, 11);
      f?.rod([u, H + 0.643, z - 0.129], [u, H + 0.68, z + 0.26], 0.024, grey, 11);
    }
    for (let j = 0; j < 5; j++) box(x, H + 0.464, z - 0.203 + j * 0.105, 1.89, 0.048, 0.095, 0x765844, 12);
    for (let j = 0; j < 4; j++)
      box(x, H + 0.556 + j * 0.091, z + 0.188 + j * 0.024, 1.89, 0.078, 0.049, 0x665145, 12);
  }
  const lights = town ? [-62, -43, -21, 21, 43, 62] : [-39, -17, 16, 42];
  for (const x of lights) {
    const z = town ? back - 0.84 : 3.72;
    solid(x, z, 0.148, 0.148, 4.87);
    f?.rod([x, H, z], [x, H + 4.74, z], 0.081, grey, 11, 0.046);
    f?.rod([x, H, z], [x, H + 0.31, z], 0.132, iron, 11, 0.094);
    f?.rod([x, H + 4.665, z], [x, H + 4.806, z], 0.13, 0xffefd7, 10, 0.354, 12);
    f?.rod([x, H + 4.806, z], [x, H + 4.93, z], 0.377, iron, 11, 0.07, 12);
  }
  for (const u of [-12.37, 12.37]) {
    const z = back - 0.71;
    solid(u, z, 0.43, 0.43, 0.94);
    f?.rod([u, H, z], [u, H + 0.845, z], 0.193, grey, 11, 0.218, 12);
    f?.rod([u, H + 0.842, z], [u, H + 0.866, z], 0.224, iron, 11, 0.224, 12);
    f?.rod([u, H + 0.86, z], [u, H + 0.96, z], 0.23, grey, 11, 0.151, 12);
    f?.rod([u, H + 0.96, z], [u, H + 0.964, z], 0.124, ink, 0, 0.124, 12);
  }
  function stair(x: number, z: number, w: number) {
    for (let i = 0; i < 3; i++) slab(x, z + 0.381 + i * 0.76, w, 0.76, (H * (3 - i)) / 4);
  }
  if (!town) {
    const mid = -4.76;
    // Double-sided board, perpendicular to the track, on galvanized legs.
    {
      const x = 24,
        z = 5.59;
      box(x, H + 2.03, z, 0.128, 0.81, 1.98, grey, 11);
      for (const side of sides) {
        const p = z + 0.937 * side;
        solid(x, p, 0.093, 0.093, 2.49);
        f?.rod([x, H, p], [x, H + 2.49, p], 0.047, grey, 11);
        labels.push({
          x: x + side * 0.067,
          y: H + 2.03,
          z,
          w: 1.886,
          h: 0.742,
          text: 'MONTIJO\nEL MOLINO',
          across: true,
          back: side > 0,
        });
      }
    }
    // Long green-edged station name on the screen, facing the tracks.
    for (const x of [-31.5, -28.5]) {
      solid(x, back - 0.28, 0.1, 0.1, 2.77);
      f?.rod([x, H, back - 0.28], [x, H + 2.77, back - 0.28], 0.059, grey, 11);
    }
    sign(-30, H + 2.39, back - 0.32, 3.8, 0.59, title);
    sign(mid + 3.46, H + 2.465, back - 0.065, 1.93, 0.386, 'Badajoz  →');
    for (let i = -49; i <= 49; i += 1) {
      box(i, H + 0.004, (back + railEdge + 1.18) * 0.5, 0.015, 0.009, back - railEdge - 1.18, 0x928982);
    }
    for (let i = 1; i <= 8; i++)
      paving(0, railEdge + 1.18 + i * 0.5, length, 0.012, H + 0.005, 0x948f88, 0);
    paving(0, back + 4.58, length, 9.17, 0.105, 0xb6b0a7, 7);
    solid(0, back + 4.58, length, 9.17, 0.105, 0);
    parking(f,solid,mobile);
    for (const x of [-21, 3.1, 22.17]) bench(x, back - 0.897);
    // Freestanding open shelter set back into the south-side screen.
    slab(mid, back + 1.711, 6.35, 3.422, H);
    for (const a of sides) {
      const x = mid + a * 3.1;
      solid(x, back + 1.714, 0.123, 3.405, 2.79);
      for (const z of [back, back + 3.377]) box(x, H + 1.414, z, 0.118, 2.828, 0.117, iron, 11);
      for (const h of [0.14, 1.21, 2.676]) box(x, H + h, back + 1.684, 0.084, 0.085, 3.34, grey, 11);
      for (let j = 0; j < 34; j++) box(x, H + 1.368, back + 0.12 + j * 0.096, 0.013, 2.54, 0.013, grey, 11);
    }
    solid(mid, back + 3.352, 6.18, 0.13, 2.79);
    box(mid, H + 1.42, back + 3.35, 6.19, 2.84, 0.12, 0x60757b, 4);
    solid(mid, back + 1.51, 6.55, 3.91, 0.163, H + 2.76);
    box(mid, H + 2.84, back + 1.51, 6.55, 0.163, 3.91, 0x668483, 11);
    box(mid, H + 2.735, back + 1.8, 1.55, 0.054, 0.14, 0xffefcf, 10);
    sign(mid, H + 2.13, back + 3.237, 3.53, 0.479, title);
    sign(mid, H + 2.146, back + 3.475, 3.8, 0.53, title, true);
    for (const i of sides) {
      box(mid + i * 2.15, H + 1.123, back + 3.435, 0.89, 1.44, 0.039, iron, 11);
      box(mid + i * 2.15, H + 1.123, back + 3.473, 0.797, 1.342, 0.04, cream, 1);
      for (let k = 0; k < 8; k++)
        box(
          mid + i * 2.15,
          H + 1.69 - k * 0.142,
          back + 3.511,
          0.632,
          k === 0 ? 0.092 : 0.023,
          0.047,
          k === 0 ? 0x038674 : iron,
        );
    }
    bench(mid, back + 2.83);
    for (const [lo, hi] of [
      [-50, mid - 3.18],
      [mid + 3.18, 7],
      [11, 38],
      [42, 50],
    ]) {
      const n = Math.round((hi-lo)/3.48), pitch=(hi-lo)/n, green=0x275947;
      solid((lo+hi)*.5,back,hi-lo,.268,3.126,0);
      for(let i=0;i<=n;i++){
        const x=lo+i*pitch;
        box(x,2.324,back,.089,1.629,.094,green,11);
        box(x,3.142,back,.116,.039,.118,0x537564,11);
        if(i===n)continue;
        const u=x+pitch*.5;
        box(u,.735,back,pitch,1.47,.261,0xefe9dc,1);
        box(u,.209,back+.128,pitch,.202,.028,0xc2b8a4,1);
        box(u,1.483,back,pitch,.097,.326,0xd7cfba,1);
        for(const y of [1.617,2.987])box(u,y,back,pitch,.055,.046,green,11);
        const bars=Math.ceil(pitch/(mobile?.189:.131));
        if(f)for(let k=1;k<bars;k++)f.panel(x+k*pitch/bars,2.338,back,.026,1.558,green,11);
      }
    }
    for (const x of [9, 40]) stair(x, back, 4);
  } else {
    // Surveyed three-volume plan. The main entry continues through the
    // vestibule to the platform. Keep both approaches unobstructed.
    const at = -0.88,
      depth = 9.59,
      front = back,
      rear = back + depth,
      center = front + depth / 2;
    const width = 27.22;
    paving(at, rear + 13.67, 48.5, 27.34, 0.142, 0x817e79, 12);
    for (const { x, z } of forecourt) {
      solid(x, z, 1.79, 4.18, 1.45, 0.142, 'steel');
      box(x, 0.145, z, 1.84, 0.006, 4.21, 0x494a48, 12);
      box(x, 0.151, z - 2.27, 1.57, 0.14, 0.133, 0xb7af97, 1);
    }
    // Grain silos behind the east wing, including conveyor gallery and lift head.
    const sx = 83,
      sz = 23;
    solid(sx, sz, 36, 13, 16.9, 0);
    box(sx, 0.67, sz, 36, 1.34, 13, 0xada595, 1);
    for (let i = 0; i < 8; i++) {
      const x = sx - 15.75 + i * 4.5;
      box(x, 8.94, sz, 4.485, 15.46, 12.95, 0xdedbc3, 1);
      box(x, 16.87, sz, 4.515, 0.16, 13.4, 0x827d70, 11);
      for (const side of sides) {
        box(x - 2.18, 8.84, sz + side * 6.53, 0.26, 15.93, 0.246, 0xc0bca8, 1);
        box(x, 15.97, sz + side * 6.488, 1.073, 0.552, 0.069, iron, 11);
        box(x, 1.92, sz + side * 6.49, 2.52, 2.61, 0.12, 0x646e6a, 5);
      }
    }
    box(sx, 17.42, sz, 36.03, 1.118, 2.216, 0xaaa79a, 11);
    for (const side of sides) {
      const x = sx + side * 16.84;
      box(x, 10.22, sz, 4.107, 20.44, 6.21, 0xd6cdb2, 1);
      box(x, 20.46, sz, 4.59, 0.188, 6.63, 0x81786b, 11);
      for (let j = 0; j < 6; j++)
        for (const dz of [-1.57, 0, 1.57])
          box(x + side * 2.081, 3.19 + 3.01 * j, sz + dz, 0.072, 0.67, 0.734, iron, 4);
    }
    solid(at, rear + 13.67, 48.5, 27.34, 0.142, 0);
    for (const a of sides)
      for (let i = 0; i < 5; i++) {
        box(at + a * (6.6 + i * 2.58), 0.147, rear + 3.24, 0.088, 0.011, 4.92, 0xd0a451);
      }
    // Side cornices follow the lower wings and wrap the two corners.
    for (const dir of sides) {
      const x = at + dir * (width / 2 + 0.033);
      box(x, H + 0.177, center, 0.081, 0.354, depth, ochre, 1);
      box(x, H + 4.167, center, 0.133, 0.182, depth, ochre, 1);
      for (const v of sides) {
        const z = center + v * 2.85;
        box(x, H + 1.725, z, 0.066, 2.38, 1.496, ochre, 1);
        box(x + dir * 0.043, H + 1.725, z, 0.036, 2.149, 1.283, glass, 4);
        for (let i = -3; i <= 3; i++)
          box(x + dir * 0.078, H + 1.725, z + 0.17 * i, 0.029, 2.153, 0.024, iron, 11);
      }
    }
    slab(at, center, width, depth, H);
    slab(at, rear + 1.12, 8.7, 2.24, H);
    stair(at, rear + 2.24, 8.7);
    for (const a of sides) {
      stair(at + a * 19.94, back, 5);
      bench(at + a * 8.46, front - 0.795);
      bench(at + a * 4.85, center);
      solid(at + a * (width / 2 - 0.132), center, 0.264, depth, 4.27);
      box(at + a * (width / 2 - 0.132), H + 2.135, center, 0.264, 4.27, depth, cream, 1);
      solid(at + a * 5.63, center, 0.182, depth, 4.09);
      box(at + a * 5.63, H + 2.045, center, 0.182, 4.09, depth, cream, 1);
      // The centre block continues above the two lower side roofs.
      box(at + a * 6.168, H + 6.024, center, 0.239, 3.8, depth - 0.55, cream, 1);
      for (const z of [center - 1.91, center + 1.91]) {
        box(at + a * 6.305, H + 6.117, z, 0.104, 1.783, 1.408, ochre, 1);
        box(at + a * 6.365, H + 6.117, z, 0.049, 1.54, 1.164, glass, 4);
        box(at + a * 6.401, H + 6.658, z, 0.041, 0.488, 1.167, grey, 5);
      }
      solid(at + a * 6.168, center, 0.239, depth - 0.55, 3.8, H + 4.124);
      box(at + a * 5.521, H + 0.112, center, 0.051, 0.224, depth - 0.54, 0xad996e, 1);
      for (const z of [center - 2.85, center + 2.85]) {
        box(at + a * 5.486, H + 1.69, z, 0.072, 1.66, 1.37, iron, 11);
        box(at + a * 5.443, H + 1.69, z, 0.019, 1.546, 1.241, 0xebe4cc);
        for (let i = 0; i < 10; i++)
          box(
            at + a * 5.427,
            H + 2.321 - i * 0.133,
            z,
            0.019,
            i === 0 ? 0.077 : 0.022,
            1.086,
            i === 0 ? 0x00716d : grey,
          );
      }
      for (const z of [front + 0.377, rear - 0.377])
        box(at + a * 2.961, H + 0.158, z, 4.114, 0.316, 0.044, 0xc0ad8e, 1);
    }
    // Vestibule ceiling, strip lights, passenger guidance and ticket kiosks.
    box(at, H + 4.07, center, 11.156, 0.136, depth - 0.52, cream, 1);
    solid(at, center, 11.156, depth - 0.52, 0.136, H + 4.002);
    for (const i of sides) {
      for (const j of sides) {
        const x = at + 2.58 * i,
          z = center + 2.46 * j;
        box(x, H + 3.965, z, 1.48, 0.078, 0.332, grey, 11);
        box(x, H + 3.908, z, 1.358, 0.045, 0.273, cream, 10);
      }
      const x = at + 3.11 * i,
        z = center - 3.74;
      solid(x, z, 0.867, 0.657, 1.901, H, 'steel');
      box(x, H + 0.95, z, 0.867, 1.9, 0.657, 0xb7bdbe, 11);
      box(x, H + 0.124, z, 0.886, 0.248, 0.68, iron, 11);
      box(x, H + 1.382, z + 0.339, 0.701, 0.597, 0.049, ink, 11);
      box(x, H + 1.382, z + 0.367, 0.576, 0.445, 0.024, 0x6da8bf, 4);
      box(x, H + 1.813, z + 0.331, 0.84, 0.105, 0.032, 0x147f77);
      box(x, H + 0.843, z + 0.337, 0.521, 0.096, 0.031, iron, 11);
      box(x, H + 0.718, z + 0.393, 0.643, 0.057, 0.168, grey, 11);
    }
    sign(at, H + 3.286, front + 0.399, 2.638, 0.458, 'Andén 1', true);
    sign(at, H + 3.286, rear - 0.399, 2.638, 0.458, 'Salida');
    for (const a of sides) {
      const street = a > 0,
        z = street ? rear : front;
      for (const j of sides) {
        const x = at + j * (width / 2 + 1.045) * 0.5;
        const span = width / 2 - 1.045;
        solid(x, z - 0.135 * a, span, 0.27, 4.34);
        box(x, H + 2.17, z - 0.135 * a, span, 4.34, 0.27, cream, 1);
        box(x, H + 0.147, z + 0.01 * a, span, 0.294, 0.033, ochre, 1);
      }
      solid(at, z - 0.135 * a, 2.09, 0.27, 1.365, H + 2.975);
      box(at, H + 3.6575, z - 0.135 * a, 2.09, 1.365, 0.27, cream, 1);
      box(at, H + 6.126, z - 0.14 * a, 12.58, 3.572, 0.28, cream, 1);
      solid(at, z - 0.14 * a, 12.58, 0.28, 3.572, H + 4.34);
      box(at, H + 4.177, z + 0.039 * a, width, 0.216, 0.107, ochre, 1);
      box(at, H + 7.82, z + 0.067 * a, 12.76, 0.262, 0.158, ochre, 1);
      for (const offset of [-11.78, -8.25, -3.69, 0, 3.69, 8.25, 11.78]) {
        const x = at + offset,
          main = Math.abs(offset) < 5,
          doorway = offset === 0;
        const w = doorway ? 2.07 : main ? 1.713 : 1.55,
          top = main ? 2.685 : 2.966,
          base = main || Math.abs(offset) === 8.25 ? 0.08 : 0.385;
        const lip = z + 0.051 * a;
        for (const sign of sides)
          box(x + sign * (w * 0.5 + 0.095), H + top * 0.5, lip, 0.189, top, 0.078, ochre, 1);
        const rise = main ? 0.82 : 0.146;
        f?.arch(x, H + top, lip + a * 0.021, w, rise, 0.198, ochre, 1);
        if (f)
          for (let i = 0; i < 16; i++) {
            const angle = (i * PI) / 16,
              to = ((i + 1) * PI) / 16;
            const x1 = x + (cos(angle) * w) / 2,
              x2 = x + (cos(to) * w) / 2;
            const y1 = H + top + rise * sin(angle),
              y2 = H + top + rise * sin(to);
            const t = z + a * 0.022;
            f.quad([x1, y1, t], [x2, y2, t], [x2, H + top - 0.003, t], [x1, H + top - 0.003, t], ink, 4);
          }
        if (doorway) {
          box(x, H + top - 0.016, lip, 2.083, 0.116, 0.22, ink, 11);
          box(x, H + 2.831, lip, 2.08, 0.214, 0.16, glass, 4);
          for (const j of sides) box(x + j * 1.022, H + top / 2, lip, 0.066, top, 0.18, ink, 11);
        } else {
          box(x, H + base + 0.5 * (top - base), z + 0.025 * a, w, top - base, 0.041, glass, 4);
          box(x, H + base - 0.052, lip, w + 0.38, 0.138, 0.134, ochre, 1);
          for (let i = 1; i < 9; i++) {
            const u = i / 9;
            const h = top - base + rise * Math.sqrt(1 - (2 * u - 1) ** 2);
            box(x + (u - 0.5) * w, H + base + h * 0.5, z + 0.063 * a, 0.023, h, 0.032, iron, 11);
          }
          box(x, H + 1.515, z + 0.067 * a, w, 0.04, 0.034, iron, 11);
        }
        if (main) {
          box(x, H + 6.01, lip, 1.64, 2.196, 0.08, ochre, 1);
          box(x, H + 6.01, z + 0.099 * a, 1.365, 1.901, 0.049, ink, 11);
          box(x, H + 6.01, z + 0.127 * a, 1.249, 1.77, 0.029, glass, 4);
          box(x, H + 6.01, z + 0.151 * a, 0.047, 1.77, 0.026, iron, 11);
          if (street) {
            box(x, H + 5.046, z + 0.166, 1.77, 0.091, 0.187, ochre, 1);
            for (let k = -3; k <= 3; k++)
              box(x + k * 0.176, H + 5.427, z + 0.211, 0.023, 0.673, 0.026, iron, 11);
            box(x, H + 5.745, z + 0.212, 1.33, 0.033, 0.039, iron, 11);
          }
          const drop = offset > 0 ? 0.77 : offset < 0 ? 0.45 : 0.211;
          box(x, H + 6.9 - drop * 0.5, z + 0.159 * a, 1.261, drop, 0.057, 0x848887, 5);
        }
      }
      for (const side of sides) {
        box(at + side * 7.42, H + 0.19, z + a * 0.048, 12.34, 0.38, 0.119, street ? ochre : ink, 1);
        box(at + side * 7.42, H + 0.396, z + a * 0.056, 12.34, 0.046, 0.138, street ? 0xd4a652 : iron, 1);
      }
      if (street) sign(at, H + 3.914, z + 0.131, 2.545, 0.446, 'Montijo', true);
      for (const j of sides) {
        const x = at + j * 6.223;
        f?.rod([x, H + 0.135, z + 0.12 * a], [x, H + 7.932, z + 0.12 * a], 0.054, grey, 11);
        for (const y of [1.216, 3.66, 6.12]) box(x, H + y, z + 0.124 * a, 0.15, 0.036, 0.13, iron, 11);
        if (street) {
          const x1 = at + j * 3.68;
          f?.rod([x1, H + 3.918, z + 0.013], [x1, H + 3.918, z + 0.426], 0.032, iron, 11);
          f?.rod([x1, H + 3.814, z + 0.426], [x1, H + 3.962, z + 0.426], 0.114, cream, 10, 0.207, 12);
          f?.rod([x1, H + 3.962, z + 0.426], [x1, H + 4.023, z + 0.426], 0.213, grey, 11, 0.098, 12);
        }
      }
    }
    for (const j of sides) {
      const x = at + j * 5.45;
      box(x, H + 5.44, front + 0.129, 0.968, 0.654, 0.414, 0xc0c7ca, 11);
      for (let k = 0; k < 8; k++) box(x, H + 5.22 + 0.062 * k, front - 0.085, 0.804, 0.025, 0.02, iron, 11);
      for (const v of sides) box(x + 0.357 * v, H + 5.085, front + 0.103, 0.058, 0.061, 0.562, iron, 11);
    }
    // Standing seam hip roof with low wings and zinc gutters.
    for (const wing of [-1, 0, 1]) {
      const x = at + wing * 9.952,
        w = wing ? 7.88 : 13.33,
        d = 10.26,
        y = H + (wing ? 4.351 : 7.977),
        rise = wing ? 0.771 : 1.467;
      const lip = w * 0.5,
        peak = lip - (wing ? 0 : 3.98);
      box(x, y - 0.103, center, w, 0.206, d, 0xdedbcf);
      solid(x, center, w, d, 0.18, y - 0.18);
      for (const j of sides) {
        const edge = center + j * d * 0.5;
        f?.quad(
          [x - lip, y, edge],
          [x + lip, y, edge],
          [x + peak, y + rise, center],
          [x - peak, y + rise, center],
          0xbbbdbb,
          11,
        );
        if (!wing) {
          f?.quad(
            [x + j * lip, y, center - d * 0.5],
            [x + j * peak, y + rise, center],
            [x + j * lip, y, center + d * 0.5],
            [x + j * lip, y, center - d * 0.5],
            0xb0afac,
            11,
          );
        } else {
          f?.quad(
            [x + j * lip, y, center - d * 0.5],
            [x + j * lip, y + rise, center],
            [x + j * lip, y, center + d * 0.5],
            [x + j * lip, y, center - d * 0.5],
            cream,
            1,
          );
        }
        f?.rod([x - lip, y, edge], [x + lip, y, edge], 0.071, grey, 11);
        for (let i = -peak + 0.14; i < peak; i += 0.638)
          f?.rod([x + i, y, edge], [x + i, y + rise, center], 0.02, 0xcacbc6, 11);
      }
      f?.rod([x - peak, y + rise, center], [x + peak, y + rise, center], 0.074, cream, 11);
    }
    box(at, H + 4.005, front - 1.743, width + 0.22, 0.15, 3.678, grey, 11);
    solid(at, front - 1.743, width + 0.22, 3.678, 0.15, H + 3.93);
    box(at, H + 3.96, front - 3.574, width + 0.27, 0.192, 0.113, ink, 11);
    for (let n = -3; n <= 3; n++) {
      const x = at + n * 3.86;
      box(x, H + 3.851, front - 1.724, 0.113, 0.187, 3.601, ink, 11);
      const p = x + 1.931;
      if (n < 3) {
        box(p, H + 1.968, front - 0.135, 0.124, 3.936, 0.182, ink, 11);
        for (let i = 0; i < 7; i++) {
          const a = (i * PI) / 14,
            b = ((i + 1) * PI) / 14;
          f?.rod(
            [p, H + 2.811 + 1.04 * sin(a), front - 1.271 + 1.093 * cos(a)],
            [p, H + 2.811 + 1.04 * sin(b), front - 1.271 + 1.093 * cos(b)],
            0.064,
            ink,
            11,
          );
        }
        f?.rod([p, H + 3.815, front - 1.626], [p, H + 3.388, front - 1.626], 0.035, iron, 11);
        for (let i = 0; i < 6; i++)
          f?.rod(
            [p, H + 3.078 + i * 0.058, front - 1.626],
            [p, H + 3.136 + i * 0.058, front - 1.626],
            0.177 * sin((i * PI) / 6),
            cream,
            10,
            0.177 * sin(((i + 1) * PI) / 6),
            10,
          );
      }
    }
    for (const side of sides) {
      sign(
        at + side * 7.71,
        H + 3.341,
        front - 0.215,
        3.317,
        0.476,
        side > 0 ? '← Mérida · Madrid' : 'Badajoz →',
      );
      sign(side * 30, H + 2.21, back - 0.447, 2.451, 0.5, title);
      for (const a of sides) {
        const x = side * 30 + a * 1.14;
        solid(x, back - 0.447, 0.108, 0.108, 2.47);
        f?.rod([x, H, back - 0.447], [x, H + 2.47, back - 0.447], 0.049, grey, 11);
      }
    }
    sign(at, H + 3.87, front - 3.67, 2.853, 0.443, title);
    box(at + 2.11, H + 3.173, front - 0.675, 0.081, 0.099, 1.32, iron, 11);
    f?.rod(
      [at + 2.11, H + 2.932, front - 1.22],
      [at + 2.11, H + 2.932, front - 1.43],
      0.328,
      iron,
      11,
      0.328,
      24,
    );
    labels.push({
      x: at + 2.11,
      y: H + 2.932,
      z: front - 1.435,
      w: 0.647,
      h: 0.647,
      text: 'clock',
      clock: true,
    });
  }
  return { parts, labels };
}
export function railFixtures() {
  return stops.flatMap((s) => kit(s, undefined, true).parts);
}
export function railStops(mobile: boolean, sunset: T.IUniform<number>, wet:T.IUniform<number>={value:0}, only?:Stop) {
  const root = new T.Group();
  root.name = 'Estaciones de Montijo';
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 });
  mat.customProgramCacheKey = () => 'rail-stops-2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.stationDusk = sunset;
    shader.uniforms.stationRain = wet;
    const k = 'varying float vRailCoat;varying vec3 vRailSite;\n';
    shader.vertexShader =
      k +
      'attribute float coat;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vRailSite=position;vRailCoat=coat;',
      );
    shader.fragmentShader =
      k +
      reflectedSky+'uniform float stationDusk,stationRain;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
   #include <normal_fragment_maps>
   float railFinish=floor(vRailCoat+.5);
   if(railFinish==10.)totalEmissiveRadiance+=vec3(1.,.823,.543)*(.18+stationDusk*2.35);
   if(railFinish==11.){metalnessFactor=.343;roughnessFactor=.475;}
   if(railFinish==13.){
     vec3 clump=floor(vRailSite*vec3(19.,23.,19.));
     vec3 seed=fract(clump*vec3(.1031,.103,.0973));
     seed+=dot(seed,seed.yzx+33.33);
     float fleck=fract((seed.x+seed.y)*seed.z);
     diffuseColor.rgb*=.79+.41*fleck;
   }
   if(railFinish==4.){
    vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float grazing=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    vec3 reflected=skyRadiance(ray,stationDusk,stationRain,.31)+solarLobe(ray,stationDusk,stationRain,182.);
    totalEmissiveRadiance+=reflected*(.16+.38*grazing*grazing)*smoothstep(-.2,.51,ray.y);
    roughnessFactor=.21+.08*stationRain;
   }
   if(railFinish==1.||railFinish==7.||railFinish==5.||railFinish==12.){
     vec2 q=railFinish==7.?vRailSite.xz*4.:railFinish==12.?vRailSite.xz*19.:vec2(vRailSite.x+vRailSite.z,vRailSite.y)*8.;
     vec2 w=fwidth(q)+.0001;
     float dirt=fract(sin(dot(floor(q),vec2(57.445,34.2)))*2071.543);
     vec2 lines=1.-smoothstep(.012-w,.017+w,abs(fract(q+.5)-.5));
     if(railFinish==7.){
       float nearTile=1.-smoothstep(.22,.74,max(w.x,w.y));
       float joints=max(lines.x,lines.y)*nearTile;
       float damp=stationRain*(.72+.28*dirt*nearTile);
       diffuseColor.rgb*=(.995+.085*(dirt-.5)*nearTile-.236*joints)*(1.-.26*damp);
       roughnessFactor=mix(.81,.248,damp*(1.-.61*joints));
     }
     if(railFinish==12.)diffuseColor.rgb*=.942+.118*dirt;
     if(railFinish==5.)diffuseColor.rgb*=1.-.255*lines.y;
     if(railFinish==1.)diffuseColor.rgb*=1.-.107*(1.-smoothstep(.7,1.85+sin(q.x)*.04,vRailSite.y));
   }
   `,
      );
  };
  const body=hatch(mobile), paint=varnish(sunset,true);
  const vehicles:T.InstancedMesh[]=[];
  root.userData.dispose=()=>vehicles.forEach(cars=>cars.dispose());
  for (const s of only?[only]:stops) {
    const f = new Yard(),
      station = new T.Group();
    const { labels } = kit(s, f, mobile);
    const architecture = new T.Mesh(f.finish(), mat);
    architecture.castShadow = architecture.receiveShadow = true;
    station.add(architecture);
    nameplates(station, labels, mobile);
    {
      const row=s.id==='montijo'?forecourt:molinoCars;
      const cars = new T.InstancedMesh(body,paint,row.length);
      const m = new T.Matrix4(),
        colour = new T.Color();
      for (const [i, { x, z, tint }] of row.entries()) {
        const level=s.id==='montijo'?.148:.12;
        m.makeRotationY(((i%4 === 3 ? -1 : 1) * PI) / 2 + 0.026 * sin(i * 31)).setPosition(x, level-wheelBase, z);
        cars.setMatrixAt(i, m);
        cars.setColorAt(i, colour.setHex(tint));
      }
      cars.castShadow = cars.receiveShadow = true;
      station.add(cars);
      vehicles.push(cars);
    }
    station.name = s.id === 'montijo' ? 'Estación de Montijo' : 'Montijo-El Molino';
    station.position.set(s.x, 0, s.z);
    station.rotation.y = east(s);
    root.add(station);
  }
  return root;
}
