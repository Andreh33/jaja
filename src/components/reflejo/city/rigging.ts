import { deckHardware } from './deck';
import { plankHull, stay } from './clinker';
import { Frame, Q, p, sides, trim, type Paint } from './kit';
const sparRope: Paint = ['cloth', '#7e694e'];
const wire: Paint = ['steel', '#33383a'];

function sailboat(f: Frame, paint: Paint) {
  const mast = f.pole(0, 10.084, 0.111, 0.251, 14.028, p.oak);
  const a = f.trimOn(mast);
  const hardware = f.trimOn(mast, 'near');
  for (const y of [3.691, 5.619, 7.372, 11.114, 14.062, 16.154, 16.771]) {
    a.pole(0, y, 0.111, 0.291, 0.102, p.bronzeDark);
    hardware.pole(0, y - 0.046, 0.111, 0.311, 0.034, p.brass);
    hardware.pole(0, y + 0.044, 0.111, 0.311, 0.034, p.brass);
  }
  a.box(0, 10.138, 0.111, 5.124, 0.113, 0.126, p.maple);
  for (const s of sides) {
    const shroud: [number, number, number] = [2.531 * s, 10.138, 0.111];
    stay(a, [s * 0.059, 16.721, 0.111], shroud, 0.036, wire);
    // Keep the passage between the jetty and the cockpit free.
    for (const z of [-1.219, 2.809]) {
      stay(a, shroud, [2.369 * s, 3.528, z], 0.029, wire);
      const post = f.pole(2.369 * s, 3.389, z, 0.072, 0.461, p.zinc);
      const foot = f.trimOn(post, 'near');
      foot.pole(2.369 * s, 3.253, z, 0.151, 0.093, p.ironBlue);
      foot.pole(2.369 * s, 3.58, z, 0.111, 0.143, sparRope, { shape: 'chafe' });
    }
    hardware.pole(2.513 * s, 10.141, 0.111, 0.151, 0.138, p.ironBlue, { rz: Q });
    stay(a, [2.033 * s, 10.084, 0.111], [0, 9.288, 0.111], 0.042, p.zinc);
    stay(a, [0.121 * s, 16.683, 0.169], [0.195 * s, 3.59, 0.383], 0.023, sparRope);
    const pin = f.box(0.162 * s, 3.57, 0.289, 0.218, 0.129, 0.277, p.timber);
    const sheave = f.trimOn(pin, 'near');
    sheave.pole(0.189 * s, 3.491, 0.383, 0.169, 0.207, p.ironBlue, { rz: Q });
    sheave.pole(0.222 * s, 3.521, 0.383, 0.079, 0.218, p.brass, { rz: Q });
  }
  const boom = f.pole(0, 5.604, -2.729, 0.166, 5.901, p.walnut, { rx: Q });
  const tackle = f.trimOn(boom, 'medium');
  for (const z of [-0.246, -1.471, -3.891, -5.154, -5.641])
    tackle.pole(0, 5.604, z, 0.199, 0.114, p.bronzeDark, { rx: Q });
  stay(tackle, [0, 5.607, -5.472], [0, 3.218, -5.729], 0.043, sparRope, true);
  stay(tackle, [0.042, 5.607, -5.476], [0.042, 3.218, -5.729], 0.031, sparRope);
  tackle.pole(0, 5.467, -5.488, 0.146, 0.119, p.timber, { rz: Q });
  tackle.pole(0, 3.347, -5.715, 0.196, 0.137, p.bronzeDark, { rz: Q });
  const canvas = f.at(0, 10.763, -2.844, -1);
  const main = canvas.box(0, 0, 0.427, 5.376, 9.957, 0.864, p.linen, {
    shape: 'mainsail',
    map: 'tela',
    ...trim,
  });
  const seams = canvas.trimOn(main, 'medium');
  stay(seams, [-2.664, -4.961, 0], [2.666, 4.954, 0], 0.042, p.paper);
  stay(seams, [2.652, -4.89, 0], [2.652, 4.979, 0], 0.061, p.paper);
  for (let i = 0; i < 8; i++) {
    const y = -4.723 + i * 1.287;
    seams.pole(2.761, y, 0, 0.064, 0.272, p.nickel, { rz: Q });
    seams.pole(2.68, y, 0, 0.079, 0.131, sparRope, { shape: 'chafe' });
  }
  for (const x of [-2.526, -1.817, -0.941, 0.193, 1.411, 2.581]) {
    seams.box(x, -5.084, 0, 0.078, 0.264, 0.039, p.paper, { map: 'tela' });
  }
  const forestay = stay(f, [0, 16.734, 0.158], [0, 3.608, 7.731], 0.049, p.bronzeDark);
  forestay.solid = false;
  const jib = f.at(0, 10.563, 3.715, 1);
  const foresail = jib.box(0, 0, -0.483, 5.79, 10.225, 0.981, p.paper, {
    shape: 'staysail',
    map: 'tela',
    ...trim,
  });
  const stitch = jib.trimOn(foresail, 'medium');
  stay(stitch, [-2.895, -5.111, 0], [2.895, 5.111, 0], 0.037, p.curb);
  stitch.box(0, -5.11, -0.019, 5.786, 0.079, 0.055, paint);
  for (let i = 0; i < 10; i++) {
    const x = -2.891 + i * 0.635;
    const y = -5.111 + i * 1.118;
    stay(stitch, [x, y, 0], [x - 0.148, y + 0.11, 0], 0.033, sparRope);
    stitch.pole(x, y, 0, 0.106, 0.039, p.brass, { rx: Q });
  }
  stay(stitch, [2.886, -5.092, 0], [3.51, -6.956, 0.135], 0.042, p.walnut);
  stay(stitch, [2.833, -5.11, 0], [2.159, -7.219, 0.349], 0.024, sparRope);
  const fore = f.pole(0, 3.257, 1.56, 0.156, 0.208, p.walnut);
  const lash = f.trimOn(fore, 'near');
  lash.pole(0, 3.181, 1.56, 0.269, 0.051, p.ironBlue);
  lash.pole(0.062, 3.324, 1.56, 0.067, 0.521, p.bronzeDark, { rz: Q });
  lash.pole(0.081, 3.262, 1.56, 0.132, 0.376, sparRope, { shape: 'chafe', rz: Q });
  lash.box(0.263, 3.182, 1.687, 0.33, 0.041, 0.33, sparRope, { shape: 'ropeCoil' });
  const flag = f.at(0, 16.454, -1.031, -1);
  const pendant = flag.box(0, 0, 0, 1.841, 0.693, 0.394, p.paper, { shape: 'burgee', ...trim });
  const rope = flag.trimOn(pendant, 'medium');
  for (const y of [-0.191, 0.323]) rope.box(1.032, y, 0.029, 0.326, 0.047, 0.048, p.linen);
  f.pole(0, 17.119, 0.111, 0.133, 0.281, p.light);
}

function cabin(f: Frame) {
  const trunk = f.box(0, 3.558, -2.491, 2.719, 0.814, 3.547, p.dressed);
  const trim = f.trimOn(trunk);
  trim.box(0, 3.209, -2.46, 2.863, 0.136, 3.71, p.walnut);
  trim.box(0, 3.934, -2.46, 2.809, 0.148, 3.683, p.timber);
  for (const s of sides) {
    const t = f.at(1.296 * s, 0, -2.451, s);
    const panel = t.box(0, 4.333, 0, 3.502, 0.799, 0.064, p.sea);
    const windows = t.trimOn(panel);
    for (const i of [-1.701, -0.838, 0, 0.838, 1.701])
      windows.box(i, 4.326, 0.039, 0.088, 0.757, 0.094, p.oak);
    for (const x of [-1.06, 0, 1.06]) {
      t.pole(x, 3.612, 0.077, 0.374, 0.131, p.bronzeDark, { rx: Q });
      t.pole(x, 3.612, 0.156, 0.284, 0.063, p.sea, { rx: Q, opaque: true });
    }
    const front = f.at(0, 0, -2.451 + 1.709 * s, s > 0 ? 0 : 2);
    const glass = front.box(0, 4.343, 0, 2.668, 0.831, 0.071, p.sea);
    const grid = front.trimOn(glass);
    for (let i = -2; i <= 2; i++) grid.box(i * 0.646, 4.368, 0.047, 0.091, 0.879, 0.107, p.oak);
  }
  const hatch = f.box(0, 4.785, -2.471, 3.163, 0.169, 3.917, p.putty);
  const roof = f.trimOn(hatch);
  for (const i of sides) roof.box(1.506 * i, 4.771, -2.471, 0.093, 0.194, 3.946, p.timber);
  roof.box(0, 4.923, -2.428, 1.049, 0.14, 1.174, p.walnut);
  roof.box(0, 5, -2.428, 0.791, 0.077, 0.932, p.mirror, { opaque: true });
}

function cradle(f: Frame) {
  for (const s of sides) {
    const girder = f.box(0, 0.633, s * 3.614, 5.921, 0.411, 0.742, p.timber);
    const brace = f.trimOn(girder);
    for (const i of sides) {
      f.box(i * 1.973, 0.227, s * 3.614, 0.614, 0.454, 0.722, p.walnut);
      f.box(i * 1.847, 1.019, s * 3.608, 0.322, 1.775, 0.483, p.oak, { rz: -0.342 * i });
      brace.box(i * 2.121, 1.738, s * 3.633, 0.602, 0.223, 0.661, p.walnut, { rz: 0.476 * i });
      for (const z of sides)
        brace.pole(i * 2.178, 0.619, s * 3.613 + 0.376 * z, 0.117, 0.086, p.ironBlue, { rx: Q });
    }
  }
}

export function boat(f: Frame, paint: Paint, boarding = false) {
  const hue: Paint = ['steel', paint[1]];
  cradle(f);
  plankHull(f, hue, boarding);
  deckHardware(f, boarding);
  cabin(f);
  sailboat(f, hue);
}
