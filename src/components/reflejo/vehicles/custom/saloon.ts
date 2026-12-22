import {
  type Layout,
  Casting,
  type Vec,
  bake,
  ink,
  seat,
  dark,
  rubber,
  chrome,
  dial,
  steel,
  trim,
  points,
  sides,
  mix,
  sin,
  cos,
  Q,
  PI,
} from './layout';

export function saloon(shell: Casting, l: Layout, mobile: boolean, basic: Casting) {
  const { id, dx, eye, dz, B, bottom, belt, head, A, D, W, top } = l;
  const raised = eye - 0.319,
    front = dz + 0.498;
  const c = basic;
  shell.block([0, bottom + 0.088, 0], [1.359, 0.113, 2.573], ink, 0);
  c.block([0, raised - 0.182, B - 0.238], [1.485, 0.321, 0.487], seat, 0.059);
  c.block([0, raised - 0.031, B - 0.249], [1.499, 0.082, 0.478], ink, 0.032);
  c.panel(
    16,
    3,
    (u, v) => {
      const x = (u - 0.5) * l.baseWidth(B) * 2,
        p = top(B, x);
      return [x, mix(p[1] - 0.035, raised, v), B - v * 0.339];
    },
    ink,
  );
  c.block([dx, raised + 0.015, front + 0.082], [0.454, 0.083, 0.237], ink, 0.036);
  if (!mobile)
    for (const side of sides) {
      const start = dx + side * 0.257,
        end = side < 0 ? -0.47 : dx + 0.314;
      for (let j = 0; j < 13; j++)
        c.block(
          [mix(start, end, (j + 0.5) / 13), raised + 0.053, B - 0.101],
          [0.009, 0.008, 0.067],
          rubber,
          0,
        );
    }
  c.line(
    points(15, (u) => [1.46 * (u - 0.5), raised + 0.021, B - 0.116 + sin(u * PI) * 0.012]),
    0.003,
    steel,
    15,
  );
  c.line(
    points(15, (u) => [1.46 * (u - 0.5), raised + 0.023, B - 0.126 + sin(u * PI) * 0.012]),
    0.003,
    trim,
    15,
  );
  if (!mobile)
    for (let j = -5; j <= 5; j++)
      c.block([dx + j * 0.03, raised + 0.06, front + 0.112], [0.013, 0.003, 0.035], rubber, 0);
  c.block([dx, raised - 0.034, front - 0.044], [0.416, 0.116, 0.018], rubber, 0.008);
  const wheelZ = dz + 0.361;
  const steering = (x: number, y: number, z: number): Vec => [dx + x, eye - 0.338 + y, wheelZ + z];
  c.ring(steering(0, 0, 0), 0.166, 0.018, dark, [0.349, 0, 0], mobile ? 18 : 32);
  c.pipe(steering(0, 0, 0.048), 0.061, 0.132, seat, [Q + 0.349, 0, 0], 14);
  c.block(steering(0, 0.01, -0.018), [0.117, 0.089, 0.057], ink, 0.019, [0.349, 0, 0]);
  c.block(steering(0, 0.012, -0.048), [0.027, 0.023, 0.004], trim, 0.001, [0.349, 0, 0.786]);
  for (const s of sides) {
    c.line(
      [
        steering(s * 0.142, 0.023, 0.012),
        steering(s * 0.069, 0.013, 0.003),
        steering(s * 0.036, -0.006, -0.013),
      ],
      0.018,
      seat,
      2,
    );
    c.line([steering(s * 0.148, 0.012, 0.008), steering(s * 0.046, 0.002, -0.009)], 0.005, chrome, 1);
    c.ring([dx + s * 0.111, raised - 0.026, front - 0.057], 0.041, 0.003, chrome, [0, 0, 0], 19);
    c.line(
      [
        [dx + s * 0.111, raised - 0.026, front - 0.057],
        [dx + s * 0.087, raised - 0.003, front - 0.059],
      ],
      0.002,
      '#ff7461',
      1,
    );
    if (!mobile)
      for (let i = 0; i < 11; i++) {
        const a = PI * (i / 8 - 0.12);
        c.line(
          [
            [dx + s * 0.111 + 0.034 * cos(a), raised - 0.026 + 0.034 * sin(a), front - 0.062],
            [dx + s * 0.111 + 0.03 * cos(a), raised - 0.026 + 0.03 * sin(a), front - 0.062],
          ],
          0.001,
          dial,
          1,
        );
      }
    for (const z of l.coupe ? [dz - 0.334] : [dz - 0.334, Math.max(dz - 1.304, A + 0.243)]) {
      const x = s * dx;
      shell.block([x, eye - 0.432, z], [0.458, 0.642, 0.186], seat, 0.078, [-0.134, 0, 0]);
      shell.block([x, eye - 0.05, z - 0.069], [0.252, 0.203, 0.128], seat, 0.061, [-0.109, 0, 0]);
      if (!mobile)
        for (const side of sides) {
          shell.block(
            [x + side * 0.176, eye - 0.453, z + 0.058],
            [0.107, 0.495, 0.149],
            rubber,
            0.049,
            [-0.157, 0, 0],
          );
          shell.line(
            [
              [x + side * 0.164, eye - 0.682, z + 0.167],
              [x + side * 0.163, eye - 0.494, z + 0.144],
              [x + side * 0.158, eye - 0.221, z + 0.101],
            ],
            0.004,
            steel,
            5,
          );
          shell.pipe([x + 0.065 * side, eye - 0.116, z - 0.063], 0.008, 0.111, chrome);
        }
    }
    shell.block([s * dx, eye - 0.674, dz - 0.062], [0.462, 0.151, 0.428], seat, 0.048);
    shell.block([s * (W - 0.201), bottom + 0.196, -0.716], [0.121, 0.311, 1.304], ink, 0.02);
  }
  c.block([0, raised - 0.041, front - 0.033], [0.281, 0.141, 0.041], ink, 0.012);
  c.block([0, raised - 0.041, front - 0.056], [0.246, 0.112, 0.006], '#1b3853', 0);
  c.line(
    [
      [-0.117, raised - 0.063, front - 0.06],
      [-0.046, raised - 0.041, front - 0.06],
      [0.031, raised - 0.053, front - 0.06],
      [0.11, raised - 0.011, front - 0.06],
    ],
    0.004,
    dial,
    3,
  );
  shell.block([0, eye - 0.556, dz + 0.094], [0.258, 0.263, 0.69], seat, 0.035);
  shell.block([0, eye + 0.051, D + 0.059], [0.266, 0.073, 0.043], seat, 0.017);
  shell.block([0, eye + 0.051, D + 0.034], [0.245, 0.054, 0.008], '#00ff55', 0.003);
  shell.line(
    [
      [0, eye + 0.072, D + 0.078],
      [0, head(D, 0)[1] - 0.024, D - 0.028],
    ],
    0.012,
    ink,
    1,
  );
  shell.block([0, belt - 0.237, A + 0.141], [1.342, 0.337, 0.216], ink, 0.012);
  shell.block([0, belt - 0.079, A + 0.084], [1.277, 0.044, 0.274], seat, 0.009);
  const person = new Casting();
  const hair = ['#382821', '#181818', '#4a3326', '#6d5443', '#241c1a', '#754f35', '#302e28'][id];
  const skin = ['#bd7e57', '#9b5942', '#e1b594', '#d29c71', '#7b4937', '#bd8758', '#d6a889'][id];
  const shirt = ['#497f95', '#b27244', '#6b9683', '#cab79d', '#bd4841', '#456d68', '#475469'][id];
  const at = (x: number, y: number, z: number): Vec => [dx + x, eye + y, dz + z];
  person.ball(at(0, -0.372, -0.091), [0.207, 0.307, 0.124], shirt, [-0.146, 0, 0], mobile ? 9 : 14);
  person.ball(at(0, -0.129, -0.097), [0.071, 0.11, 0.08], skin, undefined, 9);
  person.ball(at(0, -0.013, -0.092), [0.098, 0.131, 0.099], skin, [-0.062, 0, 0], mobile ? 10 : 17);
  person.ball(at(0, 0.058, -0.118), [0.108, 0.087, 0.119], hair, [0.136, 0, 0], mobile ? 10 : 15);
  person.ball(at(0, -0.016, -0.172), [0.108, 0.099, 0.063], hair, undefined, 10);
  for (const s of sides) {
    person.line(
      [at(s * 0.164, -0.217, -0.113), at(s * 0.216, -0.294, -0.034), at(s * 0.219, -0.432, 0.089)],
      0.062,
      shirt,
      4,
    );
    person.line(
      [at(s * 0.219, -0.422, 0.089), at(s * 0.214, -0.376, 0.209), at(s * 0.154, -0.307, 0.358)],
      0.036,
      skin,
      4,
    );
    person.ball(at(s * 0.153, -0.303, 0.363), [0.041, 0.059, 0.042], skin, undefined, 8);
    person.ball(at(s * 0.099, -0.016, -0.112), [0.016, 0.031, 0.022], skin, undefined, 7);
    person.ball(at(s * 0.044, 0, 0.006), [0.043, 0.026, 0.008], ink, [0, 0.331 * s, 0], 9);
    person.line([at(s * 0.079, 0.007, -0.009), at(s * 0.101, 0.005, -0.107)], 0.005, ink, 1);
  }
  person.line([at(-0.019, 0.008, 0.01), at(0.019, 0.008, 0.01)], 0.005, ink, 1);
  person.ball(at(0, -0.031, 0.003), [0.016, 0.027, 0.02], skin, undefined, 8);
  person.line([at(-0.026, -0.058, 0), at(0.023, -0.058, 0)], 0.003, '#764436', 1);
  person.line(
    [
      at(0.262, -0.008, -0.25),
      at(0.141, -0.161, -0.003),
      at(-0.089, -0.366, 0.05),
      at(-0.223, -0.561, -0.041),
    ],
    0.019,
    ink,
    9,
  );
  return bake(person);
}
