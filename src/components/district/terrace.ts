import type { Group } from 'three';
import { Joinery, chrome, ivory, stock, flat } from './interiors-shared';
import { hedge } from './foliage';
import type { Workshop } from './studio';
import type { XYZ } from './vehicles-kit';

const chalk = '#eee7d9',
  ink = '#333334',
  chestnut = '#a56642',
  gold = '#d89853';
const { PI, sin, cos } = Math;

/** Cassette awning mounted on a cantilevered pergola. Each spring arm folds in the same inclined plane as the cloth. */
function shade(s: Workshop, p: Group) {
  const centre = s.group(p, -0.627, 2.973, -1.842);
  centre.rotation.x = 0.175;
  const wall = new Joinery(s, 'noa/cassette');
  const roller: [number, number, number] = [0, 0, PI / 2];
  const white = wall.finishPaint('white/alu', 0.306, 0.326);
  wall.block([0, 0.021, -0.085], [6.219, 0.244, 0.306], chalk, white, 0.073);
  wall.block([0, -0.018, 0.055], [6.064, 0.149, 0.054], ink);
  wall.pipe([0, 0.008, 0.089], 0.072, 6.052, '#57504d', wall.matte, roller);
  wall.block([0, -0.071, 0.029], [5.995, 0.029, 0.08], '#ffe7ae', wall.lit);
  for (const d of [-1, 1]) {
    wall.block([3.074 * d, 0.019, -0.017], [0.131, 0.241, 0.359], ivory, white, 0.053);
    for (const y of [-0.04, 0.077]) wall.pipe([d * 3.118, y, 0.058], 0.018, 0.025, chrome, wall.brass, roller);
  }
  wall.attach(centre, true);
  const canopy = new Joinery(s, 'noa/awning');
  const canvas = stock(s, 'awning', 'linen');
  // Tailored canvas, slight catenary sag and welded seams.
  const cloth = (u: number, v: number): XYZ => [
    (u - 0.5) * 5.928,
    0.064 - 0.029 * sin(PI * v) + 0.003 * cos(u * PI * 32) * sin(v * PI * 3),
    v,
  ];
  canopy.patch(canvas, 48, 8, cloth, false, '#374652');
  for (const u of [0.005, 0.338, 0.663, 0.995])
    canopy.patch(
      canvas,
      1,
      6,
      (a, v) => {
        const [x, y, z] = cloth(u + a * 0.002, v);
        return [x, y + 0.003, z];
      },
      false,
      '#736d5f',
    );
  const textile = canopy.attach(centre, true);
  textile.position.z = 0.105;
  const trim = new Joinery(s, 'noa/rail');
  trim.block([0, -0.037, 0.032], [6.164, 0.216, 0.146], chalk, white, 0.058);
  trim.block([0, -0.099, 0.098], [6.016, 0.013, 0.019], chrome, trim.brass);
  trim.block([0, -0.147, 0.052], [5.921, 0.015, 0.039], '#fff4d7', trim.lit);
  for (const d of [-1, 1]) {
    trim.block([3.05 * d, -0.029, 0.025], [0.047, 0.18, 0.16], ivory, white, 0.022);
    trim.pipe([d * 3.065, -0.041, 0.051], 0.014, 0.038, chrome, trim.brass, roller);
    trim.pipe([d * 2.85, -0.094, -0.054], 0.069, 0.102, chrome, trim.brass);
  }
  const rail = trim.attach(centre, true);
  // Two equal links hinge about the midpoint of the extension. Length never changes.
  const half = 1.566;
  const arms = [-1, 1].map((d, j) =>
    [0, 1].map((k) => {
      const bar = new Joinery(s, 'noa/link' + j + k);
      bar.block([0, 0, half * 0.5], [0.092, 0.078, half], chalk, white, 0.024);
      bar.block([0, -0.04, half * 0.5], [0.041, 0.006, half - 0.16], chrome, bar.brass);
      bar.pipe([0, 0, 0], 0.066, 0.084, ivory, white);
      bar.pipe([0, -0.046, 0], 0.038, 0.016, chrome, bar.brass);
      bar.pipe([0, -0.06, 0], 0.013, 0.018, ink);
      bar.pipe([0, 0.003, half], 0.049, 0.087, ivory, white);
      const arm = bar.attach(centre, true);
      arm.position.y = -0.078 - k * 0.036;
      return { arm, d, k };
    }),
  );
  let age = 0,
    last = 0;
  s.turns.push((t) => {
    const delta = Math.min(0.05, Math.max(0, t - last));
    last = t;
    age = Math.max(0, Math.min(1, age + delta * (s.action('toldos-noa') > 0.46 ? 0.57 : -0.57)));
    const extend = 0.207 + 2.86 * (0.5 + 0.5 * cos(age * PI));
    textile.scale.z = extend;
    rail.position.z = 0.105 + extend;
    const angle = Math.acos((extend - 0.055) / (2 * half));
    for (const pair of arms)
      for (const { arm, k, d } of pair) {
        arm.position.z = 0.105 + k * (extend - 0.055) * 0.5;
        arm.position.x = (2.85 - k * half * sin(angle)) * d;
        arm.rotation.y = (2 * k - 1) * angle * d;
      }
  });
}

function seating(s: Workshop, p: Group, index: number, w: number, x: number, z: number, yaw: number) {
  const chair = new Joinery(s, 'noa/teak' + index);
  const cushion = stock(s, 'noa/seat', 'linen');
  const rect = (y: number, z: number, depth: number, thickness: number, color: string) => {
    chair.block([0, y, z], [w, thickness, depth], color, chair.matte, 0.008);
  };
  rect(0.32, 0, 0.994, 0.065, chestnut);
  for (const d of [-1, 1]) {
    const x = (w / 2 - 0.055) * d;
    for (const v of [-1, 1]) chair.block([x, 0.31, 0.422 * v], [0.076, 0.623, 0.078], chestnut, chair.matte, 0.009);
    chair.block([x, 0.617, 0], [0.103, 0.058, 1.008], chestnut, chair.matte, 0.012);
    for (let i = 0; i < 20; i++)
      chair.block([x, 0.466, -0.37 + 0.039 * i], [0.042, 0.265, 0.022], i % 2 ? '#bb9d72' : '#d7aa71');
  }
  const back = [0, 1].map((i) => [-w / 2 + 0.065 + i * (w - 0.13), 0.836, -0.546]) as XYZ[];
  for (const [x, y, z] of back)
    chair.block([x, 0.58, z + 0.052], [0.065, y - 0.342, 0.065], chestnut, chair.matte, 0.006, [-0.186, 0, 0]);
  rect(0.833, -0.54, 0.063, 0.078, chestnut);
  for (let i = 0; i < 3; i++) rect(0.477 + i * 0.114, -0.458 - i * 0.025, 0.041, 0.064, chestnut);
  const n = w > 1.3 ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const width = (w - 0.169) / n;
    const cx = (i - (n - 1) * 0.5) * width;
    chair.block([cx, 0.443, 0], [width - 0.008, 0.193, 0.933], '#ebd9ba', cushion, 0.078);
    chair.block([cx, 0.744, -0.291], [width - 0.006, 0.53, 0.208], '#e9dfcd', cushion, 0.094, [-0.24, 0, 0]);
    chair.line(
      cushion,
      [
        [cx - 0.41 * width, 0.432, 0.47],
        [cx, 0.432, 0.477],
        [cx + 0.41 * width, 0.432, 0.47],
      ],
      0.006,
      9,
      false,
      '#c8af97',
    );
    if ((n === 3 && i !== 1) || index === 1) {
      chair.block([cx + (i - 1) * 0.102, 0.743, -0.047], [0.466, 0.467, 0.186], i === 0 ? gold : '#425764', cushion, 0.085, [
        -0.285,
        0.073 + i * 0.031,
        0.284 - i * 0.214,
      ]);
    }
  }
  const frame = chair.attach(p, true);
  frame.rotation.y = yaw;
  frame.position.set(x, 0, z);
  s.shadow(p, x, 0.014, z, w * 1.72, 2.63, 0.88);
}

export function terrace(s: Workshop, p: Group) {
  const frame = new Joinery(s, 'noa/pergola');
  const matte = frame.finishPaint('pergola', 0.387, 0.457);
  for (const x of [-3.592, 2.338]) {
    frame.block([x, 1.529, -2.066], [0.136, 3.051, 0.146], ink, matte, 0.011);
    frame.block([x, 0.036, -2.066], [0.24, 0.058, 0.259], ink, matte, 0.008);
    frame.block([x, 3.014, -2.571], [0.139, 0.17, 1.259], ink, matte, 0.007);
  }
  for (const y of [2.77, 3.033]) frame.block([-0.627, y, -2.098], [6.154, 0.128, 0.145], ink, matte);
  for (let j = 0; j < 27; j++) frame.block([-0.627, 3.069, -2.176 - j * 0.047], [6.045, 0.049, 0.029], ivory);
  // Stock of rolled outdoor canvases with contrasting linings.
  for (const x of [-4.064, 2.861]) {
    frame.block([x, 0.082, -1.19], [0.634, 0.158, 1.384], ink, matte, 0.016);
    for (let i = 0; i < 5; i++) {
      const h = 1.289 + 0.345 * i,
        z = -0.671 - 0.265 * i;
      frame.pipe([x, h * 0.5 + 0.15, z], 0.119, h, ['#9b683b', '#955948', '#f3c469', '#ded2bd', '#517664'][i]);
      frame.pipe([x, h + 0.15, z], 0.061, 0.012, '#42362e');
      frame.pipe([x, h + 0.055, z], 0.122, 0.094, chalk, frame.matte);
      frame.pipe([x, h * 0.314 + 0.215, z], 0.12, 0.025, chalk, frame.matte);
    }
    s.shadow(p, x, 0.012, -1.28, 1.668, 3.76, 0.81);
  }
  frame.attach(p, true);
  shade(s, p);
  seating(s, p, 0, 2.812, -0.854, -0.784, -0.059);
  seating(s, p, 1, 0.926, -2.907, 0.563, 1.067);
  seating(s, p, 2, 0.926, 1.456, 0.262, -1.21);
  const table = new Joinery(s, 'noa/table');
  for (let i = 0; i < 9; i++)
    table.block([-0.662, 0.428, 0.278 + 0.109 * i], [1.84, 0.041, 0.098], i % 3 ? chestnut : '#a2774f', table.matte, 0.007);
  for (const d of [-1, 1])
    for (const v of [-1, 1]) table.block([-0.662 + d * 0.829, 0.203, 0.724 + v * 0.345], [0.059, 0.405, 0.059], ink, matte);
  for (const d of [-1, 1]) {
    const x = -0.617 + d * 0.537;
    table.pipe([x, 0.47, 0.645], 0.149, 0.013, ivory, table.matte);
    table.pipe([x, 0.538, 0.645], 0.066, 0.127, ivory, table.matte, flat, 1.23);
    table.pipe([x, 0.601, 0.645], 0.072, 0.009, '#4e3023');
    table.trim([x + 0.081, 0.544, 0.645], 0.041, 0.011, ivory, table.matte);
  }
  table.attach(p, true);
  s.shadow(p, -0.67, 0.011, 0.743, 3.515, 2.526, 0.772);
  hedge(s, p, -0.797, 0.451, 0.613, 0.137);
  hedge(s, p, 2.21, 0, -1.124, 0.594);
  hedge(s, p, -3.782, 0, 0.625, 0.688);
}
