import * as T from 'three';
import { Yard } from './puebla';
import type { Plaza } from './data';
import type { Part } from '../city';
import { crown } from '../orchard';
import { monolito } from './barbano-suelo';

type Site = [number, number, number];
type Point = [number, number, number];
const church: Site = [6165.3, 3139.53, 2.793],
  hall: Site = [6180.8, 3028.22, -0.332],
  shrine: Site = [6360.53, 2855.52, -1.606];
const iron = 0x202623,
  clay = 0xae5538,
  white = 0xfcfaf2,
  trim = 0xe1d6c3,
  glass = 0x263336,
  oak = 0x71381d,
  granite = 0xa79e8f;
const pair = [-1, 1];
const trees = [
  [-13, 1],
  [-9, 0.7],
  [-5, 0.67],
  [5, 0.77],
  [10, 0.79],
  [14, 0.82],
  [-12, 10],
  [-7, 10],
  [6, 10],
  [11, 10],
  [15, 10],
];
const seats = [
  [-12, 8.6],
  [-7, 8.6],
  [6, 8.6],
  [11, 8.6],
  [-12, 2.1],
  [-7, 2.1],
  [8, 2.1],
];
function parishPoint(x: number, z: number): [number, number] {
  const [u, v, a] = church;
  return [u + Math.cos(a) * x + Math.sin(a) * z, v - Math.sin(a) * x + Math.cos(a) * z];
}
export function parishFurniture(plaza: Plaza) {
  for (const [x, z] of trees) plaza.solids.push([...parishPoint(x, z), 0.14, 3.8]);
  for (const [x, z] of seats) plaza.walls.push([...parishPoint(x, z), 1.8, 0.46, 0.88, church[2]]);
  for (const x of [-4, 4]) {
    plaza.solids.push([...parishPoint(x, 9), 0.145, 4], [...parishPoint(x, 2.33), 0.24, 0.894]);
  }
  for (const x of [-6.171, -2.804, 1.548, 4.942]) plaza.solids.push([...parishPoint(x, 1.244), 0.162, 3.31]);
  for (let i = -7; i <= 7; i++)
    if (Math.abs(i) > 1) plaza.solids.push([...parishPoint(i * 2.087, 11.378), 0.074, 0.802]);
  const [u, v, a] = shrine;
  for (const [x, z, r, h] of [
    [0, 5.53, 0.68, 0.889],
    [-6.283, 4.217, 0.222, 6.26],
    [6.283, 4.217, 0.222, 6.26],
  ]) {
    plaza.solids.push([u + Math.cos(a) * x + Math.sin(a) * z, v - Math.sin(a) * x + Math.cos(a) * z, r, h]);
  }
}

function roof(f: Yard, x: number, z: number, w: number, d: number, y: number, h: number) {
  const edge = w / 2,
    peak = y + h;
  for (const side of pair) {
    const a = x + edge * side;
    f.quad([a, y, z], [x, peak, z], [x, peak, z - d], [a, y, z - d], clay, 2);
    f.box(a, y - 0.075, z - d / 2, 0.13, 0.15, d, trim, 1);
    for (const end of [z, z - d]) {
      f.rod([a, y, end], [x, peak, end], 0.095, clay, 2, 0.095, 9);
      f.quad([a, y - 0.12, end], [x, y - 0.12, end], [x, peak, end], [a, y, end], white, 1);
    }
  }
  f.rod([x, peak, z], [x, peak, z - d], 0.115, clay, 2, 0.115, 9);
}
function door(f: Yard, x: number, z: number, w: number, h: number, base = 0.07) {
  f.box(x, base + h / 2, z, w + 0.19, h + 0.16, 0.14, 0x36261e);
  for (const side of pair) {
    const u = x + side * w * 0.25;
    f.box(u, base + h / 2, z + 0.076, w * 0.492, h, 0.055, oak, 4);
    for (let i = 0; i < 3; i++) {
      const y = base + (h * (i + 0.5)) / 3;
      f.box(u, y, z + 0.105, w * 0.396, h * 0.272, 0.048, 0x482c1a);
      f.box(u, y, z + 0.127, w * 0.37, h * 0.243, 0.022, 0x814729, 4);
      f.box(u + side * w * 0.196, y, z + 0.143, w * 0.124, 0.047, 0.021, iron);
    }
    f.rod(
      [x + side * 0.109, 1.08, z + 0.13],
      [x + side * 0.109, 1.08, z + 0.207],
      0.046,
      0xc6984b,
      0,
      0.057,
      10,
    );
  }
}
function windowFrame(f: Yard, x: number, y: number, z: number, w: number, h: number) {
  f.box(x, y, z, w + 0.21, h + 0.21, 0.16, trim, 1);
  f.box(x, y, z + 0.073, w + 0.093, h + 0.093, 0.074, 0x493a30);
  f.box(x, y, z + 0.109, w, h, 0.018, glass, 3);
  f.box(x, y, z + 0.129, 0.058, h, 0.035, oak);
  f.box(x, y + h * 0.251, z + 0.132, w, 0.048, 0.045, oak);
  f.box(x, y - h * 0.5 - 0.07, z + 0.103, w + 0.263, 0.087, 0.215, white);
}
function cross(f: Yard, x: number, b: number, z: number, h: number) {
  f.rod([x, b, z], [x, b + h, z], 0.032, iron);
  f.rod([x - h * 0.23, b + h * 0.69, z], [x + h * 0.23, b + h * 0.69, z], 0.032, iron);
}
function sign(root: T.Group, str: string[], x: number, y: number, z: number, w: number, h: number) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round((768 * h) / w);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#efe6d6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ctx.strokeStyle = '#302c27';
  ctx.lineWidth = 5;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.font = 'bold ' + Math.round((0.6 * canvas.height) / str.length) + 'px Georgia';
  str.forEach((s, i) => ctx.fillText(s, 384, ((i + 0.5) * canvas.height) / str.length, 708));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map }));
  mesh.position.set(x, y, z);
  root.add(mesh);
}

// Rooms use the same local datum as the model, with the pavement at +Z.
// Only the designated front segment is replaced. Other cadastral walls,
// annexes and the bell tower remain solid.
type Room = {
  site: Site;
  face: number;
  x: number;
  front: number;
  back: number;
  width: number;
  top: number;
  door: number;
  head: number;
  height: number;
};
const offices: Room = {
  site: hall,
  face: 1,
  x: 0,
  front: 0,
  back: -9.16,
  width: 10,
  top: 7.23,
  door: 2.12,
  head: 2.49,
  height: 3.72,
};
const nave: Room = {
  site: church,
  face: 15,
  x: -0.61,
  front: 0.127,
  back: -17.63,
  width: 11.527,
  top: 8.58,
  door: 2.379,
  head: 2.885,
  height: 8.54,
};
const sanctuary: Room = {
  site: shrine,
  face: 5,
  x: 0,
  front: -2.86,
  back: -16.39,
  width: 8.921,
  top: 7.116,
  door: 2.26,
  head: 2.94,
  height: 7.085,
};
function room(id: number) {
  return id === 13927 ? offices : id === 13911 ? nave : id === 13993 ? sanctuary : undefined;
}
export function civicFront(id: number, edge: number) {
  return room(id)?.face === edge;
}
export function civicInterior(id: number, x: number, z: number) {
  const r = room(id);
  if (!r) return false;
  const [u, v, a] = r.site;
  const px = (x - u) * Math.cos(a) - (z - v) * Math.sin(a),
    pz = (x - u) * Math.sin(a) + (z - v) * Math.cos(a);
  if (r === sanctuary && pz >= r.front - 0.07 && pz <= 0.14 && Math.abs(px) < 6.63) return true;
  return Math.abs(px - r.x) <= r.width * 0.5 && pz >= r.back && pz <= r.front + 0.18;
}
const benches = (r: Room) => {
  const spans: [number, number, number][] = [];
  const w = r === sanctuary ? 2.36 : 3.12;
  for (let i = 0; i < (r === sanctuary ? 5 : 7); i++)
    for (const side of pair) spans.push([r.x + side * (1.087 + w / 2), r.front - 3.14 - i * 1.371, w]);
  return spans;
};
const waiting = [-2.041, -2.729, -3.417, -4.105];
export function civicFixtures(id: number): Part[] {
  const parts: Part[] = [];
  const r = room(id);
  if (!r) return parts;
  const [u, v, a] = r.site,
    c = Math.cos(a),
    s = Math.sin(a);
  function box(x: number, z: number, w: number, d: number, h: number, bottom = 0) {
    parts.push({
      x: u + c * x + s * z,
      z: v - s * x + c * z,
      y: h * 0.5 + bottom,
      w,
      d,
      h,
      ry: a,
      color: '#c4bcb0',
      surface: 'stone',
      fixed: true,
    });
  }
  const { x, front, back, width, door, top, head, height } = r;
  const depth = front - back;
  for (const side of pair) {
    box(x + side * (width + door) * 0.25, front - 0.118, (width - door) / 2, 0.26, top);
    box(x + side * (width * 0.5 - 0.109), (front + back) * 0.5, 0.219, depth, top);
    box(x + side * (door * 0.5 - 0.057), front - door * 0.25, 0.117, door * 0.5, head);
  }
  box(x, back + 0.118, width, 0.238, top);
  box(x, front - 0.118, door, 0.26, top - head, head);
  box(x, (front + back) * 0.5, width, depth, 0.16, height);
  if (r === offices) {
    box(0, -5.942, 5.29, 0.819, 1.159);
    for (const s of pair) {
      box(s * 4.143, -3.073, 0.575, 2.733, 0.927);
      box(s * 3.54, -8.65, 1.826, 0.486, 2.113);
      box(s * 3.11, -1.028, 0.523, 0.523, 0.786);
    }
  } else {
    for (const [x, z, w] of benches(r)) box(x, z, w, 0.571, 0.936);
    box(x, back + 2.812, 2.514, 0.983, 1.159);
    for (const s of pair) box(x + 2.159 * s, back + 1.28, 0.393, 0.404, 1.67);
    if (r === sanctuary) {
      for (let i = -3.5; i <= 3.5; i++) box(i * 1.84, -0.18, 0.266, 0.425, 2.425);
      box(0, -0.179, 13.214, 0.427, 1.538, 2.28);
      for (const s of pair) box(s * 5.495, front, 2.131, 0.27, 4.24);
    }
  }
  return parts;
}

function entrance(f: Yard, r: Room) {
  const { x, front, back, width, door, top, head, height } = r,
    depth = front - back;
  const along = (front + back) * 0.5;
  const setback = front - 0.126;
  // A hollow shell, with standing leaves at right angles to the street.
  for (const s of pair) {
    const u = x + s * (width + door) * 0.25;
    f.box(u, top * 0.5 - 0.04, setback, (width - door) * 0.5, top + 0.08, 0.252, white, 1);
    f.box(u, 0.266, front + 0.011, (width - door) * 0.5, 0.572, 0.11, granite, 1);
    f.box(x + s * (width * 0.5 - 0.11), top * 0.5 - 0.04, along, 0.22, top + 0.08, depth, white, 1);
    f.box(x + s * (width * 0.5 - 0.245), 0.19, along, 0.091, 0.338, depth - 0.325, 0x92755e, 4);
    f.box(x + s * (door * 0.5 + 0.053), head * 0.5, front - 0.109, 0.156, head, 0.37, 0x563728, 4);
    const a = x + s * (door * 0.5 - 0.057);
    f.box(a, head * 0.5, front - door * 0.25, 0.093, head, door * 0.5, oak, 4);
    for (let i = 0; i < 3; i++) {
      const y = ((i + 0.5) * head) / 3;
      f.box(a - s * 0.049, y, front - door * 0.25, 0.032, head * 0.275, door * 0.405, 0x41291f);
      f.box(a - s * 0.067, y, front - door * 0.25, 0.017, head * 0.247, door * 0.36, 0x905637, 4);
    }
    f.rod(
      [a, 1.081, front - door * 0.425],
      [a - s * 0.161, 1.081, front - door * 0.425],
      0.039,
      0xb99853,
      0,
      0.056,
      10,
    );
  }
  f.box(x, (top + head) * 0.5, setback, door, top - head, 0.252, white, 1);
  f.box(x, head + 0.054, front - 0.109, door + 0.212, 0.127, 0.369, 0x493122, 4);
  f.box(x, top * 0.5 - 0.04, back + 0.108, width, 0.08 + top, 0.218, white, 1);
  f.box(x, height + 0.036, along, width, 0.082, depth, trim, 1);
  f.box(x, 0.005, along, width, 0.065, depth, 0xe2d6c6, r === offices ? 9 : r === nave ? 10 : 11);
  f.box(x, 0.031, front + 0.056, door, 0.041, 0.32, granite, 6);
  if (r === offices) return;
  for (const side of pair) {
    f.box(x + side * 0.893, 0.046, along, 0.064, 0.012, depth - 0.423, 0x9b6a45);
    f.box(x + side * (width * 0.5 - 0.462), 0.046, along, 0.095, 0.013, depth - 0.39, 0xa5825f);
  }
}
function officeInterior(f: Yard, root: T.Group) {
  // Registro, notice rail, document storage and waiting chairs.
  const walnut = 0x87513a;
  f.box(0, 0.587, -5.942, 5.18, 1.079, 0.718, walnut, 4);
  f.box(0, 1.122, -5.942, 5.29, 0.078, 0.819, trim, 6);
  f.box(0, 0.128, -5.942, 5.239, 0.167, 0.756, 0x493329);
  for (let i = -21; i <= 21; i++) f.box(i * 0.117, 0.651, -5.571, 0.027, 0.864, 0.032, 0x5c3624);
  sign(root, ['REGISTRO'], 0, 0.727, -5.53, 1.536, 0.281);
  sign(root, ['AYUNTAMIENTO DE BARBAÑO', 'Atención a la ciudadanía'], 0, 2.112, -8.89, 3.98, 0.774);
  for (const s of pair) {
    const x = s * 1.427;
    f.box(x, 1.192, -5.984, 0.456, 0.067, 0.256, iron);
    f.box(x, 1.368, -5.984, 0.064, 0.344, 0.074, iron);
    f.box(x, 1.567, -5.984, 0.779, 0.403, 0.071, 0x222525);
    f.box(x, 1.567, -5.941, 0.614, 0.282, 0.022, 0x393e3d);
    f.box(x, 1.176, -6.198, 0.452, 0.026, 0.148, 0x222325);
    const u = s * 3.54;
    f.box(u, 1.048, -8.65, 1.826, 2.125, 0.486, walnut, 4);
    for (let n = 0; n < 4; n++) {
      const y = 0.32 + 0.491 * n;
      f.box(u, y, -8.389, 1.702, 0.408, 0.072, 0x42322b);
      for (let i = 0; i < 12; i++) {
        const x = u - 0.734 + 0.133 * i;
        f.box(
          x,
          y - 0.009,
          -8.338,
          0.123,
          0.387,
          0.18,
          [0x724033, 0x596562, 0x71694b, 0x65595a][(n * 3 + i) % 4],
        );
        f.box(x, y + 0.045, -8.244, 0.079, 0.153, 0.008, trim);
      }
    }
    for (const z of waiting) {
      const u = s * 4.143;
      f.box(u, 0.481, z, 0.575, 0.105, 0.553, 0x355457);
      f.box(u + s * 0.252, 0.708, z, 0.081, 0.423, 0.556, 0x395559);
      for (const j of pair) f.rod([u + j * 0.206, 0.05, z], [u + j * 0.206, 0.443, z], 0.033, iron);
    }
    const p = s * 3.11;
    f.rod([p, 0.021, -1.028], [p, 0.568, -1.028], 0.178, clay, 0, 0.267, 12);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39,
        b = 0.279 + f.random() * 0.132,
        y = 0.853 + f.random() * 0.474;
      f.rod(
        [p, 0.546, -1.028],
        [p + b * Math.cos(a), y, -1.028 + b * Math.sin(a)],
        0.087,
        i % 2 ? 0x3e6139 : 0x5a734b,
        0,
        0.011,
        5,
      );
    }
    f.place(s * 4.728, -3.42, (s * Math.PI) / 2);
    f.box(0, 1.934, 0, 2.671, 1.287, 0.081, walnut, 4);
    f.box(0, 1.934, 0.049, 2.528, 1.149, 0.021, 0xb78853);
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * 0.465,
        y = 1.927 + 0.094 * Math.sin(i * 3.1);
      f.box(u, y, 0.065, 0.406, 0.586, 0.013, white);
      for (let j = 0; j < 7; j++)
        f.box(u, y + 0.152 - j * 0.042, 0.075, 0.19 + 0.143 * f.random(), 0.008, 0.005, 0x5a5651);
      f.box(u, y + 0.256, 0.084, 0.033, 0.033, 0.028, 0xa6442f);
    }
    f.place();
  }
  for (const z of [-2.661, -6.874]) {
    f.box(0, 3.69, z, 8.782, 0.116, 0.24, walnut, 4);
    for (const s of pair) {
      f.rod([s * 2.369, 3.65, z], [s * 2.369, 3.293, z], 0.018, iron);
      f.rod([s * 2.369, 3.312, z], [s * 2.369, 3.084, z], 0.117, iron, 0, 0.263, 12);
      f.rod([s * 2.369, 3.093, z], [s * 2.369, 3.052, z], 0.234, 0xffe6c6, 7, 0.21, 12);
    }
  }
}

function temple(f: Yard, r: Room) {
  const { x, back, width, height, front } = r;
  const brass = 0xb08b45;
  const altar = back + 2.812;
  const wood = r === nave ? 0x8e5732 : 0x68442d;
  for (const [u, z, w] of benches(r)) {
    f.box(u, 0.521, z, w, 0.071, 0.431, wood, 4);
    f.box(u, 0.741, z + 0.218, w, 0.379, 0.076, wood, 4);
    f.box(u, 0.927, z + 0.218, w + 0.014, 0.049, 0.119, 0x552f1d, 4);
    for (const s of pair) {
      f.box(u + s * (w * 0.5 - 0.13), 0.291, z, 0.079, 0.488, 0.467, wood, 4);
      f.box(u + s * (w * 0.5 - 0.13), 0.633, z + 0.235, 0.087, 0.552, 0.079, wood, 4);
    }
    f.box(u, 0.243, z - 0.168, w, 0.048, 0.095, wood, 4);
  }
  f.box(x, 0.076, back + 2.147, width - 0.512, 0.108, 3.8, trim, 6);
  f.box(x, 0.621, altar, 2.246, 1.051, 0.803, 0x957151, 4);
  f.box(x, 1.138, altar, 2.514, 0.067, 0.983, white);
  f.box(x, 0.799, altar + 0.465, 1.163, 0.706, 0.034, 0xe5ca9f);
  f.box(x, 0.807, altar + 0.489, 0.052, 0.408, 0.023, brass);
  f.box(x, 0.862, altar + 0.491, 0.283, 0.052, 0.023, brass);
  const rear = back + 0.388;
  f.box(x, 3.336, rear, 4.163, 6.53, 0.252, wood, 4);
  for (const side of pair) {
    f.box(x + side * 2.114, 3.352, rear, 0.117, 6.743, 0.286, brass);
    const a = x + side * 2.159;
    f.rod([a, 0.12, back + 1.28], [a, 0.246, back + 1.28], 0.197, brass, 0, 0.068, 10);
    f.rod([a, 0.218, back + 1.28], [a, 1.331, back + 1.28], 0.058, brass, 0, 0.033, 10);
    f.rod([a, 1.186, back + 1.28], [a, 1.373, back + 1.28], 0.056, brass, 0, 0.181, 10);
    f.rod([a, 1.37, back + 1.28], [a, 1.665, back + 1.28], 0.059, white);
    f.rod([a, 1.665, back + 1.28], [a, 1.759, back + 1.28], 0.032, 0xf8c861, 7, 0.009, 6);
  }
  if (r === sanctuary) {
    f.arch(x, 3.84, rear + 0.152, 2.56, 1.41, 0.138, brass);
    for (const s of pair) {
      f.rod([x + 1.354 * s, 0.365, rear + 0.2], [x + 1.354 * s, 3.841, rear + 0.2], 0.067, brass);
      f.box(x + s * 1.713, 3.264, rear + 0.186, 0.154, 6.33, 0.147, trim, 1);
    }
    f.arch(x, 3.84, rear + 0.159, 2.481, 1.363, -1.27, 0x47372b);
  }
  f.box(x, 3.411, rear + 0.303, 0.102, 2.422, 0.144, brass);
  f.box(x, 3.94, rear + 0.312, 1.403, 0.093, 0.132, brass);
  for (let i = 0; i < 5; i++) {
    const z = front - 1.153 - ((front - back - 2.6) * i) / 4;
    f.box(x, height - 0.124, z, width - 0.298, 0.239, 0.196, wood, 4);
    for (const s of pair) {
      const u = x + s * (width * 0.5 - 0.321);
      f.box(u, height * 0.446, z, 0.211, height * 0.896, 0.354, trim, 1);
      f.rod([u, height * 0.866, z], [u - s * 1.5, height - 0.13, z], 0.081, wood, 4);
      if (i < 4) {
        f.place(u + s * 0.029, z - (front - back - 2.6) / 8, (s * Math.PI) / 2);
        f.box(0, 4.034, 0, 1.296, 2.123, 0.086, wood, 4);
        for (let n = 0; n < 3; n++)
          for (let j = 0; j < 5; j++) {
            const tone = [0x4f7086, 0xbf8c4c, 0x395873, 0x8e5955, 0xa6a571][(i + j + n) % 5];
            const u = (n - 1) * 0.39,
              y = 4.034 + (j - 2) * 0.389;
            f.quad(
              [u - 0.18, y - 0.18, 0.106],
              [u + 0.18, y - 0.18, 0.106],
              [u + 0.18, y + 0.18, 0.106],
              [u - 0.18, y + 0.18, 0.106],
              tone,
              8,
            );
          }
        f.place();
      }
      if (i % 2) {
        const u = x + 2.021 * s;
        f.rod([u, height - 0.131, z], [u, 4.47, z], 0.023, iron);
        f.rod([u, 4.581, z], [u, 4.311, z], 0.12, brass, 0, 0.286, 12);
        f.rod([u, 4.313, z], [u, 4.117, z], 0.237, 0xffddb4, 7, 0.102, 12);
      }
    }
  }
}
function council(f: Yard, root: T.Group) {
  entrance(f, offices);
  officeInterior(f, root);
  f.box(0, 7.16, -4.58, 10.36, 0.18, 9.53, trim, 1);
  f.place(-0.02, -4.58, Math.PI / 2);
  roof(f, 0, 5.2, 9.52, 10.4, 7.3, 1.48);
  f.place();
  for (const x of [-3.37, 0, 3.37]) {
    windowFrame(f, x, 5.083, 0.01, 1.29, 2.16);
    f.box(x, 3.878, 0.34, 2.21, 0.17, 0.89, trim, 1);
    f.box(x, 3.947, 0.36, 2.26, 0.076, 0.92, 0xb28770);
    for (const y of [4.1, 4.775, 4.885]) f.box(x, y, 0.76, 2.06, 0.044, 0.047, iron);
    for (let i = -8; i <= 8; i++) f.box(x + i * 0.126, 4.43, 0.76, 0.023, 0.892, 0.023, iron);
    for (const side of pair) {
      for (const y of [4.1, 4.88]) f.box(x + side * 1.01, y, 0.381, 0.043, 0.039, 0.761, iron);
      for (let i = 0; i < 6; i++) f.box(x + side * 1.01, 4.43, 0.15 + i * 0.104, 0.027, 0.88, 0.027, iron);
    }
    if (x) {
      windowFrame(f, x, 1.82, 0.02, 1.46, 1.48);
      for (let i = -4; i <= 4; i++) f.box(x + i * 0.163, 1.82, 0.225, 0.025, 1.59, 0.028, iron);
      for (const side of pair) f.box(x, 1.82 + side * 0.576, 0.223, 1.62, 0.038, 0.045, iron);
    }
  }
  for (const s of pair) f.box(s * 1.225, 1.143, 0.05, 0.33, 2.316, 0.11, 0x382f28);
  f.arch(0, 2.29, 0.108, 2.78, 1.37, -0.269, 0x382f28);
  f.arch(0, 2.29, 0.149, 2.78, 1.37, 0.166, trim, 1);
  for (const side of pair) f.box(side * 1.478, 1.15, 0.082, 0.177, 2.32, 0.14, trim, 1);
  sign(root, ['AYUNTAMIENTO'], -1.69, 5.39, 0.11, 1.456, 0.274);
  for (let n = 0; n < 4; n++) {
    const x = (n - 1.5) * 0.57,
      u = x * 1.57 - 0.29;
    f.rod([x, 4.23, 0.786], [u, 5.94, 1.67], 0.023, 0xb79452);
    f.rod([u, 5.94, 1.67], [u, 6.01, 1.67], 0.047, 0xd4ae5e);
    const p = (a: number, b: number): Point => [
      u + (x - u) * b * 0.39 + 0.676 * a,
      5.9 - b * 0.64 - 0.19 * a,
      1.655 - 0.323 * b + 0.093 * Math.sin(7 * a + n) + 0.184 * a,
    ];
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) {
        const palette =
          n === 0
            ? i < 6
              ? i === 2 || j === 2
                ? 0xb92b31
                : white
              : (i + j) % 2
                ? 0x074ca8
                : 0xf7cf2c
            : n === 1
              ? j < 2
                ? 0x03844c
                : j < 4
                  ? white
                  : 0x171719
              : n === 2
                ? j < 2 || j > 3
                  ? 0xbf2025
                  : 0xffca1d
                : 0x133b95;
        f.quad(
          p(i / 12, j / 6),
          p((i + 1) / 12, j / 6),
          p((i + 1) / 12, (j + 1) / 6),
          p(i / 12, (j + 1) / 6),
          palette,
          5,
        );
      }
    if (n === 3)
      for (let i = 0; i < 12; i++) {
        const [x, y, z] = p(
          0.5 + 0.18 * Math.cos((i * Math.PI) / 6),
          0.5 + 0.24 * Math.sin((i * Math.PI) / 6),
        );
        f.box(x, y, z + 0.013, 0.034, 0.033, 0.02, 0xffd639, 5);
      }
  }
  const t = 8.24;
  f.box(t, 4.96, -3.04, 6.51, 10.23, 6.1, white, 1);
  f.box(t, 3.49, -7.21, 4.32, 7.16, 2.46, white, 1);
  f.box(t, 0.29, 0.035, 6.53, 0.61, 0.112, granite);
  f.box(t, 10.12, -3.04, 6.77, 0.19, 6.32, trim, 1);
  f.box(t, 10.27, -3.04, 6.98, 0.135, 6.58, clay, 2);
  for (const x of [t - 1, t + 1]) {
    f.box(x, 5.93, 0.038, 1.312, 2.279, 0.13, glass);
    for (let i = -3; i <= 3; i++) f.box(x + i * 0.189, 5.93, 0.119, 0.078, 2.302, 0.086, white);
    for (let i = -5; i <= 5; i++) f.box(x, 5.93 + i * 0.226, 0.119, 1.34, 0.075, 0.087, white);
  }
  f.rod([t, 8.593, 0.028], [t, 8.593, 0.148], 1.051, iron, 0, 1.04, 48);
  f.rod([t, 8.593, 0.15], [t, 8.593, 0.161], 0.971, white, 0, 0.971, 48);
  for (let i = 0; i < 60; i++) {
    const p = (r: number, z: number): Point => [
      t + r * Math.sin((i * Math.PI) / 30),
      8.593 + r * Math.cos((i * Math.PI) / 30),
      z,
    ];
    f.rod(p(0.916, 0.173), p(i % 5 ? 0.867 : 0.765, 0.173), i % 5 ? 0.011 : 0.031, iron);
    if (i === 50 || i === 9)
      f.rod(p(-0.119, 0.185), p(i === 50 ? 0.481 : 0.739, 0.185), 0.05, iron, 0, 0.022);
  }
  f.rod([t, 8.593, 0.191], [t, 8.593, 0.245], 0.08, iron, 0, 0.08, 16);
  f.box(t, 2.88, 0.069, 1.056, 1.124, 0.095, 0xe6bf47);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++)
      f.box(
        t + (i - 1.5) * 0.23,
        2.88 + (j - 1.5) * 0.254,
        0.127,
        0.23,
        0.254,
        0.026,
        (i + j) % 2 ? 0xf9c43a : 0x23529c,
      );
  f.rod([t, 2.88, 0.148], [t, 2.88, 0.164], 0.266, 0x136340, 0, 0.266, 16);
  f.box(t, 3.55, 0.088, 1.028, 0.116, 0.127, 0xc29d3b);
  for (const [w, h] of monolito.escalones) {
    const bottom = h === monolito.escalones[0][1] ? 0.004 : 0.218;
    f.box(7.8, (h + bottom - 0.036) * 0.5, 3.85, w - 0.047, h - bottom - 0.036, w - 0.047, granite, 1);
    f.box(7.8, h - 0.018, 3.85, w, 0.036, w, trim, 1);
  }
  f.box(7.8, 0.603, 3.85, 1.072, 0.484, 1.072, granite, 1);
  f.box(7.8, 0.86, 3.85, 1.128, 0.106, 1.128, trim, 1);
  for (let i = 0; i < 4; i++) {
    f.place(7.8, 3.85, (i * Math.PI) / 2);
    f.quad(
      [-0.452, 0.91, 0.452],
      [0.452, 0.91, 0.452],
      [0.311, 2.95, 0.311],
      [-0.311, 2.95, 0.311],
      granite,
      1,
    );
    f.quad([-0.311, 2.95, 0.311], [0.311, 2.95, 0.311], [0, 3.196, 0], [0, 3.196, 0], trim, 1);
  }
  f.place();
  sign(root, ['EN HOMENAJE A LOS', 'PRIMEROS POBLADORES'], 7.8, 0.608, 4.391, 0.967, 0.306);
}

function nest(f: Yard, x: number, y: number, z: number) {
  f.rod([x, y, z], [x, y + 0.226, z], 0.579, 0x645038, 0, 0.78, 15);
  for (let i = 0; i < 42; i++) {
    const t = i * 0.612,
      u = t + 0.66 + f.random() * 0.88,
      r = 0.74 + f.random() * 0.176;
    const h = y + f.random() * 0.28;
    f.rod(
      [x + r * Math.cos(t), h, z + r * Math.sin(t)],
      [x + r * Math.cos(u), h + 0.107, z + r * Math.sin(u)],
      0.022,
      i % 2 ? 0xa38c65 : 0x684528,
      0,
      0.009,
      4,
    );
  }
}

function shrineModel(f: Yard, root: T.Group) {
  for (const s of pair) f.box(s * 5.53, 2.1, -9.61, 2.14, 4.35, 13.5, white, 1);
  f.box(1.97, 2.26, -19.35, 9.3, 4.78, 6, white, 1);
  f.box(-3.76, 2.11, -17.59, 2.22, 4.43, 2.66, white, 1);
  entrance(f, sanctuary);
  temple(f, sanctuary);
  roof(f, 0, -2.61, 9.61, 14.06, 7.13, 1.71);
  roof(f, 1.96, -16.51, 9.63, 6.03, 4.64, 1.79);
  for (const side of pair) {
    f.quad(
      [side * 6.86, 4.27, -2.66],
      [side * 4.371, 5.313, -2.66],
      [side * 4.371, 5.313, -16.58],
      [side * 6.86, 4.27, -16.58],
      clay,
      2,
    );
    f.place(side * 6.61, -9.6, (-side * Math.PI) / 2);
    for (const x of [-4, 0, 4]) windowFrame(f, x, 2.51, 0, 0.96, 1.324);
    f.place();
  }
  for (const s of pair) f.box(s * 3.897, 1.732, -2.799, 5.396, 3.49, 0.18, 0xb09e89, 1);
  f.box(0, 0.01, -1.41, 13.18, 0.076, 2.912, trim, 6);
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.84;
    if (i) windowFrame(f, x, 1.53, -2.715, 0.747, 0.912);
    f.arch(x, 2.34, 0.04, 1.585, 0.794, 0.256, white, 1);
  }
  for (let i = -3.5; i <= 3.5; i++) {
    const x = i * 1.84;
    f.box(x, 1.184, -0.18, 0.266, 2.425, 0.425, white, 1);
    f.box(x, 0.19, -0.18, 0.336, 0.415, 0.51, granite, 1);
    f.box(x, 2.297, -0.18, 0.36, 0.176, 0.52, trim);
  }
  f.box(0, 3.354, -0.179, 13.213, 0.487, 0.426, white, 1);
  f.box(0, 3.694, -1.356, 13.58, 0.241, 3.216, trim);
  for (const y of [3.95, 4.684]) f.box(0, y, 0.024, 13.2, 0.049, 0.051, iron);
  for (let i = -45; i <= 45; i++) f.box(i * 0.146, 4.223, 0.024, 0.024, 0.947, 0.026, iron);
  windowFrame(f, 0, 5.398, -2.81, 1.58, 2.37);
  for (const side of pair) windowFrame(f, side * 3.114, 5.46, -2.8, 0.919, 1.361);
  f.box(0, 8.435, -2.64, 2.84, 0.972, 0.414, white, 1);
  f.box(0, 8.81, -2.626, 3.08, 0.149, 0.545, trim);
  for (const s of pair) f.box(0.842 * s, 9.565, -2.64, 0.554, 1.52, 0.411, white, 1);
  f.arch(0, 10.167, -2.423, 1.158, 0.587, 0.541, white, 1);
  f.arch(0, 10.167, -2.85, 1.158, 0.587, 0.541, white, 1);
  f.arch(0, 10.167, -2.41, 2.244, 1.122, 0.132, clay);
  f.box(0, 10.986, -2.635, 1.002, 0.554, 0.471, white, 1);
  f.rod([0, 10.49, -2.561], [0, 9.921, -2.561], 0.059, iron);
  f.rod([0, 9.934, -2.561], [0, 9.336, -2.561], 0.174, 0xa07d3f, 0, 0.349, 15);
  f.rod([0, 9.336, -2.561], [0, 9.249, -2.561], 0.388, 0x726043, 0, 0.423, 15);
  nest(f, 0, 11.316, -2.638);
  cross(f, 0.27, 11.45, -2.633, 1.207);
  f.box(0, 0.039, 4.183, 14.974, 0.08, 9.467, trim, 6);
  f.rod([0, 0.045, 5.53], [0, 0.753, 5.53], 0.627, white, 1, 0.627, 22);
  f.rod([0, 0.75, 5.53], [0, 0.876, 5.53], 0.679, granite, 0, 0.679, 22);
  f.rod([0, 0.876, 5.53], [0, 0.889, 5.53], 0.539, glass, 3, 0.539, 22);
  for (const side of pair) f.rod([side * 0.61, 0.87, 5.53], [side * 0.61, 2.385, 5.53], 0.035, iron);
  f.arch(0, 2.385, 5.53, 1.218, 0.61, 0.062, iron);
  sign(root, ['NUESTRA SEÑORA DE BARBAÑO'], 0, 3.424, 0.062, 3.395, 0.318);
}

function parish(f: Yard, root: T.Group) {
  // Primary nave, sacristy, rear quarters and adjoining house, all in
  // building 13911. The front pavement faces NNW towards Vasco Núñez.
  entrance(f, nave);
  temple(f, nave);
  roof(f, -0.61, 0.39, 11.97, 18.274, 8.61, 2.454);
  f.box(-0.716, 3.935, -19.91, 7.914, 8.057, 4.66, white, 1);
  roof(f, -0.716, -17.69, 8.144, 4.999, 8.02, 1.964);
  f.box(-8.331, 1.94, -9.519, 3.94, 4.034, 16.407, white, 1);
  f.box(-11.21, 1.914, -3.69, 9.688, 4.013, 4.533, white, 1);
  f.box(-21.42, 2.419, -3.23, 11.068, 5.045, 17.319, white, 1);
  roof(f, -21.42, 5.67, 11.487, 17.804, 4.956, 1.918);
  f.box(8.547, 1.911, -3.813, 7.249, 4.005, 4.922, white, 1);
  f.box(9.64, 2.092, -19.83, 9.338, 4.38, 4.945, white, 1);
  f.box(10.21, 2.15, -29.283, 8.074, 4.445, 22.64, white, 1);
  roof(f, 10.21, -17.211, 8.502, 23.564, 4.4, 1.609);
  for (let i = -1; i < 2; i++) windowFrame(f, -21.42 + i * 3.45, 2.267, 5.43, 1.19, 1.424);
  for (let i = 0; i < 3; i++) windowFrame(f, -8.114 - i * 2.99, 2.276, -1.36, 0.911, 0.954);
  for (const side of pair) {
    f.place(-0.605 + side * 5.77, -9, (-side * Math.PI) / 2);
    for (const i of [-6, -3, 0, 3, 6]) windowFrame(f, i, 6.829, 0.022, 1.148, 0.926);
    f.place();
  }
  f.box(-0.61, 3.423, 0.661, 11.88, 0.386, 1.849, white, 1);
  for (const x of [-6.171, -2.804, 1.548, 4.942]) {
    f.box(x, 1.644, 1.244, 0.258, 3.313, 0.325, white, 1);
    f.box(x, 0.206, 1.244, 0.29, 0.434, 0.351, granite);
  }
  for (const side of pair) {
    door(f, -0.61 + side * 3.786, 0.167, 1.435, 2.626);
    f.box(-0.61 + side * 4.785, 5.99, 0.186, 0.23, 4.862, 0.286, trim, 1);
  }
  for (let i = -6; i <= 6; i++)
    for (let j = 0; j < 4; j++) {
      const col = [0x304675, 0x67969d, 0x944f2d, 0xd3a052, 0x384955, 0x85454a][Math.floor(f.random() * 6)];
      f.box(-0.61 + i * 0.404, 6.453 + j * 0.414, 0.165, 0.357, 0.361, 0.114, col, 3);
    }
  sign(root, ['PARROQUIA DE NUESTRA SEÑORA DE BARBAÑO'], -0.61, 3.418, 1.598, 5.14, 0.289);
  // Belfry and stork nest stand on the northwest corner.
  const x = 12.947,
    z = -3.486;
  f.box(x, 9.222, z, 3.13, 18.66, 3.583, white, 1);
  f.box(x, 18.569, z, 3.278, 0.14, 3.745, trim, 1);
  f.box(x, 15.351, z + 1.79, 0.596, 4.539, 0.112, 0x393834);
  f.box(x, 15.32, z + 1.855, 0.247, 4.583, 0.041, 0x191d20);
  f.box(x - 1.566, 16.268, z, 0.12, 1.086, 0.735, glass);
  f.box(x + 1.566, 16.268, z, 0.12, 1.086, 0.735, glass);
  nest(f, x - 0.22, 18.671, z + 0.486);
  cross(f, x + 1.08, 18.692, z, 2.239);
  f.box(0, 0.042, 6.253, 31.12, 0.117, 10.664, 0xe2cbb0, 6);
  for (let i = -3; i <= 3; i++) f.box(i * 4.438, 0.114, 6.253, 0.288, 0.019, 10.656, 0xb87561, 6);
  for (const s of pair) f.box(0, 0.114, 6.253 + 4.905 * s, 31.12, 0.019, 0.287, 0xb87561, 6);
  for (const [x, z] of seats) {
    f.place(x, z, z > 5 ? Math.PI : 0);
    for (const s of pair) {
      f.rod([s * 0.674, 0.113, 0.19], [s * 0.674, 0.9, -0.22], 0.033, iron);
      f.rod([s * 0.674, 0.113, -0.19], [s * 0.674, 0.49, 0.207], 0.034, iron);
      f.rod([s * 0.674, 0.475, 0.21], [s * 0.674, 0.648, 0.21], 0.026, iron);
      f.rod([s * 0.674, 0.648, 0.21], [s * 0.674, 0.659, -0.2], 0.03, iron);
    }
    for (let i = 0; i < 6; i++) f.box(0, 0.504, -0.205 + i * 0.08, 1.834, 0.04, 0.067, iron);
    for (let i = 0; i < 4; i++) f.box(0, 0.6 + i * 0.093, -0.159 - i * 0.022, 1.825, 0.077, 0.038, iron);
  }
  f.place();
  for (const x of [-4, 4]) {
    f.rod([x, 0.101, 9], [x, 4.036, 9], 0.106, iron, 0, 0.045);
    f.rod([x, 4.036, 9], [x, 4.487, 9], 0.179, 0xffe6c6, 7, 0.266);
    f.rod([x, 4.487, 9], [x, 4.677, 9], 0.301, iron, 0, 0.022);
    f.rod([x, 0.113, 2.33], [x, 0.837, 2.33], 0.208, iron, 0, 0.24, 10);
    f.rod([x, 0.832, 2.33], [x, 0.894, 2.33], 0.26, 0x424743, 0, 0.26, 10);
    f.rod([x, 0.895, 2.33], [x, 0.902, 2.33], 0.198, 0x161b18, 0, 0.199, 10);
  }
  for (let i = -7; i <= 7; i++) {
    if (Math.abs(i) < 2) continue;
    f.rod([i * 2.087, 0.076, 11.378], [i * 2.087, 0.802, 11.378], 0.074, iron);
    f.rod([i * 2.087, 0.757, 11.378], [i * 2.087, 0.795, 11.378], 0.078, trim);
  }
}

export function civic(group: T.Group, at: [number, number], mobile: boolean, foliage: T.Texture) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.817, vertexColors: true });
  const state = { value: new T.Vector2() };
  material.customProgramCacheKey = () => 'barbano-civic-4';
  material.onBeforeCompile = (shader) => {
    const header = 'uniform vec2 civic; varying vec3 localSite; varying float civicLayer;\n';
    shader.uniforms.civic = state;
    shader.vertexShader =
      header +
      'attribute float coat;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   localSite=position;civicLayer=coat;
   if(coat==5.)transformed.z+=.048*sin(civic.x*3.1+position.x*5.-position.y);
   `,
      );
    shader.fragmentShader =
      header +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   float coating=floor(civicLayer+.5);
   vec2 surface=vec2(localSite.x+localSite.z,localSite.y);
   if(coating==1. || coating==2. || coating==4. || coating>=6.) {
      vec3 fleck=fract(floor(localSite.xyz*76.)*vec3(.141,.122,.106));
      fleck+=dot(fleck,fleck.yxz+25.524);
      float grain=fract((fleck.x+fleck.y)*fleck.z)-.5;
      float fade=1.-smoothstep(.59,1.56,length(fwidth(localSite.xyz*37.)));
      diffuseColor.rgb*=1.+grain*.246*fade-.126*(1.-smoothstep(.13,1.033,localSite.y));
      if(coating==4.)diffuseColor.rgb*=.856+.124*sin(148.*surface.x+sin(surface.y*4.2));
      if(coating==2.||coating==6.||coating>=9.){
       vec2 p=localSite.xz*(coating==2.?vec2(4.932,3.717):vec2(1.663));
       vec2 w=fwidth(p)*.61+.002;
       vec2 edge=(1.-smoothstep(.021-w,.021+w,abs(fract(p+.5)-.5)))*(1.-smoothstep(.14,.46,w));
       float tone=fract(sin(dot(floor(p),vec2(5.339,98.33)))*733.33);
       diffuseColor.rgb*=.889+tone*.211-.25*max(edge.x,edge.y);
       if(coating==2.)diffuseColor.rgb*=1.+.179*sin(p.x*6.283)*(1.-smoothstep(.12,.32,w.x));
      }
   }
   if(coating==3.)totalEmissiveRadiance+=vec3(.18,.087,.042)*civic.y;
   if(coating==7.)totalEmissiveRadiance+=vec3(1.,.62,.31)*(.04+2.6*civic.y);
   if(coating>7.5&&coating<8.5)totalEmissiveRadiance+=diffuseColor.rgb*(.31+.81*(1.-civic.y));
   if(coating>=9.) {
     vec2 floorUV=localSite.xz;
     float shadows=0.;
     if(coating==9.){
       vec2 desk=max(abs(floorUV-vec2(0.,-5.94))-vec2(2.58,.36),vec2(0.));
       vec2 seats=max(abs(vec2(abs(floorUV.x),floorUV.y)-vec2(4.14,-3.07))-vec2(.21,1.32),vec2(0.));
       shadows=min(length(desk),length(seats));
     } else {
       vec2 delta=vec2(abs(floorUV.x+(coating==10.?.61:0.)),floorUV.y);
       float rows=coating==10.?6.:4.;
       float width=coating==10.?1.56:1.18;
       delta.y+=coating==10.?3.013:6.;
       delta.y+=clamp(floor(.5-delta.y/1.371),0.,rows)*1.371;
       shadows=length(max(abs(delta-vec2(width+1.09,0.))-vec2(width,.136),vec2(0.)));
     }
     diffuseColor.rgb*=.42+.58*smoothstep(.02,.615,shadows);
     vec2 glow=abs(fract(floorUV*vec2(.21,.261)+.5)-.5);
     totalEmissiveRadiance+=diffuseColor.rgb*vec3(.236,.183,.126)*(1.-smoothstep(.0,.47,length(glow)))*(.4+civic.y);
   }
   `,
      );
  };
  const foliageMat = new T.MeshStandardMaterial({
    map: foliage,
    vertexColors: true,
    alphaTest: 0.47,
    roughness: 0.926,
    side: T.DoubleSide,
  });
  const instances: T.InstancedMesh[] = [];
  function create(site: Site, name: string, make: (f: Yard, root: T.Group) => void) {
    const root = new T.Group();
    root.position.set(site[0] - at[0], 0, site[1] - at[1]);
    root.rotation.y = site[2];
    root.name = name;
    const f = new Yard();
    make(f, root);
    if (site !== hall) {
      const species = site === shrine ? 'palm' : 'orange';
      const coords =
        site === shrine
          ? [
              [-6.283, 4.217],
              [6.283, 4.217],
            ]
          : trees;
      const geo = crown(
        { x: 1, y: 0, z: 0, w: 1, d: 1, h: 1, foliage: species, surface: 'plant', color: '#958a67' },
        mobile,
      );
      const inst = new T.InstancedMesh(geo, foliageMat, coords.length);
      coords.forEach(([x, z], i) => {
        const y = species === 'palm' ? 6.26 : 1.923 + f.random() * 0.38,
          w = species === 'palm' ? 5.66 : 2.331 + f.random() * 0.462;
        f.rod(
          [x, 0.082, z],
          [x, y, z],
          species === 'palm' ? 0.231 : 0.139,
          0x76513b,
          4,
          species === 'palm' ? 0.161 : 0.079,
          9,
        );
        f.rod([x, 0.085, z], [x, 0.135, z], 0.421, 0x69563d, 0, 0.421, 12);
        inst.setMatrixAt(
          i,
          new T.Matrix4()
            .makeRotationY(x)
            .scale(new T.Vector3(w, w * 0.824, w))
            .setPosition(x, y + 0.491, z),
        );
      });
      inst.castShadow = inst.receiveShadow = true;
      root.add(inst);
      instances.push(inst);
    }
    const building = new T.Mesh(f.finish(), material);
    building.castShadow = building.receiveShadow = true;
    root.add(building);
    group.add(root);
  }
  create(hall, 'Ayuntamiento de Barbaño', council);
  create(church, 'Parroquia de Nuestra Señora de Barbaño', parish);
  create(shrine, 'Ermita de Nuestra Señora de Barbaño', shrineModel);
  return {
    tick: (time: number, dusk: number) => state.value.set(time, dusk),
    dispose: () => instances.forEach((i) => i.dispose()),
  };
}
