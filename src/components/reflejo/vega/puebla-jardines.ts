import type { Yard } from './puebla';

type Point = [number, number, number];
const { sin, cos, PI } = Math;
const tau = PI * 2;
const golden = PI * (3 - Math.sqrt(5));
const leaves = [0x6a8733, 0x7d9a46, 0x4f7435, 0x376033, 0x718336];
const bloom = [0xac4375, 0xe7d2c8, 0xad406b, 0x843973, 0xd69539];
const plant = 12;
const bark = 14;

// A folded fan of pointed blades grows out of the turf. Change azimuth
// on each shoot so they do not all disappear when viewed end-on.
function rosette(f: Yard, x: number, y: number, z: number, count: number, length: number, flowers: number) {
  const phase = f.random() * tau;
  for (let i = 0; i < count; i++) {
    const a = i * golden + phase;
    const c = cos(a), s = sin(a);
    const d = length * (0.62 + 0.53 * f.random());
    const h = length * (0.39 + f.random() * 0.61);
    const point = (r: number, v: number, w: number): Point => [
      x + r * d * c - s * w * length,
      y + v * h,
      z + r * d * s + c * w * length,
    ];
    f.quad(point(0, 0, 0), point(0.52, 0.72, 0.205), point(1, 0.94, 0.01),
      point(0.54, 0.79, -0.22), leaves[i % leaves.length], plant);
    if (i % 3 || !flowers) continue;
    const [u, v, w] = point(0.56, 0.78, 0);
    const r = length * 0.183;
    for (let j = 0; j < 3; j++) {
      const t = a + tau * j / 3;
      f.quad([u, v, w], [u + r * cos(t - 0.89), v + r * 0.79, w + r * sin(t - 0.89)],
        [u + r * 1.25 * cos(t), v + r * 1.04, w + r * 1.25 * sin(t)],
        [u + r * cos(t + 0.89), v + r * 0.81, w + r * sin(t + 0.89)], j === 0 ? 0xf0c78a : flowers, plant);
    }
  }
}

export function beds(f: Yard, half: number, mobile: boolean) {
  const border = (a: number, b: number, r: number) => [
    -a + r, -b, a - r, -b, a, -b + r, a, b - r, a - r, b, -a + r, b, -a, b - r, -a, -b + r
  ];
  const cap=border(half, 1.415, 0.14);
  const soil=border(half - 0.145, 1.262, 0.12);
  const lawn=border(half - 0.203, 1.197, 0.153);
  f.wall(border(half - 0.03, 1.385, 0.145), 0.068, 0.183, 0x877d6a, 6);
  f.wall(cap, 0.183, 0.223, 0xbfb5a4, 6);
  f.ground(cap, 0.223, 0xbfb5a4, 6, [soil]);
  f.wall(soil, 0.223, 0.248, 0x69573c);
  f.ground(soil, 0.248, 0x69573c, 0, [lawn]);
  f.ground(lawn, 0.248, 0x738840, 15);
  for (let j = 0; j < 5; j++) {
    const u = (j / 4 - 0.5) * (2 * half - 1.6);
    const v = (j % 2 ? -0.68 : 0.67) + (f.random() - 0.5) * 0.24;
    for (let i = 0; i < (mobile ? 4 : 7); i++) {
      const a = i * golden + j;
      const r = 0.69 * Math.sqrt(i / 7);
      rosette(f, u + r * cos(a), 0.247, v + r * 0.49 * sin(a), mobile ? 6 : 8, 0.19 + f.random() * 0.104,
        i % 3 === 1 ? 0 : bloom[(j + Math.floor(4 * f.random())) % bloom.length]);
    }
  }
  for (let i = 0; i < (mobile ? 27 : 61); i++) {
    const x = (f.random() - 0.5) * (half * 2 - 0.5), z = (f.random() - 0.5) * 2.34;
    rosette(f, x, 0.248, z, 4, 0.063 + f.random() * 0.066, 0);
  }
}

export function flowerRing(f: Yard, mobile: boolean) {
  const groups = 28;
  for (let j = 0; j < groups; j++) {
    for (let i = 0; i < (mobile ? 3 : 6); i++) {
      const a = tau * j / groups + 0.034 * i;
      rosette(f, 4.657 * cos(a), 0.136, 4.657 * sin(a), 6, 0.148 + f.random() * 0.09,
        i % 3 ? 0 : (j % 3 ? 0xf3b932 : 0xe6dabc));
    }
  }
}

export function palmStem(f: Yard, x: number, z: number, mobile: boolean, h: number) {
  f.place(x, z);
  const stem = (u: number): Point => [0.064 * u, 0.07 + (h - 0.07) * u, 0.07 * u];
  const profile = [[0, 0.319], [0.127, 0.287], [0.493, 0.253], [0.688, 0.278], [0.798, 0.374], [0.878, 0.42], [0.963, 0.337], [1, 0.211]];
  for (let i = 1; i < profile.length; i++) {
    const [u, r] = profile[i - 1];
    const [v, w] = profile[i];
    f.rod(stem(u), stem(v), r, 0x765741, bark, w, mobile ? 8 : 12);
  }
  // Old leaf bases left by pruning are ochre diamonds on the shoulder.
  const count = mobile ? 37 : 68;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const a = i * golden;
    const u = 0.765 + 0.197 * t;
    const [x, y, z] = stem(u);
    const at = (d: number, dy: number, w: number): Point => [
      x + cos(a) * d - sin(a) * w, y + dy, z + sin(a) * d + cos(a) * w
    ];
    const r = 0.315 + 0.108 * sin(t * PI);
    f.quad(at(r - 0.033, -0.124, 0), at(r + 0.014, 0.008, -0.099), at(r + 0.048, 0.124, 0),
      at(r + 0.014, 0.008, 0.099), i % 3 === 0 ? 0xb0875a : 0x946944);
  }
}

export function magnolia(f: Yard, x: number, z: number, h: number, mobile: boolean) {
  f.place(x, z);
  f.rod([0, 0.071, 0], [-0.012, 0.435, 0.008], 0.186, 0x594a39, 1, 0.122, 8);
  f.rod([-0.012, 0.41, 0.008], [0.079, 2.284, 0.013], 0.123, 0x786954, 1, 0.086, 8);
  for (let i = 0; i < 8; i++) {
    const a = i * golden;
    const r = i === 7 ? 0.136 : 0.96 + f.random() * 0.28;
    const tip: Point = [cos(a) * r, h + f.random() * 0.39 + (i === 7 ? 0.87 : -0.49), sin(a) * r];
    const fork: Point = [0.07 + cos(a) * r * 0.38, 2.45 + f.random() * 0.49, sin(a) * r * 0.34];
    f.rod([0.07, 1.882 + i * 0.037, 0.011], fork, 0.065, 0x695742, 1, 0.04, 5);
    f.rod(fork, tip, 0.04, 0x63533f, 1, 0.016, 4);
    if (!mobile) {
      f.rod(fork, [cos(a + 0.57) * r, h - 0.46, sin(a + 0.57) * r], 0.031, 0x594a38, 1, 0.008, 4);
    }
  }
}
