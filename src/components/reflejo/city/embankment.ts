import { Frame, Q, ground, p, sides, type Paint } from './kit';

const ash: Paint = ['stone', '#b7ab96'];
const wet: Paint = ['stone', '#8b8b7b'];
const salt: Paint = ['stone', '#c6bdab'];
const streak: Paint = ['brick', '#71533b'];
const rope: Paint = ['cloth', '#ab8562'];
const ropePale: Paint = ['cloth', '#b5a080'];
const rust: Paint = ['steel', '#84563f'];
const forged: Paint = ['steel', '#423a33'];

/** A continuous dry bed supports every wet facing block. Ornamentation never
 * becomes a collider in the swimmer's approach. Even the eye and the ladder
 * stay within 15 cm of the vertical plane. */
function seawall(f: Frame, width: number, count: number, seed: number) {
  const step = width / count;
  for (let i = 0; i < count; i++) {
    const face = f.at((i + 0.5 - count * 0.5) * step, 0, 0);
    const index = i + seed;
    const support = face.box(0, -0.624, -0.229, step, 1.278, 0.456, wet, { ...ground, map: 'granito' });
    const wall = face.trimOn(support, 'medium');
    wall.box(0, -0.649, 0.033, step - 0.003, 1.087, 0.081, index % 5 === 0 ? wet : ash, {
      shape: 'quayAshlar',
      map: 'losa',
    });
    wall.box(0, -0.021, -0.131, step - 0.004, 0.187, 0.465, index % 7 === 0 ? p.stone : p.curb, {
      shape: 'coping',
      map: 'losa',
    });
    wall.box(0, -0.118, 0.074, step - 0.001, 0.041, 0.045, p.ash, { map: 'losa' });
    const close = face.trimOn(support, 'near');
    const jitter = Math.sin(index * 3.79);
    close.box(
      0.47 * jitter,
      -0.789 + 0.048 * jitter,
      0.076,
      step * (0.524 + 0.162 * jitter),
      0.124,
      0.007,
      salt,
      { shape: 'saltBloom', map: 'losa' },
    );
    if (index % 3)
      close.box(-0.277 * step, -0.929, 0.078, 0.621, 0.115, 0.004, wet, {
        shape: 'saltBloom',
        map: 'losa',
      });
    if (index % 4 === 0) {
      const x = 0.451 * jitter;
      close.box(x, -0.592, 0.075, 0.594, 0.986, 0.028, p.dark, { map: 'acero' });
      for (const s of sides) {
        close.box(x + s * 0.194, -0.573, 0.109, 0.034, 0.932, 0.029, p.sun, { map: 'acero' });
        close.box(x + s * 0.192, -0.124, 0.113, 0.09, 0.164, 0.062, p.bronzeDark, { map: 'bronce' });
        close.pole(x + s * 0.192, -0.134, 0.136, 0.046, 0.026, p.zinc, { rx: Q });
      }
      for (let j = 0; j < 4; j++)
        close.box(x, -0.213 - 0.243 * j, 0.105, 0.473, 0.039, 0.079, forged, {
          shape: 'steps',
          map: 'acero',
        });
    } else if (index % 4 === 1 || index % 7 === 0) {
      const x = 0.917 * jitter;
      const colour = index % 2 ? rust : forged;
      close.box(x, -0.411, 0.077, 0.291, 0.483, 0.005, streak, { shape: 'dripTrail', map: 'losa' });
      close.box(x, -0.234, 0.091, 0.192, 0.172, 0.037, colour, { map: 'acero' });
      for (const s of sides) close.pole(x + s * 0.077, -0.232, 0.119, 0.034, 0.027, p.lead, { rx: Q });
      close.box(x, -0.388, 0.113, 0.354, 0.459, 0.067, colour, { shape: 'mooringRing', map: 'acero' });
    } else {
      const x = 0.108 * jitter;
      close.box(x, -0.181, 0.084, step * 0.94, 0.039, 0.032, p.ironBlue, { map: 'acero' });
      for (let j = -1; j < 2; j++)
        close.pole(x + j * step * 0.398, -0.181, 0.104, 0.031, 0.023, p.zinc, { rx: Q });
      if (index % 2 === 0)
        close.box(x, -0.347, 0.075, 0.126, 0.337, 0.009, streak, { shape: 'dripTrail', map: 'losa' });
    }
  }
}

export function harbourWall(f: Frame) {
  for (const s of sides) {
    seawall(f.at(30.69 * s, 0, 39.7), 56.61, 12, 17 + s);
    seawall(f.at(30.69 * s, 0, 54.7, 2), 56.61, 12, 28 + s);
    seawall(f.at(59 * s, 0, 47.2, -s), 14.87, 4, 43 + s);
  }
  // The footbridge leaf rotates over this narrow stone lintel.
  for (const s of sides) {
    const hinge = s === 1 ? f.at(0, 0, 39.7) : f.at(0, 0, 54.7, 2);
    const bed = hinge.box(0, -0.677, -0.12, 4.77, 1.337, 0.239, p.ironBlue, { ...ground, map: 'acero' });
    const lintel = hinge.trimOn(bed, 'near');
    lintel.box(0, -0.649, 0.027, 4.766, 1.101, 0.062, wet, { shape: 'quayAshlar', map: 'losa' });
    lintel.box(0, -0.091, 0.021, 4.769, 0.151, 0.069, forged, { map: 'acero' });
    for (let i = -6; i <= 6; i++) lintel.pole(i * 0.372, -0.098, 0.058, 0.056, 0.046, p.zinc, { rx: Q });
  }
}

export function hawser(f: Frame, variant: number, port: number) {
  const fibre = variant % 3 ? rope : ropePale;
  const dark = variant % 2 ? forged : p.ironBlue;
  f.pole(0, 0.218, 0, 0.617, 0.031, dark, { shape: 'cylinder', map: 'acero' });
  if (variant % 4 !== 1) {
    f.box(0, 0.395, 0, 0.598, 0.223, 0.598, fibre, {
      shape: 'chafe',
      map: 'tela',
      ry: port * 0.51 + variant,
    });
    const side = variant % 4 === 0 ? -1 : 1;
    f.box(0.572 * side, 0.219, -0.097 * port, 0.044, 0.714, 0.044, fibre, {
      shape: 'hemp',
      map: 'tela',
      rz: side * 1.231,
    });
    const lift = f.box(0.561 * side, 0.082, -0.147 * port, 0.117, 0.006, 0.369, p.shadow, {
      shape: 'fissure',
      map: 'losa',
      ry: Q,
    });
    lift.detail = 'near';
    f.box(1.177 * side, 0.121, -0.132 * port, 0.863, 0.079, 0.651, fibre, {
      shape: 'ropeCoil',
      map: 'tela',
      ry: variant * 0.91,
    });
  }
  const wear = variant % 3 === 0 ? (['steel', '#ad854e'] as const) : (['steel', '#85857c'] as const);
  f.pole(0, 0.875, 0, 0.728, 0.082, wear, { shape: 'ferrule', map: 'acero', ry: variant * 1.72 });
  f.pole(0, 0.132, 0, 0.872, 0.063, dark, { shape: 'ferrule', map: 'acero', ry: variant * 0.71 });
  for (const i of [-1, 0, 1]) {
    const x = Math.sin(variant + 1.12 * i) * 0.247;
    const z = Math.cos(variant + 1.12 * i) * 0.247;
    f.pole(x, 0.916, z, 0.033, 0.011, dark, { shape: 'dowel' });
  }
}
