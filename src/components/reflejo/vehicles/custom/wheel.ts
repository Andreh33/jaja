import {
  Casting,
  type Vec,
  bake,
  steel,
  ink,
  chrome,
  trim,
  disc,
  tyre,
  rotor,
  enamel,
  PI,
  sin,
  cos,
  Q,
  tau,
  mix,
} from './layout';

export function wheel(kind: number, mobile: boolean) {
  const c = new Casting(),
    n = mobile ? 22 : 38;
  const radius = [0.238, 0.254, 0.246, 0.249, 0.262][kind];
  // Continuous rounded shoulder. One surface replaces the thin torus stacks.
  // Channels, transverse sipes and concentric lettering bands rotate with it.
  const profile = [
    [-0.093, radius],
    [-0.116, 0.279],
    [-0.107, 0.312],
    [-0.091, 0.332],
    [-0.077, 0.337],
    [0.077, 0.337],
    [0.091, 0.332],
    [0.107, 0.312],
    [0.116, 0.285],
    [0.115, radius + 0.013],
    [0.109, radius],
  ];
  if (mobile) profile.splice(1, 1);
  const at = (a: number, r: number, x: number): Vec => [x, r * sin(a), r * cos(a)];
  c.panel(
    n,
    profile.length - 1,
    (u, v) => {
      const [x, r] = profile[Math.round(v * (profile.length - 1))];
      return at(u * tau, r, x);
    },
    tyre,
  );
  c.pipe([-0.084, 0, 0], radius, 0.026, ink, [0, 0, Q], n);
  c.panel(n, 1, (u, v) => at(tau * u, radius - 0.008, mix(-0.086, 0.103, v)), enamel);
  c.pipe([0.018, 0, 0], 0.182, 0.018, rotor, [0, 0, Q], n);
  c.pipe([0.046, 0, 0], 0.084, 0.035, enamel, [0, 0, Q], mobile ? 11 : 23);
  const count = [5, 5, 9, 14, 6][kind];
  const colour = [chrome, '#ab8856', enamel, chrome, enamel][kind];
  // Thin machined faces and darker side walls are part of the same indexed
  // wheel. The series and forged options split from a common stem at the hub.
  const branched = kind === 1 || kind === 0;
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count;
    for (const s of branched ? [-1, 1] : [1]) {
      const spoke = (u: number, v: number, depth: number) => {
        const offset = [0.133 * s, 0.256 * s, 0.319, -0.024, 0.077][kind];
        const sweep = kind === 2 ? 0.713 : kind === 0 ? 1.53 : 1;
        const width = [0.0145, 0.013, 0.032, 0.011, 0.034][kind] * (1 - 0.36 * sin(u * PI));
        const r = mix(0.048, radius, u);
        const angle = a + offset * u ** sweep + (v * width + (branched ? 0.0097 * s : 0)) / r;
        const lip = 0.011 * (1 - v * v) + 0.009 * v * (kind === 2 ? 1 : 0.22);
        return at(angle, r, 0.072 + sin(u * PI) * 0.023 + 0.031 * u + depth + lip);
      };
      const segments = mobile ? 3 : 5;
      c.panel(segments, 2, (u, v) => spoke(u, 2 * v - 1, 0), colour);
      for (const side of [-1, 1]) {
        c.panel(segments, 1, (u, w) => spoke(u, side, -0.032 * w), side > 0 && kind === 2 ? chrome : enamel);
      }
      if (kind === 4 || kind === 2 || (!mobile && kind === 0)) {
        c.panel(
          5,
          1,
          (u, v) => spoke(0.061 + 0.926 * u, 0.64 + v * 0.32, 0.002),
          kind === 0 ? enamel : chrome,
        );
      }
    }
  }
  c.pipe([0.072, 0, 0], 0.065, 0.041, colour, [0, 0, Q], 16);
  c.pipe([0.097, 0, 0], 0.03, 0.012, ink, [0, 0, Q], 12);
  c.pipe([0.107, 0, 0], 0.017, 0.006, trim, [0, 0, Q], 5);
  const bead = kind === 4 ? trim : chrome;
  c.panel(n, 2, (u, v) => at(u * tau, radius - 0.009 + v * 0.015, 0.105 + sin(PI * v) * 0.008), bead);
  c.panel(n, 1, (u, v) => at(u * tau, radius - 0.009, 0.073 + v * 0.032), colour);
  for (let i = 0; i < 5; i++) {
    const p = at((tau * (i + 0.5)) / 5, 0.045, 0.098);
    if (!mobile) c.pipe(p, 0.0106, 0.012, ink, [0, 0, Q], 7);
    c.pipe(p, 0.0068, 0.018, steel, [0, 0, Q], 6);
  }
  if (!mobile) c.pipe(at(0.437, radius - 0.016, 0.111), 0.005, 0.028, ink, [0, 0, Q], 7);
  return bake(c);
}

export function brake() {
  const c = new Casting();
  c.block([0.042, 0.022, -0.156], [0.061, 0.168, 0.065], disc, 0.018, [0.219, 0, 0]);
  c.block([0.074, 0.023, -0.157], [0.012, 0.118, 0.013], ink, 0, [0.219, 0, 0]);
  c.block([0.076, 0.023, -0.149], [0.009, 0.063, 0.005], steel, 0, [0.219, 0, 0]);
  return bake(c);
}
