import {
  Casting,
  type Vec,
  type Layout,
  ink,
  rubber,
  trim,
  roof,
  paint,
  steel,
  seat,
  led,
  window,
  points,
  sides,
  mix,
  sin,
  cos,
  PI,
} from './layout';

export function coach(l: Layout, mobile: boolean) {
  const c = new Casting(),
    glass = new Casting(),
    door = new Casting(),
    pane = new Casting();
  const {
    id,
    F,
    J,
    L,
    bottom,
    arch,
    R,
    wall,
    top,
    head,
    beltline,
    baseWidth,
    windowW,
    canopy,
    A,
    B,
    C,
    D,
    post,
    doorA,
    doorB,
    ends,
  } = l;
  const count = mobile ? 12 : 19;
  const archAt = (z: number, u: number, s: number, off: number): Vec =>
    wall(z - arch * cos(u * PI), R + arch * sin(u * PI), s, off);
  const spans = [-L, J - arch, J + arch, doorA, doorB, F - arch, F + arch, L];
  const levels = [0, 0.077, 0.157, 0.211, 0.413, 0.682, 0.899, 0.979, 1];
  for (const s of sides) {
    for (let j = 0; j < spans.length - 1; j++) {
      const a = spans[j],
        b = spans[j + 1],
        well = j === 1 || j === 5;
      const target = j === 3 && s === 1 ? door : c;
      const zAt = (u: number) => mix(a, b, well ? (1 - cos(u * PI)) * 0.5 : u);
      target.panel(
        well ? count : j === 3 ? 10 : 5,
        levels.length - 1,
        (u, v) => {
          const z = zAt(u),
            y = well ? R + arch * sin(PI * u) : bottom;
          return wall(z, mix(beltline(z), y, levels[Math.round(v * (levels.length - 1))]), s);
        },
        paint,
        s < 0,
      );
      if (well) {
        const axle = (a + b) * 0.5;
        c.panel(count, 1, (u, v) => archAt(axle, u, s, -0.262 * v), rubber, s > 0);
        c.panel(
          count,
          1,
          (u, v) =>
            wall(
              axle - (arch + 0.025 * v) * cos(u * PI),
              R + (arch + 0.025 * v) * sin(u * PI),
              s,
              0.012 - v * 0.007,
            ),
          l.suv ? ink : paint,
        );
        c.line(
          points(count, (u) => archAt(axle, u, s, 0.005)),
          0.0075,
          ink,
          count,
        );
        for (const k of sides)
          c.panel(2, 1, (u, v) => wall(axle + arch * k, mix(bottom, R, u), s, -0.26 * v), ink);
      } else {
        target.panel(7, 1, (u, v) => wall(zAt(u), bottom, s, -0.194 * v), ink);
        target.panel(7, 1, (u, v) => wall(zAt(u), bottom + 0.041 + v * 0.029, s, 0.006), rubber);
      }
    }
    for (const z of [doorA, doorB]) {
      c.line(
        points(8, (v) => wall(z, mix(bottom, beltline(z), v), s, 0.005)),
        0.0052,
        ink,
        8,
      );
      if (s > 0) door.panel(1, 8, (u, v) => wall(z, mix(bottom, beltline(z), v), s, -u * 0.092), seat);
    }
    const front = s > 0 ? door : c;
    front.panel(
      7,
      4,
      (u, v) => wall(mix(doorA, doorB, u), mix(bottom, beltline(mix(doorA, doorB, u)), v), s, -0.093),
      seat,
    );
    front.block(
      [s * (l.W - 0.134), l.belt - 0.206, (doorA + doorB) * 0.5],
      [0.111, 0.083, 0.614],
      seat,
      0.024,
    );
    front.line(
      [
        [s * (l.W - 0.168), l.belt - 0.166, 0.034],
        [s * (l.W - 0.183), l.belt - 0.122, 0.193],
        [s * (l.W - 0.14), l.belt - 0.119, 0.246],
      ],
      0.013,
      steel,
      3,
    );
    for (const entry of l.coupe ? [false] : [false, true]) {
      const z = entry ? J + 0.304 : doorA + 0.158;
      const aim = entry ? c : front;
      const y = beltline(z) - 0.139;
      aim.ball(wall(z, y, s, 0.002), [0.022, 0.031, 0.102], ink, undefined, 8);
      aim.line(
        points(7, (u) => wall(z + (u - 0.5) * 0.177, y + 0.009 + u * 0.002, s, 0.009 + 0.019 * sin(u * PI))),
        0.014,
        trim,
        7,
      );
      if (entry)
        c.line(
          points(5, (u) => wall(z - 0.126, mix(R + arch + 0.005, beltline(z), u), s, 0.004)),
          0.005,
          ink,
          5,
        );
    }
    // Upper moulding, curved glass and the three load-bearing pillars.
    const breaks = [0, l.coupe ? 0.308 : l.hatch ? 0.125 : 0.21, post - 0.019, post + 0.014, 0.961, 1];
    for (let j = 0; j < 5; j++) {
      const a = breaks[j],
        b = breaks[j + 1],
        moving = s === 1 && j === 3;
      const chassis = moving ? door : c,
        skin = j % 2 === 0 ? chassis : moving ? pane : glass;
      const n = j === 3 ? 10 : 5;
      skin.panel(n, 5, (u, v) => canopy(s, mix(a, b, u), v), j % 2 ? window : j === 2 ? ink : paint, s > 0);
      chassis.line(
        points(n, (u) => canopy(s, mix(a, b, u), 0.021, 0.001)),
        0.021,
        ink,
        n,
      );
      chassis.line(
        points(n, (u) => canopy(s, mix(a, b, u), 0.025, 0.014)),
        0.009,
        trim,
        n,
      );
      chassis.line(
        points(n, (u) => canopy(s, mix(a, b, u), 0.966, 0.001)),
        0.022,
        j % 2 ? ink : paint,
        n,
      );
      if (j === 3 || j === 1)
        for (const edge of [a, b])
          chassis.line(
            points(6, (v) => canopy(s, edge, v)),
            0.018,
            ink,
            6,
          );
    }
    c.panel(14, 3, (u, v) => canopy(s, u, 1 - 0.063 * v, 0.017), paint);
    c.line(
      points(15, (u) => canopy(s, u, 1)),
      0.021,
      paint,
      15,
    );
    // The same cowl surface defines the window gasket, wipers and bonnet.
    const z = s > 0 ? B : A,
      t = s > 0 ? D : C;
    const screen = (u: number, v: number, pad = 0): Vec => {
      const a = top(z, u * baseWidth(z)),
        b = head(t, u * windowW(t));
      const bulge = sin(v * PI);
      return [
        mix(a[0], b[0], v) + u * 0.031 * bulge,
        mix(a[1], b[1], v) + 0.007 * bulge + 0.032 * (1 - u * u) * bulge,
        mix(z, t, v) + s * ((1 - u * u) * 0.063 * bulge + pad),
      ];
    };
    glass.panel(count, 7, (u, v) => screen(2 * u - 1, v), window, s < 0);
    for (const v of [0, 1]) {
      c.line(
        points(count, (u) => screen(2 * u - 1, v)),
        0.019,
        ink,
        count,
      );
      c.line(
        points(count, (u) => screen(2 * u - 1, v ? 0.984 : 0.017)),
        0.011,
        seat,
        count,
      );
    }
    for (const k of sides) {
      c.line(
        points(7, (v) => screen(k, v)),
        0.032,
        paint,
        7,
      );
      c.line(
        points(7, (v) => screen(k * 0.955, v)),
        0.013,
        ink,
        7,
      );
      if (s > 0) {
        c.line(
          points(6, (u) => screen(0.423 * k - 0.348 + u * 0.635, 0.072 + 0.019 * u, 0.014)),
          0.009,
          ink,
          6,
        );
        c.line(
          [screen(0.39 * k - 0.41, 0.014, 0.017), screen(0.39 * k - 0.159, 0.083, 0.018)],
          0.008,
          ink,
          1,
        );
      }
    }
    const end = (u: number, v: number) => top(mix(z, L * s, v), u * baseWidth(mix(z, L * s, v)));
    c.panel(count, 14, (u, v) => end(u * 2 - 1, v), s === 1 ? led : paint, s > 0);
    for (const k of sides) {
      c.line(
        points(15, (u) => end(k * 0.722, u)),
        0.0039,
        ink,
        15,
      );
      c.line(
        points(13, (u) => end(k * 0.987, u)),
        0.012,
        paint,
        13,
      );
      c.panel(
        14,
        2,
        (u, v) => {
          const Z = mix(z, L * s, u);
          const a = top(Z, k * baseWidth(Z)),
            b = wall(Z, beltline(Z), k);
          return [mix(a[0], b[0], v), mix(a[1], b[1], v) + 0.006 * sin(v * PI), mix(a[2], b[2], v)];
        },
        paint,
      );
    }
    c.panel(
      count,
      8,
      (u, v) => {
        const x = (u * 2 - 1) * baseWidth(L * s);
        const z = L * s;
        const a = top(z, x);
        return ends(s, x * (1 + 0.075 * (1 - v)), mix(bottom, a[1], v), sin(v * PI) * 0.024);
      },
      paint,
      s < 0,
    );
    for (const k of sides)
      c.panel(
        4,
        8,
        (u, v) => {
          const z = L * s,
            x = k * baseWidth(z);
          const a = ends(s, x * (1 + 0.075 * (1 - v)), mix(bottom, top(z, x)[1], v), sin(v * PI) * 0.024);
          const b = wall(z, mix(bottom, beltline(z), v), k);
          return [
            mix(a[0], b[0], u) + k * 0.014 * sin(PI * u),
            mix(a[1], b[1], u),
            mix(a[2], b[2], u) + s * 0.021 * sin(PI * u),
          ];
        },
        paint,
      );
    c.line(
      points(count, (u) => end(u * 2 - 1, 1)),
      0.014,
      paint,
      count,
    );
  }
  c.panel(
    14,
    12,
    (u, v) => {
      const z = mix(C, D, v);
      return head(z, windowW(z) * (u * 2 - 1));
    },
    roof,
    true,
  );
  // An opening behind the swinging door exposes a deep rubber seal.
  for (const s of sides) {
    const z = s > 0 ? doorB : doorA;
    c.panel(2, 6, (u, v) => wall(z, mix(bottom, beltline(z), v), 1, -0.169 * u), ink);
  }
  c.block([0, bottom + 0.027, 0], [l.W * 1.602, 0.076, 2 * L - 0.311], ink, 0);
  if (id === 4) {
    for (const s of sides)
      c.panel(
        7,
        6,
        (u, v) => {
          const z = mix(J + arch + 0.022, doorA - 0.017, u),
            y = mix(0.314 + 0.127 * u, beltline(z) - 0.116 - 0.035 * u, v);
          return wall(z, y, s, 0.008);
        },
        ink,
      );
    for (const s of sides)
      c.line(
        points(9, (u) => wall(doorA - 0.057, 0.431 + u * 0.181, s, 0.017)),
        0.011,
        trim,
        9,
      );
  }
  return { c, glass, door, pane };
}
