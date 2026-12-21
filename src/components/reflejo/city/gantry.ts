import { craneDesk } from './console';
import { Frame, Q, p, sides, trim, type Paint } from './kit';
import { cranes, craneTravel, type CraneId } from './cranes';
import { railing } from './masonry';

function bogie(f: Frame, paint: Paint) {
  const body = f.box(0, 0.624, 0, 1.254, 0.754, 2.746, paint);
  const casing = f.trimOn(body);
  casing.box(0, 1.042, 0, 1.368, 0.156, 2.869, p.ironBlue);
  casing.box(0, 1.178, 0, 1.263, 0.113, 2.112, p.lead);
  for (const s of sides) {
    const axle = f.pole(0, 0.398, 0.824 * s, 0.647, 1.364, p.iron, { rz: Q });
    const hub = f.trimOn(axle);
    const rust = f.trimOn(axle, 'near');
    for (const dir of sides) {
      rust.pole(0.733 * dir, 0.398, 0.824 * s, 0.369, 0.073, p.iron, { rz: Q, shape: 'ferrule' });
      rust.pole(0.752 * dir, 0.398, 0.824 * s, 0.177, 0.067, p.nickel, { rz: Q, shape: 'disc' });
      for (let k = 0; k < 8; k++)
        rust.pole(
          0.771 * dir,
          0.398 + 0.193 * Math.cos(k * Q * 0.5),
          0.824 * s + 0.193 * Math.sin(k * Q * 0.5),
          0.037,
          0.048,
          p.bronzeDark,
          { rz: Q },
        );
    }
    hub.pole(0, 0.398, 0.824 * s, 0.537, 1.432, p.zinc, { rz: Q });
    hub.pole(0, 0.398, 0.824 * s, 0.241, 1.498, p.ironBlue, { rz: Q });
    for (const i of sides) {
      casing.box(i * 0.602, 0.651, s * 1.344, 0.153, 0.437, 0.131, p.bronzeDark);
      casing.box(i * 0.632, 0.651, s * 1.164, 0.109, 0.409, 0.097, p.ironBlue);
      const weather = f.trimOn(body, 'near').at(0.617 * i, 0, 0, i);
      weather.box(0.498 * s, 0.859, 0.009, 0.467, 0.116, 0.009, p.paving, { shape: 'oldPaint' });
      weather.box(0.451 * s, 0.731, 0.022, 0.248, 0.111, 0.008, p.rust, { shape: 'dripTrail' });
      weather.box(0.113 * s, 0.617, 0.031, 0.198, 0.407, 0.071, p.steel, { shape: 'seat' });
      for (let n = 0; n < 3; n++)
        weather.pole(0.118 * s, 0.489 + 0.151 * n, 0.077, 0.051, 0.041, p.nickel, { rx: Q });
    }
  }
}

// Follow the oblique member instead of blocking a rectangular volume under
// the whole diagonal. The lowest flange stays within 36 cm of the wheel base.
// The splice fishplates, flanges and web break together at the same impulse.
function column(f: Frame, s: number, z: number, paint: Paint) {
  const angle = 0.218 * s;
  const c = Math.cos(angle),
    sn = Math.sin(angle);
  const group = 'portico-' + f.city.parts.length;
  let start = -11.67 * 0.5;
  for (const length of [1.64, 2.17, 3.64, 4.22]) {
    const offset = start + length * 0.5;
    const x = s * 3.48 - sn * offset,
      y = 6.42 + c * offset;
    const web = f.box(x, y, z, 0.771, length, 0.644, paint, { rz: angle, group });
    const frame = f.trimOn(web, 'medium');
    for (const i of sides) {
      frame.box(x, y, z + i * 0.339, 0.896, length, 0.082, paint, { rz: angle });
      const foot = x + sn * length * 0.5,
        level = y - c * length * 0.5;
      frame.box(foot, level, z + i * 0.392, 0.874, 0.168, 0.038, p.lead, { rz: angle });
      if (length < 3) {
        const worn = f.trimOn(web, 'near');
        worn.box(x + 0.162 * s, y + 0.144, z + i * 0.385, 0.302, 0.211, 0.011, p.dust, {
          shape: 'mortarLoss',
          rz: angle,
          ry: i > 0 ? 0 : Math.PI,
        });
        worn.box(x - 0.227 * s, y - 0.106, z + i * 0.386, 0.117, 0.296, 0.009, p.rust, {
          shape: 'dripTrail',
          rz: angle,
          ry: i > 0 ? 0 : Math.PI,
        });
        worn.box(x, y + 0.371, z + i * 0.384, 0.61, 0.087, 0.013, p.ivory, {
          shape: 'oldPaint',
          rz: angle,
          ry: i > 0 ? 0 : Math.PI,
        });
      }
      for (const q of sides) {
        const inset = q * 0.323;
        frame.pole(foot + inset * c, level + inset * sn, z + i * 0.426, 0.059, 0.046, p.zinc, {
          rx: Q,
          detail: 'near',
        });
      }
    }
    start += length;
  }
}

function legs(f: Frame, paint: Paint) {
  for (const s of sides) {
    const rail = f.box(s * 4.68, 0.125, 0, 0.495, 0.191, 15.71, p.iron);
    const top = f.trimOn(rail);
    top.box(s * 4.68, 0.227, 0, 0.211, 0.096, 15.73, p.lead);
    const railPlate = f.trimOn(rail, 'near');
    for (let i = -6; i <= 6; i++) {
      const z = 1.177 * i;
      railPlate.box(s * 4.68, 0.076, z, 0.931, 0.094, 0.267, p.timber, { shape: 'seat' });
      for (const side of sides) {
        const x = s * 4.68 + side * 0.336;
        railPlate.pole(x, 0.139, z, 0.127, 0.066, p.bronzeDark);
        railPlate.box(x - side * 0.097, 0.176, z, 0.127, 0.061, 0.092, p.lead, { shape: 'seat' });
      }
    }
    for (const z of [-5.62, 5.62]) {
      bogie(f.at(s * 4.68, 0, z), paint);
      column(f, s, z, paint);
      if (s === 1) {
        const cross = f.box(0, 12.181, z, 8.514, 0.653, 1.112, p.ironBlue);
        f.trimOn(cross).box(0, 11.84, z, 8.579, 0.146, 1.221, p.lead);
      }
    }
    const girder = f.box(3.43 * s, 12.51, 0, 1.31, 1.06, 13.85, paint, { shape: 'broadFlange' });
    const walk = f.trimOn(girder);
    walk.box(3.43 * s, 13.067, 0, 1.477, 0.116, 14.147, p.steel);
    walk.box(3.43 * s, 11.955, 0, 1.412, 0.149, 14.108, p.steel);
    const balustrade = f.box(s * 3.975, 14.11, 0, 0.078, 0.073, 14.01, p.iron);
    const posts = f.trimOn(balustrade);
    railing(posts.at(3.975 * s, 13.103, 0, 1), 13.913, 0.995, 28);
    for (let i = 0; i < 4; i++)
      f.box(s * 3.46, 8.47, (i - 1.5) * 2.77, 0.221, 6.31, 0.211, paint, {
        rx: i % 2 ? 0.526 : -0.526,
        ...trim,
      });
    f.box(s * 3.46, 5.736, 0, 0.313, 0.236, 11.329, paint);
    f.box(s * 3.731, 5.885, 0, 0.13, 0.076, 11.479, p.steel);
    for (const z of [-6.621, -2.146, 2.146, 6.621]) f.pole(s * 3.975, 13.582, z, 0.096, 1.073, p.ironBlue);
  }
  f.pole(0, 13.519, 0, 5.791, 1.811, p.ironBlue);
}

function cab(f: Frame) {
  const panels = f.at(1.957, 0, 1.622);
  panels.box(0, 15.614, 0, 2.098, 1.119, 2.628, p.blue);
  panels.box(0, 16.913, 0, 2.084, 1.482, 2.634, p.sea);
  panels.box(0, 16.19, 0, 2.224, 0.139, 2.724, p.iron);
  panels.box(0, 17.704, 0, 2.453, 0.151, 2.987, p.ironBlue);
  for (const i of sides) {
    for (const j of sides) panels.box(i * 0.998, 16.94, j * 1.274, 0.086, 1.586, 0.095, p.iron);
    panels.box(i * 1.039, 16.94, 0, 0.074, 1.569, 0.078, p.iron);
    panels.box(0, 16.94, i * 1.276, 0.092, 1.561, 0.095, p.iron);
  }
}

function armature(f: Frame, id: CraneId, color: Paint) {
  const pivot = f.pole(0, 14.515, 0, 5.652, 0.553, p.iron);
  pivot.crane = id;
  const bearings = f.trimOn(pivot);
  bearings.pole(0, 14.256, 0, 5.843, 0.104, p.lead);
  bearings.pole(0, 14.526, 0, 5.704, 0.157, p.ochre);
  const start = f.city.parts.length;
  f.pole(0, 14.861, 0, 5.551, 0.261, color);
  const reach = craneTravel.radius;
  const length = reach + 7.37,
    mid = reach + 0.81 - length * 0.5;
  const run = reach + 0.126;
  f.box(0, 15.314, mid, 2.823, 0.862, length, color, { shape: 'broadFlange' });
  f.box(0, 15.764, mid, 2.846, 0.147, length + 0.403, p.iron);
  f.box(0, 14.923, mid, 2.793, 0.134, length + 0.214, p.iron);
  f.box(0, 16.674, -5.24, 4.039, 2.111, 4.312, p.zinc);
  f.box(0, 17.812, -5.24, 4.193, 0.197, 4.441, p.iron);
  for (const i of sides) {
    f.box(i * 1.937, 16.677, -5.247, 0.097, 2.188, 4.321, p.steel);
    f.box(0, 16.677, -5.247 + i * 1.837, 4.144, 2.209, 0.151, p.steel);
    f.box(0.998 * i, 19.36, -0.61, 0.271, 7.44, 0.317, color, { rz: 0.139 * i });
    f.box(0, 19.512, run * 0.5 - 0.578 + 0.121 * i, 0.091, 0.119, Math.hypot(run, 7.151), p.iron, {
      rx: Math.atan2(7.151, run),
    });
    f.box(0, 19.816, -3.45 + 0.127 * i, 0.126, 0.159, 8.45, p.ironBlue, { rx: -0.832 });
  }
  f.box(0, 23.064, -0.616, 1.471, 0.317, 0.662, p.steel);
  f.orb(0, 23.41, -0.61, 0.308, 0.389, 0.317, p.light);
  cab(f);
  const r = craneTravel.radius;
  f.pole(0, 14.814, r, 0.859, 2.229, p.ironBlue, { rz: Q });
  f.pole(0, 14.814, r, 0.527, 2.498, p.sun, { rz: Q });
  // Straight cables keep their upper ends attached when the operator hoists.
  for (const s of sides)
    f.box(s * 0.566, 10.117, r, 0.047, 9.52, 0.047, p.iron, { shape: 'hemp' }).lift = 'cable';
  const unit = f.city.parts.length;
  f.box(0, 5.317, r, 1.427, 0.267, 0.452, p.ironBlue);
  f.pole(0, 5.211, r, 0.385, 0.611, p.iron);
  f.pole(0, 4.886, r, 1.298, 0.313, color);
  f.pole(0, 4.744, r, 1.755, 0.172, p.steel);
  f.pole(0, craneTravel.eye, r, 2.29, 0.393, p.nickel, { shape: 'magnet' }).hook = true;
  f.pole(0, 4.328, r, 2.341, 0.079, p.ironBlue);
  f.pole(0, 4.232, r, 1.958, 0.157, p.iron);
  f.pole(0, 4.145, r, 1.607, 0.059, p.nickel);
  for (const i of sides) {
    f.pole(i * 0.551, 5.406, r, 0.227, 0.289, p.sun, { rx: Q });
    f.pole(i * 0.551, 5.406, r, 0.109, 0.322, p.lead, { rx: Q });
  }
  for (const [index, part] of f.city.parts.slice(start).entries()) {
    part.crane = id;
    if (index >= unit - start) part.lift = 'magnet';
    f.animate(part, 0, 14.515, 0, 'y', 0.207, 0.094, id === 'este' ? 1.148 : 0);
  }
}

function cargo(f: Frame) {
  for (const x of sides) {
    const load = f.at(x * 0.719, 0, craneTravel.radius - 0.031);
    const pallet = load.box(0, 0.194, 0, 1.398, 0.19, 1.918, p.walnut);
    const timbers = load.trimOn(pallet);
    for (const z of [-0.792, 0, 0.792]) timbers.box(0, 0.114, z, 1.438, 0.176, 0.198, p.timber);
    for (let i = -2; i <= 2; i++) timbers.box(i * 0.284, 0.286, 0, 0.231, 0.052, 1.949, p.oak);
    for (const z of [-0.461, 0.461]) {
      const stack = load.at(0, 0, z);
      const casework = stack.box(0, 0.806, 0, 1.329, 1.019, 0.876, p.zinc, { shape: 'loadCase' });
      const clamps = stack.trimOn(casework);
      const handle = stack.trimOn(casework, 'near');
      for (const s of sides) {
        handle.box(s * 0.646, 0.828, 0, 0.051, 0.874, 0.816, p.slate, { shape: 'seat' });
        handle.box(s * 0.667, 0.867, 0, 0.042, 0.382, 0.51, p.sun, { shape: 'seat' });
        handle.box(s * 0.705, 0.741, 0, 0.081, 0.271, 0.422, p.ironBlue, { shape: 'seat' });
        handle.box(s * 0.767, 0.771, 0, 0.042, 0.048, 0.327, p.nickel, { shape: 'seat' });
        for (const z of sides)
          handle.box(0.735 * s, 0.771, z * 0.146, 0.071, 0.047, 0.041, p.zinc, { shape: 'seat' });
      }
      clamps.box(0, 0.368, 0, 1.363, 0.121, 0.918, p.steel);
      clamps.box(0, 1.288, 0, 1.368, 0.093, 0.911, p.steel);
      for (const s of sides) {
        clamps.box(0.463 * s, 0.825, 0, 0.053, 1.092, 0.945, p.ironBlue);
        clamps.box(0, 0.79, s * 0.419, 0.519, 0.297, 0.076, p.ochre);
      }
      if (x === 1) {
        const upper = stack.box(0, 1.849, 0, 1.319, 1.022, 0.834, p.blue, { shape: 'loadCase' });
        const trim = stack.trimOn(upper, 'near');
        for (const y of [1.391, 2.326]) trim.box(0, y, 0, 1.343, 0.067, 0.844, p.ironBlue);
        for (const side of sides) {
          trim.box(side * 0.647, 1.833, 0, 0.063, 0.804, 0.785, p.lead, { shape: 'seat' });
          trim.box(side * 0.694, 1.833, 0, 0.085, 0.293, 0.471, p.ironBlue, { shape: 'seat' });
          trim.box(side * 0.738, 1.891, 0, 0.047, 0.069, 0.352, p.nickel, { shape: 'seat' });
          trim.box(side * 0.512, 1.886, 0, 0.057, 0.932, 0.869, p.zinc);
          trim.box(0, 1.951, side * 0.415, 0.502, 0.257, 0.049, p.sun, { shape: 'seat' });
          trim.box(0, 1.941, side * 0.449, 0.274, 0.102, 0.033, p.slate, {
            shape: 'oldPaint',
            ry: side === 1 ? 0 : Math.PI,
          });
        }
      }
    }
  }
}

export function portCranes(city: Frame) {
  for (const id of ['este', 'oeste'] as const) {
    const { x, z, turn } = cranes[id];
    const crane = city.at(x, 0, z, turn);
    const color = id === 'este' ? p.red : p.sun;
    legs(crane, color);
    armature(crane, id, color);
    cargo(crane);
    craneDesk(city, id);
  }
}
