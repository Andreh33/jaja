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
  mesh,
  reflector,
  reverse,
  enamel,
  projector,
  rubber,
  pearl,
  carbon,
  sin,
  sides,
  PI,
  points,
  abs,
  Q,
} from './layout';

// Closed profiles for lamps and intakes follow the nose instead of floating
// in a flat plane. Pad is the distance from the local bumper return.
export function fascia(c: Casting, l: Layout, style: Tuning, mobile: boolean) {
  const { id, bottom, L, W, ends, beltline } = l;
  const curved = (s: number, x: number, y: number, d: number) => ends(s, x, y, 0.009 + d);
  const front = (x: number, y: number, d = 0) => curved(1, x, y, d);
  const back = (x: number, y: number, d = 0) => curved(-1, x, y, d);
  const patch = (
    s: number,
    x: number,
    y: number,
    w: number,
    h: number,
    d: number,
    col: string,
    taper = 0,
    rake = 0,
    n = 9,
  ) => {
    const at = (u: number, v: number): Vec => {
      const t = u * 2 - 1,
        k = v * 2 - 1;
      const fillet = 0.079 * (1 - sin(PI * v));
      return curved(
        s,
        x + t * w * 0.5 * (1 + k * taper - fillet),
        y + k * h * 0.5 * (1 - 0.134 * t ** 6) + rake * t,
        d,
      );
    };
    c.panel(n, 4, at, col, s < 0);
    return at;
  };
  const y = beltline(L) - (id === 4 ? 0.092 : 0.113);
  const upper = beltline(-L) - 0.103;
  const lip = bottom + 0.066;
  const intakeH = y - lip - 0.022;
  const grille = [0.667, 0.568, 0.817, 0.923, 0.441, 0.505, 0.781, 0.687, 0.859, 0.511, 0.99][id];
  const gw = grille * 0.5;
  const a = patch(1, 0, lip + intakeH * 0.5, grille, intakeH, 0, mesh, id === 4 ? 0.181 : -0.085);
  const count = mobile ? 9 : 17;
  for (const v of [0, 1])
    c.line(
      points(count, (u) => a(u, v)),
      0.0124,
      style.grille === 4 ? bright : trim,
      count,
    );
  for (const u of [0, 1])
    c.line(
      points(4, (v) => a(u, v)),
      0.0117,
      trim,
      4,
    );
  const g = style.grille;
  if (g === 0 || g === 1) {
    const n = g === 0 ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const Y = lip + (intakeH * (i + 0.83)) / (n + 0.626);
      c.line(
        points(12, (u) => front((u - 0.5) * grille * 0.962, Y, 0.006)),
        g === 1 ? 0.009 : 0.013,
        g ? chrome : rubber,
        12,
      );
    }
  } else if (g === 2) {
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.137 * gw;
      c.line(
        points(4, (u) => front(x * (1.042 - 0.112 * u), lip + 0.009 + u * (intakeH - 0.018), 0.008)),
        0.009,
        chrome,
        4,
      );
    }
  } else {
    const n = g === 3 ? 9 : 5;
    for (let i = -n; i <= n; i++)
      for (const s of sides) {
        const f = (t: number) => gw * (i / n + s * t * 0.349);
        const p: Vec[] = [];
        for (let j = 0; j <= 4; j++) {
          const t = j / 4,
            x = f(t - 0.5);
          if (abs(x) < gw * 0.892) p.push(front(x, lip + 0.012 + t * (intakeH - 0.022), 0.009));
        }
        if (p.length > 1) c.line(p, g === 3 ? 0.005 : 0.009, g === 3 ? steel : trim, p.length - 1);
      }
    if (g === 4)
      c.line(
        points(8, (u) => front((u - 0.5) * grille * 0.902, y - 0.066, 0.019)),
        0.017,
        paint,
        8,
      );
  }
  const rear = style.rear,
    frontStyle = style.front;
  const rY = bottom + 0.161;
  patch(-1, 0, rY, 1.399, 0.252, 0.006, rear === 2 ? carbon : mesh, 0.092);
  for (const s of sides) {
    // Headlamps combine a recessed pad, radial projectors, jewel dividers,
    // and a continuous day-running signature unique to each frame.
    const x = s * [0.529, 0.531, 0.579, 0.613, 0.535, 0.495, 0.574, 0.551, 0.601, 0.566, 0.64][id];
    const slope = s * [0.029, 0.049, 0.027, 0.009, 0.051, 0.018, 0.024, 0.012, 0.022, 0.062, 0.008][id],
      w = [0.43, 0.409, 0.361, 0.321, 0.489, 0.279, 0.397, 0.352, 0.382, 0.502, 0.36][id];
    const height = [0.126, 0.141, 0.12, 0.156, 0.102, 0.179, 0.112, 0.163, 0.104, 0.091, 0.158][id];
    const base = y - ((id === 3 || id === 10) ? 0.009 : 0.024);
    const lens = patch(1, x, base, w, height, 0.01, enamel, 0.019, slope, 13);
    const guide = (u: number, v: number, z: number): Vec => {
      const p = lens(s > 0 ? u : 1 - u, v);
      p[2] += z;
      return p;
    };
    // A continuous black bezel sits on the bumper with no light leaks.
    for (const v of [0, 1]) {
      c.panel(12, 1, (u, k) => guide(u, v, 0.009 - k * 0.027), ink);
      c.line(
        points(12, (u) => guide(u, v, 0.009)),
        v ? 0.0055 : 0.0045,
        v ? ink : chrome,
        12,
      );
    }
    for (const u of [0, 1]) c.panel(4, 1, (v, k) => guide(u, v, 0.009 - k * 0.027), ink);
    const arc = (u: number) =>
      0.838 - (l.coupe ? 0.476 : 0.076) * (1 - u) ** 7 - 0.071 * sin(u * PI);
    c.panel(14, 1, (u, v) => guide(u, arc(u) + (v - 0.5) * 0.11, 0.013), bright);
    c.line(
      points(14, (u) => guide(u, arc(u) - 0.092, 0.014)),
      0.0038,
      chrome,
      14,
    );
    const eyes = id === 5 ? 1 : id === 1 || (id === 3 || id === 10) || id === 7 ? 2 : id === 9 ? 4 : 3;
    for (let j = 0; j < eyes; j++) {
      const u = eyes === 1 ? 0.5 : 0.213 + (j * 0.52) / (eyes - 1);
      const r = height * (id === 5 ? 0.316 : (id === 3 || id === 10) ? 0.276 : 0.235);
      // Map a rounded projector through the lens frame, so it remains
      // seated in the housing even in the outer wing's tight radius.
      const round = (t: number, d: number, z: number) => {
        const a = t * PI * 2;
        return guide(u + (Math.cos(a) * r * d) / w, 0.399 + (sin(a) * r * d) / height, z);
      };
      const segments = mobile ? 8 : 13;
      c.panel(segments, 1, (t, k) => round(t, 0.659 + 0.46 * k, 0.017 - 0.011 * k), chrome);
      c.panel(segments, 2, (t, k) => round(t, 0.676 * k, 0.022 - 0.005 * k * k), projector);
      if (id === 5) c.panel(20, 1, (t, k) => round(t, 0.92 + 0.136 * k, 0.019), bright);
    }
    if ((id === 3 || id === 10) || id === 1 || id === 4 || id === 9) {
      const ext = (id === 3 || id === 10) ? 0.747 : 0.571;
      c.line(
        points(7, (u) => guide(0.913 + 0.039 * (1 - u), 0.838 - ext * u, 0.013)),
        0.0076,
        bright,
        7,
      );
    }
    const x0 = gw + 0.034,
      x1 = W - 0.201;
    const sideY = lip + (base - lip - height * 0.67) * 0.5;
    const h = Math.max(0.086, base - height * 0.581 - lip);
    const vent = patch(
      1,
      s * (x0 + x1) * 0.5,
      sideY,
      (x1 - x0) * (frontStyle ? 0.966 : 0.837),
      h,
      0.008,
      frontStyle === 2 ? carbon : mesh,
      frontStyle === 4 ? 0.172 : -0.082,
    );
    for (const u of [0, 1])
      c.line(
        points(6, (v) => vent(u, v)),
        0.008,
        ink,
        6,
      );
    c.line(
      points(9, (u) => vent(u, 1)),
      0.007,
      trim,
      9,
    );
    const wings = [2, 3, 2, 1, 4][frontStyle];
    for (let j = 1; j <= wings; j++)
      c.line(
        points(6, (u) => {
          const p = vent(0.07 + u * 0.86, j / (wings + 1));
          p[2] += 0.014;
          return p;
        }),
        frontStyle === 4 ? 0.014 : 0.009,
        frontStyle === 1 ? paint : frontStyle === 4 ? trim : rubber,
        6,
      );
    if (frontStyle === 4 || frontStyle === 2)
      for (let k = 0; k < 2; k++) {
        c.line(
          points(6, (u) => front(s * (0.446 + u * 0.261), lip + 0.018 + k * 0.056 + 0.047 * u, 0.075)),
          0.018,
          carbon,
          6,
        );
      }
    if (style.lights === 4) {
      const p = front(s * (gw + 0.096), sideY, 0.037);
      c.pipe(p, 0.069, 0.062, ink, [Q, 0, 0], 14);
      p[2] += 0.032;
      c.pipe(p, 0.061, 0.012, bright, [Q, 0, 0], 14);
      p[2] += 0.01;
      c.line(
        [
          [p[0] - 0.053, p[1], p[2]],
          [p[0] + 0.053, p[1], p[2]],
        ],
        0.005,
        ink,
        1,
      );
    }
    const lamp = patch(
      -1,
      s * (W - 0.347),
      upper,
      0.409,
      id === 4 ? 0.097 : 0.142,
      0.011,
      reflector,
      0.07,
      s * 0.019,
    );
    for (const v of [0, 1])
      c.line(
        points(12, (u) => lamp(u, v)),
        0.0065,
        ink,
        12,
      );
    for (const u of [0, 1])
      c.line(
        points(5, (v) => lamp(u, v)),
        0.0045,
        ink,
        5,
      );
    for (let j = 0; j < (id === 2 || id === 8 ? 2 : 1); j++)
      c.line(
        points(10, (u) => {
          const p = lamp(0.052 + 0.896 * u, 0.74 - 0.371 * j);
          p[2] -= 0.009;
          return p;
        }),
        0.011,
        tail,
        10,
      );
    // A clear prismatic aperture follows the curvature of the main lens.
    c.panel(6, 1, (u, v) => {
      const p = lamp(0.5 + s * (-0.404 + 0.219 * u), 0.159 + 0.155 * v);
      p[2] -= 0.005;
      return p;
    }, reverse, s > 0);
    const fins = id === 0 ? 3 : id === 4 ? 5 : id === 6 ? 4 : id === 9 ? 6 : id === 7 ? 2 : 1;
    for (let j = 0; j < fins; j++) {
      c.line(
        points(2, (u) => {
          const p = lamp(0.5 + (0.388 - (0.638 * j) / fins - 0.071 * u) * s, 0.242 + 0.491 * u);
          p[2] -= 0.009;
          return p;
        }),
        0.009,
        tail,
        2,
      );
    }
    patch(-1, 0.594 * s, bottom + 0.303, 0.142, 0.024, 0.011, reflector, 0, 0.009 * s, 4);
    if (rear === 1 || rear === 4 || rear === 2) {
      const n = rear === 2 ? 4 : 2;
      for (let j = 0; j < n; j++)
        c.line(
          points(4, (u) => back(s * (0.486 + 0.193 * u), rY + j * 0.031, 0.03 + 0.026 * u)),
          0.011,
          rear === 4 ? chrome : trim,
          4,
        );
    }
  }
  if (id === 4 || (id === 3 || id === 10) || id === 8)
    c.line(
      points(16, (u) => back(0.864 * (u - 0.5), upper + 0.019, 0.019)),
      0.0114,
      tail,
      16,
    );
  // Recessed plate surround with a split boot seal below the lamp line.
  const apron = upper - 0.204;
  c.panel(26, 1, (u,v) => {
    const x=(u-0.5)*1.31;
    return back(x,apron+0.067*(x/0.655)**4+v*0.006,0.003);
  },ink);
  for (const s of sides) {
    c.panel(7, 1, (u,v)=>back(s*(0.264+u*0.053+v*0.006),upper-0.169+u*0.219,0.003),ink);
    c.panel(8, 1, (u,v)=>back(s*(0.045+u*0.148),upper-0.035+v*0.009,0.022),chrome);
    if (!mobile) {
      for (const offset of [0.319,0.608])
        c.panel(9,1,(u,v)=>{
          const r=.009+.003*v;
          return back(s*offset+r*Math.cos(2*PI*u),rY+.15+r*sin(2*PI*u),.005);
        },ink);
    }
  }
  if (l.coupe)
    c.line(
      points(16, (u) => front(0.642 * (u - 0.5), y + 0.008, 0.026)),
      0.0058,
      bright,
      16,
    );
  // Splitters, bumper fairings and short fins follow the wrapped fascia.
  for (const s of sides) {
    const k = s === 1 ? frontStyle : rear;
    const reach = [0.006, 0.032, 0.075, 0.062, 0.105][k];
    const drop = [0, 0.031, 0.023, 0.067, 0.041][k];
    const lip = (u: number, v: number, pad: number): Vec => {
      const t = u * 2 - 1,
        x = t * (W - 0.144);
      return curved(
        s,
        x,
        bottom + 0.073 - v * (0.082 + drop) + 0.009 * t * t,
        reach * (0.316 + 0.684 * v) + pad,
      );
    };
    const segments = mobile ? 14 : 20;
    c.panel(
      segments,
      3,
      (u, v) => lip(u, v, 0),
      k === 2 || k === 4 ? carbon : k === 3 ? paint : rubber,
      s > 0,
    );
    c.line(
      points(segments, (u) => lip(u, 1, 0.005)),
      k === 0 ? 0.008 : 0.014,
      k === 4 ? paint : trim,
      segments,
    );
    c.panel(segments, 1, (u, v) => lip(u, 1, -v * 0.188), dark);
    for (const side of sides) {
      const u = side > 0 ? 1 : 0;
      c.panel(
        6,
        5,
        (t, v) => {
          const a = lip(u, v, 0);
          const b = l.wall(L * s - s * 0.209, bottom + 0.074 * (1 - v), side, 0.004);
          return [
            a[0] * (1 - t) + b[0] * t + side * 0.041 * sin(PI * t),
            a[1] * (1 - t) + b[1] * t,
            a[2] * (1 - t) + b[2] * t,
          ];
        },
        k === 2 || k === 4 ? carbon : k === 3 ? paint : rubber,
      );
      if (k === 4) {
        const p = lip(u, 0.45, -0.04);
        c.block([p[0], p[1] + 0.045, p[2]], [0.028, 0.138, 0.19], carbon, 0.009, [
          -0.096 * s,
          0,
          0.116 * side,
        ]);
      }
    }
    const Y = s > 0 ? bottom + 0.142 : upper - 0.111;
    const where = curved(s, 0, Y, 0.035);
    const z = where[2];
    c.block(where, [0.497, 0.111, 0.022], ink, mobile ? 0 : 0.006);
    c.block([0, Y, z + s * 0.014], [0.489, 0.102, 0.008], pearl, 0);
    c.block([-0.217 * s, Y, z + s * 0.021], [0.043, 0.101, 0.006], '#193976', 0);
    // Fictional dealership plates. The four digits and RS badge are
    // assembled from strokes rather than a texture or a real registration.
    const glyphs = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x6d];
    const line = [
      [0, 1, 1],
      [1, 0.5, 0],
      [1, -0.5, 0],
      [0, -1, 1],
      [-1, -0.5, 0],
      [-1, 0.5, 0],
      [0, 0, 1],
    ];
    const plate = [2, (id + 1) % 10, (17 - id) % 10, (6 * id + 3) % 10, 10, 11];
    for (let j = 0; j < 6; j++) {
      const X = -0.151 + 0.061 * j + (j > 3 ? 0.039 : 0);
      for (let b = 0; b < 7; b++)
        if (glyphs[plate[j]] & (1 << b)) {
          const [dx, dy, horiz] = line[b];
          c.panel(
            1,
            1,
            (u, v) => [
              s * (X + dx * 0.016 + (u - 0.5) * (horiz ? 0.036 : 0.008)),
              Y + dy * 0.031 + (v - 0.5) * (horiz ? 0.008 : 0.032),
              z + s * 0.023,
            ],
            ink,
          );
        }
      if (j === 4)
        c.block([s * (X + 0.005), Y - 0.015, z + s * 0.025], [0.008, 0.037, 0.005], ink, 0, [
          0,
          0,
          0.512 * s,
        ]);
    }
    for (const a of [-1, 1])
      c.pipe([-0.217 * s, Y + 0.027 * a, z + s * 0.025], 0.006, 0.005, pearl, [Q, 0, 0], 5);
    // Faceted original badge in a diamond setting.
    const h = s > 0 ? y + 0.082 : upper + 0.002,
      p = curved(s, 0, h, 0.024);
    c.block(p, [0.059, 0.059, 0.014], chrome, 0.004, [0, 0, 0.785]);
    c.line(
      [
        [-0.023, h + 0.013, p[2] + s * 0.012],
        [0, h - 0.014, p[2] + s * 0.012],
        [0.023, h + 0.013, p[2] + s * 0.012],
      ],
      0.006,
      ink,
      2,
    );
  }
}
