import { MeshStandardMaterial, DoubleSide, RepeatWrapping, SphereGeometry, type Group } from 'three';
import type { Workshop } from './studio';
import { points, TAU, type XYZ } from './vehicles-kit';
import { randomSequence } from './street';
import { caseImage, charcoal, chrome, coal, flat, ivory, Joinery, umber } from './interiors-shared';

const { PI, sin, cos, pow, abs } = Math;
const vermilion = '#b5301b',
  lettuce = '#72b93c',
  poppy = '#f6dc93',
  cheddar = '#ffb719';

function finish(s: Workshop, name: string, baked: boolean) {
  return s.material('interior/food/' + name, () => {
    const tex = s.texture('interior/crust/' + name, 192, 192, (c) => {
      const rnd = randomSequence(baked ? 38 : 99);
      const data = c.createImageData(192, 192);
      for (let y = 0; y < 192; y++)
        for (let x = 0; x < 192; x++) {
          const i = (192 * y + x) * 4;
          const freq = TAU / 192;
          const low =
            20 * cos(5 * freq * x + 3 * sin(freq * 7 * y)) + 12 * sin(7 * freq * y + sin(freq * 3 * x));
          const grit = (rnd() - 0.5) * 95;
          const n = (baked ? 221 : 197) + 0.52 * grit + (baked ? 0.68 : 1.04) * low;
          data.data[i] = n;
          data.data[i + 1] = n;
          data.data[i + 2] = n;
          data.data[i + 3] = 255;
        }
      c.putImageData(data, 0, 0);
    });
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.repeat.set(baked ? 3 : 7, 1);
    return new MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: baked ? 0.018 : 0.059,
      roughness: baked ? 0.49 : 0.568,
      emissive: baked ? '#4c2306' : '#270d04',
      vertexColors: true,
      side: DoubleSide,
    });
  });
}

/** Bread is shaped from a continuous crumb up to a slightly irregular baked crown. */
function bread(c: Joinery, top: boolean) {
  const crust = finish(c.studio, 'brioche', true);
  const surface = (u: number, v: number): XYZ => {
    const a = TAU * u,
      t = (v * PI) / 2;
    const r = (top ? 0.968 : 0.935) * cos(t);
    const m = 1 + 0.009 * sin(7 * a + r * 3) + 0.008 * cos(13 * a);
    const y = top ? 0.128 + 0.447 * pow(sin(t), 0.763) : 0.156 + 0.075 * sin(t);
    return [r * sin(a) * m, y + 0.014 * r * r * sin(4 * a + r * 0.718), r * cos(a) * m];
  };
  c.patch(crust, 54, 14, surface, false, top ? '#ffab40' : '#f9bf6a');
  c.patch(
    crust,
    54,
    7,
    (u, v) => {
      const a = u * TAU,
        [x, y, z] = surface(u, 0);
      const m = 1 - (top ? 0.024 : 0.036) * pow(1 - v, 4) + 0.007 * sin(v * PI);
      return [x * m, v * y + (1 - v) * (0.007 + 0.004 * sin(a * 7)), z * m];
    },
    false,
    top ? '#f49628' : '#f09a50',
  );
  c.pipe([0, 0.01, 0], top ? 0.941 : 0.905, 0.026, '#e6b570', crust, flat, 1, 44);
  if (!top) return;
  // Sesame, attached to the top bun, follows the slope toward the crust.
  const rng = randomSequence(17);
  for (let i = 0; i < 96; i++) {
    const u = rng(),
      v = 0.173 + 0.672 * rng(),
      a = u * TAU;
    const [x, y, z] = surface(u, v);
    const tip = 0.0035 + 0.0045 * rng();
    c.mesh(
      c.matte,
      new SphereGeometry(1, 6, 4),
      [x, y + tip, z],
      [-0.295 * cos(a), a + rng() * 1.7, 0.397 * sin(a)],
      [0.016, 0.01, 0.036],
      i % 5 ? poppy : '#cc7a32',
    );
  }
}

function steak(c: Joinery, offset: number) {
  const texture = finish(c.studio, 'beef', false);
  c.patch(
    texture,
    84,
    12,
    (u, v) => {
      const a = TAU * u,
        b = PI * (v - 0.5);
      const wobble = 0.0295 * sin(a * 11 + offset + sin(v * 3)) + 0.013 * sin(37 * a + cos(12 * v) + offset);
      const r = 0.941 + wobble + 0.081 * cos(b) * (0.636 + 0.369 * sin(19 * a + cos(v * 9)));
      const y = 0.094 + 0.101 * sin(b) + 0.0115 * sin(16 * a + offset) + 0.008 * cos(a * 7 + v * 11);
      return [r * sin(a), y, r * cos(a)];
    },
    false,
    '#984b28',
  );
  c.pipe([0, 0.096, 0], 0.948, 0.192, '#78361f', texture, flat, 1, 36);
  // Fine charred pockets irregularly distributed around the crust.
  const rng = randomSequence(713 + offset);
  for (let i = 0; i < 39; i++) {
    const a = rng() * TAU,
      r = 0.976;
    c.mesh(
      texture,
      new SphereGeometry(1, 7, 5),
      [r * sin(a), 0.039 + 0.114 * rng(), r * cos(a)],
      [0.087, a, rng() * 0.18],
      [0.083, 0.022 + rng() * 0.024, 0.02],
      i % 3 ? '#7b371f' : '#432010',
    );
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.164;
    const extent = Math.sqrt(0.88 - x * x) * 0.958;
    c.block([x, 0.196, 0], [0.053, 0.009, 2 * extent], '#4c2416', texture);
  }
}

function cheese(c: Joinery) {
  const warm = c.finishPaint('melted', 0.314, 0.034);
  const edge = (u: number, v: number): XYZ => {
    const a = TAU * u + 0.518;
    const radius = 0.916 / pow(pow(abs(cos(a)), 8) + pow(abs(sin(a)), 8), 1 / 8);
    const r = 0.009 + v * radius;
    const over = Math.max(0, r - 0.92);
    const sag = over * over * 2.51;
    const drape = 0.018 * sin(9 * a) * v * v;
    const x = sin(a - 0.341) * (r - sag * 0.35),
      z = cos(a - 0.341) * (r - sag * 0.35);
    return [x, 0.038 - sag + drape, z];
  };
  c.patch(warm, 72, 10, edge, true, cheddar);
  c.patch(
    warm,
    72,
    2,
    (u, v) => {
      const [x, y, z] = edge(u, 1);
      return [x, y - 0.032 * (1 - v), z];
    },
    false,
    '#e9830a',
  );
  c.line(
    warm,
    points(72, (u) => edge(u, 1)),
    0.012,
    75,
    true,
    '#ffc946',
  );
}

function tomato(c: Joinery) {
  const flesh = c.finishPaint('tomato', 0.338, 0.027);
  const centers = [
    [-0.348, 0.383],
    [0.397, 0.247],
    [-0.016, -0.364],
  ];
  for (const [i, [x, z]] of centers.entries()) {
    const y = 0.051 + i * 0.014;
    c.pipe([x, y, z], 0.508, 0.081, '#cf260e', flesh, flat, 1, 30);
    c.trim([x, y + 0.03, z], 0.49, 0.018, '#fc4625', flesh, [PI / 2, 0, 0]);
    for (let n = 0; n < 6; n++) {
      const a = (TAU * n) / 6,
        dx = sin(a),
        dz = cos(a);
      c.bead([x + dx * 0.257, y + 0.04, z + dz * 0.257], [0.094, 0.015, 0.151], '#a63217', flesh, [0, a, 0]);
      c.bead([x + dx * 0.29, y + 0.052, z + dz * 0.29], [0.024, 0.012, 0.044], poppy, flesh, [0, a, 0]);
    }
  }
  for (let i = 0; i < 3; i++) {
    const u = (i * TAU) / 3 + 0.421;
    c.trim([sin(u) * 0.471, 0.139 + i * 0.019, cos(u) * 0.471], 0.464, 0.036, '#b03a5b', flesh, [
      PI / 2 + 0.033,
      i * 0.073,
      0,
    ]);
    c.trim([sin(u) * 0.471, 0.159 + i * 0.019, cos(u) * 0.471], 0.442, 0.018, '#e6b1c9', flesh, [
      PI / 2 + 0.033,
      i * 0.073,
      0,
    ]);
  }
}

function salad(c: Joinery) {
  const foliage = c.finishPaint('lettuce', 0.494, 0.021);
  const colors = ['#8eca2a', '#70b81c', '#549514'];
  for (let leaf = 0; leaf < 9; leaf++) {
    const mid = (TAU * leaf) / 9;
    const point = (u: number, v: number): XYZ => {
      const a = mid + (u - 0.5) * 0.881;
      const fringe = pow(v, 3);
      const ripple = fringe * (0.033 * sin(u * 28 + leaf) + 0.037 * cos(17 * u + mid * 3));
      const r = 0.131 + 0.978 * v + fringe * 0.036 * cos(11 * a) + ripple;
      const y = 0.107 - 0.048 * fringe + 0.045 * sin(13 * a) * v + 0.022 * sin(2 * mid) + ripple;
      return [r * sin(a), y, r * cos(a)];
    };
    c.patch(foliage, 22, 9, point, true, colors[leaf % 3]);
    c.line(
      foliage,
      points(18, (t) => point(t, 1)),
      0.008,
      20,
      false,
      '#aedc46',
    );
    c.line(
      foliage,
      points(7, (t) => point(0.43, t)),
      0.008,
      8,
      false,
      lettuce,
    );
  }
}

function special(s: Workshop, p: Group, id: string) {
  const plate = new Joinery(s, id + '/serving');
  const x = -0.537,
    z = 1.184;
  plate.pipe([x, 0.986, z], 1.242, 0.077, umber, plate.matte, flat, 1, 48);
  plate.pipe([x, 1.044, z], 1.209, 0.067, '#ae6944', plate.matte, flat, 1, 48);
  plate.trim([x, 1.073, z], 1.15, 0.011, '#794022', plate.matte, [PI / 2, 0, 0]);
  plate.attach(p);
  const assembly = s.group(p, x, 1.085, z);
  const layers: [number, (piece: Joinery) => void][] = [
    [0, (c) => bread(c, false)],
    [0.206, (c) => steak(c, 1)],
    [0.403, cheese],
    [0.442, (c) => steak(c, 6)],
    [0.628, tomato],
    [0.751, salad],
    [0.877, (c) => bread(c, true)],
  ];
  layers.forEach(([height, build], i) => {
    const item = new Joinery(s, id + '/ingredient/' + i);
    build(item);
    const piece = item.attach(assembly);
    const target = [0, 0.081, 0.235, 0.327, 0.432, 0.579, 0.728][i];
    s.turns.push(() => {
      const k = s.action(id);
      // Lift each course of the display in sequence, with the wider gap reserved for melting cheese.
      const rise = k * target;
      piece.position.y = height + rise;
      piece.rotation.y = (i % 2 ? 0.226 : -0.18) * k;
    });
  });
  s.turns.push((t) => {
    assembly.rotation.y = 0.332 * t;
    const k = s.action(id);
    assembly.scale.setScalar(1 - 0.176 * k);
  });
}

function counter(s: Workshop, p: Group) {
  const bar = new Joinery(s, 'restaurant/bar');
  const bronze = '#c48343';
  bar.block([-0.633, 0.482, 0.964], [6.862, 0.895, 2.214], coal, bar.matte, 0.074);
  bar.block([-0.633, 0.906, 0.964], [7.012, 0.12, 2.616], '#ad7541', bar.matte, 0.042);
  bar.block([-0.633, 0.842, 2.18], [6.997, 0.035, 0.067], '#ffb56a', bar.lit);
  bar.block([-0.633, 0.113, 2.084], [6.991, 0.162, 0.144], charcoal, bar.matte, 0.029);
  for (let i = 0; i < 36; i++) {
    const x = -3.96 + i * 0.19;
    bar.block(
      [x, 0.498, 2.109],
      [0.164, 0.647, 0.083],
      ['#86522e', '#79432a', '#9d623c'][i % 3],
      bar.matte,
      0.017,
    );
  }
  bar.pipe([-0.628, 0.283, 2.263], 0.035, 6.53, bronze, bar.brass, [0, 0, PI / 2]);
  for (let j = 0; j < 5; j++)
    bar.pipe([-3.661 + j * 1.52, 0.283, 2.193], 0.027, 0.149, bronze, bar.brass, [PI / 2, 0, 0]);
  s.shadow(p, -0.659, 0.016, 1.002, 8.094, 3.713, 0.811);
  // Striped takeaway cups, lids and straws.
  for (let j = 0; j < 2; j++) {
    const x = 1.579 + j * 0.471,
      z = 1.43 - j * 0.478;
    bar.pipe([x, 1.294, z], 0.21, 0.652, j === 0 ? vermilion : charcoal, bar.matte, flat, 1.226, 24);
    bar.pipe([x, 1.327, z], 0.232, 0.189, ivory, bar.matte, flat, 1.069, 24);
    bar.pipe([x, 1.619, z], 0.27, 0.063, ivory, bar.matte, flat, 1.017, 24);
    bar.pipe([x, 1.66, z], 0.229, 0.042, ivory, bar.matte, flat, 0.93, 24);
    bar.pipe([x + 0.043, 1.843, z], 0.019, 0.375, '#d84620', bar.matte, [0.026, 0.117, -0.24]);
    bar.pipe([x + 0.057, 1.911, z], 0.021, 0.067, ivory, bar.matte, [0.026, 0.117, -0.24]);
  }
  // Fries with a tapered sleeve, varied lengths and crisp ends.
  for (let i = 0; i < 2; i++) {
    const x = -2.51 - i * 0.72,
      z = 1.372 - 0.252 * i;
    const rng = randomSequence(88 + i);
    bar.block([x, 1.199, z], [0.621, 0.461, 0.436], vermilion, bar.matte, 0.032, [0, 0.21 * i, 0]);
    bar.block([x, 1.196, z + 0.02], [0.623, 0.083, 0.46], ivory, bar.matte, 0.016, [0, 0.21 * i, 0]);
    for (let fry = 0; fry < 25; fry++) {
      const dx = ((fry % 5) - 2) * 0.103,
        dz = (Math.floor(fry / 5) - 2) * 0.073;
      const h = 0.29 + rng() * 0.302;
      bar.block(
        [x + dx, 1.365 + h * 0.38, z + dz],
        [0.072, h, 0.068],
        fry % 3 === 0 ? '#f0b133' : '#ffd473',
        bar.matte,
        0,
        [0.4 * dz + rng() * 0.171, 1.48 * rng(), -0.793 * dx],
      );
    }
  }
  // Pendant lights and framed photographs of three original menu items.
  for (let j = 0; j < 3; j++) {
    if (j === 1) continue;
    const x = (j - 1) * 2.401 - 0.621;
    bar.block([x, 2.035, -2.726], [1.667, 1.77, 0.111], coal, bar.matte, 0.029);
    bar.block([x, 2.035, -2.647], [1.596, 1.654, 0.059], bronze, bar.brass, 0.021);
    caseImage(s, p, j === 0 ? 'nachos' : 'gyoza', x, 2.035, -2.606, 1.511, 1.511);
    bar.pipe([x, 3.067, -2.694], 0.021, 0.339, chrome);
    const sx = (j - 1) * 2.968 - 0.616;
    const cord = 0.367;
    bar.pipe([sx, 3.238 - cord * 0.5, 0.076], 0.014, cord, charcoal);
    bar.pipe([sx, 3.262 - cord, 0.076], 0.096, 0.111, bronze);
    bar.pipe([sx, 3.114 - cord, 0.076], 0.345, 0.225, charcoal, bar.matte, flat, 0.283, 24);
    bar.pipe([sx, 2.994 - cord, 0.076], 0.338, 0.014, '#ffdea4', bar.lit, flat, 1, 24);
    s.light(p, sx, 2.964 - cord, 0.158, 1.123, 0.639, '#ffab54', 0.264);
  }
  // A third, smaller menu photograph and a pair of steel condiment bowls by the pass.
  const side = s.group(p, 3.456, 0, -1.785);
  side.rotation.y = -0.298;
  const board = new Joinery(s, 'restaurant/stand');
  board.block([0, 1.171, 0], [1.368, 2.273, 0.115], coal, board.matte, 0.047);
  board.block([0, 0.058, 0], [1.209, 0.116, 0.592], bronze, board.brass, 0.014);
  board.block([0, 1.172, 0.081], [1.301, 2.126, 0.049], bronze, board.brass, 0.014);
  board.block([0, 1.172, 0.113], [1.264, 2.067, 0.057], charcoal);
  caseImage(s, side, 'especial', 0, 1.458, 0.149, 1.126, 1.126);
  board.block([0, 0.655, 0.156], [0.864, 0.013, 0.009], '#ffdfa7', board.lit);
  for (let i = -1; i <= 1; i++) board.bead([i * 0.186, 0.473, 0.159], [0.051, 0.051, 0.022], vermilion);
  board.attach(side);
  for (let i = 0; i < 2; i++) {
    const x = 1.145 + i * 0.335,
      z = 1.94;
    bar.pipe([x, 1.079, z], 0.121, 0.203, chrome, bar.brass, flat, 1.177, 18);
    bar.pipe([x, 1.181, z], 0.133, 0.008, i === 0 ? '#d12613' : '#ffc330', bar.matte, flat, 1, 18);
    bar.trim([x, 1.187, z], 0.138, 0.009, chrome, bar.brass, [PI / 2, 0, 0]);
  }
  bar.attach(p);
}
export function restaurant(s: Workshop, p: Group, id: string) {
  counter(s, p);
  special(s, p, id);
}
