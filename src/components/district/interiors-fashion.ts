import { Color, Mesh, type Group, type Material } from 'three';
import type { Workshop } from './studio';
import { clamp, mix, points, smooth, TAU, type XYZ } from './vehicles-kit';
import { randomSequence } from './street';
import { caseImage, flat, ivory, Joinery, plinth, roseGold, shell, stock } from './interiors-shared';

const { PI, sin, cos, pow, abs } = Math;

function dressform(c: Joinery, y: number, men: boolean) {
  const cloth = c.matte;
  if (men) c.pipe([0, 2.008 + y, 0], 0.106, 0.201, ivory, c.matte, flat, 0.935);
  else
    c.patch(
      cloth,
      22,
      18,
      shell(
        [
          [1.14, 0.178],
          [1.51, 0.204],
          [1.72, 0.256],
          [1.812, 0.345],
          [1.866, 0.337],
          [1.918, 0.244],
          [1.966, 0.111],
          [2.102, 0.099],
        ],
        [
          [1.14, 0.129],
          [1.46, 0.133],
          [1.643, 0.181],
          [1.78, 0.149],
          [1.856, 0.135],
          [1.966, 0.102],
          [2.102, 0.084],
        ],
        1.14,
        2.1,
        (_, __, x, yy, z) => [x * 0.943, yy + y, z],
      ),
      false,
      ivory,
    );
  c.pipe([0, 2.112 + y, 0], 0.109, 0.035, roseGold, c.brass, flat, 0.92);
  c.pipe([0, 2.156 + y, 0], 0.033, 0.061, roseGold, c.brass);
  c.bead([0, 2.196 + y, 0], [0.062, 0.056, 0.062], roseGold, c.brass);
}

function dress(c: Joinery, fabric: Material, index: number) {
  dressform(c, 0, false);
  const gold = c.brass;
  const phase = index * 2.15;
  const hem = [0.295, 0.128, 0.324][index];
  const wide = [0.56, 0.694, 0.538][index];
  const surface = shell(
    [
      [hem, wide],
      [0.67, 0.43],
      [1.082, 0.302],
      [1.26, 0.224],
      [1.36, 0.213],
      [1.55, 0.274],
      [1.72, 0.29],
      [1.823, 0.326],
    ],
    [
      [hem, wide * 0.741],
      [0.74, 0.317],
      [1.113, 0.216],
      [1.305, 0.164],
      [1.52, 0.194],
      [1.651, 0.21],
      [1.83, 0.153],
    ],
    hem,
    1.819,
    (a, v, x, y, z) => {
      const free = 1 - smooth((y - hem) / (1.31 - hem));
      const twist = 0.091 * sin(phase + a * 3 + v * 2) + free * 0.09;
      const wave = sin(14 * (a + twist)) + sin(19 * a + phase + v * 3) * 0.65 + sin(7 * a - v) * 0.8;
      const bodice = smooth((y - 1.42) / 0.38);
      const ripple = wave * (free * 0.043 + 0.014) + 0.013 * sin(57 * v + 10 * a) * bodice;
      const cut =
        pow(v, 10) *
        (index === 0
          ? 0.12 * pow(abs(cos(a)), 3)
          : index === 1
            ? 0.06 + 0.093 * pow(cos(a), 12)
            : 0.095 * sin(a) + 0.11);
      return [
        x * (1 + ripple) + free * (0.052 * sin(phase) + 0.06 * cos(a)),
        y - cut + free * (0.034 * wave + 0.024 * sin(phase + a * 4)),
        z * (1 + ripple) + 0.019 * bodice * cos(a) * sin(a * 4),
      ];
    },
  );
  c.patch(fabric, 72, 30, surface);
  // A second turned hem makes a fine highlight at the bottom of the pleated cloth.
  c.patch(
    fabric,
    72,
    1,
    (u, v) => {
      const [x, y, z] = surface(u, 0.013 * v);
      return [x * 1.003, y, z * 1.003];
    },
    false,
    '#cbc6c2',
  );
  c.patch(
    fabric,
    48,
    1,
    (u, v) => {
      const [x, y, z] = surface(u, 1 - v * 0.017);
      return [x * 1.009, y + 0.002, z * 1.009];
    },
    true,
    '#e1dddb',
  );
  const sash = shell(
    [
      [1.25, 0.233],
      [1.313, 0.224],
      [1.36, 0.222],
    ],
    [
      [1.25, 0.181],
      [1.313, 0.174],
      [1.36, 0.171],
    ],
    1.262,
    1.352,
  );
  c.patch(fabric, 34, 4, sash, false, '#c7bfbd');
  c.trim([0.028, 1.306, 0.176], 0.049, 0.0085, roseGold, gold);
  for (const d of [-1, 1]) {
    if (index === 2 && d > 0) continue;
    const wideStrap = index === 1 ? 0.08 : 0.036;
    c.patch(fabric, 3, 18, (u, v) => {
      const a = v * PI;
      return [
        d * (0.232 + 0.018 * sin(a * 2) + (u - 0.5) * wideStrap),
        1.685 + 0.248 * sin(a),
        0.171 * cos(a),
      ];
    });
    if (index === 2 && d < 0) {
      c.patch(
        fabric,
        18,
        8,
        (u, v) => {
          const a = u * TAU;
          return [
            d * (0.315 + 0.033 * v) + (0.084 + 0.057 * v) * sin(a),
            1.825 - 0.31 * v + 0.051 * cos(a * 3 + v),
            (0.123 + 0.026 * v) * cos(a),
          ];
        },
        true,
      );
    }
    // Dart seams follow the volume between waist and shoulder.
    c.line(
      fabric,
      points(9, (t) => {
        const [x, y, z] = surface(d * 0.114, mix((1.359 - hem) / (1.819 - hem), 0.924, t));
        return [x * 1.01, y, z * 1.011];
      }),
      0.004,
      10,
      false,
      '#d7c3bb',
    );
  }
  c.pipe([0, 0.631, 0], 0.026, 1.205, roseGold, gold);
  c.pipe([0, 0.041, 0], 0.211, 0.045, roseGold, gold);
  c.trim([0, 0.062, 0], 0.157, 0.006, ivory, gold, [PI / 2, 0, 0]);
}

function suit(c: Joinery, fabric: Material, index: number) {
  dressform(c, 0.025, true);
  const shirt = c.matte;
  const silk = c.matte;
  const dark = index === 1 ? '#201625' : '#35313a';
  const tieColor = ['#814237', '#261f2c', '#413647'][index];
  const body = shell(
    [
      [1.018, 0.323],
      [1.235, 0.292],
      [1.384, 0.273],
      [1.605, 0.326],
      [1.775, 0.366],
      [1.874, 0.388],
      [1.908, 0.279],
      [1.981, 0.101],
    ],
    [
      [1.018, 0.207],
      [1.334, 0.183],
      [1.5, 0.199],
      [1.74, 0.215],
      [1.856, 0.173],
      [1.98, 0.125],
    ],
    1.018,
    1.981,
    (a, v, x, y, z) => {
      const ripple = 0.016 * (0.43 + 0.5 * cos(v * PI)) * sin(a * 16 + sin(a * 3 + v * 2));
      return [
        x * (1 + ripple),
        y + 0.104 * pow(1 - v, 14) * pow(Math.max(0, cos(a)), 21),
        z * (1 + ripple) + 0.009 * sin(a * 10) * v * (1 - v),
      ];
    },
  );
  c.patch(fabric, 36, 26, body);
  const front = (x: number, y: number, dz: number): XYZ => {
    const v = clamp((y - 1.018) / 0.963);
    const w = body(0.25, v)[0],
      z = body(0, v)[2];
    return [x, y, z * Math.sqrt(1 - clamp(pow(x / w, 2))) + dz];
  };
  function panel(mat: Material, lower: XYZ, upper: XYZ, color: string, offset = 0.011) {
    c.patch(
      mat,
      4,
      10,
      (u, v) => {
        const lo = mix(lower[0], upper[0], v),
          hi = mix(lower[1], upper[1], v);
        return front(mix(lo, hi, u), mix(lower[2], upper[2], v), offset + 0.005 * sin(PI * u));
      },
      false,
      color,
    );
  }
  panel(shirt, [-0.008, 0.008, 1.46], [-0.191, 0.191, 1.919], ivory, 0.015);
  // A pair of angled lapel panels follows the jacket's ellipsoid rather than floating in front.
  for (const d of [-1, 1]) {
    panel(fabric, [-0.01 * d, 0.006 * d, 1.364], [0.126 * d, 0.289 * d, 1.804], '#dad9d7', 0.041);
    panel(fabric, [0.132 * d, 0.247 * d, 1.789], [0.103 * d, 0.141 * d, 1.947], '#fafafa', 0.047);
    panel(shirt, [0.079 * d, 0.085 * d, 1.777], [0.009 * d, 0.154 * d, 1.937], ivory, 0.038);
    c.line(
      fabric,
      points(10, (t) => front(d * mix(0.006, 0.289, t), mix(1.364, 1.804, t), 0.054)),
      0.004,
      10,
      false,
      '#aea8aa',
    );
    // Welt pockets and narrow flaps.
    panel(fabric, [d * 0.139, d * 0.253, 1.211], [d * 0.139, d * 0.261, 1.262], '#c6c2c1', 0.013);
    c.line(
      fabric,
      points(5, (t) => front(mix(0.137, 0.26, t) * d, 1.265, 0.019)),
      0.006,
      6,
      false,
      '#625f5f',
    );
    const sleeve = shell(
      [
        [1.039, 0.078],
        [1.103, 0.084],
        [1.4, 0.09],
        [1.603, 0.102],
        [1.792, 0.108],
        [1.852, 0.082],
        [1.881, 0.024],
      ],
      [
        [1.039, 0.086],
        [1.402, 0.099],
        [1.746, 0.128],
        [1.865, 0.097],
        [1.881, 0.021],
      ],
      1.039,
      1.881,
      (a, v, x, y, z) => {
        const crease =
          (0.009 + 0.01 * cos(a)) * Math.exp(-pow((v - 0.41) / 0.16, 2)) * sin(38 * v + cos(a * 3));
        return [
          d * mix(0.449, 0.319, v) + x * (1 + crease),
          y + 0.032 * sin(a) * d * v * v,
          z * (1 + crease) + 0.037 * pow(1 - v, 5),
        ];
      },
    );
    c.patch(fabric, 16, 19, sleeve);
    c.pipe([d * 0.449, 1.037, 0.039], 0.068, 0.064, ivory, shirt);
    for (let i = 0; i < 3; i++)
      c.bead([d * (0.486 - i * 0.004), 1.08 + i * 0.031, 0.096], [0.012, 0.011, 0.006], roseGold, c.brass);
    const trouser = shell(
      [
        [0.158, 0.098],
        [0.392, 0.103],
        [0.64, 0.121],
        [0.856, 0.135],
        [1.14, 0.144],
      ],
      [
        [0.158, 0.107],
        [0.394, 0.117],
        [0.691, 0.128],
        [0.817, 0.134],
        [1.14, 0.162],
      ],
      0.158,
      1.14,
      (a, v, x, y, z) => {
        const press = 0.011 * pow(abs(cos(a)), 23);
        const crush = 0.009 * sin(49 * v + sin(a) * 2) * pow(1 - v, 3);
        return [
          d * (0.14 + 0.024 * (1 - v)) + x + crush * sin(a),
          y + 0.014 * cos(a) * pow(1 - v, 9),
          z + (press + crush) * cos(a),
        ];
      },
    );
    c.patch(fabric, 18, 18, trouser, false, '#dddfe4');
    const shoe = c.matte;
    c.bead([d * 0.167, 0.101, 0.063], [0.104, 0.092, 0.211], dark, shoe, [0, d * 0.097, 0]);
    c.bead([d * 0.167, 0.036, 0.067], [0.106, 0.037, 0.219], '#211715', c.matte, [0, d * 0.097, 0]);
    for (let lace = 0; lace < 3; lace++) {
      c.line(
        c.matte,
        [
          [d * 0.122, 0.173 - 0.005 * lace, 0.086 + 0.022 * lace],
          [d * 0.177, 0.191 - 0.006 * lace, 0.09 + 0.022 * lace],
          [d * 0.209, 0.176 - 0.005 * lace, 0.089 + 0.022 * lace],
        ],
        0.0045,
        5,
        false,
        '#564231',
      );
    }
  }
  if (index === 1) {
    for (const d of [-1, 1])
      c.bead([d * 0.064, 1.867, 0.218], [0.079, 0.057, 0.032], tieColor, silk, [0, 0, d * 0.243]);
    c.bead([0, 1.865, 0.246], [0.034, 0.046, 0.023], dark, silk);
    for (let i = 0; i < 4; i++)
      c.bead(front(0, 1.568 + i * 0.058, 0.033), [0.011, 0.011, 0.008], dark, c.matte);
  } else {
    panel(silk, [-0.049, 0.049, 1.521], [-0.02, 0.02, 1.865], tieColor, 0.034);
    c.pipe([0, 1.873, 0.204], 0.026, 0.082, tieColor, silk, [0.12, 0, 0], 1.657, 8);
  }
  panel(shirt, [0.159, 0.27, 1.647], [0.202, 0.213, 1.727], ivory, 0.035);
  panel(shirt, [0.171, 0.244, 1.652], [0.246, 0.254, 1.706], '#f4dac1', 0.026);
  c.line(
    fabric,
    points(4, (t) => front(0.158 + 0.113 * t, 1.645 + 0.017 * t, 0.042)),
    0.011,
    5,
    false,
    '#c7c3c4',
  );
  for (const y of [1.223, 1.376]) c.bead(front(0.013, y, 0.056), [0.023, 0.022, 0.009], roseGold, c.brass);
  c.line(
    fabric,
    points(5, (t) => front(-0.007, mix(1.068, 1.37, t), 0.012)),
    0.006,
    6,
    false,
    '#837f7b',
  );
}
/** The second collection uses a different cut as well as a new fabric colour. */
function secondCut(doll: Group, cloth: Material, index: number) {
  const skirt = doll.children.find((part): part is Mesh => part instanceof Mesh && part.material === cloth);
  if (!skirt) return;
  const geometry = skirt.geometry;
  const original = geometry.getAttribute('position');
  const altered = original.clone();
  for (let i = 0; i < original.count; i++) {
    const x = original.getX(i),
      y = original.getY(i),
      z = original.getZ(i);
    const free = smooth((1.225 - y) / 1.057);
    const sag = [-0.166, 0.397, 0.203][index];
    const radius = [0.892, 0.605, 1.132][index];
    const change = 1 + (radius - 1) * free;
    const train = free * Math.max(0, -z);
    altered.setXYZ(i, x * change, y + free * sag - 0.145 * train, z * change - 0.046 * train);
  }
  geometry.morphAttributes.position = [altered];
  geometry.computeBoundingSphere();
  skirt.updateMorphTargets();
  return skirt.morphTargetInfluences;
}

function lapelFlower(c: Joinery, at: XYZ) {
  const [x, y, z] = at;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 6; i++) {
      const a = (TAU * (i + j * 0.5)) / 6;
      const r = j ? 0.016 : 0.024;
      c.bead(
        [x + r * sin(a), y + r * cos(a), z + j * 0.018],
        [r * 0.76, r, 0.014],
        j ? '#ef9b74' : '#ffd2aa',
        c.matte,
        [-0.3, 0, -a],
      );
    }
  c.bead([x, y, z + 0.035], [0.015, 0.015, 0.013], roseGold, c.brass);
}

function bow(c: Joinery) {
  const silk = '#f4bf95';
  for (const d of [-1, 1]) {
    c.patch(
      c.matte,
      20,
      7,
      (u, v) => {
        const a = u * TAU;
        return [
          d * (0.023 + 0.129 * v),
          1.313 + (0.022 + 0.05 * v) * sin(a) + 0.043 * v,
          0.202 + (0.013 + 0.022 * v) * cos(a),
        ];
      },
      false,
      silk,
    );
    c.patch(
      c.matte,
      3,
      14,
      (u, v) => [
        d * (0.043 + 0.071 * v + 0.067 * (u - 0.5)),
        1.314 - 0.279 * v + 0.021 * cos(u * PI),
        0.195 + 0.072 * v + 0.018 * sin(v * TAU),
      ],
      false,
      '#f8cbad',
    );
  }
  c.bead([0, 1.308, 0.213], [0.046, 0.048, 0.03], roseGold, c.brass);
}

function fashionShop(c: Joinery, p: Group, men: boolean) {
  const s = c.studio;
  const wood = men ? '#6c4836' : '#b77d55';
  const wall = men ? '#36242a' : '#85483e';
  const cord = men ? '#8f8577' : '#ead9c3';
  const tones = men
    ? ['#29334a', '#b48a63', '#4e5965', '#c1ae95', '#3b3e39', '#ece5cd']
    : ['#a05950', '#af8368', '#e6dec4', '#ba4c68', '#476458', '#e6bca3'];
  // Lit brass clothing rail on the left, with individual wooden hangers and folded garment edges.
  const rail = c.studio.group(p, -3.69, 0, -0.489);
  rail.rotation.y = 0.722;
  const rack = new Joinery(s, men ? 'tailor/rack' : 'gallery/rack');
  for (const d of [-1, 1]) {
    rack.pipe([d * 1.017, 1.1, 0], 0.025, 2.18, roseGold);
    rack.block([d * 1.017, 0.043, 0], [0.083, 0.062, 0.741], wood, rack.brass, 0.014);
  }
  rack.pipe([0, 2.177, 0], 0.026, 2.042, roseGold, rack.brass, [0, 0, PI / 2]);
  rack.block([0, 0.247, 0], [2.102, 0.074, 0.611], wood);
  const rng = randomSequence(men ? 7 : 4);
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 0.167,
      y = 1.96 + rng() * 0.045;
    const turn = 0.19 + rng() * 0.16,
      bottom = 0.6 + rng() * 0.38;
    rack.line(
      rack.brass,
      [
        [x, y - 0.029, 0],
        [x, 2.141, 0],
        [x, 2.226, -0.025],
        [x, 2.204, 0.047],
        [x, 2.159, 0.033],
      ],
      0.008,
      10,
      false,
      roseGold,
    );
    rack.line(
      rack.matte,
      [
        [x - 0.096, y - 0.125, -0.33],
        [x, y, 0],
        [x + 0.094, y - 0.125, 0.33],
      ],
      0.018,
      6,
      false,
      wood,
    );
    rack.patch(
      rack.matte,
      14,
      9,
      (u, v) => {
        const a = u * TAU;
        const pleat = 0.018 * sin(a * 4 + v * 0.63) * pow(1 - v, 2);
        const z = cos(a) * (0.34 - 0.075 * v) - 0.02;
        return [
          x + sin(a) * (0.051 + pleat) + z * turn,
          y - (1 - v) * (y - bottom) - 0.133 * abs(cos(a)) * v + 0.021 * pleat * 12,
          z,
        ];
      },
      true,
      tones[i % tones.length],
    );
  }
  rack.attach(rail);
  s.shadow(p, -3.584, 0.012, -0.551, 2.12, 2.96, 0.68);
  // An illuminated lightbox in the far corner uses one project photograph, with no text overlay.
  const image = men ? 'ceremonia' : 'coleccion';
  const art = s.group(p, 3.239, 0, -2.631);
  art.rotation.y = -0.396;
  const frame = new Joinery(s, image + '/case');
  frame.block([0, 1.518, 0], [1.933, 2.99, 0.187], wall);
  frame.block([0, 1.517, 0.101], [1.784, 2.828, 0.051], roseGold, frame.brass);
  frame.block([0, 1.517, 0.149], [1.703, 2.738, 0.044], ivory, frame.lit);
  frame.attach(art);
  caseImage(s, art, image, 0, 1.523, 0.182, 1.615, 2.66);
  const shelf = [-1.985, -0.716, 0.553, 1.822];
  for (const x of shelf) {
    c.block([x, 0.646, -2.855], [1.245, 1.139, 0.758], wall, c.matte, 0.032);
    c.block([x, 0.037, -2.855], [1.131, 0.115, 0.674], wood);
    for (const d of [-1, 1]) {
      c.block([x + 0.292 * d, 0.661, -2.468], [0.568, 1.054, 0.031], wood, c.matte, 0.013);
      c.pipe([x + 0.069 * d, 0.819, -2.431], 0.017, 0.196, roseGold);
    }
    s.shadow(p, x, 0.014, -2.81, 2.1, 1.36, 0.74);
    c.block([x, 1.242, -2.86], [1.278, 0.064, 0.781], wood, c.brass, 0.012);
    c.block([x, 1.198, -2.475], [1.046, 0.016, 0.018], '#f5bb7c', c.lit);
    for (let j = 0; j < 3; j++) {
      c.block(
        [x, 1.328 + j * 0.112, -2.849],
        [0.832, 0.113, 0.534],
        tones[(j + 3) % tones.length],
        c.matte,
        0.033,
        [0, (j - 1) * 0.056, 0],
      );
      c.block([x + 0.251, 1.351 + j * 0.112, -2.568], [0.078, 0.035, 0.017], cord);
    }
  }
  c.block([2.654, 0.366, -0.082], [1.021, 0.651, 0.665], wood, c.matte, 0.042);
  c.block([2.654, 0.063, -0.082], [0.903, 0.113, 0.511], wall);
  s.shadow(p, 2.663, 0.014, -0.079, 1.81, 1.336, 0.72);
  c.block([2.654, 0.712, -0.082], [1.072, 0.167, 0.683], cord, c.matte, 0.061);
  for (const d of [-1, 1]) {
    const x = 2.633 + d * 0.241;
    c.block([x, 1.046, -0.06], [0.404, 0.463, 0.242], d > 0 ? wall : ivory, c.matte, 0.018, [0, d * 0.28, 0]);
    c.block([x - 0.021, 1.115, 0.071], [0.117, 0.039, 0.018], roseGold, c.brass, 0.004, [0, d * 0.28, 0]);
    c.line(
      c.brass,
      [
        [x - 0.115, 1.272, -0.06],
        [x - 0.096, 1.4, -0.06],
        [x, 1.439, -0.06],
        [x + 0.101, 1.401, -0.06],
        [x + 0.116, 1.272, -0.06],
      ],
      0.011,
      10,
      false,
      roseGold,
    );
  }
}

export function collections(s: Workshop, p: Group, id: string) {
  const men = id === 'los-leones-nuptiae';
  const display = new Joinery(s, id + '/fixtures');
  const first = men ? ['#95765d', '#284676', '#754038'] : ['#cc294a', '#ecbf94', '#4d9885'];
  const second = men ? ['#294044', '#eddbc6', '#232334'] : ['#89bff0', '#985ab3', '#fb7559'];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.93 - 0.562,
      z = i === 1 ? 1.55 : 1.021,
      h = i === 1 ? 0.394 : 0.258;
    plinth(display, p, x, z, i === 1 ? 0.784 : 0.71, h, roseGold);
    const stand = s.group(p, x, h + 0.037, z);
    const key = id + '/display/' + i;
    const garment = new Joinery(s, key);
    const mat = stock(s, key, men ? 'linen' : 'satin');
    if (men) suit(garment, mat, i);
    else dress(garment, mat, i);
    const model = garment.attach(stand, true);
    const targets = men ? null : secondCut(model, mat, i);
    const accessory = new Joinery(s, key + '/accessory');
    if (men) lapelFlower(accessory, [-0.171, 1.725, 0.227]);
    else bow(accessory);
    const detail = accessory.attach(stand);
    const base = new Color(first[i]),
      other = new Color(second[i]);
    s.turns.push((t) => {
      const a = s.action(id);
      // The collection changes as the back of the garment turns towards the street.
      const k = smooth(a * 1.22 - i * 0.104);
      stand.rotation.y = (1 - i) * 0.208 + 0.054 * sin(t * 0.71 + i * 1.7) + TAU * k;
      const swap = smooth((k - 0.32) / 0.34);
      detail.visible = swap > 0.48;
      if (targets) targets[0] = swap;
      mat.color.copy(base).lerp(other, swap);
      mat.emissive.copy(mat.color).multiplyScalar(0.22);
    });
  }
  fashionShop(display, p, men);
  display.attach(p);
}
