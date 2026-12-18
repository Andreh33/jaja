import type { Group } from 'three';
import { Workshop, black, steel, paper } from './studio';
import { block, randomSequence, type Season } from './street';
import { hedge, tree } from './foliage';
import { upperFloor } from './residential';
import { store } from './storefront';
import { finish } from './surfaces';

export { block };
const fronts = [
  '#284162',
  '#a06568',
  '#69584a',
  '#8b909b',
  '#556c60',
  '#b25a38',
  '#8b5444',
  '#dab496',
  '#425874',
  '#c1876c',
  '#9f757c',
  '#746043',
  '#315762',
  '#a93e37',
  '#784031',
  '#88433d',
  '#a8a691',
  '#b6ada2',
];
const frames = [
  '#223149',
  '#66303c',
  '#37504d',
  '#2c3343',
  '#3c543c',
  '#4b5c42',
  '#325245',
  '#32516e',
  '#25374d',
  '#407080',
  '#514450',
  '#42312b',
  '#2f3641',
  '#b23426',
  '#292835',
  '#302738',
  '#234633',
  '#124db2',
];

function lantern(s: Workshop, p: Group, x: number, z: number) {
  const rim = s.metal('#2c3b4e');
  s.tube(p, x, 2.213, z, 0.089, 4.12, rim, 0.66, 10);
  s.tube(p, x, 0.721, z, 0.196, 1.035, rim, 0.69);
  s.tube(p, x, 1.23, z, 0.137, 0.049, s.metal('#b39157', 0.384));
  s.tube(p, x, 0.321, z, 0.261, 0.162, rim);
  s.tube(p, x, 4.218, z, 0.267, 0.098, rim);
  s.tube(p, x, 4.586, z, 0.208, 0.666, s.lamp('#ffdb9a', 1.7), 1.32, 6);
  s.cone(p, x, 5, z, 0.406, 0.267, rim, 6);
  s.ball(p, x, 5.19, z, 0.085, rim);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    s.pole(
      p,
      [x + Math.cos(a) * 0.215, 4.227, z + Math.sin(a) * 0.215],
      [x + Math.cos(a) * 0.29, 4.92, z + Math.sin(a) * 0.29],
      0.022,
      rim,
    );
  }
  s.light(p, x, 4.538, z + 0.28, 2.12, 2.12, '#ffc471', 0.541);
  s.light(p, x, 4.62, z + 0.31, 4.218, 4.218, '#fb8755', 0.109);
  s.light(p, x, 0.299, z, 3.034, 3.341, '#ffb770', 0.25, 'floor');
  s.light(p, x, 4.357, z + 0.267, 1.46, 2.84, '#ff9b4b', 0.161);
}

function balcony(s: Workshop, p: Group, x: number, y: number, z: number, w: number) {
  s.box(p, x, y, z + 0.48, w, 0.14, 1.17, '#93a9b5');
  for (const dir of [-1, 1]) s.box(p, x + dir * (w / 2 - 0.133), y - 0.098, z + 0.339, 0.12, 0.324, 0.58, '#70819a');
  const bars = Math.round(w / 0.245);
  for (let i = 0; i <= bars; i++) s.box(p, x + (i / bars - 0.5) * w, y + 0.39, z + 1, 0.04, 0.777, 0.04, black);
  s.box(p, x, y + 0.804, z + 1, w + 0.142, 0.075, 0.082, black);
  for (const d of [-1, 1]) s.box(p, x + (d * w) / 2, y + 0.801, z + 0.572, 0.06, 0.073, 0.911, black);
  hedge(s, p, x + w / 2 - 0.46, y + 0.069, z + 0.449, 0.311);
}

function rooftop(s: Workshop, p: Group, index: number, y: number) {
  // A set of rooftop gardens, panels and sports courts rewards the bird's-eye view.
  if ([0, 3, 7, 8, 14, 16].includes(index)) {
    for (let row = 0; row < 2; row++) {
      const z = -8.183 + row * 2.016;
      for (let col = 0; col < 4; col++) {
        const x = (col - 1.5) * 1.712;
        const panel = s.group(p, x, y + 0.466, z);
        panel.rotation.x = 0.355;
        s.box(panel, 0, 0, 0, 1.639, 0.111, 1.876, steel);
        s.box(panel, 0, 0.058, 0, 1.506, 0.022, 1.751, '#1c355a');
        for (let i = -1; i <= 1; i++) s.box(panel, i * 0.396, 0.074, 0, 0.022, 0.021, 1.744, '#4e6881');
        s.box(panel, 0, 0.075, 0, 1.523, 0.027, 0.026, steel);
        s.tube(p, x, y + 0.384, z - 0.73, 0.055, 0.756, steel);
        s.shadow(p, x, y + 0.017, z, 3.319, 3.56, 0.54);
      }
    }
  } else if (index === 12) {
    // Basketball half court.
    const z = -6.029;
    s.box(p, 0, y + 0.031, z, 7.825, 0.058, 5.143, '#417c71');
    for (const dir of [-1, 1]) {
      s.box(p, 3.62 * dir, y + 0.072, z, 0.064, 0.023, 4.657, paper);
      s.box(p, 0, y + 0.072, z + 2.301 * dir, 7.259, 0.023, 0.058, paper);
      s.box(p, dir * 0.966, y + 0.072, z - 1.478, 0.054, 0.023, 1.597, paper);
    }
    s.box(p, 0, y + 0.071, z - 1.475, 1.901, 0.021, 1.606, '#d1604d');
    s.ring(p, 0, y + 0.093, z - 0.75, 0.936, 0.033, paper).rotation.x = -Math.PI * 0.5;
    s.tube(p, 0, y + 0.908, z - 2.133, 0.075, 1.76, black);
    s.box(p, 0, y + 1.768, z - 2.134, 1.532, 0.953, 0.113, paper);
    s.ring(p, 0, y + 1.546, z - 1.718, 0.345, 0.098, '#e96939').rotation.x = -Math.PI * 0.5;
    s.ball(p, 1.162, y + 0.358, z + 0.364, 0.294, '#f08b35');
    for (let i = 0; i < 3; i++) s.ring(p, 1.162, y + 0.361, z + 0.364, 0.289, 0.039, black).rotation.y = (i * Math.PI) / 3;
  } else {
    for (const x of [-3.99, 3.997]) for (let i = 0; i < 3; i++) hedge(s, p, x, y, -8.311 + i * 1.235, 0.438);
    const canopy = index === 1 || index === 9 || index === 10 || index === 11;
    if (canopy) {
      s.box(p, 0, y + 0.044, -6.649, 5.211, 0.088, 3.73, '#946549');
      for (const d of [-1, 1]) {
        for (const z of [-8.39, -5.03]) s.box(p, d * 2.391, y + 1.142, z, 0.123, 2.263, 0.129, '#7f4e3a');
        s.box(p, d * 2.396, y + 2.226, -6.678, 0.162, 0.178, 4.311, '#7f4e3a');
        s.box(p, d * 1.847, y + 0.344, -6.55, 0.726, 0.657, 2.597, '#cc9a75', 0.103);
        s.box(p, d * 2.191, y + 0.783, -6.55, 0.151, 0.519, 2.61, '#d7ad96', 0.12);
      }
      s.tube(p, 0, y + 0.432, -6.78, 0.619, 0.737, '#886540');
      s.tube(p, 0, y + 0.809, -6.78, 0.831, 0.071, paper);
      for (let i = -4; i <= 4; i++)
        s.box(p, 0, y + 2.37, -6.677 + i * 0.461, 5.507, 0.136, 0.231, i % 2 ? paper : '#b08964');
      s.light(p, 0, y + 0.104, -6.48, 7.6, 5.531, '#ffb673', 0.441, 'floor');
      for (let i = -3; i <= 3; i++) s.ball(p, i * 0.678, y + 2.08, -4.958, 0.075, s.lamp('#ffeaa0'), true);
    } else {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 1.522;
        s.box(p, x, y + 0.181, -7.226, 1.394, 0.409, 2.441, '#9d5842');
        for (let j = 0; j < 5; j++) {
          const z = -8.088 + j * 0.44;
          s.ball(p, x, y + 0.468, z, 0.466, j % 2 ? '#69903d' : '#4d6c3e', true).scale.x = 0.68;
          s.ball(p, x + 0.232, y + 0.799, z, 0.133, i % 2 ? '#ffc763' : '#df893f', true);
        }
      }
    }
  }
}

function upper(s: Workshop, p: Group, index: number, face: string, holidays: boolean) {
  const height = [1, 2, 2, 2, 1, 1, 2, 1, 1, 2, 2, 2, 2, 1, 2, 1, 1, 2][index];
  const modern = [0, 2, 3, 8, 12, 14, 16, 17].includes(index);
  const width = modern ? 11.39 : 11.42;
  const cornice = modern ? '#7c95a7' : '#dbc6a7';
  const base = 5.29,
    roof = base + 2.71 * height;
  p.userData.height = roof + 0.39;
  const setback = index === 7 ? 0.536 : modern ? -0.75 : 0.165;
  const frame = modern ? '#28364a' : '#d6c6b0';
  if (index === 4) {
    const loft = s.custom(
      p,
      'lodge',
      [
        [-5.12, 5.25],
        [-5.12, 5.919],
        [0, 8.225],
        [5.12, 5.919],
        [5.12, 5.25],
      ],
      7.259,
      '#82513b',
    );
    loft.position.z = -7.862;
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.833,
        length = 2.72 - 0.457 * Math.abs(x);
      s.box(p, x, 5.348 + length / 2, -0.55, 0.092, length, 0.141, '#59382a');
    }
    s.box(p, 2.891, 7.218, -5.418, 0.914, 2.34, 1.08, '#9b6152');
    s.box(p, 2.891, 8.422, -5.418, 1.047, 0.204, 1.195, '#584134');
    for (const dir of [-1, 1]) {
      s.box(p, dir * 2.74, 7.01, -4, 6.128, 0.301, 8.52, '#554649').rotation.z = -dir * 0.43;
      s.box(p, dir * 2.74, 7.18, -4, 6.138, 0.148, 8.528, finish(s, 'roof', holidays ? '#b59981' : '#985440')).rotation.z =
        -dir * 0.43;
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.834 + 0.416,
        h = 1.862 - Math.abs(x) * 0.392;
      s.box(p, x, 5.601 + h / 2, -0.562, 0.652, h, 0.105, s.lamp('#ffc576'));
      s.box(p, x, 5.963, -0.483, 0.674, 0.073, 0.091, '#59382a');
      s.light(p, x, 5.89, -0.412, 1.741, 2.49, '#ffb96a', 0.284, 'wall');
    }
    return;
  }
  upperFloor(s, p, index, width, height, base, setback, modern, face, frame, cornice, balcony);
  const centre = (-9.59 + setback + 0.27) / 2,
    depth = 9.59 + setback + 0.53;
  s.box(p, 0, roof + 0.197, centre, width + 0.442, 0.254, depth, frames[index]);
  s.box(p, 0, roof + 0.348, centre, width + 0.165, 0.083, depth - 0.193, finish(s, 'flagstone', cornice));
  const surface = roof + 0.39;
  s.box(p, 0, surface + 0.22, -9.484, width + 0.133, 0.48, 0.187, frames[index]);
  for (const d of [-1, 1]) {
    s.box(p, d * (width / 2 - 0.155), surface + 0.175, centre, 0.187, 0.417, depth - 0.182, frames[index]);
    s.box(p, d * (width / 2 - 0.155), surface + 0.383, centre, 0.254, 0.067, depth - 0.138, cornice);
  }
  rooftop(s, p, index, surface);
  if (index === 6) {
    s.box(p, 0, roof + 1.136, -2.16, 2.441, 2.23, 2.64, face);
    s.tube(p, 0, roof + 1.176, -0.79, 0.856, 0.141, s.lamp('#ffedc1'), 1, 40).rotation.x = Math.PI / 2;
    s.ring(p, 0, roof + 1.176, -0.676, 0.824, 0.06, black);
    s.pole(p, [0, roof + 1.176, -0.65], [0.205, roof + 1.713, -0.65], 0.044, black);
    s.pole(p, [0, roof + 1.176, -0.65], [-0.387, roof + 1.01, -0.65], 0.048, black);
    s.cone(p, 0, roof + 2.996, -2.16, 2.268, 1.557, frames[index], 4).rotation.y = Math.PI / 4;
  } else if (index === 8) {
    for (let n = 0; n < 3; n++) {
      const x = n * 2 - 2;
      s.tube(p, x, roof + 1.837, -3.15, 0.577, 3.349, steel, 0.74, 12);
      s.tube(p, x, roof + 3.455, -3.15, 0.449, 0.178, s.lamp('#ff695f'));
    }
  } else {
    for (let i = 0; i < 2; i++) {
      const x = 2.14 + i * 1.486;
      s.box(p, x, roof + 0.751, -2.737, 1.283, 0.844, 1.143, '#677e88');
      s.shadow(p, x, roof + 0.416, -2.717, 2.748, 2.587, 0.67);
      s.tube(p, x, roof + 0.767, -2.15, 0.324, 0.087, black).rotation.x = Math.PI / 2;
      for (let j = -2; j <= 2; j++) s.box(p, x, roof + 0.767 + j * 0.113, -2.08, 0.653, 0.03, 0.044, steel);
    }
    const mast = -2.73;
    s.tube(p, mast, roof + 1.479, -3.615, 0.046, 2.621, s.metal(steel));
    s.box(p, mast, roof + 2.019, -3.615, 1.683, 0.045, 0.072, steel);
    s.box(p, mast, roof + 2.351, -3.615, 0.774, 0.042, 0.068, steel);
    s.ball(p, mast, roof + 2.795, -3.615, 0.066, s.lamp('#ff504d'));
    s.light(p, mast, roof + 2.797, -3.5, 0.9, 0.9, '#ff4751', 0.498);
    if (index % 3 === 2 || index === 15) {
      const x = -1.24,
        y = roof + 1.821;
      s.tube(p, x, y, -4.3, 0.942, 1.735, '#855a49', 1, 12);
      s.cone(p, x, y + 1.113, -4.3, 1.13, 0.572, '#453a40', 12);
      for (let i = -1; i <= 1; i++) s.tube(p, x, y + i * 0.681, -4.3, 0.96, 0.092, steel, 1, 12);
      for (const d of [-1, 1]) s.pole(p, [x + d * 0.94, roof + 0.43, -3.72], [x + d * 0.72, y - 0.83, -3.72], 0.061, steel);
    }
  }
}

export function storefront(s: Workshop, index: number, season: Season, holidays: boolean) {
  const p = s.group(s.root);
  const rnd = randomSequence(113 + index);
  store(s, p, index);
  upper(s, p, index, fronts[index], holidays);
  // Pavement, curb, fine seams, a drain, crossing and split lane paint.
  s.box(p, 0, 0.088, -1.719, block, 0.276, 11.86, '#626e7b');
  for (let i = -5; i < 5; i++) {
    for (let j = 0; j < 2; j++)
      s.box(
        p,
        (i + 0.5) * 1.18,
        0.25,
        2.27 + j * 1.186,
        1.162,
        0.059,
        1.17,
        finish(s, 'flagstone', ['#727b86', '#808894', '#7b828e'][Math.floor(rnd() * 3)]),
      );
    s.box(p, (i + 0.5) * 1.18, 0.122, 4.139, 1.159, 0.251, 0.281, finish(s, 'kerb', '#a2acb8'));
  }
  for (let i = 0; i < 8; i++) s.box(p, -2.486 + i * 0.087, 0.006, 4.417, 0.035, 0.01, 0.238, black);
  if (index % 2 === 0 || index === 15) lantern(s, p, -4.987, 3.683);
  if (index % 2 === 1 || index === 0) tree(s, p, 5.867, 2.517, season, index, holidays);
  for (const dir of [-1, 1]) {
    s.tube(p, dir * 2.765, 0.589, 3.841, 0.08, 0.644, black);
    s.shadow(p, dir * 2.765, 0.294, 3.841, 0.671, 0.548, 0.68);
    s.tube(p, dir * 2.765, 0.818, 3.841, 0.086, 0.073, s.lamp('#dfaf58', 0.75));
  }
  if (holidays || index % 4 === 0) {
    const coord = (i: number) => [-5.9 + i * 0.59, 6.236 + 0.583 * (i / 10 - 1) ** 2, 2.99];
    for (let i = 0; i < 20; i++) {
      const [x, y, z] = coord(i);
      s.pole(p, [x, y, z], coord(i + 1), 0.012, black, 4);
      s.tube(p, x, y - 0.055, z, 0.019, 0.118, black, 1, 4);
      s.ball(p, x, y - 0.144, z, 0.032, s.lamp(i % 2 ? '#fff4d9' : '#ffb873', 2), true);
      if (i % 2 === 1) s.light(p, x, y - 0.151, z + 0.049, 0.331, 0.331, '#ffa651', 0.38);
    }
  }
  s.pack(p);
  return p;
}
