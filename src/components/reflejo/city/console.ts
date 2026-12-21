import { Frame, Q, p, sides, type Paint } from './kit';
import { cranes, craneTravel, type CraneId } from './cranes';
import { oxidation, scar, utility } from './repair';
import { seasonal } from './weathering';

const orange: Paint = ['steel', '#d78c37'];
const rubber: Paint = ['rubber', '#1c2525'];
const green: Paint = ['steel', '#467357'];
const cream: Paint = ['tile', '#d3c8ad'];
const light: Paint = ['light', '#b4d7b6'];
const brown: Paint = ['steel', '#865537'];

function instrument(f: Frame, x: number, offset: number, wide = false) {
  const z = -0.21;
  const g = f.at(x, 1.413, z);
  const tilt = 0.351;
  const c = Math.cos(tilt),
    s = Math.sin(tilt);
  const r = wide ? 0.114 : 0.087;
  g.pole(0, 0, 0, r * 2.15, 0.049, p.zinc, { rx: tilt, shape: 'disc' });
  g.pole(0, 0.018 * c, 0.018 * s, r * 2, 0.031, rubber, { rx: tilt, shape: 'disc' });
  g.pole(0, 0.034 * c, 0.034 * s, r * 1.77, 0.009, cream, { rx: tilt, shape: 'disc' });
  for (let i = -6; i <= 6; i++) {
    const a = Q * i * 0.233,
      t = i % 2 ? 0.703 : 0.741;
    const u = Math.sin(a) * r * t,
      v = -Math.cos(a) * r * t;
    g.pole(
      u,
      0.039 * c - v * s,
      0.039 * s + v * c,
      0.008,
      i % 2 ? 0.004 : 0.006,
      i > 4 ? p.coral : p.iron,
      { rx: tilt },
    );
  }
  g.pole(0, 0.043 * c, 0.043 * s, 0.022, 0.018, brown, { rx: tilt });
  const u = Math.sin(offset) * r * 0.752,
    v = -Math.cos(offset) * r * 0.752;
  // Retain a true flat needle under the glass even on compact dials.
  const needle = g.box(
    u * 0.5,
    0.045 * c - v * s * 0.5,
    0.045 * s + v * c * 0.5,
    0.009,
    0.006,
    Math.hypot(u, v),
    p.red,
  );
  const yaw = g.yaw + offset;
  if (Math.abs(Math.cos(yaw)) > 0.001) {
    const dx = Math.cos(g.yaw) * u + Math.sin(g.yaw) * v * c;
    const dz = Math.cos(g.yaw) * v * c - Math.sin(g.yaw) * u;
    needle.ry = Math.asin(dx / needle.d);
    needle.rx = Math.atan2(v * s, dz);
  }
  g.pole(0, 0.059 * c, 0.059 * s, r * 1.801, 0.009, p.mirror, { rx: tilt, shape: 'disc' });
}

function handle(f: Frame, id: CraneId, isHoist: boolean) {
  const x = isHoist ? 0.267 : -0.267,
    y = 1.301,
    z = 0.218;
  const socket = f.at(x, y, z);
  const finish = isHoist ? orange : p.red;
  const axes = isHoist ? 'z' : 'x';
  const base = socket.pole(0, -0.014, 0, 0.203, 0.044, p.iron, { shape: 'disc' });
  const mount = socket.trimOn(base, 'near');
  mount.pole(0, 0.006, 0, 0.169, 0.034, p.bronzeDark, { shape: 'disc' });
  mount.pole(0, 0.032, 0, 0.131, 0.039, rubber, { shape: 'disc' });
  for (let i = 0; i < 4; i++)
    mount.pole(0, 0.043 + i * 0.016, 0, 0.12 - 0.014 * i, 0.023, rubber, { shape: 'disc' });
  for (let i = 0; i < 6; i++)
    mount.pole(
      0.088 * Math.sin((i * Math.PI) / 3),
      0.007,
      0.088 * Math.cos((i * Math.PI) / 3),
      0.018,
      0.023,
      p.zinc,
    );
  const set = f.city.parts.length;
  socket.pole(0, 0.119, 0, 0.033, 0.21, p.nickel);
  socket.pole(0, 0.193, 0, 0.056, 0.113, p.ironBlue, { shape: 'casting' });
  socket.pole(0, 0.203, 0, 0.062, 0.015, p.brass);
  socket.orb(0, 0.268, 0, 0.12, 0.143, 0.12, finish, { shape: 'sphere', map: 'esmalte' });
  for (let i = set; i < f.city.parts.length; i++) {
    const part = f.city.parts[i];
    part.lever = id;
    part.group = 'mando-' + axes + '-' + id;
    socket.animate(part, 0, 0, 0, axes, 0, 0);
  }
}

function dashboard(f: Frame, id: CraneId) {
  const plate = f.box(0, 1.112, 0, 1.241, 0.316, 0.957, orange, {
    rx: 0.19,
    shape: 'seat',
    map: 'esmalte',
  });
  plate.control = id;
  const front = f.trimOn(plate, 'medium');
  const console = f.trimOn(plate, 'near');
  front.box(0, 1.259, 0.027, 1.163, 0.086, 0.899, p.ironBlue, { rx: 0.19, shape: 'seat' });
  front.box(0, 1.358, -0.226, 0.872, 0.104, 0.337, p.steel, { rx: 0.351, shape: 'seat' });
  console.box(0, 1.372, -0.214, 0.837, 0.089, 0.323, p.bronzeDark, { rx: 0.351, shape: 'seat' });
  instrument(console, -0.236, 0.579);
  instrument(console, 0, -0.77, true);
  instrument(console, 0.236, -1.647);
  console.box(0, 1.303, 0.086, 1.011, 0.023, 0.032, p.zinc, { rx: 0.19, shape: 'seat' });
  for (const s of sides) {
    console.box(0.509 * s, 1.318, -0.063, 0.052, 0.054, 0.691, p.zinc, { rx: 0.19, shape: 'seat' });
    console.box(0.491 * s, 1.281, 0.343, 0.066, 0.079, 0.186, p.ironBlue, { rx: 0.19, shape: 'seat' });
    for (const z of [-0.271, 0.288]) {
      console.pole(0.516 * s, 1.316 - z * 0.188, z, 0.033, 0.058, p.timber, { rx: 0.19 });
      console.pole(0.516 * s, 1.347 - z * 0.188, z, 0.031, 0.019, p.nickel, { rx: 0.19 });
    }
    for (let i = 0; i < 2; i++)
      console.box(0.445 * s, 1.309 - 0.015 * i, 0.112 + 0.069 * i, 0.056, 0.013, 0.024, p.paper, {
        rx: 0.19,
      });
  }
  for (const [j, color] of [green, light, p.red].entries()) {
    const z = 0.14 + j * 0.104,
      y = 1.296 - j * 0.019;
    console.pole(0, y, z, 0.093, 0.051, p.zinc, { shape: 'disc', rx: 0.19 });
    console.pole(0, y + 0.021, z, 0.078, 0.043, rubber, { shape: 'disc', rx: 0.19 });
    console.pole(0, y + 0.047, z, 0.064, 0.03, color, {
      shape: 'disc',
      rx: 0.19,
      map: color === light ? undefined : 'esmalte',
    });
  }
  handle(f, id, false);
  handle(f, id, true);
  for (const s of sides) {
    front.box(s * 0.596, 1.13, 0.027, 0.071, 0.312, 0.828, orange, { rx: 0.19, shape: 'seat' });
    front.box(s * 0.587, 1.278, -0.149, 0.093, 0.168, 0.628, orange, { rx: 0.19, shape: 'seat' });
    front.box(s * 0.595, 1.322, -0.147, 0.052, 0.133, 0.552, p.lead, { rx: 0.19, shape: 'seat' });
    const side = console.at(s * 0.631, 1.117, 0, s);
    side.box(0, 0, 0.006, 0.446, 0.173, 0.016, rubber, { rz: s * 0.19 });
    side.box(0, 0, 0.023, 0.426, 0.166, 0.024, p.lead, { shape: 'louver', rz: s * 0.19 });
    scar(side.at(-0.274, 0.067, 0.002), 0.103, 0.034, p.nickel);
  }
  front.box(0, 1.058, 0.464, 1.103, 0.217, 0.132, blackPaint, { shape: 'seat' });
  front.box(0, 1.075, 0.382, 1.14, 0.161, 0.347, p.steel, { shape: 'seat' });
  f.sign(0, 1.028, 0.511, 1.077, 0.238, id === 'este' ? 'GRÚA 02' : 'GRÚA 01', p.iron, p.ivory);
}

function marker(f: Frame) {
  const collar = f.pole(0, 0.649, 0, 0.113, 1.248, p.ironBlue);
  const body = f.trimOn(collar, 'near');
  body.pole(0, 0.108, 0, 0.219, 0.138, p.lead);
  body.pole(0, 0.199, 0, 0.239, 0.123, p.ironBlue, { shape: 'footing' });
  for (let i = 0; i < 4; i++) body.pole(0, 0.387 + i * 0.206, 0, 0.118, 0.089, orange);
  for (const i of [-1, 0, 1]) body.pole(0, 1.186 + i * 0.062, 0, 0.133, 0.039, p.bronzeDark);
  const lamp = f.pole(0, 1.337, 0, 0.161, 0.091, orange);
  const glass = f.trimOn(lamp, 'near');
  glass.pole(0, 1.393, 0, 0.187, 0.041, blackPaint, { shape: 'disc' });
  glass.pole(0, 1.492, 0, 0.142, 0.206, p.mirror, { shape: 'glassHouse' });
  glass.pole(0, 1.626, 0, 0.179, 0.062, p.ironBlue, { shape: 'cloche' });
  for (let i = 0; i < 3; i++)
    glass.pole(0, 1.451 + i * 0.058, 0, 0.149, 0.011, p.ironBlue, { shape: 'ferrule' });
  f.pole(0, 1.499, 0, 0.111, 0.184, p.light);
}

const blackPaint: Paint = ['steel', '#293434'];
export function craneDesk(g: Frame, id: CraneId) {
  const station = cranes[id];
  const spot = station.console;
  const f = g.at(spot.x, 0, spot.z, -station.turn);
  const place = f.visit(
    'grua-' + id,
    id === 'este' ? 'Grúa este' : 'Grúa oeste',
    'Ribera',
    'Usa el mando para girar el brazo y subir o bajar el imán.',
    undefined,
    0.48,
    1.589,
  );
  place.yaw = Math.atan2(place.x - station.x - station.turn * craneTravel.radius, place.z - station.z);
  const plinth = f.box(0, 0.197, 0, 1.237, 0.327, 0.958, p.curb, { shape: 'seat', map: 'losa' });
  const a = f.trimOn(plinth, 'near');
  for (const x of sides) for (const z of sides) a.pole(0.458 * x, 0.366, 0.291 * z, 0.091, 0.087, p.iron);
  a.box(0, 0.227, 0.456, 1.139, 0.231, 0.059, p.stone, { shape: 'sett', map: 'losa' });
  const shaft = f.box(0, 0.681, 0, 0.689, 0.665, 0.474, p.ironBlue);
  const m = f.trimOn(shaft, 'near');
  m.box(0, 0.33, 0, 0.982, 0.173, 0.657, p.ironBlue, { shape: 'seat' });
  m.box(0, 0.427, 0, 0.846, 0.067, 0.554, p.sun);
  utility(m, 0, 0.719, 0.238, true);
  oxidation(a, 0.209, 0.327, 0.487, 0.201, 0.192, brown);
  for (const s of sides) {
    const back = m.at(s * 0.345, 0.622, 0, s);
    back.box(0, 0, 0.012, 0.344, 0.199, 0.029, p.steel, { shape: 'louver' });
    back.box(0, 0.262, 0.064, 0.412, 0.194, 0.151, orange, { shape: 'gusset' });
    marker(f.at(s * 0.874, 0, 0));
  }
  dashboard(f, id);
  const pad = f.pave(0, 0, 2.553, 2.472, p.slate, 0.081);
  const paint = f.trimOn(pad, 'near');
  for (const i of sides) {
    paint.box(i * 1.229, 0.088, 0, 0.073, 0.004, 2.404, orange, { shape: 'wornPaint' });
    paint.box(0, 0.088, i * 1.187, 0.083, 0.004, 2.499, orange, { shape: 'wornPaint', ry: Q });
    for (let j = -3; j <= 3; j++)
      paint.box(0.304 * j, 0.089, i * 0.994, 0.121, 0.005, 0.309, p.ochre, {
        ry: 0.328,
        shape: 'wornPaint',
      });
  }
  seasonal(paint, 0.747, 0.083, -0.774, 0.424);
}
