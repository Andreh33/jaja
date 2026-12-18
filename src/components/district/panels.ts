import type { Group } from 'three';
import { Joinery, chrome, ivory, flat, stock } from './interiors-shared';
import { mural, paintBox } from './surfaces';
import type { Workshop } from './studio';
import type { XYZ } from './vehicles-kit';

const { PI, sin, cos } = Math;
const iron = '#465264',
  orange = '#ff841f',
  yellow = '#ffc630';
const primer = '#3b5392',
  grease = '#242834',
  zinc = '#adb4b5';
const alongZ: XYZ = [PI / 2, 0, 0],
  alongX: XYZ = [0, 0, PI / 2];

function coil(c: Joinery, x: number, r: number, tone: string) {
  const centre = r + 0.176;
  const metal = c.finishPaint('roll', 0.262, 0.18);
  // Wrapped strip, hollow core, end winding and a pair of steel support wedges.
  const tube = (r: number, z: number, depth: number, fill: string) =>
    c.patch(metal, 44, 1, (u, v) => [x + r * cos(u * PI * 2), centre + r * sin(u * PI * 2), z + depth * v], false, fill);
  tube(r, -2.496, 1.176, tone);
  tube(r * 0.437, -2.503, 1.186, '#606775');
  for (const z of [-2.496, -1.32]) {
    c.patch(
      c.brass,
      44,
      1,
      (u, v) => {
        const rad = r * (0.437 + 0.563 * v);
        return [x + rad * cos(u * PI * 2), centre + rad * sin(u * PI * 2), z];
      },
      true,
      zinc,
    );
  }
  for (const z of [-2.393, -1.427]) tube(r + 0.003, z, 0.049, '#313845');
  for (let n = 0; n < 6; n++) c.trim([x, centre, -1.32], r * (0.441 + 0.106 * n), 0.003, iron, c.brass);
  for (const d of [-1, 1]) {
    c.block([x + d * r * 0.534, 0.195, -1.96], [0.137, 0.256, 1.594], yellow, c.matte, 0, [0, 0, -0.619 * d]);
    c.block([x + d * r * 0.452, 0.066, -1.96], [0.256, 0.112, 1.641], iron, c.brass);
  }
}

function helmet(c: Joinery, x: number, z: number, color: string) {
  const y = 1.048;
  const shell = c.finishPaint('hard hat', 0.284, 0.03);
  c.patch(
    shell,
    24,
    9,
    (u, v) => {
      const theta = u * PI * 2;
      const r = cos(v * PI * 0.498);
      return [x + 0.169 * r * cos(theta), y + 0.216 * sin(v * PI * 0.492), z + 0.209 * r * sin(theta)];
    },
    false,
    color,
  );
  c.bead([x, y, z + 0.031], [0.192, 0.02, 0.262], color, shell);
  c.bead([x, y + 0.131, z], [0.045, 0.102, 0.164], color, shell);
  for (const d of [-1, 1]) {
    c.line(
      shell,
      [
        [x + 0.06 * d, y + 0.082, z - 0.179],
        [x + 0.075 * d, y + 0.195, z],
        [x + 0.06 * d, y + 0.147, z + 0.136],
      ],
      0.013,
      8,
      false,
      color,
    );
    for (let i = 0; i < 4; i++) c.block([x + 0.124 * d, y + 0.145, z - 0.062 + i * 0.036], [0.008, 0.014, 0.026], grease);
  }
}

function sample(c: Joinery, w: number, length: number, color: string) {
  const coat = c.finishPaint('coated-aluminium', 0.384, 0.288);
  const foam = stock(c.studio, 'pu', 'linen');
  c.block([0, 0.061, 0], [w, 0.122, length], '#e8c479', foam);
  c.block([0, 0.005, 0], [w + 0.025, 0.014, length + 0.025], ivory, coat, 0.006);
  c.block([0, 0.123, 0], [w + 0.012, 0.013, length + 0.022], color, coat, 0.005);
  c.block([0, 0.123, -length * 0.5], [w, 0.021, 0.036], color, coat);
  for (let j = 0; j < 7; j++) {
    const x = ((j - 3) * (w - 0.116)) / 6;
    // The ridge sides slope into the valley, with insulating foam visible where the panel is cut.
    c.block([x, 0.143, 0], [0.079, 0.044, length], '#ecc87d', foam);
    for (const d of [-1, 1]) {
      c.block([x + 0.051 * d, 0.146, 0], [0.008, 0.061, length + 0.022], color, coat, 0, [0, 0, d * 0.521]);
      c.block([x + 0.136 * d, 0.131, 0], [0.027, 0.007, length + 0.022], color, coat);
    }
    c.block([x, 0.171, 0], [0.081, 0.011, length + 0.023], color, coat);
    for (const v of [-1, 1]) {
      c.pipe([x, 0.183, v * length * 0.384], 0.019, 0.008, zinc);
      c.pipe([x, 0.192, v * length * 0.384], 0.012, 0.013, chrome, c.brass, flat, 1, 6);
    }
  }
}

export function panels(s: Workshop, p: Group) {
  const room = new Joinery(s, 'panelex/room');
  for (const [x, r, pigment] of [
    [-3.277, 0.817, '#ededec'],
    [-1.661, 0.774, '#b43634'],
    [-0.068, 0.691, '#d7e1e9'],
    [1.406, 0.747, primer],
  ] as const) {
    coil(room, x, r, pigment);
    s.shadow(p, x, 0.011, -1.908, 2.654, 3.825, 0.943);
  }
  for (const x of [-4.127, 2.719]) {
    room.block([x, 1.551, -2.581], [0.087, 3.068, 0.144], yellow);
    room.block([x, 1.551, -2.578], [0.144, 3.068, 0.055], yellow);
    room.block([x, 1.91, -2.091], [0.057, 0.072, 1.151], yellow);
    for (let i = 0; i < 8; i++) room.block([x, 0.397 + 0.338 * i, -1.271], [0.042, 0.042, 1.946], yellow);
    for (const z of [-2.082, -0.317]) room.pipe([x, 1.395, z], 0.032, 2.65, yellow);
  }
  room.block([-0.702, 2.979, -2.394], [6.939, 0.285, 0.289], yellow);
  for (let j = 0; j < 13; j++) {
    room.block([-4 + j * 0.554, 2.981, -2.243], [0.151, 0.249, 0.012], iron, room.matte, 0, [0, 0, -0.33]);
  }
  // Roller demonstration stand with telescoping guides and a sample work surface.
  const stand = s.group(p, -1.323, 0, 0.579);
  stand.rotation.y = -0.246;
  const base = new Joinery(s, 'panelex/trolley');
  for (const x of [-1.992, 1.992]) {
    for (const z of [-0.676, 0.676]) {
      base.pipe([x, 0.101, z], 0.102, 0.089, grease, base.matte, alongX);
      base.pipe([x, 0.1, z], 0.061, 0.12, chrome, base.brass, alongX);
      base.block([x, 0.148, z], [0.084, 0.188, 0.067], iron);
      base.block([x, 0.32, z], [0.122, 0.236, 0.127], primer);
    }
    base.block([x, 0.274, 0], [0.101, 0.062, 1.618], primer);
    base.block([x, 0.498, 0], [0.108, 0.069, 1.618], primer);
    for (const v of [-1, 1]) {
      base.pipe([x, 0.497, v * 0.761], 0.048, 0.033, zinc, base.brass, alongZ);
      base.block([x, 1.522, v * 0.689], [0.078, 2.041, 0.091], iron);
      base.block([x, 1.509, v * 0.747], [0.032, 2.001, 0.039], chrome, base.brass);
      base.block([x, 2.576, v * 0.681], [0.138, 0.102, 0.164], orange);
      base.pipe([x, 2.583, v * 0.769], 0.027, 0.017, iron, base.brass, alongZ);
    }
  }
  for (const d of [-1, 1]) {
    base.block([0, 0.314, d * 0.745], [4.042, 0.266, 0.104], primer);
    base.block([0, 0.431, d * 0.797], [4.101, 0.045, 0.024], orange);
  }
  base.attach(stand, true);
  s.shadow(stand, 0, 0.016, 0.144, 7.36, 3.887, 0.927);
  mural(s, stand, '/district/brands/panelex.webp', 0.002, 0.306, 0.808, 0.349, 0.212, 1.573, 0.993);
  s.text(stand, -1.125, 0.298, 0.813, 1.357, 0.132, 'CUBIERTA', '#dde5fa', '700 102px Arial');
  s.text(stand, 1.121, 0.298, 0.813, 1.317, 0.132, 'FACHADA', '#dde5fa', '700 102px Arial');
  [primer, '#858d93', '#a33933', '#e9ebe6'].forEach((color, index) => {
    const rail = new Joinery(s, 'panelex/tray' + index);
    const strip = new Joinery(s, 'panelex/sheet' + index);
    sample(strip, 3.597, 1.529, color);
    for (const x of [-1.992, 1.992]) {
      rail.block([x, -0.013, 0], [0.202, 0.059, 1.521], iron);
      for (const z of [-0.656, 0.656]) {
        rail.block([x, -0.021, z], [0.233, 0.132, 0.247], orange);
        rail.pipe([x, -0.021, z + 0.127], 0.031, 0.02, zinc, rail.brass, alongZ);
        rail.block([x * 0.857, -0.028, z], [0.452, 0.041, 0.117], iron);
      }
    }
    const tray = rail.attach(stand, true);
    const sheet = strip.attach(tray, true);
    s.turns.push(() => {
      const a = s.action('panelex');
      const t = a * a * (3 - 2 * a);
      tray.position.y = 0.564 + index * (0.276 + t * 0.289);
      sheet.rotation.x = 0.034 + t * 0.057;
      sheet.position.y = 0.042 + t * 0.029;
    });
  });
  const x = 1.893;
  // Bench, tape measure, site plans and helmets.
  room.block([x, 0.954, 0.474], [1.781, 0.077, 1.107], ivory, room.matte, 0.012);
  for (const d of [-1, 1])
    for (const v of [-1, 1]) room.block([x + 0.754 * d, 0.477, 0.473 + v * 0.444], [0.067, 0.928, 0.088], iron);
  room.block([x, 0.529, 0.446], [1.639, 0.766, 0.859], iron);
  for (let i = 0; i < 5; i++) {
    room.block([x, 0.245 + 0.141 * i, 0.891], [1.492, 0.133, 0.119], primer);
    room.block([x, 0.277 + 0.141 * i, 0.962], [1.338, 0.034, 0.057], chrome, room.brass);
  }
  helmet(room, x - 0.412, 0.458, yellow);
  helmet(room, x + 0.272, 0.324, ivory);
  room.block([x + 0.369, 1.052, 0.759], [0.137, 0.099, 0.063], yellow, room.matte, 0.02);
  room.block([x + 0.357, 1.064, 0.777], [0.071, 0.048, 0.048], iron, room.matte, 0.009);
  for (const z of [0.188, 0.309, 0.423]) room.pipe([x - 0.638, 1.046, z], 0.049, 0.621, ivory, room.matte, alongX);
  room.pipe([1.943, 2.597, -2.047], 0.032, 0.918, grease);
  room.block([1.943, 2.598, -2.214], [0.057, 0.042, 0.361], iron);
  room.attach(p, true);
  s.shadow(p, x, 0.019, 0.376, 3.124, 2.784, 0.912);
  const panel = s.group(p, 1.951, 2.211, -1.989);
  s.box(panel, 0, 0, 0, 1.32, 0.877, 0.052, paintBox(s, '#293b6c'));
  mural(s, panel, '/district/brands/panelex.webp', 0, 0, 0.031, 1.204, 0.769, 1.573, 1.099);
}
