import { stay } from './clinker';
import { Frame, Q, p, sides, type Paint } from './kit';
import { drainage, seasonal } from './weathering';
import { bench } from './streets';
import { oxidation, scar } from './repair';
import { throughArch } from './arcades';

const cobalt: Paint = ['tile', '#314a68'];
const verde: Paint = ['tile', '#237263'];
const stone: Paint = ['stone', '#cabca2'];
const white: Paint = ['stone', '#dfd4b8'];
const glaze: Paint = ['tile', '#faf5ea'];
const copper: Paint = ['gold', '#8a6034'];
const gold: Paint = ['tile', '#c3a064'];
const paper: Paint = ['lime', '#dac7a2'];
const black: Paint = ['steel', '#264241'];
const shade: Paint = ['glass', '#c4b789'];

function pillar(f: Frame, index: number) {
  const plinth = f.pole(0, 0.433, 0, 0.812, 0.867, stone, { shape: 'disc', map: 'losa' });
  const foot = f.trimOn(plinth, 'medium');
  foot.box(0, 0.151, 0, 0.931, 0.131, 0.931, p.curb, { shape: 'weatheredPaver', map: 'losa' });
  foot.box(0, 0.206, 0, 0.902, 0.094, 0.902, p.paving, { shape: 'seat', map: 'losa' });
  foot.pole(0, 0.274, 0, 0.898, 0.122, white, { shape: 'disc' });
  foot.pole(0, 0.336, 0, 0.856, 0.069, index % 2 ? verde : cobalt, { shape: 'disc' });
  foot.pole(0, 0.513, 0, 0.823, 0.377, glaze, { shape: 'porcelain', map: 'esmalte' });
  foot.pole(0, 0.751, 0, 0.914, 0.127, p.limestone, { shape: 'disc' });
  foot.pole(0, 0.854, 0, 0.761, 0.123, stone, { shape: 'disc' });
  const close = f.trimOn(plinth, 'near');
  for (const z of sides) {
    close.box(0, 0.187, 0.463 * z, 0.642, 0.067, 0.006, p.dust, {
      shape: 'saltBloom',
      ry: z < 0 ? 2 * Q : 0,
    });
    close.box(0, 0.208, 0.466 * z, 0.077, 0.041, 0.013, p.gold, { shape: 'seat' });
  }
  const pier = f.pole(0, 2.104, 0, 0.457, 2.807, white, { shape: 'disc', map: 'losa' });
  const shaft = f.trimOn(pier, 'medium');
  shaft.pole(0, 0.887, 0, 0.734, 0.12, p.cornice, { shape: 'disc' });
  shaft.pole(0, 1.019, 0, 0.668, 0.211, p.paving, { shape: 'flutedStone', rz: Math.PI });
  shaft.pole(0, 1.084, 0, 0.667, 0.056, p.dust, { shape: 'disc' });
  shaft.pole(0, 1.196, 0, 0.504, 0.077, verde, { shape: 'disc' });
  shaft.pole(0, 2.536, 0, 0.543, 0.053, copper, { shape: 'disc' });
  shaft.pole(0, 2.657, 0, 0.639, 0.153, white, { shape: 'disc' });
  shaft.pole(0, 2.79, 0, 0.731, 0.179, p.paving, { shape: 'flutedStone' });
  shaft.pole(0, 2.869, 0, 0.781, 0.091, verde);
  // A simplified bell capital supports the spring at 2.98m.
  shaft.box(0, 2.978, 0, 0.86, 0.148, 0.861, p.limestone, { shape: 'seat', map: 'losa' });
  const bands = f.trimOn(pier, 'near');
  if (index % 3) bands.pole(0, 1.168, 0, 0.526, 0.034, copper, { shape: 'disc' });
  bands.pole(0, 2.537, 0, 0.574, 0.024, gold, { shape: 'disc' });
  for (let i = 0; i < 8; i++) {
    const a = Q * i * 0.5;
    bands.box(
      0.302 * Math.sin(a),
      2.697,
      0.302 * Math.cos(a),
      0.118,
      0.163,
      0.056,
      i % 2 ? cobalt : verde,
      { shape: 'pod', ry: a },
    );
    bands.pole(0.323 * Math.sin(a), 1.031, 0.323 * Math.cos(a), 0.051, 0.109, p.cornice, { shape: 'bead' });
  }
  const cap = f.box(0, 3.349, 0, 0.782, 0.682, 0.837, stone);
  const trim = f.trimOn(cap, 'medium');
  for (const s of sides) {
    const c = trim.at(0, 3.337, 0.423 * s, s < 0 ? 2 : 0);
    c.box(0, 0, 0, 0.636, 0.611, 0.084, glaze, { shape: 'cuenca', map: 'esmalte' });
    for (const dir of sides) c.box(0.349 * dir, 0, 0.042, 0.063, 0.583, 0.074, white, { shape: 'seat' });
  }
  trim.box(0, 3.592, 0, 0.932, 0.114, 0.971, stone, { shape: 'moulding' });
}

function eaves(f: Frame, width: number, front: boolean, index: number, wide = false) {
  const lower = f.box(0, 3.864, 0, width, 0.364, 1.397, paper);
  const lip = f.trimOn(lower, 'medium');
  const weather = f.trimOn(lower, 'near');
  for (const dir of sides) {
    const edge = lip.at(0, 0, dir * 0.681, dir === 1 ? 0 : 2);
    edge.box(0, 3.729, 0.052, width, 0.092, 0.183, cobalt);
    edge.box(0, 3.83, 0.07, width, 0.068, 0.168, p.limestone, { shape: 'moulding' });
    edge.box(0, 3.973, 0.038, width, 0.264, 0.296, stone, { shape: 'moulding' });
    edge.box(0, 4.114, 0.012, width, 0.142, 0.518, p.cornice);
    const facing = weather.at(0, 0, dir * 0.911, dir === 1 ? 0 : 2);
    if (!wide) {
      facing.box(0, 4.092, 0.033, width - 0.013, 0.198, 0.031, glaze, { shape: 'cenefa', map: 'esmalte' });
      if (index % 3 === 0) oxidation(facing, -0.779, 4.154, 0.047, 0.259, 0.161, p.sand);
      if (index % 2 === 0) scar(facing.at(0.481, 4.109, 0.046), 0.29, 0.103, p.cornice);
    }
    const n = Math.max(2, Math.round(width / 0.473));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5 - n * 0.5) * width) / n;
      facing.box(x, 4.126, 0.264, 0.122, 0.121, 0.772, p.timber, { shape: 'seat' });
    }
  }
  // Opposing shallow pitches meet at a seam that runs around the cloister.
  for (const side of sides) {
    const roof = f
      .at(0, 0, 0, 1)
      .box(-0.763 * side, 4.408, 0, 1.661, 0.141, width, front ? p.terracotta : p.clay, {
        rz: 0.265 * side,
        map: 'teja',
        roof: true,
      });
    const edge = f.trimOn(roof, 'medium');
    edge.pole(0, 4.183, side * 1.572, 0.189, width, p.clay, { rz: Q });
    edge.box(0, 4.102, side * 1.489, width, 0.097, 0.097, p.timber);
    if (side === -1) edge.pole(0, 4.609, 0, 0.232, width, p.terracotta, { rz: Q });
  }
  for (const j of [-2, 0, 2]) lip.box(width * 0.184 * j, 3.632, 0, 0.121, 0.151, 1.69, p.timber);
  if (wide) return;
  throughArch(f.at(0, 2.941, 0), 3.29, 0.653, 0.806, paper, index % 2 ? stone : p.cream);
  if (front && index % 2) oldLantern(f.at(0, 3.638, 0.919));
}

function oldLantern(f: Frame) {
  const chain = f.pole(0, -0.209, 0, 0.021, 0.523, p.ironBlue);
  const lamp = f.trimOn(chain, 'near');
  f.box(0, 0.039, -0.191, 0.046, 0.139, 0.47, p.ironBlue);
  lamp.pole(0, -0.423, 0, 0.274, 0.146, black, { shape: 'cloche' });
  lamp.pole(0, -0.52, 0, 0.203, 0.224, shade, { shape: 'glassHouse' });
  lamp.pole(0, -0.644, 0, 0.214, 0.047, copper);
  lamp.pole(0, -0.687, 0, 0.083, 0.101, black, { shape: 'finial', rz: 2 * Q });
  for (let i = 0; i < 6; i++)
    lamp.box(
      0.091 * Math.sin((i * 2 * Q) / 3),
      -0.533,
      0.093 * Math.cos((i * 2 * Q) / 3),
      0.012,
      0.237,
      0.013,
      black,
      { ry: (i * Q) / 3 },
    );
  f.orb(0, -0.529, 0, 0.114, 0.149, 0.112, p.light);
}

function pavilion(f: Frame) {
  const roof = f.box(0, 4.55, 0, 6.37, 5.65, 7.23, verde, { shape: 'dome', map: 'azulejo' });
  const rib = f.trimOn(roof, 'medium');
  for (let j = 0; j < 12; j++) {
    const a = (j * Q) / 3;
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let i = 0; i < 6; i++) {
      const lo = (Q * i) / 6,
        hi = (Q * (i + 1)) / 6;
      const r0 = Math.cos(lo) * 1.014,
        r1 = Math.cos(hi) * 1.014;
      const x0 = s * 3.185 * r0,
        z0 = c * 3.615 * r0,
        x1 = s * 3.185 * r1,
        z1 = c * 3.615 * r1;
      const y0 = 4.534 + 2.874 * Math.sin(lo),
        y1 = 4.534 + 2.874 * Math.sin(hi);
      stay(rib, [x0, y0, z0], [x1, y1, z1], 0.072, j % 2 ? p.patina : copper);
    }
  }
  const drum = f.pole(0, 4.213, 0, 6.492, 0.717, stone, { shape: 'disc' });
  const tile = f.trimOn(drum, 'medium');
  tile.pole(0, 4.213, 0, 6.537, 0.524, glaze, { shape: 'bandedDrum' });
  tile.pole(0, 3.9, 0, 6.673, 0.168, p.limestone, { shape: 'disc' });
  tile.pole(0, 4.493, 0, 6.677, 0.174, p.limestone, { shape: 'disc' });
  tile.pole(0, 3.941, 0, 6.734, 0.081, cobalt, { shape: 'disc' });
  tile.box(0, 3.712, 0, 4.809, 4.809, 0.057, glaze, { shape: 'rosette', rx: Q, map: 'esmalte' });
  tile.pole(0, 3.774, 0, 4.916, 0.061, verde, { shape: 'disc' });
  tile.pole(0, 3.838, 0, 6.561, 0.143, white, { shape: 'disc' });
  for (let i = 0; i < 16; i++) {
    const a = (Q * i) / 4;
    tile.box(3.233 * Math.sin(a), 4.217, 3.233 * Math.cos(a), 0.266, 0.329, 0.152, p.dust, {
      shape: 'seat',
      ry: a,
    });
  }
  const jewel = f.pole(0, 7.601, 0, 0.549, 0.76, p.brass, { shape: 'finial' });
  f.trimOn(jewel).orb(0, 7.438, 0, 0.243, 0.243, 0.243, verde);
  f.trimOn(jewel).pole(0, 7.377, 0, 0.722, 0.116, copper);
  f.trimOn(jewel).pole(0, 7.874, 0, 0.077, 0.344, p.ironBlue);
}

function reflectingPool(f: Frame) {
  const plinth = f.pave(0, 0, 42.71, 14.4, p.paving, 0.093);
  plinth.map = 'plaza';
  f.pave(0, 0, 36.64, 9.97, p.salt, 0.116).map = 'plaza';
  const floor = f.pave(0, 0, 31.29, 5.34, p.teal, 0.145);
  floor.map = 'azulejo';
  const water = f.pave(0, 0, 30.71, 4.76, ['glass', '#71a69c'], 0.165);
  water.map = 'azulejo';
  const paving = f.trimOn(plinth, 'near');
  const pool = f.trimOn(floor, 'medium');
  for (const s of sides) {
    pool.box(s * 15.551, 0.176, 0, 0.341, 0.133, 5.43, p.limestone, { shape: 'seat', map: 'losa' });
    pool.box(s * 15.729, 0.166, 0, 0.052, 0.121, 5.45, cobalt);
    for (let i = -6; i <= 6; i++) {
      const section = f.at(2.341 * i, 0, s * 2.559, s === 1 ? 0 : 2);
      const rim = section.box(0, 0.177, 0, 2.335, 0.133, 0.357, stone, { shape: 'seat', map: 'losa' });
      const lip = section.trimOn(rim, 'near');
      lip.box(0, 0.231, 0, 2.334, 0.033, 0.358, white, { shape: 'weatheredPaver', map: 'losa' });
      lip.box(0, 0.171, 0.179, 2.317, 0.107, 0.019, glaze, { shape: 'cenefa', map: 'esmalte' });
      lip.box(0, 0.223, 0.171, 2.318, 0.023, 0.039, cobalt);
      if (i % 3 === 0) lip.box(-0.61, 0.189, 0.19, 0.749, 0.041, 0.013, stone, { shape: 'saltBloom' });
    }
    for (let j = -5; j <= 5; j++) {
      const x = j * 3.49;
      pool.box(x, 0.104, 6.586 * s, 3.486, 0.031, 0.496, p.aqua, { map: 'azulejo' });
      paving.box(x, 0.131, 6.586 * s, 3.481, 0.421, 0.01, glaze, {
        shape: 'cenefa',
        rx: -Q,
        map: 'esmalte',
      });
      pool.box(x, 0.123, 6.312 * s, 3.493, 0.028, 0.068, cobalt);
      pool.box(x, 0.123, 6.871 * s, 3.493, 0.028, 0.068, cobalt);
    }
    for (const x of [3.341, 15.166]) {
      drainage(paving.at(s * x, 0, -3.043), 0.117, 0.642, 0.259);
      seasonal(paving.at(s * x, 0, -3.043), 0.547, 0.123, s * 0.312, 0.612);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = 4.387 * i;
    const c = f.trimOn(floor, 'near');
    c.box(x, 0.149, 0, 4.377, 4.715, 0.004, glaze, { shape: 'azulejos', rx: -Q, map: 'esmalte' });
    c.box(x, 0.153, 0, 1.112, 1.112, 0.004, glaze, { shape: 'rosette', rx: -Q, map: 'esmalte' });
    for (const s of sides)
      c.box(x, 0.153, s * 2.228, 4.377, 0.326, 0.006, glaze, { shape: 'cenefa', rx: -Q, map: 'esmalte' });
  }
}

function nameplate(f: Frame) {
  const letter = f.sign(0, 4.429, 1.586, 8.073, 0.872, 'BAÑOS DE PONIENTE', p.ivory, p.cobalt);
  letter.serif = true;
  const board = f.trimOn(letter, 'medium');
  board.box(0, 4.429, 1.483, 8.203, 1.052, 0.189, cobalt);
  board.box(0, 4.896, 1.526, 8.392, 0.163, 0.341, p.limestone, { shape: 'moulding' });
  board.box(0, 4.019, 1.561, 8.249, 0.121, 0.271, p.cornice, { shape: 'moulding' });
  board.box(0, 4.971, 1.527, 8.429, 0.043, 0.346, p.patina);
  for (const s of sides) {
    board.box(s * 4.241, 4.461, 1.504, 0.437, 1.093, 0.361, white);
    board.box(s * 4.241, 4.49, 1.697, 0.384, 0.381, 0.054, glaze, { shape: 'rosette', map: 'esmalte' });
    board.pole(s * 4.241, 5.216, 1.511, 0.316, 0.569, copper, { shape: 'finial' });
    board.box(s * 4.241, 4.022, 1.507, 0.476, 0.201, 0.431, stone, { shape: 'moulding' });
  }
}

export function bathhouse(f: Frame, palm: (frame: Frame, h: number) => void) {
  f.visit(
    'banos',
    'Baños de Poniente',
    'Ribera',
    'El paseo cubierto rodea un patio de palmeras y mosaicos.',
    undefined,
    0,
    7.5,
  );
  reflectingPool(f.at(0, 0, -6.2));
  for (const s of sides) {
    const c = f.at(0, 0, -6.2 + s * 5.93);
    for (let i = -5; i <= 5; i++) {
      const x = i * 4;
      if (i !== 0) pillar(c.at(x, 0, 0), i + 5);
      if (i < -1 || (i > 0 && i !== 5)) eaves(c.at(x + 2, 0, 0), 4, s > 0, i);
    }
    eaves(c, 8, s > 0, 0, true);
    throughArch(c.at(0, 2.911, 0), 7.248, 0.708, 0.86, white, p.limestone);
    for (const x of [-2.888, 2.888]) oldLantern(c.at(x, 3.711, s * 0.822, s > 0 ? 0 : 2));
    const colonnade = f.at(20 * s, 0, -6.2, s);
    pillar(colonnade, s);
    for (const direction of sides) {
      const a = colonnade.at(2.965 * direction, 0, 0);
      eaves(a, 5.934, false, 1, true);
      throughArch(a.at(0, 2.931, 0), 5.181, 0.723, 0.821, paper, cobalt);
    }
    pavilion(f.at(s * 17.64, 0, -6.2));
    f.box(s * 16, 3.886, -6.2, 1.477, 0.484, 11.86, p.cream);
    palm(f.at(s * 11.31, 0, -6.2), 7.52);
    for (const x of [3.7, 7.98, 15.87]) bench(f.at(s * x, 0, -10));
  }
  nameplate(f);
}
