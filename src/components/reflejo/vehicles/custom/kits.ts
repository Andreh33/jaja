import type { Tuning } from './catalog';
import {
  type Layout,
  Casting,
  type Vec,
  paint,
  trim,
  ink,
  dark,
  steel,
  bright,
  tail,
  chrome,
  rubber,
  carbon,
  PI,
  sin,
  cos,
  sides,
  mix,
  points,
  Q,
} from './layout';

export function kit(c: Casting, door: Casting, l: Layout, t: Tuning, mobile: boolean, passengerMirror = true) {
  const { bottom, W, F, J, R, L, arch, B, wall, top, head, C, canopy } = l;
  const { kit, skirt, bonnet, spoiler, diffuser, exhaust, mirror } = t;
  function wingMirror(target: Casting, s: number) {
    const mount = canopy(s, l.end - 0.039, 0.043);
    const raceday = mirror === 4;
    const x = s * (W + (raceday ? 0.137 : 0.091)),
      y = mount[1] + (raceday ? 0.172 : 0.092),
      z = mount[2] - 0.04;
    const w = raceday ? 0.091 : 0.132,
      h = raceday ? 0.047 : 0.069;
    target.line([mount, [s * (W + 0.009), y - 0.037, z], [x, y, z]], raceday ? 0.019 : 0.031, ink, 3);
    // A wing mirror has a cut back and a thin lower seam, with a much
    // broader inboard shoulder than the tapered outer end.
    const housing = (u: number, v: number): Vec => {
      const a = 2 * PI * u;
      const dx = w * cos(a) * (1 - 0.088 * sin(a)) * cos(v * 1.569);
      const dy = h * sin(a) * (1 - 0.124 * s * cos(a)) * cos(v * 1.569);
      return [
        x + dx,
        y + dy + 0.012 * s * cos(a) * cos(v * 1.569),
        z - 0.066 + 0.139 * sin(v * 1.569) - dx * 0.289 * s,
      ];
    };
    target.panel(mobile ? 10 : 16, 4, housing, [trim, ink, chrome, paint, carbon][mirror]);
    target.line(
      points(16, (u) => housing(u, 0)),
      0.007,
      ink,
      16,
    );
    target.panel(
      14,
      1,
      (u, v) => {
        const a = housing(u, 0);
        return [mix(x, a[0], v), mix(y, a[1], v), mix(z - 0.069, a[2], v)];
      },
      ink,
    );
    target.panel(
      mobile ? 5 : 8,
      mobile ? 4 : 6,
      (u, v) => {
        const a = u * 2 - 1,
          b = v * 2 - 1;
        const xx = 0.798 * w * a * (1 - 0.218 * b ** 4);
        const yy = 0.824 * h * b * (1 - 0.213 * a ** 4);
        return [x + xx, y + yy + 0.008 * a * s, z - 0.079 - xx * 0.289 * s + 0.006 * (a * a + b * b)];
      },
      '#00ff55',
    );
    target.line(
      [
        [x, y, z + 0.077],
        [x + 0.069 * s, y + 0.002, z + 0.046],
      ],
      0.004,
      bright,
      1,
    );
  }
  for (const s of sides) {
    // Removable body kits share wheel centres and entry sill datums.
    if (kit)
      for (const z of [J, F]) {
        const w = [0, 0.034, 0.045, 0.086, 0.073][kit],
          lift = [0, 0.024, 0.041, 0.067, 0.095][kit];
        const flare = (u: number, v: number): Vec => {
          const a = PI * u,
            r = arch + w * v;
          return wall(z - r * cos(a), R + r * sin(a), s, 0.012 + lift * (1 - v ** 2));
        };
        const n = mobile ? 15 : 24;
        c.panel(n, 4, flare, kit === 3 ? ink : kit === 2 ? carbon : paint);
        // The widened arches turn all the way back into the liner.
        c.panel(
          n,
          1,
          (u, v) => {
            const p = flare(u, 0);
            p[0] -= s * v * (lift + 0.016);
            return p;
          },
          rubber,
        );
        c.line(
          points(n, (u) => flare(u, 0.026)),
          0.009,
          kit === 1 ? trim : rubber,
          n,
        );
        for (const k of sides)
          c.panel(
            2,
            2,
            (u, v) => wall(z + k * (arch + w * u), mix(bottom, R, v), s, 0.012 + lift * (1 - u * u)),
            kit === 3 ? ink : kit === 2 ? carbon : paint,
          );
        if (kit >= 3)
          for (let i = 0; i < 9; i++) {
            const p = flare((i + 0.5) / 9, 0.534);
            p[0] += 0.009 * s;
            c.pipe(p, 0.009, 0.009, steel, [0, 0, Q], 6);
          }
      }
    const sill = (u: number, v: number, d: number) => {
      const z = mix(J + arch + 0.014, F - arch - 0.014, u);
      const drop = [0, 0.026, 0.057, 0.033, 0.059][skirt];
      const rise = Math.pow(1 - u, 5) * [0.029, 0.056, 0.103, 0.071, 0.176][skirt];
      const out = [0.011, 0.029, 0.048, 0.036, 0.088][skirt];
      return wall(
        z,
        bottom - drop + v * (0.063 + rise) + 0.006 * sin(PI * u),
        s,
        d + out * (1 - v * v) + 0.015 + rise * 0.2,
      );
    };
    c.panel(16, 3, (u, v) => sill(u, v, 0), skirt === 4 ? carbon : skirt === 3 ? trim : paint);
    c.line(
      points(16, (u) => sill(u, 0.133, 0.008)),
      skirt === 4 ? 0.016 : 0.011,
      skirt === 3 ? paint : trim,
      16,
    );
    c.panel(16, 1, (u, v) => sill(u, 0, -0.153 * v), dark);
    for (const u of [0, 1]) c.panel(4, 1, (v, w) => sill(u, v, -0.13 * w), ink);
    c.panel(16, 1, (u, v) => sill(u, 1, -v * 0.098), skirt === 4 ? carbon : paint);
    if (kit === 4 || kit === 2) {
      for (let j = 0; j < 3; j++)
        c.line(
          points(4, (u) => wall(F - arch - 0.118 - j * 0.043 - u * 0.072, 0.398 + 0.224 * u, s, 0.018)),
          0.016,
          kit === 4 ? chrome : carbon,
          4,
        );
    }
    if (s > 0 || passengerMirror) wingMirror(s > 0 ? door : c, s);
    if (l.suv) {
      for (const q of [0.057, 0.947]) {
        const z = mix(C + 0.043, l.D - 0.047, q),
          p = head(z, s * l.windowW(z) * 0.862);
        c.block([p[0], p[1] + 0.019, p[2]], [0.071, 0.056, 0.129], ink, 0.014);
      }
      c.line(
        points(12, (u) => {
          const z = mix(C + 0.043, l.D - 0.047, u),
            p = head(z, s * l.windowW(z) * 0.862);
          p[1] += 0.024 + 0.046 * sin(PI * u);
          return p;
        }),
        0.029,
        trim,
        12,
      );
    }
  }
  if (bonnet && bonnet !== 4) {
    const single = bonnet === 2,
      gills = bonnet === 3;
    for (const s of single ? [0] : sides) {
      const n = gills ? 5 : 1;
      for (let i = 0; i < n; i++) {
        const w = single ? 0.412 : gills ? 0.184 : 0.219;
        const z0 = B + 0.231 + (L - B) * (gills ? 0.096 * i : 0.051);
        const z1 = z0 + (gills ? 0.068 : 0.417);
        const scoop = (u: number, v: number, k: number): Vec =>
          top(
            mix(z0, z1, v),
            s * 0.394 + (u - 0.5) * w * (0.851 + 0.149 * v),
            0.014 + k * sin(PI * u) ** 0.48 * v,
          );
        const h = single ? 0.117 : gills ? 0.046 : 0.072;
        c.panel(12, 5, (u, v) => scoop(u, v, h), gills ? carbon : paint);
        c.panel(12, 2, (u, v) => scoop(u, 1, h * v), ink);
        c.line(
          points(12, (u) => scoop(u, 1, h)),
          0.007,
          trim,
          12,
        );
      }
    }
  }
  if (spoiler) {
    const hatch = l.hatch;
    const z = hatch ? C - 0.011 : -L + 0.098;
    const low = hatch ? l.H - 0.065 : l.beltline(z) + 0.019;
    const rise = [0, 0.061, 0.159, 0.265, 0.358][spoiler],
      w = [0, 0.686, 0.744, 0.836, 0.959][spoiler];
    const depth = spoiler === 1 ? 0.107 : spoiler === 4 ? 0.272 : 0.193;
    const plane = (u: number, v: number, pad: number): Vec => [
      (2 * u - 1) * w,
      low + rise + 0.046 * (2 * u - 1) ** 2 - v * 0.044 + 0.011 * sin(v * PI) + pad,
      z - depth * (0.69 - v) - 0.061 * (2 * u - 1) ** 2,
    ];
    for (const s of sides) {
      const x = s * (spoiler === 4 ? 0.409 : 0.548);
      c.block(
        [x, low + rise * 0.471, z],
        [0.032, rise + 0.079, depth * 0.591],
        spoiler < 3 ? paint : carbon,
        0.011,
        [-0.264, 0, 0],
      );
      c.panel(18, 3, (u, v) => plane(u, v, s * 0.018), spoiler < 3 ? paint : carbon);
      if (spoiler > 2)
        c.block(
          [s * w, low + rise + 0.008, z - 0.121],
          [0.022, 0.114 + rise * 0.181, depth + 0.029],
          spoiler === 4 ? paint : trim,
          0.009,
          [-0.19, 0, 0],
        );
    }
    for (const v of [0, 1])
      c.panel(16, 1, (u, t) => plane(u, v, 0.018 - t * 0.036), spoiler < 3 ? paint : ink);
    c.line(
      points(8, (u) => plane(0.339 + 0.322 * u, 0, 0)),
      0.011,
      tail,
      8,
    );
  }
  const extent = [0.465, 0.396, 0.504, 0.581, 0.709][diffuser];
  const h = bottom + [0.111, 0.131, 0.147, 0.162, 0.188][diffuser];
  const d = [0.028, 0.051, 0.056, 0.098, 0.132][diffuser];
  const lip = (u: number, v: number) =>
    l.ends(
      -1,
      extent * (2 * u - 1) * (1 - 0.166 * v),
      h - 0.095 * v + 0.031 * (2 * u - 1) ** 2,
      0.027 + d * v,
    );
  c.panel(18, 3, lip, diffuser > 2 ? carbon : rubber);
  c.line(
    points(18, (u) => lip(u, 1)),
    0.007,
    diffuser === 4 ? trim : ink,
    18,
  );
  const n = [4, 3, 5, 7, 9][diffuser];
  for (let j = 0; j < n; j++) {
    const p = lip(0.086 + (0.828 * j) / (n - 1), 0.749);
    c.block(p, [0.017, 0.117, 0.114], diffuser === 4 && j % 2 ? trim : ink, 0, [-0.271, 0, 0]);
  }
  for (const s of exhaust === 0 && !l.coupe ? [1] : sides) {
    for (let i = 0; i < (exhaust === 3 ? 2 : 1); i++) {
      const r = [0.048, 0.058, 0.061, 0.043, 0.076][exhaust];
      const p = l.ends(
        -1,
        s * (exhaust === 2 ? 0.091 : 0.608 - 0.115 * i),
        bottom + 0.119,
        0.032 + d * 0.206,
      );
      const count = mobile ? 12 : 19;
      const col = exhaust === 4 ? '#466ba1' : chrome;
      const rim = (u: number, k: number, z: number): Vec => [
        p[0] + cos(u * 2 * PI) * k * r * 1.14,
        p[1] + sin(u * 2 * PI) * r * k,
        p[2] - z - 0.009 * sin(u * 2 * PI),
      ];
      c.panel(count, 1, (u, v) => rim(u, 1, -0.059 + 0.106 * v), col);
      c.panel(count, 1, (u, v) => rim(u, 1 - 0.133 * v, 0.047), exhaust === 4 ? '#806682' : chrome);
      c.panel(count, 1, (u, v) => rim(u, 0.867, 0.047 - 0.042 * v), dark);
      c.panel(count, 1, (u, v) => rim(u, 0.867 * v, 0.014), dark);
    }
  }
}
