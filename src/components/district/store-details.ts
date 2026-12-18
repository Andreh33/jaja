import { ExtrudeGeometry, Shape, type Group } from 'three';
import { Joinery, chrome, roseGold, ivory } from './interiors-shared';
import { type Workshop, black, steel } from './studio';
import { finish, mural, paintBox } from './surfaces';
import { randomSequence } from './street';
import type { XYZ } from './vehicles-kit';

const { PI, sin, cos } = Math;
const front: XYZ = [PI / 2, 0, 0];

// Individual extruded letters reproduce the hand-mounted black sign on the cream fascia.
function lettering(s: Workshop, p: Group) {
  const shape = s.geometry('zonasport/letters', () => {
    const result: Shape[] = [];
    const ring = (x: number, y: number, rx: number, ry: number) => {
      const outer = new Shape();
      outer.absellipse(x, y, rx, ry, 0, PI * 2, true, 0);
      const inner = new Shape();
      inner.absellipse(x, y, rx - 0.153, ry - 0.16, 0, PI * 2, false, 0);
      outer.holes.push(inner);
      result.push(outer);
    };
    const path = (x: number, points: number[][]) => {
      const letter = new Shape();
      points.forEach(([u, v], i) => {
        if (!i) letter.moveTo(u + x, v);
        else letter.lineTo(u + x, v);
      });
      letter.closePath();
      result.push(letter);
      return letter;
    };
    const zed = [
      [0, 1],
      [0.71, 1],
      [0.71, 0.841],
      [0.214, 0.157],
      [0.711, 0.157],
      [0.711, 0],
      [0, 0],
      [0, 0.146],
      [0.503, 0.839],
      [0, 0.839],
    ];
    path(0, zed);
    ring(1.196, 0.5, 0.423, 0.512);
    path(1.747, [
      [0, 0],
      [0, 1],
      [0.171, 1],
      [0.574, 0.331],
      [0.574, 1],
      [0.731, 1],
      [0.731, 0],
      [0.563, 0],
      [0.155, 0.688],
      [0.155, 0],
    ]);
    const a = path(2.553, [
      [0.0, 0],
      [0.322, 1],
      [0.528, 1],
      [0.856, 0],
      [0.684, 0],
      [0.611, 0.228],
      [0.231, 0.228],
      [0.159, 0],
    ]);
    const hole = new Shape();
    hole.moveTo(2.832, 0.388);
    hole.lineTo(3.107, 0.388);
    hole.lineTo(2.973, 0.814);
    hole.closePath();
    a.holes.push(hole);
    const snake = new Shape();
    snake.moveTo(4.664, 0.893);
    snake.bezierCurveTo(4.497, 1.076, 3.966, 1.043, 3.976, 0.711);
    snake.bezierCurveTo(3.981, 0.405, 4.522, 0.476, 4.521, 0.249);
    snake.bezierCurveTo(4.51, 0.131, 4.26, 0.072, 4.052, 0.273);
    snake.lineTo(3.959, 0.13);
    snake.bezierCurveTo(4.23, -0.131, 4.686, -0.017, 4.695, 0.262);
    snake.bezierCurveTo(4.707, 0.616, 4.143, 0.54, 4.154, 0.73);
    snake.bezierCurveTo(4.157, 0.876, 4.406, 0.895, 4.571, 0.762);
    snake.closePath();
    result.push(snake);
    const bowl = (x: number, r: boolean) => {
      const letter = path(x, [
        [0, 0],
        [0, 1],
        [0.441, 1],
        [0.591, 0.945],
        [0.682, 0.812],
        [0.682, 0.571],
        [0.598, 0.459],
        [0.47, 0.391],
        ...(r
          ? [
              [0.755, 0],
              [0.551, 0],
              [0.289, 0.369],
            ]
          : []),
        [0.164, 0.369],
        [0.164, 0],
      ]);
      const voidShape = new Shape();
      voidShape.moveTo(x + 0.164, 0.523);
      voidShape.lineTo(x + 0.164, 0.848);
      voidShape.lineTo(x + 0.41, 0.848);
      voidShape.bezierCurveTo(x + 0.55, 0.839, x + 0.556, 0.535, x + 0.405, 0.523);
      voidShape.closePath();
      letter.holes.push(voidShape);
    };
    bowl(4.837, false);
    ring(6.046, 0.5, 0.418, 0.511);
    bowl(6.592, true);
    path(7.368, [
      [0, 1],
      [0.782, 1],
      [0.782, 0.838],
      [0.472, 0.838],
      [0.472, 0],
      [0.313, 0],
      [0.313, 0.838],
      [0, 0.838],
    ]);
    const letters = new ExtrudeGeometry(result, {
      depth: 0.097,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.014,
      bevelSegments: 2,
      curveSegments: 12,
    });
    letters.center();
    return letters;
  });
  const letters = s.mesh(p, shape, s.metal('#2c292b', 0.412), 0, 4.497, 1.586);
  letters.scale.set(0.691, 0.684, 0.684);
}

export function sportsFront(s: Workshop, p: Group) {
  const stucco = finish(s, 'stucco', '#ecd1a0');
  const soffit = s.metal('#6d5044', 0.43);
  const trim = s.metal('#d6d1c5', 0.393);
  s.box(p, 0, 4.594, 1.477, 11.632, 1.491, 0.128, stucco);
  s.box(p, 0, 5.291, 1.626, 11.707, 0.178, 0.588, soffit);
  s.box(p, 0, 5.431, 1.779, 11.688, 0.227, 0.162, '#845849');
  s.box(p, 0, 5.551, 1.853, 11.689, 0.037, 0.052, trim);
  for (const x of [-4.47, -2.636, 0, 2.636, 4.47]) {
    s.tube(p, x, 5.192, 1.733, 0.077, 0.037, s.lamp('#ffe4aa', 1.436));
    s.light(p, x, 4.883, 1.627, 2.368, 1.713, '#ffdea6', 0.214, 'wall');
  }
  lettering(s, p);
  for (const x of [-4.558, 2.845, 4.553]) s.box(p, x, 2.157, 1.235, 0.117, 3.299, 0.147, trim);
  s.box(p, -0.83, 3.773, 1.195, 7.503, 0.062, 0.144, trim);
  s.box(p, 3.733, 3.595, 1.324, 1.666, 0.444, 0.256, paintBox(s, '#e7e1d6', 0.817), 0.041);
  mural(s, p, '/district/brands/zonasport.webp', 3.731, 3.597, 1.467, 0.591, 0.376, 1.5695);
  // A wall-mounted condenser above the eaves as in the actual sports shop.
  const motor = new Joinery(s, 'wall-unit');
  motor.block([3.387, 5.963, 1.402], [1.221, 0.855, 0.648], '#d6cec2', motor.matte, 0.037);
  motor.pipe([3.277, 5.976, 1.714], 0.327, 0.053, black, motor.brass, front, 1, 24);
  for (let n = 1; n < 9; n++) motor.trim([3.277, 5.976, 1.758], n * 0.041, 0.006, chrome);
  for (let n = 0; n < 6; n++)
    motor.block([3.277, 5.976, 1.762], [0.644, 0.012, 0.014], steel, motor.brass, 0, [0, 0, (n * PI) / 6]);
  motor.pipe([3.277, 5.976, 1.762], 0.066, 0.022, ivory, motor.matte, front);
  for (const x of [3.856, 2.951]) {
    motor.block([x, 5.498, 1.076], [0.062, 0.087, 1.517], steel, motor.brass);
    motor.block([x, 5.679, 0.431], [0.062, 0.396, 0.083], steel, motor.brass);
  }
  motor.line(
    motor.matte,
    [
      [3.967, 5.777, 1.442],
      [4.237, 5.741, 1.253],
      [4.29, 5.559, 0.477],
      [4.32, 5.444, 0.157],
    ],
    0.034,
    12,
    false,
    ivory,
  );
  motor.attach(p, true);
}

export function academyFront(s: Workshop, p: Group) {
  const silver = s.metal('#c6c2b9', 0.356);
  const shutter = s.metal('#e2d7bd', 0.691);
  // Inset fan grille and the metal slatted blind over the entrance.
  const frame = new Joinery(s, 'academy/grille');
  frame.block([3.542, 4.597, 1.472], [1.778, 0.871, 0.119], '#322c2e');
  for (let n = -8; n <= 8; n++) {
    frame.block([3.542, 4.61 + n * 0.049, 1.553], [1.714, 0.023, 0.094], steel, frame.brass, 0, [0.314, 0, 0]);
  }
  for (const x of [2.67, 4.412]) frame.block([x, 4.6, 1.578], [0.033, 0.863, 0.059], chrome, frame.brass);
  frame.block([4.983, 4.799, 1.606], [0.426, 0.455, 0.182], ivory, frame.matte, 0.019, [0, 0, 0.766]);
  frame.block([4.983, 4.852, 1.712], [0.19, 0.148, 0.023], '#b63229', frame.matte, 0, [0, 0, 0.766]);
  for (let i = 0; i < 9; i++) {
    frame.block([3.562, 3.464 + i * 0.043, 1.315], [1.854, 0.029, 0.022], i % 2 ? '#e4ded2' : '#f1e9d8');
  }
  frame.attach(p, true);
  s.box(p, 3.562, 3.631, 1.289, 1.86, 0.426, 0.084, shutter);
  for (const x of [2.642, 4.465, -4.502]) s.box(p, x, 2.141, 1.219, 0.065, 3.22, 0.082, silver);
  for (const y of [0.583, 3.748]) s.box(p, -0.941, y, 1.213, 7.209, 0.057, 0.085, silver);
  // Keep the central glass clear for the manoeuvre and gather the slats by each jamb.
  for (const side of [-1, 1]) {
    const stack = s.group(p, side < 0 ? -4.408 : 2.537, 2.147, 0.849);
    for (let n = 0; n < (side < 0 ? 8 : 4); n++) {
      const blade = s.box(stack, -side * n * 0.072, 0, 0, 0.153, 3.067, 0.014, '#ded0aa');
      blade.rotation.y = -side * 1.073;
      s.box(stack, -side * n * 0.072, -1.487, 0, 0.115, 0.058, 0.019, '#a8a095').rotation.y = -side * 1.073;
    }
    s.animate(stack, (t) => {
      const a = s.action('autoescuela-agora');
      stack.scale.x = 1 - 0.423 * a;
      stack.rotation.z = 0.0027 * sin(t * 2.114 + side);
    });
  }
}

export function monkeyEntrance(s: Workshop, p: Group) {
  const steelwork = s.metal('#2e2a2b', 0.461);
  const stone = finish(s, 'granite', '#643931');
  for (const d of [-1, 1]) {
    s.box(p, 5.241 * d, 2.673, 1.467, 0.712, 5.319, 0.164, stone);
    s.box(p, 4.646 * d, 2.148, 1.422, 0.183, 3.291, 0.315, steelwork);
    s.box(p, 2.473 * d, 3.78, 1.443, 4.621, 0.099, 0.465, steelwork);
    s.box(p, 2.473 * d, 3.72, 1.476, 4.621, 0.025, 0.089, s.lamp('#cbd6ff'));
    for (const x of [0.544, 2.186, 4.011]) s.tube(p, x * d, 3.699, 1.387, 0.099, 0.072, s.lamp('#fff6de', 1.866));
  }
  const ramp = s.custom(
    p,
    'monkey/ramp',
    [
      [0.0, 0.0],
      [0.0, 0.273],
      [1.831, 0.0],
    ],
    1.291,
    finish(s, 'kerb', '#939193'),
    0.003,
  );
  ramp.position.set(3.615, 0.278, 1.769);
  ramp.rotation.y = -PI / 2;
  for (let i = 0; i < 15; i++)
    s.box(p, 3.615, 0.556 - i * 0.0171, 1.8 + i * 0.115, 1.219, 0.012, 0.041, '#555151').rotation.x = 0.148;
  s.box(p, 0, 3.916, 1.493, 10.433, 0.061, 0.356, steelwork);
  for (const x of [-2.711, 2.711]) {
    s.pole(p, [x, 5.158, 1.498], [x, 5.473, 2.364], 0.036, steelwork);
    s.box(p, x, 5.466, 2.37, 0.653, 0.174, 0.314, steelwork, 0.021).rotation.x = 0.674;
    s.box(p, x, 5.383, 2.291, 0.571, 0.093, 0.069, s.lamp('#f9efce')).rotation.x = 0.674;
    s.light(p, x, 5.287, 2.179, 1.169, 0.842, '#e3efff', 0.263);
  }
  s.box(p, -0.211, 3.734, -2.237, 2.816, 0.141, 6.261, '#eae3d8');
  for (const d of [-1, 1]) {
    s.box(p, d * 1.439 - 0.211, 3.687, -2.237, 0.036, 0.044, 6.276, s.lamp('#7771ff', 2.441));
  }
  s.light(p, -0.347, 3.573, 0.671, 4.618, 0.877, '#817aff', 0.337, 'wall');
}

function pendants(s: Workshop, p: Group) {
  const c = new Joinery(s, 'jdc/pendant');
  const random = randomSequence(29);
  for (let j = 0; j < 7; j++) {
    const a = (j * PI * 2) / 7;
    const x = -0.608 + 0.681 * cos(a),
      z = -1.396 + 0.613 * sin(a),
      h = 0.347 + 0.492 * random();
    const y = 3.744 - h;
    c.pipe([x, y + h * 0.5, z], 0.005, h, '#27241f');
    c.pipe([x, y, z], 0.037, 0.147, roseGold);
    c.pipe([x, y - 0.087, z], 0.068, 0.022, roseGold);
    c.bead([x, y - 0.197, z], [0.105, 0.137, 0.103], '#fff4bf', c.lit);
    c.trim([x, y - 0.174, z], 0.117, 0.009, roseGold, c.brass, front);
    c.trim([x, y - 0.174, z], 0.117, 0.009, roseGold, c.brass, [0, PI / 2, 0]);
    c.trim([x, y - 0.164, z], 0.117, 0.009, roseGold, c.brass, [PI / 2, 0, 0]);
    s.light(p, x, y - 0.176, z + 0.088, 0.974, 0.769, '#ffb25f', 0.328);
  }
  c.pipe([-0.608, 3.749, -1.396], 0.856, 0.046, roseGold, c.brass, [0, 0, 0], 1, 32);
  c.block([-0.608, 3.739, -1.396], [1.832, 0.021, 0.062], roseGold, c.brass);
  c.attach(p);
}

function bunting(s: Workshop, p: Group) {
  const colors = ['#d56438', '#e3ad52', '#922f24', '#c07637', '#eabd75'];
  const c = new Joinery(s, 'school/bunting');
  const coords = (i: number): XYZ => [-4.302 + i * 0.342, 3.747 - 0.428 * sin((i / 25) * PI), 0.791];
  const wire: XYZ[] = Array.from({ length: 26 }, (_, i) => coords(i));
  c.line(c.matte, wire, 0.007, 25, false, '#48382e');
  for (let i = 0; i < 25; i++) {
    const [x, y, z] = wire[i];
    c.patch(
      c.matte,
      2,
      2,
      (u, v) => [x + 0.069 + 0.203 * u, y - 0.222 * v * (1 - Math.abs(2 * u - 1)), z + 0.013 * sin(v * PI)],
      false,
      colors[i % 5],
    );
  }
  c.attach(p);
}

export function storeDetails(s: Workshop, p: Group, i: number) {
  if (i === 1) pendants(s, p);
  if (i === 6) bunting(s, p);
  if (i === 7) academyFront(s, p);
  if (i === 14) monkeyEntrance(s, p);
}
