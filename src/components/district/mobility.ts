import type { Group } from 'three';
import { Workshop, black, paper } from './studio';
import { Joinery, chrome, charcoal } from './interiors-shared';
import { inviteMonkey } from './dancing-monkey';
import { mural } from './surfaces';

const { PI, sin, cos } = Math;
const iron = '#475358',
  dark = '#141618',
  rubber = '#222125',
  brake = '#c32d22';

function electric(s: Workshop, parent: Group, warm: boolean) {
  const c = new Joinery(s, 'scooter/' + warm);
  const tone = warm ? '#ee622d' : '#4e8ebb';
  const base = s.group(parent);
  const wheel = 0.139;
  function brakeLines(x: number, side: number) {
    const zz = side * 0.067;
    c.trim([x, wheel, zz], 0.067, 0.006, chrome);
    c.pipe([x, wheel, zz], 0.054, 0.004, '#7f7973', c.brass, [PI / 2, 0, 0]);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 2 * PI;
      c.pipe(
        [x + 0.048 * cos(a), wheel + 0.048 * sin(a), zz + 0.009 * side],
        0.005,
        0.014,
        black,
        c.matte,
        [PI / 2, 0, 0],
        1,
        6,
      );
    }
    c.block([x + 0.036, 0.176, zz * 1.04], [0.06, 0.029, 0.024], brake, c.matte, 0.004, [0, 0, -0.644]);
  }
  for (const d of [-1, 1]) {
    const x = d * 0.495;
    c.trim([x, wheel, 0], 0.106, 0.033, rubber, c.matte);
    for (let j = -2; j <= 2; j++) {
      const radius = 0.133 - 0.004 * Math.abs(j);
      c.trim([x, wheel, 0.012 * j], radius, 0.004, '#333339', c.matte);
    }
    for (let n = 0; n < 27; n++) {
      const a = (n * PI * 2) / 27;
      c.block([x + 0.135 * sin(a), wheel + 0.135 * cos(a), 0], [0.008, 0.007, 0.047], rubber, c.matte, 0, [0, 0, -a]);
    }
    c.pipe([x, wheel, 0], 0.089, 0.065, iron, c.brass, [PI / 2, 0, 0], 1, 24);
    for (const side of [-1, 1]) {
      const zz = side * 0.04;
      c.trim([x, wheel, zz], 0.081, 0.006, tone);
      for (let n = 0; n < 9; n++) {
        const a = (n * PI * 2) / 9;
        c.block([x, wheel, zz], [0.007, 0.142, 0.004], chrome, c.brass, 0, [0, 0, a]);
      }
      c.pipe([x, wheel, zz], 0.024, 0.083, chrome, c.brass, [PI / 2, 0, 0]);
      brakeLines(x, side);
    }
  }
  c.block([0, 0.146, 0], [0.805, 0.092, 0.218], iron, c.brass, 0.011);
  c.block([0, 0.195, 0], [0.761, 0.023, 0.228], dark, c.matte, 0.011);
  for (let n = -4; n <= 4; n++) c.block([-0.022, 0.21, n * 0.022], [0.712, 0.006, 0.003], rubber);
  for (const d of [-1, 1]) {
    c.block([0, 0.148, 0.11 * d], [0.721, 0.028, 0.004], tone);
    c.block([-0.32, 0.145, 0.116 * d], [0.074, 0.022, 0.005], '#ff4834', c.lit);
    c.line(
      c.brass,
      [
        [-0.489, 0.143, 0.078 * d],
        [-0.394, 0.138, 0.076 * d],
        [-0.315, 0.153, 0.082 * d],
      ],
      0.019,
      5,
      false,
      charcoal,
    );
    c.line(
      c.brass,
      [
        [0.497, 0.153, 0.078 * d],
        [0.467, 0.241, 0.077 * d],
        [0.446, 0.362, 0.063 * d],
      ],
      0.016,
      6,
      false,
      tone,
    );
    c.pipe([0.456, 0.293, d * 0.058], 0.018, 0.143, chrome, c.brass, [0, 0, 0.196]);
  }
  c.patch(
    c.matte,
    18,
    4,
    (u, v) => {
      const a = PI * u;
      return [-0.498 + 0.161 * cos(a), wheel + 0.168 * sin(a), v * 0.105 - 0.052];
    },
    true,
    dark,
  );
  c.block([-0.642, 0.248, 0], [0.03, 0.026, 0.067], '#ee3924', c.lit, 0.007);
  c.line(
    c.brass,
    [
      [0.31, 0.135, 0],
      [0.4, 0.202, 0],
      [0.461, 0.35, 0],
    ],
    0.04,
    8,
    false,
    charcoal,
  );
  c.line(
    c.brass,
    [
      [0.458, 0.34, 0],
      [0.425, 0.538, 0],
      [0.29, 1.309, 0],
    ],
    0.029,
    9,
    false,
    iron,
  );
  c.line(
    c.matte,
    [
      [0.441, 0.431, 0],
      [0.315, 1.163, 0],
    ],
    0.0299,
    4,
    false,
    tone,
  );
  c.pipe([0.445, 0.407, 0], 0.044, 0.092, iron, c.brass, [0, 0, 0.181]);
  c.block([0.324, 1.19, 0], [0.088, 0.096, 0.092], dark, c.matte, 0.022);
  c.pipe([0.378, 1.189, 0], 0.039, 0.044, chrome, c.brass, [0, 0, -PI / 2]);
  c.pipe([0.402, 1.189, 0], 0.034, 0.009, '#fffada', c.lit, [0, 0, -PI / 2]);
  c.pipe([0.283, 1.299, 0], 0.017, 0.621, iron, c.brass, [PI / 2, 0, 0]);
  for (const d of [-1, 1]) {
    c.pipe([0.283, 1.299, 0.247 * d], 0.024, 0.156, dark, c.matte, [PI / 2, 0, 0]);
    c.pipe([0.283, 1.299, 0.169 * d], 0.028, 0.018, tone, c.brass, [PI / 2, 0, 0]);
    c.line(
      c.brass,
      [
        [0.266, 1.307, 0.137 * d],
        [0.214, 1.273, 0.166 * d],
        [0.193, 1.275, 0.237 * d],
      ],
      0.008,
      6,
      false,
      iron,
    );
    c.line(
      c.matte,
      [
        [0.28, 1.302, 0.112 * d],
        [0.343, 1.182, 0.102 * d],
        [0.386, 0.891, 0.097 * d],
        [0.481, 0.591, 0.061 * d],
        [0.444, 0.389, 0.054 * d],
      ],
      0.006,
      13,
      false,
      dark,
    );
  }
  c.block([0.236, 1.312, 0], [0.084, 0.025, 0.11], dark, c.matte, 0.008, [0, 0, 0.625]);
  c.block([0.224, 1.326, 0], [0.054, 0.009, 0.087], '#50aad1', c.lit, 0.001, [0, 0, 0.625]);
  c.attach(base, true);
  s.light(base, 0.407, 1.196, 0.03, 0.441, 0.274, '#b3e3ff', 0.652);
  base.scale.setScalar(1.116);
  s.animate(base, (t) => {
    const a = s.action('monopatinmonkey');
    base.rotation.y = warm ? -0.412 : 0.487;
    const rise = (warm ? 0.548 : 0.575) * a;
    base.rotation.z = rise;
    base.position.y = 0.552 * sin(rise) + 0.157 * (1 - cos(rise)) - 0.003;
    base.position.x = (-0.552 * (1 - cos(rise)) + 0.157 * sin(rise)) * cos(base.rotation.y);
    base.position.z = (0.552 * (1 - cos(rise)) - 0.157 * sin(rise)) * sin(base.rotation.y);
    if (warm) base.rotation.x = 0.021 * a * sin(t * 1.837);
  });
}

export function mobility(s: Workshop, p: Group) {
  const shop = new Joinery(s, 'mobility');
  for (const d of [-1, 1]) {
    const x = d * 1.932 - 0.286,
      z = 0.773;
    shop.block([x, 0.239, z], [1.734, 0.479, 1.366], dark, shop.matte, 0.034);
    shop.block([x, 0.423, z], [1.748, 0.019, 1.374], d < 0 ? '#e78745' : '#5ec7ed', shop.lit);
    shop.block([x, 0.489, z], [1.721, 0.039, 1.341], iron, shop.brass);
    const saddle = s.group(p, x, 0.511, z);
    electric(s, saddle, d < 0);
    s.shadow(saddle, 0, 0.007, 0, 1.913, 0.783);
    s.shadow(p, x, 0.012, z, 3.588, 2.77);
    const bench = d * 3.661;
    shop.block([bench, 0.548, -1.342], [0.989, 1.096, 2.612], d < 0 ? '#b44522' : iron);
    shop.block([bench, 1.128, -1.342], [1.067, 0.081, 2.694], chrome, shop.brass);
    for (let row = 0; row < 5; row++) {
      shop.block([bench, 0.963 - 0.184 * row, -0.026], [0.969, 0.161, 0.044], dark);
      shop.block([bench, 0.994 - 0.184 * row, 0.005], [0.633, 0.019, 0.019], chrome, shop.brass);
    }
    for (let n = 0; n < 5; n++) {
      const tz = -1.945 + n * 0.297;
      shop.trim([bench, 1.455, tz], 0.214, 0.073, '#202326', shop.matte);
      shop.block([bench + (d < 0 ? -0.38 : 0.38), 1.368, tz], [0.132, 0.397, 0.116], n % 2 ? paper : '#fa7b35');
    }
    shop.block([bench, 2.376, -2.671], [1.301, 0.744, 0.077], black);
    mural(s, p, '/district/brands/monopatinmonkey.webp', bench, 2.376, -2.619, 0.625, 0.625, 1);
  }
  shop.pipe([-0.361, 0.097, 0.917], 0.842, 0.194, dark, shop.matte, [0, 0, 0], 1, 40);
  shop.pipe([-0.361, 0.173, 0.917], 0.848, 0.027, '#f8a052', shop.lit, [0, 0, 0], 1, 40);
  shop.pipe([-0.361, 0.201, 0.917], 0.829, 0.022, iron, shop.brass, [0, 0, 0], 1, 40);
  shop.attach(p);
  s.shadow(p, -0.361, 0.218, 0.917, 1.925, 1.329, 0.66);
  inviteMonkey(s, p);
}
