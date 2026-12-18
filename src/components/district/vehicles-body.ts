import { DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Material } from 'three';
import { showroomReflections } from './vehicles-reflections';
import {
  type Coachwork,
  type Shop,
  type XYZ,
  blend,
  clamp,
  cosine,
  mix,
  PI,
  points,
  profile,
  sine,
  smooth,
} from './vehicles-kit';

export function finishes(c: Coachwork, shop: Shop, road: boolean) {
  const golf = shop === 'agora';
  const lamp = (name: string, color: string, emissive: string, power: number) => {
    return c.studio.material(
      'vehicle/' + name,
      () =>
        new MeshStandardMaterial({
          color,
          emissive,
          emissiveIntensity: power,
          side: DoubleSide,
        }),
    ) as MeshStandardMaterial;
  };
  const driving = lamp('drl', '#e4f9ff', '#d1eefe', 1.55);
  const led = golf || road ? driving : lamp('show-beam', '#829eae', '#c1efff', 0.311);
  const running = lamp('running', '#bd1021', '#ff1111', 0.71);
  const metallic = (
    name: Parameters<typeof showroomReflections>[2],
    color: string,
    metalness: number,
    roughness: number,
    coat: number,
    opacity = 1,
  ) => {
    return c.studio.material('vehicle/' + name + (name === 'glass' ? '/' + shop : ''), () => {
      const mat = new MeshPhysicalMaterial({
        color,
        metalness,
        roughness,
        clearcoat: coat,
        clearcoatRoughness: name === 'pearl' ? 0.176 : 0.169,
        vertexColors: true,
        side: DoubleSide,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
      });
      showroomReflections(c.studio, mat, name);
      return mat;
    });
  };
  return {
    shell: metallic(
      golf ? 'pearl' : 'obsidian',
      golf ? '#d8dcdf' : '#13171a',
      golf ? 0.071 : 0.424,
      golf ? 0.474 : 0.247,
      golf ? 0.618 : 0.782,
    ),
    glass: metallic(road ? 'smoke' : 'glass', road ? '#0c1822' : '#2b4240', 0.172, 0.108, 0.39, road ? 1 : 0.361),
    trim: c.paint('trim', '#ffffff', 0.12, 0.47),
    bright: c.paint('bright', '#ffffff', 0.67, 0.24),
    dark: c.paint('liner', '#ffffff', 0, 0.86),
    gloss: metallic('piano', '#10151d', 0.25, 0.25, 0.71),
    lamp: driving,
    led,
    signal: c.studio.material(
      'vehicle/indicator/' + shop,
      () => new MeshBasicMaterial({ color: '#4e3d2c', side: DoubleSide, toneMapped: false }),
    ) as MeshBasicMaterial,
    reverse: c.studio.material(
      'vehicle/reverse/' + shop,
      () => new MeshBasicMaterial({ color: '#767b81', side: DoubleSide, toneMapped: false }),
    ) as MeshBasicMaterial,
    red: running,
    stop: golf && !road ? lamp('school-stop', '#920c0e', '#ff160e', 0.177) : running,
  };
}
export type Finishes = ReturnType<typeof finishes>;
export const SIDES = [-1, 1] as const;
export const ends = [-1, 1] as const;
export const carbon = '#151b21',
  piano = '#0e1014',
  nickel = '#aeb8bf',
  silver = '#d4dae0';
export const half = 2.44;

export function dimensions(shop: Shop) {
  const golf = shop === 'agora';
  const axle = golf ? 1.493 : 1.451;
  const radius = golf ? 0.385 : 0.394;
  const arch = radius + (golf ? 0.049 : 0.058);
  const floor = golf ? 0.201 : 0.184;
  const width = profile(
    golf
      ? [
          [-2.44, 0.858],
          [-2.0, 0.978],
          [-1.48, 0.991],
          [-0.82, 0.975],
          [0, 0.969],
          [0.88, 0.983],
          [1.51, 0.997],
          [2.12, 0.966],
          [2.293, 0.931],
          [2.44, 0.851],
        ]
      : [
          [-2.44, 0.848],
          [-2.07, 0.971],
          [-1.49, 1.002],
          [-0.61, 0.985],
          [0.12, 0.974],
          [0.73, 0.986],
          [1.52, 1.003],
          [2.1, 0.967],
          [2.44, 0.859],
        ],
  );
  const belt = profile(
    golf
      ? [
          [-2.44, 1.057],
          [-2, 1.115],
          [-1.51, 1.132],
          [-0.23, 1.093],
          [0.94, 1.053],
          [1.54, 1.031],
          [2.04, 0.978],
          [2.44, 0.872],
        ]
      : [
          [-2.44, 1.055],
          [-1.93, 1.146],
          [-1.48, 1.165],
          [-0.68, 1.123],
          [0.65, 1.066],
          [1.47, 1.084],
          [2.12, 1.064],
          [2.285, 1.008],
          [2.44, 0.906],
        ],
  );
  const height = profile(
    golf
      ? [
          [-2.44, 1.13],
          [-2.326, 1.173],
          [-2.216, 1.307],
          [-2.024, 1.561],
          [-1.948, 1.63],
          [-1.79, 1.66],
          [-1.36, 1.688],
          [-0.52, 1.716],
          [-0.02, 1.708],
          [0.269, 1.685],
          [0.424, 1.632],
          [1.251, 1.161],
          [1.352, 1.154],
          [1.79, 1.119],
          [2.148, 1.029],
          [2.44, 0.893],
        ]
      : [
          [-2.44, 1.117],
          [-2.318, 1.204],
          [-1.814, 1.643],
          [-1.572, 1.704],
          [-0.956, 1.749],
          [-0.615, 1.765],
          [-0.175, 1.741],
          [0.212, 1.669],
          [0.35, 1.606],
          [1.21, 1.198],
          [1.368, 1.192],
          [1.785, 1.151],
          [2.144, 1.054],
          [2.288, 0.991],
          [2.44, 0.933],
        ],
  );
  const topWidth = profile(
    golf
      ? [
          [-2.44, 0.793],
          [-2.28, 0.8],
          [-1.93, 0.714],
          [-1.21, 0.693],
          [-0.4, 0.69],
          [0.341, 0.683],
          [1.26, 0.846],
          [1.82, 0.814],
          [2.44, 0.716],
        ]
      : [
          [-2.44, 0.762],
          [-2.15, 0.815],
          [-1.62, 0.692],
          [-1, 0.677],
          [-0.18, 0.666],
          [0.32, 0.642],
          [1.22, 0.789],
          [1.87, 0.76],
          [2.44, 0.621],
        ],
  );
  const edgeShift = profile(
    golf
      ? [
          [-2.44, 0],
          [-2.25, 0.047],
          [-1.86, 0.057],
          [-1.48, 0.021],
          [-0.9, 0.005],
          [0.273, -0.071],
          [0.792, -0.147],
          [1.25, -0.162],
          [1.65, -0.028],
          [2.44, 0],
        ]
      : [
          [-2.44, 0],
          [-2.25, 0.109],
          [-1.73, 0.093],
          [-1.26, 0.016],
          [-0.7, 0],
          [0.26, -0.09],
          [0.673, -0.116],
          [1.218, -0.148],
          [1.59, -0.068],
          [2.44, 0],
        ],
  );
  const rocker = profile(
    golf
      ? [
          [0.18, -0.087],
          [0.23, -0.028],
          [0.265, -0.022],
          [0.298, -0.03],
          [0.39, -0.023],
          [0.61, -0.009],
          [0.762, 0.001],
          [0.858, 0.004],
          [0.885, 0.002],
          [0.942, -0.004],
          [1.024, -0.016],
          [1.14, -0.059],
        ]
      : [
          [0.2, -0.089],
          [0.288, -0.024],
          [0.336, -0.009],
          [0.36, -0.022],
          [0.424, -0.032],
          [0.62, -0.017],
          [0.76, -0.003],
          [0.882, 0.006],
          [0.929, -0.001],
          [0.952, -0.014],
          [1.036, -0.018],
          [1.16, -0.058],
        ],
  );
  const curve = profile(
    golf
      ? [
          [0.18, -0.107],
          [0.228, -0.013],
          [0.254, -0.009],
          [0.298, -0.027],
          [0.353, -0.031],
          [0.529, -0.005],
          [0.62, 0.006],
          [0.707, 0.001],
          [0.774, -0.021],
          [0.896, -0.041],
          [1.116, -0.094],
        ]
      : [
          [0.18, -0.054],
          [0.246, -0.011],
          [0.329, -0.034],
          [0.466, -0.004],
          [0.549, 0.017],
          [0.644, 0.006],
          [0.777, -0.023],
          [0.906, -0.129],
          [1.106, -0.259],
        ],
  );
  // The wheel arches, upper beltline and bonnet share one parametrisation.
  const taper = (x: number, z: number, y: number) => {
    const front = x > 0;
    const k = Math.pow(Math.abs(z), front ? (golf ? 4.084 : 3.72) : 3.22);
    const u = clamp((Math.abs(x) - 2.09) / 0.35);
    const round = (golf ? 0.349 : 0.283) * u * u * (1 - u);
    return (
      x +
      Math.sign(x) * round +
      Math.sign(x) *
        smooth((Math.abs(x) - 1.79) / 0.65) *
        ((front ? curve(y) : -0.04 * (1 - smooth((y - 0.18) / 0.21)) - 0.044 * smooth((y - 0.65) / 0.57)) -
          (front ? (golf ? 0.217 : 0.222) : 0.216) * k)
    );
  };
  const lower = (x: number) => {
    const d = Math.abs(Math.abs(x) - axle);
    return d >= arch ? floor : radius + Math.sqrt(arch * arch - d * d);
  };
  const side = (x: number, y: number, d: number, offset = 0): XYZ => {
    const distance = Math.hypot(Math.abs(x) - axle, Math.max(0, y - radius)) - arch;
    const lip = smooth(1 - Math.max(0, distance - 0.026) / (golf ? 0.147 : 0.173));
    const crown = lip * (golf ? 0.038 : 0.029) + 0.004 * Math.exp(-Math.max(0, distance) * 9);
    const crease = rocker(y + (golf ? 0.042 : 0.036) * x * smooth((y - 0.4) / 0.39));
    const creaseWeight = smooth((belt(x) - y) / 0.084);
    const bump =
      golf && x > 1.82
        ? 0.023 * smooth((x - 1.82) / 0.32) * (smooth((y - 0.203) / 0.047) - 0.8 * smooth((y - 0.482) / 0.092))
        : 0;
    const z = width(x) + crease * creaseWeight + crown - 0.041 * (1 - creaseWeight) + bump;
    return [taper(x, z, y), y, d * (z + offset)];
  };
  const face = (end: number, z: number, y: number, offset = 0): XYZ => [
    taper(end * half, z, y) + offset * end,
    y,
    z,
  ];
  const top = (x: number, v: number, raise = 0): XYZ => {
    const z = topWidth(x) * v;
    const cabin = smooth((x + 2.42) / 0.51) * (1 - smooth((x - 1.17) / 0.46));
    const span = Math.abs(v);
    const hood = smooth((x - 1.24) / 0.311) * smooth((2.44 - x) / 0.219);
    const peak = (golf ? 0.741 : 0.65) - (golf ? 0.113 : 0.199) * smooth((x - 1.363) / 0.917);
    const offset = span - peak;
    const valley = smooth((span - 0.156) / 0.411);
    const crease =
      hood *
      ((golf ? 0.023 : 0.012) * Math.exp(-((offset * (offset < 0 ? 5.7 : 11.2)) ** 2)) -
        0.006 * valley +
        0.007 * smooth((span - 0.79) / 0.172));
    const y = height(x) - v * v * mix(0.018, 0.064, cabin) + crease + raise;
    return [taper(x, z, y) + edgeShift(x) * v * v, y, z];
  };
  const bottomOfCell = (x: number, d: number) => {
    const shifted = x + edgeShift(x);
    return side(shifted, belt(shifted), d);
  };
  const cell = (x: number, v: number, d: number, out = 0): XYZ => {
    const a = bottomOfCell(x, d),
      b = top(x, d);
    const p = blend(a, b, v);
    p[2] += d * (out + sine(PI * v) * 0.027 * smooth((b[1] - a[1]) / 0.25));
    p[1] += sine(PI * v) * 0.012 * (1 - smooth((b[1] - a[1]) / 0.18));
    return p;
  };
  return { golf, axle, radius, arch, floor, width, belt, height, topWidth, side, top, face, lower, cell };
}
export type Measures = ReturnType<typeof dimensions>;

export function windowLimits(golf: boolean) {
  const x0 = golf ? -1.668 : -1.797,
    x1 = golf ? 1.104 : 1.082;
  const round = (n: number) => 1 - Math.pow(1 - clamp(n), 3.7);
  const glassLow = (x: number) =>
    0.05 + 0.096 * (1 - round((x - x0) / 0.165)) + 0.074 * smooth((x - x1 + 0.117) / 0.117);
  const glassHigh = (x: number) =>
    0.905 - 0.69 * (1 - round((x - x0) / 0.63)) - 0.659 * (1 - round((x1 - x) / 0.412));
  return { x0, x1, glassLow, glassHigh };
}

export function body(c: Coachwork, m: Measures, f: Finishes, road: boolean) {
  const { golf, axle, radius, arch, floor, belt, cell, top, side, face, lower } = m;
  const detail = road ? 1 : 2;
  for (const d of SIDES) {
    // Split the panel at the arch feet, preserving real negative space.
    const ranges = [-half, -axle - arch, -axle + arch, axle - arch, axle + arch, half];
    // Sample a shared normal field directly in panel coordinates. Taking
    // derivatives in each mesh's UV space leaves hairline vertical highlights
    // where a circular arch and a rectangular door meet.
    const panel = (cols: number, rows: number, uv: (u: number, v: number) => [number, number]) => {
      const normal = (u: number, v: number): XYZ => {
        const [x, y] = uv(u, v);
        const [ax, , az] = side(x - 0.002, y, d);
        const [bx, , bz] = side(x + 0.002, y, d);
        const [cx, , cz] = side(x, y - 0.002, d);
        const [dx, , dz] = side(x, y + 0.002, d);
        const nx = -0.004 * (bz - az),
          ny = (bz - az) * (dx - cx) - (bx - ax) * (dz - cz),
          nz = 0.004 * (bx - ax);
        const scale = d / Math.max(1e-10, Math.hypot(nx, ny, nz));
        return [nx * scale, ny * scale, nz * scale];
      };
      c.patch(f.shell, cols, rows, (u, v) => side(...uv(u, v), d), d < 0, '#ffffff', road ? undefined : normal);
    };
    for (let i = 0; i < 5; i++) {
      const left = ranges[i],
        right = ranges[i + 1];
      const overWheel = i === 1 || i === 3;
      const cols = (i === 2 ? 12 : overWheel ? 14 : 8) * detail;
      if (!overWheel) panel(cols, 3 * detail, (u, v) => [mix(left, right, u), mix(floor, radius, v)]);
      const shoulder = radius + arch + 0.024;
      const station = (u: number) => mix(left, right, overWheel ? 0.5 - 0.5 * cosine(PI * u) : u);
      panel(cols, 4 * detail, (u, v) => {
        const x = station(u);
        return [x, mix(overWheel ? Math.max(radius, lower(x)) : radius, shoulder, v)];
      });
      // Keep highlight bands on an even grid. Extending wheel-shaped rows
      // into the upper door would make reflections ripple across the steel.
      panel(cols, 7 * detail, (u, v) => {
        const x = station(u);
        return [x, mix(shoulder, belt(x), v)];
      });
    }
    for (const end of ends) {
      const curve = (u: number, extra: number): [number, number] => {
        const angle = PI * clamp((u - 0.105) / 0.79);
        const r = arch + extra;
        return [
          end * axle - r * cosine(angle),
          radius + r * sine(angle) + (floor - radius) * Math.max(0, (Math.abs(u - 0.5) - 0.395) / 0.105),
        ];
      };
      c.patch(
        f.dark,
        18 * detail,
        1,
        (u, v) => {
          const [x, y] = curve(u, 0);
          const p = side(x, y, d);
          p[2] = mix(p[2], d * 0.476, v);
          return p;
        },
        d < 0,
        piano,
      );
      c.patch(
        f.dark,
        18 * detail,
        1,
        (u, v) => {
          const [x, y] = curve(u, 0);
          return [x, mix(floor, y, v), d * 0.476];
        },
        d < 0,
        piano,
      );
      const archBand = (u: number, v: number, offset: number) => {
        const [x, y] = curve(u, v * (golf ? 0.067 : 0.06));
        return side(x, y, d, offset);
      };
      if (road) {
        c.patch(f.trim, 24, 3, (u, v) => archBand(u, v, 0.002 + 0.011 * sine(PI * v)), d < 0, '#242930');
      } else {
        // Hem folded around the wheel well and a flatter outer lip. The
        // narrow pressed edge is independent of the soft flare above it.
        c.patch(
          f.trim,
          44,
          1,
          (u, v) => archBand(u, 0.027 * v, 0.008 * v - 0.003),
          d < 0,
          golf ? '#929598' : '#101317',
        );
        c.patch(
          f.trim,
          44,
          3,
          (u, v) => archBand(u, 0.027 + 0.85 * v, 0.005 + 0.004 * sine(PI * v * 0.781)),
          d < 0,
          golf ? '#f0efee' : '#27282a',
        );
        c.patch(
          f.trim,
          44,
          1,
          (u, v) => archBand(u, 0.877 + 0.123 * v, 0.0076 - 0.008 * v),
          d < 0,
          golf ? '#e1e2e4' : '#313335',
        );
        c.patch(f.dark, 44, 1, (u, v) => archBand(u, -0.033 + 0.032 * v, -0.024 + 0.021 * v), d < 0, '#0e1114');
      }
    }
    c.patch(
      f.trim,
      21,
      3,
      (u, v) =>
        side(
          mix(-axle + arch, axle - arch, u),
          floor + 0.005 + v * (golf ? 0.059 : 0.107),
          d,
          0.011 + 0.006 * sine(PI * v),
        ),
      d < 0,
      golf ? '#f7f7f9' : '#21282c',
    );
    // Quarter glass is bounded by the shaped A and C pillars.
    const { x0, x1, glassLow, glassHigh } = windowLimits(golf);
    const glassPanel = (
      mat: Material,
      start: number,
      end: number,
      from: (x: number) => number,
      to: (x: number) => number,
      offset = 0,
    ) => {
      c.patch(
        mat,
        Math.max(3, Math.ceil((end - start) * 11 * detail)),
        to === glassLow || from === glassHigh ? 1 : 3 * detail,
        (u, v) => {
          const x = mix(start, end, u);
          return cell(x, mix(from(x), to(x), v), d, offset);
        },
        d < 0,
      );
    };
    const zero = () => 0,
      one = () => 1;
    glassPanel(f.shell, -half, x0, zero, one);
    glassPanel(f.shell, x1, half, zero, one);
    glassPanel(f.shell, x0, x1, zero, glassLow);
    glassPanel(f.shell, x0, x1, glassHigh, one);
    glassPanel(f.glass, x0, x1, glassLow, glassHigh);
    // Bridge the independently tessellated roof and side. Behind the
    // perimeter the stamped panel returns inward, as on a folded seam.
    for (const edge of [0, 1]) {
      c.patch(
        f.shell,
        54 * detail,
        1,
        (u, v) => {
          const x = mix(-half, half, u);
          const p = cell(x, edge, d, -0.009 * v);
          p[1] += (edge ? 0.005 : -0.006) * v;
          return p;
        },
        d < 0,
      );
    }
    for (const [a, b] of [
      [-1.337, -1.306],
      [-0.521, -0.393],
      [0.765, 0.801],
    ]) {
      glassPanel(f.gloss, a, b, glassLow, glassHigh, 0.006);
    }
    const edge = (x: number, v: number) => cell(x, mix(glassLow(x), glassHigh(x), v), d, 0.008);
    const outline = [
      ...points(42, (u) => edge(mix(x0, x1, u), 0)),
      ...points(42, (u) => edge(mix(x1, x0, u), 1)),
    ];
    c.line(f.trim, outline, 0.013, 116, true, piano);
    c.line(f.bright, outline.slice(0, 43), 0.007, 44, false, nickel);
  }
  const screenStart = golf ? 1.268 : 1.201,
    screenEnd = golf ? 0.342 : 0.345;
  const tailStart = golf ? -2.269 : -2.257,
    tailEnd = golf ? -1.981 : -1.837;
  const stops = [-half, tailStart, tailEnd, screenEnd, screenStart, half];
  for (let i = 0; i < 5; i++) {
    const a = stops[i],
      b = stops[i + 1],
      isWindow = i === 1 || i === 3;
    c.patch(
      isWindow ? f.glass : f.shell,
      Math.ceil((b - a) * 10) * detail,
      i === 4 && !road ? 34 : 11 * detail,
      (u, v) => top(mix(a, b, u), v * 2 - 1),
      true,
    );
    if (isWindow) {
      for (const d of SIDES) {
        c.patch(f.shell, 8 * detail, 2, (u, v) => top(mix(a, b, u), d * (0.932 + v * 0.068), 0.003), d > 0);
        c.line(
          f.trim,
          points(18, (u) => top(mix(a, b, u), d * 0.933, 0.004)),
          0.01,
          18,
          false,
          piano,
        );
      }
      for (const x of [a, b])
        c.line(
          f.trim,
          points(20, (u) => top(x, (u - 0.5) * 1.87, 0.003)),
          0.014,
          20,
          false,
          piano,
        );
    }
  }
  for (const end of ends) {
    const x = end * half;
    c.patch(
      f.shell,
      17 * detail,
      14 * detail,
      (u, v) => {
        const offset = 2 * u - 1;
        const shoulder = radius + arch + 0.024;
        const y =
          v < 3 / 14
            ? mix(floor, radius, (v * 14) / 3)
            : v < 0.5
              ? mix(radius, shoulder, (v * 14 - 3) / 4)
              : mix(shoulder, belt(x), v * 2 - 1);
        const z = side(x, y, 1)[2] * offset;
        return face(end, z, y);
      },
      end > 0,
    );
    c.patch(
      f.shell,
      17 * detail,
      3 * detail,
      (u, v) => {
        const offset = 2 * u - 1;
        const z = side(x, belt(x), 1)[2] * offset;
        const cap = blend(face(end, z, belt(x)), top(x, offset), v);
        const rim = cell(x, v, 1);
        const linear = blend(side(x, belt(x), 1), top(x, 1), v);
        cap[1] += rim[1] - linear[1];
        cap[2] += (rim[2] - linear[2]) * offset;
        return cap;
      },
      end > 0,
    );
  }
  c.patch(f.dark, 8, 2, (u, v) => [mix(-2.15, 2.148, u), floor + 0.01, mix(-0.453, 0.453, v)], false, piano);
  c.patch(f.dark, 10, 2, (u, v) => [mix(-2.08, 2.086, u), 0.61, mix(-0.46, 0.46, v)], true, carbon);
  // Dashboard and rear shelf close off the wheel wells from the windscreen.
  for (const end of ends) {
    c.patch(
      f.dark,
      8,
      4,
      (u, v) => [end * mix(end > 0 ? 0.56 : 1.38, 2.036, u), 0.913, mix(-0.823, 0.823, v)],
      end > 0,
      carbon,
    );
  }
}
