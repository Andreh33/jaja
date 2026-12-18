import type { Material } from 'three';
import { type Coachwork, type XYZ, mix, PI, TAU, cosine, sine, points, profile, smooth } from './vehicles-kit';
import { type Measures, type Finishes, carbon, half, piano, SIDES, silver } from './vehicles-body';

export function mirrorShape(golf: boolean, road: boolean) {
  const y = golf ? 1.168 : 1.209,
    x = golf ? 0.692 : road ? 0.738 : 0.675,
    z = golf ? 1.092 : 1.111;
  const radius = golf ? 0.096 : 0.087,
    width = golf ? 0.181 : 0.153;
  function lens(d: number, u: number, v: number, inset = 0, margin = 0): XYZ {
    const a = PI * (v - 0.5),
      t = (2 * u - 1) * cosine(a);
    return [
      x - 0.085 + 0.022 * t - inset,
      y + (radius - margin) * sine(a) + 0.01 * t,
      d * (z + (width - margin) * t),
    ];
  }
  return { x, y, z, radius, width, lens };
}

function mirrors(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { golf } = m;
  for (const d of SIDES) {
    const { x, y, z, radius, width, lens } = mirrorShape(golf, road);
    const origin = m.cell(golf ? 0.908 : 0.877, 0.145, d);
    const stalk: XYZ[] = [
      [origin[0], origin[1] - 0.017, origin[2] - d * 0.062],
      [x + 0.034, y - 0.073, d * 0.967],
      [x + 0.025, y - 0.061, d * 1.024],
      [x + 0.006, y - 0.023, d * 1.068],
    ];
    c.line(f.trim, stalk, 0.042, road ? 4 : 8, false, piano);
    c.patch(
      f.trim,
      5,
      4,
      (u, v) => m.cell(0.774 + 0.242 * (1 - v) * u, 0.027 + v * 0.49, d, 0.009),
      d < 0,
      carbon,
    );
    // Swept shell, dark skirt and the strip repeater are three slices of the
    // same ellipsoid. Its open back is filled by a recessed silver mirror.
    const cap = (u: number, v: number, raise = 0): XYZ => {
      const a = PI * (u - 0.5);
      const b = PI * (v - 0.5);
      const ext = width * cosine(b);
      const across = sine(a);
      const distance = cosine(a) * cosine(b);
      return [
        x - 0.085 + (golf ? 0.239 : 0.199) * distance + 0.022 * across * cosine(b) + raise * cosine(a),
        y + radius * sine(b) + 0.01 * across * cosine(b),
        d * (z + ext * across + raise * sine(a)),
      ];
    };
    const n = road ? 7 : 15;
    c.patch(f.gloss, n, road ? 2 : 4, (u, v) => cap(u, 0.423 * v), d > 0);
    c.patch(f.shell, n, road ? 3 : 6, (u, v) => cap(u, 0.423 + 0.577 * v), d > 0);
    if (!road) {
      c.patch(f.bright, n, 1, (u, v) => cap(0.15 + 0.841 * u, 0.381 + v * 0.041, 0.001), d > 0, '#444a4d');
      c.patch(
        golf && d === 1 ? f.signal : f.bright,
        n,
        1,
        (u, v) => cap(0.191 + 0.793 * u, 0.427 + v * 0.033, 0.002),
        d > 0,
        silver,
      );
    }
    const back = (u: number, v: number, inset = 0, margin = 0) => lens(d, u, v, inset, margin);
    c.patch(f.trim, road ? 4 : 8, road ? 6 : 11, (u, v) => back(u, v), d < 0, carbon);
    c.patch(f.bright, road ? 3 : 7, road ? 5 : 10, (u, v) => back(u, v, 0.005, 0.012), d < 0, '#a5bfcd');
    c.line(
      f.trim,
      points(road ? 18 : 32, (t) =>
        back(0.5 + 0.5 * Math.sign(cosine(t * TAU)), 0.5 + Math.asin(sine(t * TAU)) / PI, 0.002),
      ).slice(0, -1),
      0.005,
      road ? 18 : 32,
      true,
      carbon,
    );
  }
}

function handles(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { side, golf } = m;
  for (const d of SIDES)
    for (const x of golf ? [-1.212, -0.25] : [-1.23, -0.27]) {
      const y = (golf ? 0.977 : 0.991) - 0.032 * x;
      // The shallow finger recess is dark at the lip and grades to the
      // body colour beneath the painted handle.
      const cup = (u: number, v: number, offset: number) =>
        side(x + 0.088 * cosine(TAU * u) * v, y + 0.046 * sine(TAU * u) * v, d, offset);
      c.patch(f.trim, road ? 9 : 22, 2, (u, v) => cup(u, v, 0.006), d > 0, golf ? '#76797f' : carbon);
      if (!road) c.patch(f.trim, 22, 2, (u, v) => cup(u, 0.903 * v, 0.01), d > 0, golf ? '#adb0b7' : '#292e36');
      const cap = (u: number, v: number, offset = 0) => {
        const a = PI * (v - 0.5);
        const dx = (u - 0.5) * 0.212 * (0.816 + 0.184 * cosine(a));
        const out = 0.01 + 0.023 * cosine(a) + 0.014 * sine(PI * u);
        return side(x + dx, y + 0.022 * sine(a) - 0.038 * dx, d, out + offset);
      };
      c.patch(f.shell, road ? 4 : 9, road ? 3 : 7, (u, v) => cap(u, v), d < 0);
      if (road) continue;
      for (const edge of [0, 1]) {
        c.patch(f.trim, 1, 7, (u, v) => cap(edge, v, -0.033 * (1 - u)), d < 0, golf ? '#cecfcf' : carbon);
        c.line(
          f.trim,
          points(10, (u) => cap(u, edge)),
          0.0026,
          10,
          false,
          golf ? '#797c7e' : piano,
        );
      }
      c.patch(f.trim, 1, 7, (u, v) => cap(0.196 + 0.014 * u, v, 0.002), d < 0, golf ? '#515254' : '#747881');
      c.patch(
        f.bright,
        10,
        1,
        (u, v) => cap(0.065 + u * 0.881, 0.301 + v * 0.12, 0.002),
        d < 0,
        golf ? '#adbac4' : '#585d61',
      );
    }
}

function panels(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { golf, side, cell, belt, floor, top, face } = m;
  const seam = golf ? '#595d62' : '#06080b';
  const edge = golf ? '#c2c7d0' : '#707983';
  const gap = (path: XYZ[], width = 0.004, hex = seam, material: Material = f.trim) =>
    c.line(material, path, width, Math.max(3, path.length), false, hex);
  for (const d of SIDES) {
    // All three shut lines follow the same stamped coordinates as the doors.
    for (const channel of [0, 1, 2]) {
      const door =
        channel === 0
          ? profile([
              [0, -0.967],
              [0.299, -1.036],
              [0.48, -1.146],
              [0.694, -1.338],
              [1, -1.533],
            ])
          : channel === 1
            ? profile([
                [0, -0.371],
                [0.321, -0.387],
                [0.774, -0.432],
                [1, -0.442],
              ])
            : profile([
                [0, 0.841],
                [0.366, 0.89],
                [0.814, 0.868],
                [1, 0.826],
              ]);
      const path = points(road ? 11 : 27, (v) => {
        const x = door(v);
        return side(x, mix(floor + 0.062, belt(x), v), d, 0.008);
      });
      gap(path, road ? 0.005 : 0.0039);
      if (!road) {
        const offset = path.map(([x, y, z]): XYZ => [x + 0.006, y, z - d * 0.001]);
        gap(offset, 0.002, edge);
        const vx = channel === 0 ? -1.549 : channel === 1 ? -0.441 : 0.959;
        if (channel !== 0)
          gap(
            points(11, (v) => cell(vx, v * (channel === 1 ? 0.905 : 0.166), d, 0.011)),
            0.005,
          );
      }
    }
    // Skirt break across the bottom and sill trimming between the axles.
    gap(
      points(road ? 11 : 24, (t) => side(mix(-0.961, 0.844, t), floor + 0.062, d, 0.012)),
      0.0045,
    );
    if (!golf)
      c.patch(
        f.bright,
        road ? 8 : 24,
        1,
        (u, v) => side(mix(-m.axle + m.arch, m.axle - m.arch, u), floor + 0.019 + 0.021 * v, d, 0.018),
        d < 0,
        '#5f6366',
      );
    if (road) continue;
    gap(
      points(24, (t) => cell(mix(golf ? -1.936 : -1.829, golf ? 0.331 : 0.303, t), 0.97, d, 0.003)),
      0.004,
      edge,
    );
    const line = points(30, (t) => {
      const x = mix(golf ? 1.272 : 1.194, golf ? 2.367 : 2.438, t);
      return top(x, d * (golf ? 0.979 - 0.011 * smooth(t) : 0.967 - 0.073 * smooth(t)), 0.003);
    });
    gap(line, golf ? 0.003 : 0.0035);
    gap(
      points(11, (u) =>
        side(
          mix(golf ? 1.797 : 1.814, golf ? 2.283 : 2.258, u),
          golf ? 0.721 + 0.035 * u : 0.807 + 0.026 * u,
          d,
          0.005,
        ),
      ),
      0.0025,
    );
    if (golf) {
      // The bumper turns sharply below the lamp. The lower fillet carries a narrow reflection.
      c.patch(
        f.shell,
        12,
        4,
        (u, v) =>
          side(mix(1.956, 2.44, u), 0.509 + 0.03 * v + 0.014 * u, d, 0.002 + 0.003 * sine(PI * v) * sine(PI * u)),
        d < 0,
      );
    }
    gap(
      points(24, (t) => m.face(-1, d * (0.595 + 0.098 * t), 0.591 + 0.483 * t, 0.005)),
      0.004,
    );
    gap(
      points(14, (t) => cell(mix(-half, golf ? -1.951 : -1.833, t), 0.832, d, 0.007)),
      0.004,
    );
    if (!golf) {
      // Low-profile black roof rails with silver feet.
      const rail = (t: number) => {
        const x = mix(-1.841, 0.268, t);
        const height = 0.048 * (smooth(t / 0.16) * smooth((1 - t) / 0.16));
        return top(x, d * 0.893, 0.012 + height);
      };
      c.line(f.trim, points(26, rail), 0.024, 28, false, '#26282c');
      for (const t of [0.042, 0.94])
        c.line(
          f.bright,
          points(5, (u) => rail(t - 0.03 + 0.06 * u)),
          0.027,
          6,
          false,
          '#555b62',
        );
    }
    // The fuel flap sits on the passenger side only.
    if (d === 1) {
      const offset = 0.006;
      const x = golf ? -1.732 : -1.572,
        y = golf ? 0.94 : 0.989;
      const loop = points(28, (t) => side(x + 0.087 * cosine(TAU * t), y + 0.086 * sine(TAU * t), d, offset));
      c.line(f.trim, loop.slice(0, -1), 0.003, 28, true, seam);
    }
  }
  if (road) return;
  if (golf)
    gap(
      points(28, (u) => face(1, (u - 0.5) * 0.881, 0.867, 0.014)),
      0.003,
    );
  else
    gap(
      points(34, (t) => top(2.418, (2 * t - 1) * 0.871, 0.003)),
      0.0033,
    );
  gap(
    points(30, (t) => face(-1, (t - 0.5) * 1.194, 0.588 + 0.018 * (t * 2 - 1) ** 2, 0.007)),
    0.004,
  );
}

function glassware(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { golf, top } = m;
  const crest = golf ? -1.958 : -1.824;
  // Raised trailing edge casts a shadow over the rear glass.
  const spoiler = (u: number, v: number, h = 0): XYZ => {
    const inner = top(crest + 0.12, (u - 0.5) * 1.954, 0.004);
    return [inner[0] - v * 0.24, inner[1] + h + 0.039 * sine(PI * v) - 0.032 * v, inner[2] * (1 + 0.02 * v)];
  };
  c.patch(f.shell, 16, 6, (u, v) => spoiler(u, v), true);
  c.patch(f.gloss, 16, 3, (u, v) => spoiler(u, v, -0.034), false);
  c.patch(f.shell, 16, 1, (u, v) => spoiler(u, 1, -v * 0.034), true);
  for (const edge of [0, 1]) c.patch(f.shell, 6, 1, (u, v) => spoiler(edge, u, -v * 0.034), edge < 1);
  c.patch(f.stop, 8, 1, (u, v) => spoiler(0.326 + 0.348 * u, 1.01, -0.007 - v * 0.021), true);
  if (road) return;
  for (const d of SIDES) {
    const end = golf ? 1.261 : 1.19;
    const x1 = end - 0.024;
    const arm = points(11, (t) => top(x1 - 0.083 * t, 0.436 * d + mix(-0.203, 0.258, t), 0.019));
    const blade = points(13, (t) => top(x1 - 0.036 - 0.065 * t, 0.413 * d + mix(-0.289, 0.401, t), 0.013));
    c.line(f.trim, arm, 0.009, 11, false, carbon);
    c.line(f.trim, blade, 0.011, 14, false, piano);
  }
  const rearEnd = golf ? -2.242 : -2.238;
  c.line(
    f.trim,
    points(15, (u) => top(rearEnd + 0.024 + 0.038 * u, 0.653 * u, 0.016)),
    0.012,
    16,
    false,
    piano,
  );
  c.line(
    f.trim,
    points(8, (u) => top(rearEnd + 0.053 + 0.023 * u, 0.31 + 0.394 * u, 0.027)),
    0.009,
    8,
    false,
    carbon,
  );
  // Fine copper demister wires are on the inside of the hatch.
  for (let i = 0; i < 7; i++) {
    const x = mix(rearEnd + 0.061, crest - 0.065, i / 6);
    c.patch(f.dark, 14, 1, (u, v) => top(x + v * 0.0013, (u - 0.5) * 1.763, -0.003), false, '#674c35');
  }
}

export function fittings(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  mirrors(c, m, f, road);
  handles(c, m, f, road);
  panels(c, m, f, road);
  glassware(c, m, f, road);
}
