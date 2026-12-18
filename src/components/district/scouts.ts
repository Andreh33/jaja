import type { Group } from 'three';
import { Joinery } from './interiors-shared';
import { profile, type XYZ } from './vehicles-kit';
import { type Workshop } from './studio';

const { PI, sin, cos } = Math;
const ivory = '#fff6ed';
const fur = [
  { coat: '#d4844c', tabby: '#854320', scarf: '#13456d', eyes: '#9dc760' },
  { coat: '#728398', tabby: '#354255', scarf: '#c72836', eyes: '#fdba47' },
  { coat: '#f8f2ed', tabby: '#ac6332', scarf: '#088978', eyes: '#5ad3fc' },
];

/** Three neighbourhood cats. The body is a single continuous profile from the haunches to the shoulders. */
function body(s: Workshop, p: Group, n: number) {
  const c = new Joinery(s, 'cat/body' + n);
  const { coat, tabby, scarf } = fur[n];
  const extent = profile([
    [0, 0.067],
    [0.067, 0.142],
    [0.159, 0.158],
    [0.25, 0.126],
    [0.348, 0.098],
    [0.445, 0.081],
    [0.518, 0.085],
  ]);
  const centre = profile([
    [0, -0.071],
    [0.127, -0.052],
    [0.258, -0.036],
    [0.321, 0],
    [0.44, 0.023],
    [0.518, 0.05],
  ]);
  const ySize = 0.518;
  const silhouette = (u: number, v: number): XYZ => {
    const a = PI * 2 * u,
      y = ySize * v,
      r = extent(y);
    return [r * cos(a), y, centre(y) + r * (1.042 + 0.354 * (1 - v)) * sin(a)];
  };
  c.patch(c.matte, 22, 18, silhouette, true, coat);
  c.patch(
    c.matte,
    9,
    10,
    (u, v) => {
      const y = 0.215 + 0.21 * v;
      const a = (u - 0.5) * 1.671;
      const r = extent(y);
      return [r * sin(a), y, centre(y) + r * (1.48 - 0.7 * y) * cos(a) + 0.002];
    },
    false,
    ivory,
  );
  for (const d of [-1, 1]) {
    c.bead([0.127 * d, 0.132, -0.016], [0.075, 0.127, 0.106], coat, c.matte, [0.283, 0, 0.113 * d]);
    c.bead([0.145 * d, 0.038, 0.071], [0.056, 0.04, 0.113], ivory);
    c.bead([0.053 * d, 0.187, 0.134], [0.051, 0.193, 0.046], coat, c.matte, [-0.114, 0, 0.026 * d]);
    c.bead([0.053 * d, 0.043, 0.161], [0.049, 0.042, 0.087], ivory);
    for (let i = 0; i < 3; i++) {
      const delta = (i - 1) * 0.025;
      c.bead([0.053 * d + delta, 0.033, 0.221], [0.014, 0.021, 0.022], ivory);
      const h = 0.248 + 0.044 * i;
      const side = extent(h);
      c.line(
        c.matte,
        [
          [side * 0.492 * d, h + 0.051, -0.169 + 0.026 * i],
          [side * d, h + 0.021, centre(h)],
          [side * 0.911 * d, h, centre(h) + side * 0.571],
        ],
        0.008,
        6,
        false,
        tabby,
      );
    }
  }
  c.pipe([0, 0.447, 0.031], 0.095, 0.043, scarf, c.matte, [0.08, 0, 0], 0.953, 18);
  c.trim([0, 0.425, 0.124], 0.021, 0.005, '#e5b34a');
  c.bead([0, 0.392, 0.136], [0.023, 0.022, 0.021], '#ffe19f', c.lit);
  c.attach(p, true);
}

function muzzle(s: Workshop, p: Group, n: number) {
  const c = new Joinery(s, 'cat/face' + n);
  const { coat, tabby, eyes } = fur[n];
  const black = '#19171b',
    pink = '#bf765e';
  c.bead([0, 0, 0], [0.145, 0.132, 0.126], coat);
  c.bead([0, -0.068, 0.083], [0.088, 0.055, 0.052], ivory);
  c.patch(
    c.matte,
    12,
    17,
    (u, v) => {
      const y = -0.058 + 0.143 * v;
      const r = (0.029 + 0.011 * cos(PI * v)) * (1 - v ** 8);
      const x = (u - 0.5) * 2 * r;
      const z = 0.126 * Math.sqrt(Math.max(0, 1 - (x * x) / (0.145 * 0.145) - (y * y) / (0.132 * 0.132))) + 0.001;
      return [x, y, z];
    },
    false,
    ivory,
  );
  c.bead([0, -0.027, 0.158], [0.019, 0.011, 0.013], pink);
  c.line(
    c.matte,
    [
      [0, -0.036, 0.153],
      [0, -0.058, 0.151],
    ],
    0.002,
    1,
    false,
    black,
  );
  // Lay tapered markings directly on the ellipsoid so that they follow the cheeks.
  function stripe(centre: number, direction: number, y: number, dy: number, w: number) {
    c.patch(
      c.matte,
      8,
      13,
      (u, v) => {
        const x = centre + direction * v + (u - 0.5) * w * dy * -1 * Math.sin(PI * v) ** 0.47;
        const h = y + dy * v + (u - 0.5) * w * direction * Math.sin(PI * v) ** 0.47;
        return [x, h, 0.126 * Math.sqrt(Math.max(0, 1 - (x * x) / (0.145 * 0.145) - (h * h) / (0.132 * 0.132))) + 0.00162];
      },
      false,
      tabby,
    );
  }
  if (n !== 2) stripe(0, 0.002, 0.131, -0.046, 0.283);
  for (const d of [-1, 1]) {
    c.bead([0.044 * d, -0.042, 0.118], [0.054, 0.041, 0.039], ivory);
    c.line(
      c.matte,
      [
        [0, -0.059, 0.15],
        [0.026 * d, -0.072, 0.141],
        [0.044 * d, -0.063, 0.139],
      ],
      0.002,
      7,
      false,
      black,
    );
    for (let i = 0; i < 4; i++) {
      const y = -0.034 - i * 0.01;
      c.line(
        c.matte,
        [
          [0.068 * d, y, 0.155],
          [0.13 * d, y + 0.012 - i * 0.008, 0.158],
          [0.214 * d, y + 0.018 - i * 0.017, 0.158],
        ],
        0.0018,
        6,
        false,
        ivory,
      );
    }
    const a = (u: number, v: number, depth: number): XYZ => {
      const t = 1 - v;
      const r = (1 - 0.828 * v) * Math.sqrt(1 - v ** 8) * (0.684 + 0.316 * Math.sin(PI * Math.min(1, v * 1.95)));
      const tilt = n === 0 ? 0.016 : n === 1 ? 0.028 : 0.019;
      return [
        d * (0.077 + tilt * v) + (u - 0.5) * 0.136 * r,
        0.028 + (n === 0 ? 0.18 : n === 1 ? 0.16 : 0.172) * v - 0.009 * t * cos(u * PI),
        0.043 - depth + 0.018 * t * sin(PI * u) - v * 0.032,
      ];
    };
    c.patch(c.matte, 9, 13, (u, v) => a(u, v, 0.008), false, n === 2 && d === 1 ? tabby : coat);
    c.patch(c.matte, 9, 13, (u, v) => a(u, v, 0.098 * (1 - v) + 0.008), true, tabby);
    c.patch(c.matte, 9, 14, (u, v) => a(0.13 + 0.74 * u, 0.217 + 0.664 * v, 0.0), false, pink);
    for (let j = 0; j < 2; j++) c.patch(c.matte, 4, 4, (u, v) => a(j, v, 0.008 + 0.098 * u * (1 - v)), !!j, coat);
    c.bead([0.063 * d, 0.019, 0.107], [0.036, 0.036, 0.023], black);
    c.bead([0.062 * d, 0.018, 0.113], [0.031, 0.031, 0.022], eyes, c.lit);
    c.bead([0.061 * d, 0.018, 0.124], [0.019, 0.028, 0.014], black);
    c.bead([0.055 * d, 0.029, 0.134], [0.008, 0.009, 0.006], ivory, c.lit);
    c.bead([0.069 * d, 0.007, 0.136], [0.003, 0.003, 0.003], ivory, c.lit);
    if (n !== 2 || d === 1) stripe(0.057 * d, -0.013 * d, 0.118, -0.048, 0.31);
    if (n !== 2 || d === -1) {
      stripe(0.138 * d, -0.039 * d, 0.034, -0.038, 0.269);
      stripe(0.137 * d, -0.051 * d, 0.004, -0.046, 0.226);
    }
  }
  const g = c.attach(p, true);
  g.position.set(0, 0.554, 0.061);
  return g;
}

export function kitten(s: Workshop, n: number) {
  const cat = s.group(s.root);
  body(s, cat, n);
  const head = muzzle(s, cat, n);
  const c = new Joinery(s, 'cat/tail' + n);
  const strip: XYZ[] = [
    [0, 0, 0],
    [-0.157, -0.025, -0.04],
    [-0.23, -0.032, 0.054],
    [-0.293, -0.016, 0.118],
    [-0.382, 0.024, 0.111],
    [-0.39, 0.082, 0.135],
  ];
  c.line(c.matte, strip, 0.038, 18, false, fur[n].coat);
  c.line(c.matte, strip.slice(3), 0.039, 11, false, fur[n].tabby);
  c.bead([-0.386, 0.089, 0.139], [0.037, 0.041, 0.036], ivory);
  const tail = c.attach(cat, true);
  tail.position.set(-0.095, 0.091, -0.151);
  s.shadow(cat, -0.041, 0.011, 0.058, 1.067, 0.822, 0.946);
  s.shadow(cat, -0.028, 0.013, 0.012, 0.637, 0.568, 0.863);
  const bell = s.group(cat, 0, 0.398, 0.129);
  s.light(bell, 0, 0, 0.016, 0.336, 0.257, '#ffd57a', 0.431);
  s.turns.push((t) => {
    if (!cat.visible) return;
    const age = t + n * 1.737;
    head.rotation.y = 0.118 + 0.393 * sin(age * 0.913) + 0.124 * sin(age * 1.529);
    head.rotation.z = 0.129 * sin(age * 0.842);
    head.rotation.x = -0.114 + 0.19 * cos(age * 1.749);
    head.position.y = 0.558 + 0.007 * sin(age * 3.186);
    tail.rotation.x = 0.098 * sin(age * 3.264);
    tail.rotation.z = -0.131 - 0.151 * cos(age * 1.628);
    bell.scale.setScalar(0.621 + 0.217 * sin(age * 2.813));
  });
  return cat;
}

export function placeKitten(cat: Group, index: number, x: number) {
  const d = index % 2 === 0 ? -1 : 1;
  cat.position.set(x + d * 1.967, 0.283, 3.271);
  cat.rotation.y = -d * 0.443;
  cat.scale.setScalar(1.133);
}
