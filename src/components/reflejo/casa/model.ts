import { appliance } from './effects';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { catalog, swatches, world, type Design, type Furnishing } from './plan';
import { animal } from './pets';
import type { Part } from '../city';

const oak = '#895d42',
  black = '#242c2e',
  milk = '#f2e7d4',
  gold = '#c49456',
  metal = '#969c9b',
  sun = '#ffe197';
const pi = Math.PI;
type Shape =
  | 'box'
  | 'soft'
  | 'round'
  | 'ball'
  | 'glass'
  | 'shine'
  | 'screen'
  | 'timber'
  | 'brick'
  | 'tile'
  | 'marble'
  | 'glow';
type Piece = { m: T.Matrix4; color: string };
export function build(plan: Design, cut = false, origin?: {x:number; z:number}) {
  const root = new T.Group(),
    parts: Part[] = [],
    pets: ReturnType<typeof animal>[] = [],
    lights: T.Vector3[] = [];
  const batches = new Map<Shape, Piece[]>(),
    anchor = new T.Object3D(),
    axes = new T.Object3D();
  function base(x = 0, z = 0, yaw = 0) {
    axes.position.set(x, 0, z);
    axes.rotation.set(0, yaw, 0);
    axes.updateMatrix();
  }
  function piece(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    shape: Shape = 'box',
    turn = 0,
    tilt = 0,
    lean = 0,
  ) {
    anchor.position.set(x, y + 0.12, z);
    anchor.scale.set(w, h, d);
    anchor.rotation.set(tilt, turn, lean);
    anchor.updateMatrix();
    const m = new T.Matrix4().multiplyMatrices(axes.matrix, anchor.matrix);
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push({ m, color });
  }
  function solid(x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
    const pos = origin ? {x:origin.x+x,z:origin.z+z,yaw:0} : world(plan.plot, x, z);
    parts.push({
      ...pos,
      y: y + 0.12,
      ry: pos.yaw + angle,
      w,
      h,
      d,
      fixed: true,
      surface: 'stone',
      color: milk,
      group: 'residencia',
      tread: h < 0.2 ? 1 : undefined,
    });
  }
  const finish = (n: number): Shape =>
    n === 12 ? 'timber' : n === 13 ? 'brick' : n === 15 ? 'tile' : n === 16 || n === 14 ? 'marble' : 'box';
  base();
  solid(9, -0.08, 6, 18, 0.16, 12);
  piece(9, -0.124, 6, 18.3, 0.205, 12.3, black);
  for (let i = 0; i < 216; i++) {
    const k = plan.tiles[i],
      x = i % 18,
      z = Math.floor(i / 18);
    piece(x + 0.5, -0.025, z + 0.5, 0.998, 0.05, 0.998, swatches[k], finish(k));
  }
  piece(9, -0.077, cut ? 12.4 : 14.44, 18.18, 0.094, cut ? 0.8 : 4.92, '#ada595', 'tile');
  for (const x of [12, 16]) {
    for (const s of [-1, 1]) piece(x + s * 1.65, 0.008, 8.1, 0.059, 0.012, 6.27, milk);
    piece(x, 0.009, 5, 3.36, 0.015, 0.066, milk);
  }
  if (!cut) {
    piece(9, 3.155, 8, 18.6, 0.27, 8.94, swatches[plan.ceiling], finish(plan.ceiling));
    piece(9, 3.32, 8, 18.76, 0.12, 9.12, black);
    solid(9, 3.18, 8, 18.6, 0.32, 8.94);
    for (const z of [3.99, 12.03]) piece(9, 2.88, z, 18.3, 0.29, 0.26, oak, 'timber');
    for (const x of [0, 10, 18]) piece(x, 1.5, 12, 0.21, 3, 0.26, black);
    for (const x of [4.93, 6.07]) piece(x, 1.29, 12, 0.1, 2.58, 0.27, oak);
    piece(5.5, 2.59, 12, 1.24, 0.15, 0.28, oak);
    piece(5.5, 2.88, 12.6, 2.62, 0.105, 1.05, black);
    piece(5.5, 2.82, 12.8, 2.42, 0.022, 0.042, sun, 'shine');
    for (let i = 0; i < 16; i++) piece(0.32 + i * 0.17, 1.43, 12.16, 0.077, 2.82, 0.1, oak);
    for (let i = 0; i < 3; i++) piece(14, 2.57 + i * 0.1, 12, 8, 0.097, 0.18, black);
    solid(14, 2.74, 12, 8, 0.5, 0.18);
    for (const x of [12, 16]) {
      piece(x, 2.975, 8, 0.12, 0.02, 4.15, sun, 'shine');
    }
    for (const x of [1, 9, 17]) piece(x, 1.5, 0.04, 0.16, 3, 0.16, oak);
    for (let j = 0; j < 9; j++) piece(9, 0.08 + j * 0.17, 0, 18, 0.142, 0.08, oak, 'timber');
    solid(9, 0.8, 0.04, 18, 1.6, 0.12);
    for (const x of [0, 18]) {
      piece(x, 0.67, 2, 0.14, 1.34, 4, swatches[11]);
      solid(x, 0.67, 2, 0.14, 1.34, 4);
      piece(x, 1.36, 2, 0.21, 0.08, 4.14, oak);
    }
    for (const z of [4, 12]) piece(9, 2.95, z, 18, 0.13, 0.23, black);
    piece(5.5, 2.56, 4, 1.14, 0.91, 0.16, milk);
  }
  for (const [key, wall] of Object.entries(plan.walls)) {
    const [a, b, v] = key.split('/').map(Number);
    const x = a + (v ? 0 : 0.5),
      z = b + (v ? 0.5 : 0),
      angle = v ? -pi / 2 : 0;
    base(x, z, angle);
    const shade = swatches[wall.color],
      skin = finish(wall.color);
    function wallSection(start: number, end: number) {
      const h = end - start;
      if (!cut || !start)
        piece(0, cut ? 0.22 : (start + end) / 2, 0, 1.005, cut ? 0.44 : h, 0.125, shade, skin);
      solid(x, start + h / 2, z, 1, h, 0.125, angle);
      if (start === 0) piece(0, 0.055, 0, 1, 0.11, 0.153, oak);
    }
    if (wall.kind === 'wall') wallSection(0, 3.06);
    else {
      const pane = wall.kind === 'glass' || wall.kind === 'window',
        bottom = wall.kind === 'window' ? 0.88 : 0;
      if (bottom) wallSection(0, bottom);
      wallSection(2.42, 3.06);
      const frame = wall.kind === 'arch' ? oak : wall.kind === 'door' ? shade : black;
      for (const s of [-1, 1])
        piece(s * 0.48, cut ? 0.26 : 1.209, 0, 0.043, cut ? 0.52 : 2.43, 0.148, frame);
      if (!cut) piece(0, 2.42, 0, 1, 0.075, 0.161, frame);
      if (pane) {
        if (!cut) {
          piece(0, (2.42 + bottom) / 2, 0, 0.94, 2.42 - bottom, 0.018, '#91cee2', 'glass');
          piece(0, 2.02, 0, 1, 0.041, 0.09, black);
          piece(0, bottom + 0.015, 0, 1, 0.043, 0.202, black);
        }
        solid(x, (2.42 + bottom) / 2, z, 1, 2.42 - bottom, 0.038, angle);
      }
      if (!cut && wall.kind === 'door') {
        piece(-0.46, 1.19, 0.47, 0.049, 2.38, 0.93, shade, skin);
        piece(-0.43, 1, 0.84, 0.078, 0.073, 0.113, gold);
        solid(
          x + Math.cos(angle) * -0.46 + Math.sin(angle) * 0.47,
          1.19,
          z + Math.sin(angle) * 0.46 + Math.cos(angle) * 0.47,
          0.049,
          2.38,
          0.93,
          angle,
        );
      }
    }
  }
  function furnish(o: Furnishing) {
    const { kind: k, x, z, color } = o,
      s = swatches[color],
      a = (o.angle * pi) / 12;
    const { w, d, height: h, layer } = catalog[k];
    base(x, z, a);
    if (layer === 3) {
      const pet = animal(plan, o);
      pets.push(pet);
      root.add(pet.root);
      return;
    }
    if (!layer) solid(x, h / 2, z, w, h, d, a);
    const rect = (y: number, H: number, c: string, style: Shape = 'soft') =>
      piece(0, y, 0, w, H, d, c, style);
    const frame = (y: number, H: number = 0.06) => {
      for (const t of [-1, 1])
        for (const u of [-1, 1]) piece(t * (w * 0.42), y * 0.5, u * d * 0.38, H, y, H, black, 'round');
    };
    if (k === 'sofa' || k === 'lounge' || k === 'armchair' || k === 'chair') {
      frame(0.32);
      rect(0.31, 0.17, k === 'lounge' ? oak : black);
      const n = w > 1 ? 3 : 1;
      for (let j = 0; j < n; j++) {
        const dx = ((j + 0.5) / n - 0.5) * (w - 0.13),
          len = (w - 0.13) / n;
        piece(dx, 0.439, 0.052, len - 0.018, 0.158, d - 0.18, s, 'soft');
        piece(dx, 0.618, -d * 0.37, len - 0.012, 0.585, 0.186, s, 'soft', 0, -0.093);
      }
      if (k !== 'chair')
        for (const q of [-1, 1]) {
          piece(q * (w / 2 - 0.078), 0.495, 0, 0.155, 0.396, d, s, 'soft');
          if (n === 3)
            piece(
              q * (w * 0.5 - 0.361),
              0.687,
              -0.133,
              0.405,
              0.42,
              0.18,
              q < 0 ? milk : gold,
              'soft',
              0.12 * q,
              -0.3,
              q * 0.25,
            );
        }
    } else if (k === 'bed' || k === 'single') {
      rect(0.24, 0.39, s);
      rect(0.487, 0.24, milk);
      piece(0, 0.741, -d * 0.463, w, 0.82, 0.127, s, 'soft');
      for (let i = -1; i < 2; i += 2)
        piece(i * w * 0.219, 0.68, -d * 0.28, w * 0.42, 0.16, 0.46, '#fffaf1', 'soft', 0.068 * i);
      piece(0, 0.615, 0.351, w + 0.03, 0.17, d - 0.69, s, 'soft');
      piece(0, 0.708, 0.65, w + 0.04, 0.07, 0.45, oak, 'soft');
    } else if (k === 'tv' || k === 'desk') {
      frame(0.43);
      rect(k === 'tv' ? 0.318 : 0.73, k === 'tv' ? 0.34 : 0.084, s);
      const y = k === 'tv' ? 1.105 : 1.147;
      piece(0, y, -0.089, w * 0.94, k === 'tv' ? 1.011 : 0.628, 0.086, black, 'soft');
      piece(
        0,
        y,
        -0.043,
        w * 0.897,
        k === 'tv' ? 0.947 : 0.578,
        0.009,
        o.off ? black : '#ffffff',
        o.off ? 'box' : 'screen',
      );
      for (const t of [-1, 1]) piece(t * 0.41, y - 0.35, 0.042, 0.054, 0.4, 0.16, black);
      if (k === 'desk') piece(0, 0.79, 0.202, 0.64, 0.029, 0.215, black);
    } else if (k === 'low' || k === 'table' || k === 'bench' || k === 'stool') {
      const t = k === 'bench' ? 0.92 : h;
      frame(t);
      rect(t - 0.046, 0.092, s);
      if (k === 'bench') {
        piece(0, 1.16, -d * 0.442, w, 0.51, 0.063, black);
        for (let i = 0; i < 8; i++)
          piece(-0.62 + i * 0.17, 1.19, -0.278, 0.051, 0.23, 0.05, i % 2 ? s : metal);
      }
    } else if (k === 'rug') {
      rect(0.021, 0.028, s);
      piece(0, 0.038, 0, w - 0.21, 0.008, d - 0.21, milk);
      piece(0, 0.0425, 0, w - 0.245, 0.007, d - 0.245, s);
    } else if (k === 'book') {
      for (const t of [-1, 1]) piece(t * (w / 2 - 0.032), h / 2, 0, 0.067, h, d, s);
      for (let i = 0; i < 6; i++) {
        rect(0.06 + i * 0.408, 0.06, s, 'box');
        if (i < 5)
          for (let j = 0; j < 8; j++)
            piece(
              -0.47 + j * 0.1,
              0.225 + i * 0.406,
              -0.025,
              0.082,
              0.23 + 0.08 * Math.sin(i + j),
              0.24,
              swatches[(j + i * 3) % 11],
            );
      }
    } else if (
      ['cabinet', 'fridge', 'side', 'drawers', 'washer', 'tool', 'kitchen', 'sink', 'range'].includes(k)
    ) {
      const top = k === 'kitchen' || k === 'sink' ? 0.91 : h;
      rect(top * 0.5, top, s);
      const count = k === 'tool' ? 5 : k === 'drawers' ? 3 : 2;
      for (let j = 0; j < count; j++) {
        const mid = (top * (j + 0.5)) / count;
        piece(0, mid, d * 0.5, w - 0.047, top / count - 0.026, 0.023, s);
        piece(0, mid + (top * 0.12) / count, d * 0.5 + 0.039, w * 0.3, 0.023, 0.04, gold);
      }
      if (k === 'kitchen' || k === 'sink') {
        rect(0.911, 0.054, milk, 'marble');
        piece(0, 0.944, 0, 0.55, 0.021, 0.368, metal, 'soft');
        piece(0, 1.052, -0.212, 0.041, 0.217, 0.041, metal, 'round');
        piece(0, 1.161, -0.139, 0.041, 0.042, 0.184, metal);
      }
      if (k === 'washer')
        for (const t of [0, 1])
          piece(
            0,
            0.42,
            0.356 + t * 0.017,
            0.471 - 0.1 * t,
            0.045,
            0.471 - 0.1 * t,
            t ? black : metal,
            'round',
            0,
            pi / 2,
          );
      if (k === 'range') {
        for (const t of [-1, 1])
          for (const u of [-1, 1]) piece(t * 0.163, 0.95, u * 0.167, 0.228, 0.02, 0.228, black, 'round');
        piece(0, 0.42, 0.4, 0.62, 0.48, 0.058, black, 'soft');
      }
    } else if (k === 'pool' || k === 'bath' || k === 'bowl' || k === 'basket') {
      rect(0.5 * h, h, s);
      piece(
        0,
        h,
        0,
        w * 0.84,
        0.046,
        d * 0.82,
        k === 'pool' ? '#43b0ba' : k === 'basket' ? milk : metal,
        'soft',
      );
      if (k === 'pool')
        for (let j = 0; j < 7; j++) piece(-0.8 + j * 0.273, 0.8, 1.08, 0.09, 0.09, 0.021, sun, 'shine');
    } else if (k === 'wc') {
      piece(0, 0.23, 0.063, 0.46, 0.43, 0.57, s, 'round');
      piece(0, 0.45, 0.055, 0.487, 0.062, 0.609, milk, 'round');
      piece(0, 0.56, -0.256, 0.43, 0.5, 0.198, s, 'soft');
    } else if (k === 'shower') {
      rect(0.057, 0.11, milk);
      piece(0, h / 2, -0.427, w, h, 0.064, s, 'tile');
      for (const q of [-1, 1]) piece(q * 0.443, h / 2, 0, 0.025, h, d, '#91c7d8', 'glass');
      piece(0, 1.271, -0.354, 0.024, 1.551, 0.019, metal);
      piece(0, 2.01, -0.24, 0.23, 0.04, 0.22, metal, 'round');
    } else if (k === 'canopy') {
      if (!cut) {
        frame(h, 0.098);
        for (let i = 0; i < 15; i++) piece(0, h, -1.47 + 0.21 * i, w, 0.093, 0.149, s);
      } else frame(0.4, 0.1);
      for (const t of [-1, 1])
        for (const u of [-1, 1])
          solid(
            x + t * w * 0.42 * Math.cos(a) + u * d * 0.38 * Math.sin(a),
            h / 2,
            z - t * w * 0.42 * Math.sin(a) + u * d * 0.38 * Math.cos(a),
            0.105,
            h,
            0.105,
            a,
          );
    } else if (k === 'bbq' || k === 'lounger') {
      frame(0.59);
      if (k === 'bbq') {
        rect(0.84, 0.376, s);
        piece(0, 1.05, 0, 0.836, 0.055, 0.48, black);
        for (let i = 0; i < 10; i++) piece(-0.36 + i * 0.08, 1.09, 0, 0.017, 0.02, 0.47, metal);
      } else {
        rect(0.392, 0.15, s);
        piece(0, 0.59, -0.666, w, 0.167, 0.753, s, 'soft', 0, 0.54);
      }
    } else if (k === 'palm' || k === 'plants') {
      rect(0.243, 0.47, s, k === 'palm' ? 'round' : 'soft');
      if (k === 'palm') piece(0, 0.969, 0, 0.114, 1.261, 0.114, oak, 'round');
      for (let i = 0; i < 13; i++) {
        const b = i * 2.4,
          r = k === 'palm' ? 0.352 : 0.16;
        piece(
          k === 'palm' ? Math.sin(b) * r : i * 0.084 - 0.51,
          h - 0.38 + i * 0.018,
          Math.cos(b) * r,
          0.149,
          0.22,
          r * 2.48,
          i % 2 ? '#547848' : '#7e9b55',
          'ball',
          b,
          0.13 + i * 0.08,
        );
      }
    } else if (k === 'tyres') {
      for (let i = 0; i < 4; i++) {
        piece(0, 0.12 + i * 0.221, 0, 0.75, 0.206, 0.75, black, 'round');
        piece(0, 0.218 + i * 0.221, 0, 0.48, 0.018, 0.48, metal, 'round');
      }
    } else if (catalog[k].group === 'Luces') {
      const y = k === 'spot' || k === 'pendant' ? (cut ? 0.42 : h) : h;
      if (k === 'spot' || k === 'pendant')
        piece(0, y + (3 - y) / 2, 0, 0.026, 3 - y, 0.026, black, 'round');
      else {
        piece(0, y * 0.5, 0, 0.043, y, 0.043, black, 'round');
        rect(0.039, 0.075, black, 'round');
      }
      piece(0, y, 0, w, k === 'spot' ? 0.093 : 0.331, d, s, o.off ? 'round' : 'shine');
      if (!o.off) lights.push(new T.Vector3(x, y, z));
    }
  }
  for (const f of plan.objects) furnish(f);
  base();
  for (const loc of lights) piece(loc.x, 0.052, loc.z, 3.55, 0.006, 3.55, '#ffdea0', 'glow');
  return finishBatch(root, batches, pets, parts, lights);
}

function finishBatch(
  root: T.Group,
  batches: Map<Shape, Piece[]>,
  pets: ReturnType<typeof animal>[],
  parts: Part[],
  lights: T.Vector3[],
) {
  let screen:T.CanvasTexture|undefined;
  const cleanup: (() => void)[] = [];
  for (const [shape, items] of batches) {
    let map: T.CanvasTexture | undefined;
    if (
      ['timber', 'tile', 'marble', 'brick', 'glow', 'screen'].includes(shape) &&
      typeof document !== 'undefined'
    ) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const c = canvas.getContext('2d')!;
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 256, 256);
      if (shape === 'screen') {
        canvas.width=640;canvas.height=360;c.scale(640/256,360/256);
        const sky = c.createLinearGradient(0, 0, 0, 256);
        sky.addColorStop(0, '#1c4560');
        sky.addColorStop(0.63, '#f3a76a');
        sky.addColorStop(1, '#243145');
        c.fillStyle = sky;
        c.fillRect(0, 0, 256, 256);
        c.fillStyle = '#fff4bf';
        c.beginPath();
        c.arc(178, 124, 39, 0, 2 * pi);
        c.fill();
        c.fillStyle = '#092435';
        for (let i = 0; i < 256; i += 9) c.fillRect(i, 165 + Math.sin(i * 0.14) * 17, 10, 120);
        c.fillStyle = '#f9fbdf';
        c.font = 'bold 34px sans-serif';
        c.fillText('REFLEJO', 16, 225);
      } else if (shape === 'glow') {
        c.clearRect(0, 0, 256, 256);
        const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, '#ffecb293');
        g.addColorStop(1, '#ffedb000');
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      } else {
        let seed = 5;
        const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        for (let i = 0; i < 3900; i++) {
          c.fillStyle = 'rgba(55,30,15,' + noise() * 0.135 + ')';
          c.fillRect(noise() * 256, noise() * 256, 1, shape === 'timber' ? noise() * 40 : 1.55);
        }
        c.fillStyle = '#503e363b';
        if (shape === 'brick' || shape === 'tile')
          for (let j = 0; j < 256; j += shape === 'brick' ? 32 : 64) {
            c.fillRect(0, j, 256, 2);
            for (let i = shape === 'brick' && j % 64 ? 32 : 0; i < 256; i += 64)
              c.fillRect(i, j, 2, shape === 'tile' ? 64 : 32);
          }
        if (shape === 'timber') for (let i = 0; i < 256; i += 51) c.fillRect(i, 0, 1.3, 256);
        if (shape === 'marble')
          for (let i = 0; i < 256; i++)
            c.fillRect(i, 37 + i * 0.67 + Math.sin(i * 0.049) * 9 + noise() * 4, 1, 1);
      }
      map = new T.CanvasTexture(canvas);
      if(shape==='screen'){screen=map;c.resetTransform()}
      map.colorSpace = T.SRGBColorSpace;
      cleanup.push(() => map?.dispose());
    }
    const geo =
      shape === 'round'
        ? new T.CylinderGeometry(0.5, 0.5, 1, 14)
        : shape === 'ball'
          ? new T.SphereGeometry(0.5, 10, 7)
          : shape === 'soft'
            ? new RoundedBoxGeometry(1, 1, 1, 1, 0.084)
            : new T.BoxGeometry();
    const mat =
      shape === 'glow'
        ? new T.MeshBasicMaterial({
            map: map ?? null,
            transparent: true,
            opacity: 0.76,
            depthWrite: false,
            blending: T.AdditiveBlending,
          })
        : shape === 'screen' || shape === 'shine'
          ? new T.MeshBasicMaterial({ map: map ?? null })
          : new T.MeshStandardMaterial({
              roughness: 0.72,
              metalness: 0.034,
              ...(map ? { map } : {}),
              ...(shape === 'glass'
                ? { transparent: true, opacity: 0.28, depthWrite: false, roughness: 0.1 }
                : {}),
              emissive: 0x171411,
            });
    const mesh = new T.InstancedMesh(geo, mat, items.length);
    for (const [i, it] of items.entries()) {
      mesh.setMatrixAt(i, it.m);
      const rgb = new T.Color(it.color);
      if (shape !== 'glow' && shape !== 'shine' && shape !== 'screen') {
        const at = new T.Vector3().setFromMatrixPosition(it.m);
        let light = 0;
        for (const lamp of lights) light += 1 / (1 + lamp.distanceToSquared(at) * 0.72);
        const v = Math.min(0.65, light);
        rgb.multiply(new T.Color(1 + v, 1 + 0.65 * v, 1 + 0.25 * v));
      }
      mesh.setColorAt(i, rgb);
    }
    mesh.receiveShadow = true;
    mesh.castShadow = shape !== 'glass' && shape !== 'glow';
    root.add(mesh);
    cleanup.push(() => {
      mesh.dispose();
      geo.dispose();
      mat.dispose();
    });
  }
  const appliances = appliance(root);
  return {
    root,
    parts,
    pets,
    screen,
    effect: appliances.effect,
    tick: appliances.tick,
    dispose() {
      appliances.dispose();
      root.removeFromParent();
      pets.forEach((p) => p.dispose());
      cleanup.forEach((fn) => fn());
    },
  };
}
