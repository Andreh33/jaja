import {
  Casting,
  type Vec,
  bake,
  steel,
  ink,
  chrome,
  rubber,
  trim,
  disc,
  PI,
  sin,
  cos,
  Q,
  tau,
  mix,
} from './layout';

export function wheel(kind: number, mobile: boolean) {
  const c = new Casting(),
    n = mobile ? 22 : 34;
  const radius = [0.216, 0.249, 0.237, 0.243, 0.256][kind];
  const tyre = [
    [-0.112, radius],
    [-0.117, 0.282],
    [-0.106, 0.315],
    [-0.077, 0.337],
    [0.077, 0.337],
    [0.106, 0.315],
    [0.117, 0.282],
    [0.112, radius],
  ];
  for (let j = 0; j < tyre.length - 1; j++) {
    const [x, r] = tyre[j],
      [y, h] = tyre[j + 1];
    c.panel(
      n,
      1,
      (u, v) => [v ? y : x, (v ? h : r) * sin(tau * u), (v ? h : r) * cos(tau * u)],
      j === 3 ? '#1a1b1e' : rubber,
    );
  }
  c.pipe([-0.084, 0, 0], radius, 0.026, ink, [0, 0, Q], n);
  c.panel(n, 1, (u, v) => [mix(-0.086, 0.103, v), radius * cos(tau * u), radius * sin(tau * u)], steel);
  c.pipe([0.012, 0, 0], 0.172, 0.019, '#75797f', [0, 0, Q], n);
  c.pipe([0.046, 0, 0], 0.084, 0.053, '#474747', [0, 0, Q], n);
  const at = (a: number, r: number, x: number): Vec => [x, r * sin(a), r * cos(a)];
  const count = [5, 5, 9, 16, 6][kind];
  const colour = [chrome, '#967246', '#46505c', steel, '#343a42'][kind];
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count;
    for (const s of kind === 1 ? [-1, 1] : [1]) {
      const at1 = (u: number, v: number, x: number) => {
        const offset = [0.036, 0.208 * s, 0.274, -0.018, 0.059][kind];
        const sweep = kind === 2 ? 0.66 : 1;
        const width = [0.034, 0.015, 0.039, 0.013, 0.024][kind] * (1 - u * 0.243);
        const r = mix(0.047, radius, u);
        const angle = a + offset * u ** sweep + ((v - 0.5) * width * 2) / r;
        return at(angle, r, 0.087 + sin(u * PI) * 0.024 + 0.017 * u + x);
      };
      c.panel(6, 2, (u, v) => at1(u, v, 0), colour);
      for (const v of [0, 1])
        c.panel(6, 1, (u, w) => at1(u, v, -0.033 * w), kind === 2 || kind === 4 ? chrome : '#373a3d');
      if (kind === 1 || kind === 2)
        c.line([at1(0.39, 1, 0.003), at1(0.877, 1, 0.003), at1(1, 1, 0.002)], 0.004, chrome, 2);
    }
  }
  c.pipe([0.078, 0, 0], 0.069, 0.048, colour, [0, 0, Q], 14);
  c.pipe([0.106, 0, 0], 0.03, 0.012, ink, [0, 0, Q], 10);
  c.pipe([0.115, 0, 0], 0.017, 0.006, trim, [0, 0, Q], 6);
  c.ring([0.107, 0, 0], radius, 0.008, kind === 4 ? trim : chrome, [0, Q, 0], n);
  for (let i = 0; i < 5; i++)
    c.pipe(at((tau * (i + 0.43)) / 5, 0.046, 0.109), 0.007, 0.014, steel, [0, 0, Q], 6);
  if (!mobile) {
    for (const r of [0.273, 0.306])
      c.ring([r > 0.28 ? 0.111 : 0.117, 0, 0], r, 0.0026, '#424347', [0, Q, 0], 31);
    for (const x of [-0.045, 0.012, 0.044]) c.ring([x, 0, 0], 0.336, 0.003, ink, [0, Q, 0], 32);
    for (let i = 0; i < 17; i++) c.pipe(at((tau * i) / 17, 0.145, 0.024), 0.006, 0.009, ink, [0, 0, Q], 5);
  }
  return bake(c);
}

export function brake() {
  const c = new Casting();
  c.block([0.046, 0.026, -0.148], [0.072, 0.162, 0.065], disc, 0.018, [0.229, 0, 0]);
  c.block([0.079, 0.023, -0.157], [0.014, 0.104, 0.017], ink, 0, [0.229, 0, 0]);
  return bake(c);
}
