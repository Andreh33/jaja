import type { Group } from 'three';
import { Workshop, black, paper } from './studio';
import { Joinery, chrome, ivory, charcoal } from './interiors-shared';
import { randomSequence } from './street';
import { glazing, mural, plane } from './surfaces';
import { points, smooth } from './vehicles-kit';
const red = '#a41c21',
  golden = '#ffca44',
  blue = '#133846',
  card = '#c09864';
const { PI, sin } = Math;

function parcel(c: Joinery, x: number, y: number, z: number, r = 0.346) {
  c.block([x, y, z], [r, r * 0.771, r * 0.791], card, c.matte, 0.013);
  c.block([x, y + r * 0.387, z], [r + 0.003, 0.019, r * 0.174], '#bc6434');
  c.block([x, y, z + r * 0.402], [r * 0.155, r * 0.766, 0.012], red);
  c.block([x - r * 0.276, y + r * 0.087, z + r * 0.409], [r * 0.236, r * 0.199, 0.009], paper);
  for (let i = 0; i < 6; i++)
    c.block([x - r * 0.364 + i * r * 0.034, y + r * 0.089, z + r * 0.43], [0.004, r * 0.092, 0.008], black);
}

function crane(s: Workshop, p: Group) {
  const c = new Joinery(s, 'crane');
  const box = s.group(p, -0.533, 0, 0.81);
  c.block([0, 0.086, 0], [1.987, 0.148, 1.281], charcoal, c.brass, 0.031);
  c.block([0, 0.458, 0], [2.133, 0.714, 1.357], red, c.matte, 0.041);
  c.block([0, 0.782, 0], [2.239, 0.084, 1.424], chrome, c.brass, 0.021);
  c.block([0, 2.788, 0], [2.232, 0.451, 1.442], red, c.matte, 0.057);
  c.block([0, 2.579, 0], [2.244, 0.041, 1.448], chrome, c.brass, 0.011);
  for (const d of [-1, 1]) {
    for (const z of [-0.657, 0.657]) {
      c.block([d * 1.024, 1.718, z], [0.105, 1.842, 0.111], red, c.matte, 0.024);
      c.block([d * 1.024, 1.718, z + 0.054], [0.023, 1.742, 0.011], golden, c.lit);
    }
    c.block([d * 1.042, 2.247, 0], [0.034, 0.058, 1.409], chrome, c.brass);
    for (let i = 0; i < 5; i++)
      c.bead([d * (0.378 + i * 0.144), 2.794, 0.733], [0.022, 0.022, 0.023], i % 2 ? '#f9b442' : '#fffbab', c.lit);
  }
  c.block([0, 2.418, 0.347], [2.067, 0.103, 0.119], chrome, c.brass);
  c.block([0, 2.39, 0.413], [1.971, 0.045, 0.045], '#ffefcc', c.lit);
  c.block([-0.34, 0.403, 0.711], [0.823, 0.485, 0.052], chrome, c.brass, 0.018);
  c.block([-0.34, 0.406, 0.749], [0.75, 0.419, 0.038], '#322a26', c.matte, 0.017);
  c.block([-0.34, 0.405, 0.775], [0.707, 0.332, 0.026], '#171c27', c.brass);
  c.block([0.557, 0.598, 0.862], [0.668, 0.128, 0.541], red, c.matte, 0.036);
  c.block([0.562, 0.672, 0.861], [0.629, 0.032, 0.451], charcoal, c.brass, 0.013);
  c.pipe([0.391, 0.791, 0.893], 0.023, 0.211, chrome);
  c.bead([0.391, 0.906, 0.893], [0.088, 0.088, 0.088], red, c.brass);
  c.pipe([0.692, 0.697, 0.854], 0.098, 0.048, golden, c.lit);
  c.block([0.569, 0.374, 0.701], [0.273, 0.229, 0.082], black, c.brass);
  c.block([0.547, 0.377, 0.749], [0.013, 0.115, 0.024], chrome, c.brass);
  const rnd = randomSequence(812);
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < 3; j++) {
      parcel(c, -0.657 + k * 0.437, 0.973, (j - 1) * 0.369, 0.409);
      if ((rnd() > 0.531 || k === 2) && j < 2) parcel(c, -0.663 + k * 0.437, 1.289, (j - 1) * 0.368, 0.381);
    }
  }
  for (const d of [-1, 1]) {
    const pane = plane(s, box, 1.021 * d, 1.691, 0.04, 1.234, 1.701, glazing(s));
    pane.rotation.y = (-PI / 2) * d;
    pane.renderOrder = 1.6;
  }
  plane(s, box, 0, 1.698, 0.671, 1.992, 1.752, glazing(s)).renderOrder = 1.73;
  s.text(box, -0.341, 0.64, 0.791, 0.562, 0.098, 'RECOGIDA', paper);
  mural(s, box, '/district/brands/precios-locos.webp', 0, 2.802, 0.733, 0.711, 0.361, 1.9617, 0.971);
  c.attach(box, true);
  s.shadow(box, 0, 0.016, 0.099, 4.059, 2.594, 0.927);
  const head = s.group(box);
  const cable = s.tube(head, 0, 0, 0, 0.014, 1, black);
  s.box(head, 0, 2.421, 0, 0.213, 0.115, 0.189, chrome, 0.043);
  s.box(head, 0, 2.379, 0.123, 0.123, 0.037, 0.026, s.lamp('#ffde72'));
  const signal = s.group(box, -0.342, 0.441, 0.78);
  s.light(signal, 0, 0, 0.014, 1.436, 0.637, '#ffb644', 0.996);
  s.text(signal, 0, 0, 0.051, 0.618, 0.244, 'PREMIO', '#ffbb4e', '900 103px Arial');
  s.external.add(signal);
  const hook = s.group(head);
  const grip = new Joinery(s, 'claw');
  grip.block([0, 0, 0], [0.225, 0.201, 0.232], chrome, grip.brass, 0.017);
  grip.pipe([0, 0.133, 0], 0.065, 0.104, red);
  grip.attach(hook);
  const fingers = [0, 1, 2].map((n) => {
    const base = s.group(hook);
    base.rotation.y = (2 * PI * n) / 3;
    const clamp = s.group(base, 0.054, -0.057, 0);
    const jaw = new Joinery(s, 'claw/jaw');
    jaw.line(
      jaw.brass,
      [
        [0, 0, 0],
        [0.159, -0.103, 0],
        [0.214, -0.262, 0],
        [0.182, -0.419, 0],
        [0.107, -0.463, 0],
      ],
      0.016,
      13,
      false,
      chrome,
    );
    jaw.pipe([0.156, -0.105, 0], 0.034, 0.058, chrome, jaw.brass, [PI / 2, 0, 0]);
    jaw.block([0.116, -0.459, 0], [0.066, 0.033, 0.071], black, jaw.matte, 0.009, [0, 0, 0.216]);
    jaw.attach(clamp);
    return clamp;
  });
  const prize = new Joinery(s, 'parcel');
  parcel(prize, 0, 0, 0, 0.352);
  const boxTop = prize.attach(box);
  s.external.add(head);
  let progress = 0,
    last = 0;
  s.turns.push((t) => {
    const dt = Math.max(0, Math.min(0.07, t - last));
    last = t;
    progress = Math.max(0, Math.min(1, progress + dt * (s.action('precios-locos') > 0.467 ? 0.418 : -0.543)));
    const shift = smooth(progress / 0.257),
      descend = smooth((progress - 0.218) / 0.204);
    const grab = smooth((progress - 0.397) / 0.146),
      lift = smooth((progress - 0.544) / 0.247);
    const swing = smooth((progress - 0.753) / 0.247);
    const height = 2.153 - 0.471 * descend + 0.479 * lift;
    const px = -0.122 + 0.333 * shift - 0.782 * swing;
    head.position.set(px, 0, 0.362);
    hook.position.y = height;
    hook.rotation.y = 0.328 + 0.069 * sin(t * 1.711) * (1 - grab);
    for (const finger of fingers) finger.rotation.z = 0.208 - 0.294 * grab;
    cable.position.y = (2.418 + height) / 2;
    cable.scale.y = 2.418 - height;
    boxTop.position.set(0.211 - 0.782 * swing, 1.259 + 0.479 * lift, 0.362);
    boxTop.rotation.y = lift * sin(t * 1.27) * 0.053;
    signal.visible = progress > 0.829;
    signal.scale.setScalar(0.85 + 0.12 * sin(t * 5.61));
  });
}

function washingMachine(c: Joinery, x: number, y: number, z: number, dark = false) {
  const skin = dark ? '#4a5056' : '#e0e5e3';
  const face = z + 0.418;
  c.block([x, y + 0.641, z], [0.987, 1.264, 0.815], skin, c.matte, 0.018);
  c.block([x, y + 1.164, face], [0.942, 0.175, 0.038], dark ? '#191c1e' : ivory);
  c.block([x + 0.243, y + 1.155, face + 0.03], [0.393, 0.114, 0.044], black, c.brass, 0.006);
  for (let i = 0; i < 4; i++)
    c.block([x + 0.159 + i * 0.052, y + 1.166, face + 0.055], [0.039, 0.042, 0.008], '#74ceff', c.lit);
  c.pipe([x - 0.132, y + 1.156, face + 0.044], 0.072, 0.069, chrome, c.brass, [PI / 2, 0, 0]);
  c.block([x - 0.342, y + 1.159, face + 0.028], [0.197, 0.088, 0.014], skin);
  c.trim([x, y + 0.543, face], 0.361, 0.042, chrome);
  c.pipe([x, y + 0.543, face], 0.337, 0.047, black, c.brass, [PI / 2, 0, 0]);
  c.pipe([x, y + 0.543, face + 0.047], 0.285, 0.056, '#26323a', c.brass, [PI / 2, 0, 0]);
  c.trim([x, y + 0.543, face + 0.089], 0.257, 0.01, '#768088');
  c.trim([x, y + 0.543, face + 0.095], 0.231, 0.013, '#55636d');
  c.pipe([x + 0.381, y + 0.129, face + 0.013], 0.053, 0.012, chrome, c.brass, [PI / 2, 0, 0]);
}

function coffeeMachine(c: Joinery, x: number, y: number, z: number, shade: string) {
  const metal = c.brass;
  c.block([x, y + 0.326, z - 0.111], [0.433, 0.643, 0.397], shade, c.matte, 0.043);
  c.block([x, y + 0.573, z + 0.034], [0.478, 0.241, 0.503], shade, c.matte, 0.042);
  c.block([x, y + 0.562, z + 0.297], [0.384, 0.169, 0.041], black, metal, 0.012);
  c.block([x, y + 0.044, z + 0.014], [0.444, 0.078, 0.515], chrome, metal, 0.01);
  c.pipe([x, y + 0.391, z + 0.123], 0.117, 0.116, chrome);
  c.block([x + 0.137, y + 0.387, z + 0.119], [0.26, 0.033, 0.059], black, metal, 0.015);
  c.pipe([x, y + 0.162, z + 0.128], 0.084, 0.143, ivory, c.matte, [0, 0, 0], 1.29);
  c.pipe([x, y + 0.238, z + 0.128], 0.094, 0.008, '#563222');
  c.trim([x + 0.107, y + 0.174, z + 0.124], 0.059, 0.011, paper, c.matte);
  for (let i = -1; i <= 1; i++)
    c.pipe([x + i * 0.121, y + 0.577, z + 0.332], 0.029, 0.023, i === 0 ? '#84fc9d' : chrome, c.lit, [PI / 2, 0, 0]);
  c.pipe([x, y + 0.763, z - 0.064], 0.164, 0.147, blue, c.brass);
  c.pipe([x, y + 0.841, z - 0.064], 0.178, 0.026, black, c.brass);
  c.line(
    c.brass,
    points(6, (n) => [x - 0.121 - n * 0.137, y + 0.407 - n * 0.215, z + 0.038 + sin(n * PI) * 0.097]),
    0.012,
    8,
    false,
    chrome,
  );
}

export function appliances(s: Workshop, p: Group) {
  const c = new Joinery(s, 'appliances');
  crane(s, p);
  for (const d of [-1, 1]) {
    const x = -0.371 + d * 2.675;
    const z = 0.477;
    c.block([x, 0.061, z], [2.187, 0.122, 1.386], charcoal, c.brass);
    c.block([x, 0.12, z + 0.695], [2.096, 0.015, 0.022], golden, c.lit);
    for (const dx of [-0.526, 0.526]) {
      washingMachine(c, x + dx, 0.123, z, d === -1 && dx < 0);
      if (d === 1) coffeeMachine(c, x + dx, 1.414, z, dx > 0 ? red : ivory);
      else {
        const color = dx > 0 ? '#282d34' : red;
        c.block([x + dx, 1.648, z], [0.932, 0.46, 0.567], color, c.brass, 0.044);
        c.block([x + dx - 0.09, 1.654, z + 0.291], [0.688, 0.363, 0.032], black, c.matte);
        c.block([x + dx - 0.09, 1.654, z + 0.322], [0.624, 0.298, 0.05], blue, c.brass);
        c.block([x + dx - 0.066, 1.843, z + 0.364], [0.671, 0.034, 0.046], chrome, c.brass);
        for (let i = 0; i < 2; i++)
          c.pipe([x + dx + 0.36, 1.563 + i * 0.156, z + 0.313], 0.052, 0.051, chrome, c.brass, [PI / 2, 0, 0]);
      }
    }
    s.shadow(p, x, 0.013, z, 3.951, 2.103);
  }
  c.attach(p, true);
}
