import { Frame, Q, p, sides, stairs, type Paint } from './kit';
import { stay } from './clinker';
import { railing } from './masonry';

const limestone: Paint = ['stone', '#b0aa99'];
const tread: Paint = ['stone', '#8b8b81'];
const verdigris: Paint = ['steel', '#476a63'];
const hemp: Paint = ['cloth', '#a8804a'];
const safety: Paint = ['steel', '#cf9d45'];
const white: Paint = ['lime', '#dad2ba'];

const rise = 3.17 / 11,
  run = 0.51;

function steps(f: Frame) {
  const first = f.city.parts.length;
  stairs(f, 2.72, 3.17, 11, 5.61, limestone);
  for (let i = 0; i < 11; i++) {
    const block = f.city.parts[first + i];
    block.map = 'losa';
    const h = (i + 1) * rise,
      edge = -i * run,
      z = edge - run * 0.5;
    const stair = f.trimOn(block, 'medium');
    const lip = f.trimOn(block, 'near');
    stair.box(0, h - 0.049, edge, 2.812, 0.096, 0.141, tread, { shape: 'weatheredPaver', map: 'granito' });
    for (const x of [-0.667, 0.667])
      lip.box(x, h + 0.007, z, 1.311, 0.018, 0.469, limestone, { map: 'losa', shape: 'weatheredPaver' });
    lip.box(0, h - 0.14, edge + 0.011, 2.712, 0.181, 0.039, p.dust, { shape: 'coping', map: 'losa' });
    lip.box(0, h - 0.241, edge + 0.025, 2.673, 0.034, 0.022, tread, { shape: 'fissure', rx: Q });
    for (const s of sides) {
      const x = 1.293 * s;
      const side = stair.at(s * 1.364, 0, z, s);
      side.box(0, (h - 0.114) * 0.5, 0, 0.502, h - 0.114, 0.061, p.stone, { map: 'cal' });
      if (i > 0) {
        const layers = Math.max(1, Math.round(h / 1.53));
        for (let l = 0; l < layers; l++)
          side.box(
            0,
            (h - 0.112) * ((l + 0.5) / layers),
            0.038,
            0.501,
            (h - 0.135) / layers,
            0.067,
            p.paving,
            { shape: 'quayAshlar', map: 'losa' },
          );
      }
      side.box(0, h - 0.064, 0.008, 0.503, 0.093, 0.132, tread, { shape: 'weatheredPaver', map: 'losa' });
      if (i === 2 || i === 5 || i === 10) {
        const w = i === 5 ? 0.363 : 0.284;
        lip
          .at(s * 1.364, 0, z, s)
          .box(0, h - 0.306, 0.081, w, 0.489, 0.013, p.stone, { shape: 'dripTrail', map: 'losa' });
      }
      if (i % 2 === 0) {
        const post = f.pole(x, h + 0.409, z, 0.069, 0.943, verdigris);
        const casting = f.trimOn(post, 'medium');
        casting.pole(x, h + 0.021, z, 0.164, 0.081, p.ironBlue);
        casting.pole(x, h + 0.092, z, 0.119, 0.14, verdigris, { shape: 'turning' });
        casting.pole(x, h + 0.796, z, 0.099, 0.056, p.brass);
        casting.orb(x, h + 0.872, z, 0.103, 0.119, 0.102, p.zinc);
        const close = f.trimOn(post, 'near');
        for (const offset of sides) close.pole(x + 0.061 * offset, h + 0.063, z, 0.024, 0.027, p.brass);
        close.pole(x, h + 0.636, z, 0.088, 0.086, hemp, { shape: 'chafe' });
      }
      lip.box(s * 1.154, h - 0.061, edge + 0.069, 0.183, 0.043, 0.013, safety, {
        map: 'esmalte',
        shape: 'seat',
      });
      for (const inset of [-0.049, 0.049])
        lip.pole(s * 1.154 + inset, h - 0.059, edge + 0.077, 0.021, 0.022, p.ironBlue, { rx: Q });
      for (let j = 0; j < 3; j++)
        lip.box(s * 0.596, h + 0.018, edge - 0.041 - j * 0.022, 0.979, 0.012, 0.009, p.lead);
    }
    if (i === 0 || i === 10)
      for (let k = -4; k <= 4; k++) {
        lip.box(0.233 * k, h + 0.018, edge - 0.41, 0.142, 0.006, 0.066, i ? safety : white, {
          shape: 'wornPaint',
        });
      }
  }
  for (const s of sides) {
    const x = 1.293 * s;
    const top = stay(f, [x, rise + 0.824, -0.168], [x, 4.057, -5.383], 0.079, verdigris);
    top.solid = false;
    const details = f.trimOn(top, 'medium');
    // Keep loose grips on the sides. The swept area up the centre stays clear.
    for (let i = 0; i < 5; i++) {
      const y = rise * (1 + i * 2),
        z = -(i * 2 + 0.5) * run;
      stay(details, [x, y + 0.626, z], [x, y + rise * 2 + 0.626, z - 2 * run], 0.032, hemp, true);
      stay(details, [x, y + 0.28, z], [x, y + rise * 2 + 0.28, z - 2 * run], 0.025, verdigris);
    }
    details.pole(x, 4.038, -5.607, 0.078, 0.494, verdigris, { rx: Q });
  }
}

function catwalk(f: Frame) {
  // Separate timber knees carry the landing so that taking out one side
  // reveals all the ironwork and the other stilts can continue to bear it.
  const span = f.box(0, 3.016, 0, 3.19, 0.3, 2.87, p.timber, { map: 'cubierta' });
  for (const s of sides) {
    const yoke = f.box(s * 1.247, 2.637, 0, 0.252, 0.477, 2.711, p.timber);
    const seam = f.trimOn(yoke, 'near');
    seam.box(s * 1.247, 2.429, 0, 0.297, 0.073, 2.743, p.ironBlue);
    seam.box(s * 1.247, 2.788, 0, 0.325, 0.167, 2.722, verdigris);
    for (const k of sides) {
      const x = s * 1.239,
        z = k * 1.029;
      const post = f.at(x, 0, z);
      post.pole(0, 0.168, 0, 0.509, 0.331, p.stone, { shape: 'footing', map: 'losa' });
      const oak = post.pole(0, 1.428, 0, 0.339, 2.404, p.walnut);
      const braces = post.trimOn(oak);
      for (const y of [0.329, 0.417, 2.189, 2.424]) braces.pole(0, y, 0, 0.372, 0.059, p.ironBlue);
      braces.pole(0, 1.557, 0, 0.401, 0.072, p.brass);
      for (const h of [0.607, 1.86]) braces.pole(s * 0.141, h, k * 0.091, 0.052, 0.098, p.zinc, { rx: Q });
      for (const [x, z] of [
        [-s * 0.738, 0],
        [0, -k * 0.649],
      ]) {
        stay(braces, [0, 1.819, 0], [x, 2.627, z], 0.126, p.timber);
      }
    }
  }
  const floor = f.trimOn(span, 'near');
  for (let i = -6; i <= 6; i++) {
    floor.box(i * 0.239, 3.166, 0, 0.234, 0.036, 2.82, i % 3 ? p.maple : p.oak, {
      map: 'roble',
      shape: 'seat',
    });
    for (const s of sides) floor.pole(i * 0.239, 3.183, s * 1.194, 0.036, 0.013, p.bronzeDark);
  }
  const rail = f.trimOn(span, 'medium');
  railing(rail.at(1.548, 3.168, 0, 1), 2.73, 0.904, 8);
  railing(rail.at(0, 3.168, -1.364, 2), 3.051, 0.904, 8);
  for (const side of sides) {
    floor.box(0, 3.049, side * 1.411, 3.214, 0.172, 0.07, p.ironBlue);
    floor.box(side * 1.576, 3.049, 0, 0.081, 0.172, 2.893, p.ironBlue);
    for (let j = -4; j <= 4; j++) {
      floor.pole(0.337 * j, 3.061, side * 1.454, 0.049, 0.048, p.zinc, { rx: Q });
      floor.pole(side * 1.61, 3.061, 0.314 * j, 0.049, 0.045, p.zinc, { rz: Q });
    }
  }
  for (const z of [-1.372, 1.372]) f.pole(1.53, 3.588, z, 0.069, 0.873, verdigris);
  f.pole(-1.51, 3.588, -1.372, 0.069, 0.873, verdigris);
  f.box(0, 3.627, -1.372, 3.141, 0.053, 0.046, p.zinc);
  f.box(1.53, 3.627, 0, 0.053, 0.067, 2.738, p.zinc);
}

export function boardingSteps(f: Frame) {
  steps(f.at(4.21, 0, -0.43));
  catwalk(f.at(3.97, 0, -7.46));
}
