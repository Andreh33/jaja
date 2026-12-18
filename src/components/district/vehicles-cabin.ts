import { CylinderGeometry, DoubleSide, Group, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { Coachwork, type XYZ, mix, PI, TAU, cosine, sine, points } from './vehicles-kit';
import { ovalScript } from './vehicles-markings';
import { type Measures, type Finishes, carbon, nickel, piano, SIDES, silver } from './vehicles-body';

function stool(c: Coachwork, f: Finishes, golf: boolean, rear: boolean, d: number) {
  const z = (rear ? 0.442 : 0.469) * d;
  const x = rear ? -1.078 : -0.278;
  const y = (golf ? 0.908 : 0.986) + (rear ? 0.046 : 0);
  const tilt = rear ? 0.197 : 0.213;
  const leather = golf ? '#11151a' : '#17191d',
    fabric = golf ? '#252529' : '#2e2d31';
  const thread = golf ? '#b8b6b5' : '#a83932';
  const width = rear ? 0.312 : 0.292;
  const rise = rear ? 0.494 : 0.623;
  const point = (u: number, v: number, raise = 0): XYZ => {
    const col = 2 * u - 1;
    const rib = 0.058 * Math.pow(Math.abs(col), 3);
    const padding = 0.015 * sine(PI * v);
    return [
      x + 0.088 - 0.5 * tilt * (2 * v - 1) + rib + padding + raise,
      y + (v - 0.5) * rise,
      z + col * width * (1 - 0.18 * v),
    ];
  };
  c.rounded(f.dark, [0.194, rise, 0.51], 2, 0.079, [x, y, z], [0, 0, tilt], leather);
  c.patch(f.dark, 8, 7, (u, v) => point(u, v), false, leather);
  c.patch(f.dark, 6, 6, (u, v) => point(0.184 + u * 0.631, 0.051 + v * 0.834, 0.004), false, fabric);
  for (const k of SIDES) {
    c.rounded(
      f.dark,
      [0.211, rise * 0.873, 0.097],
      1,
      0.047,
      [x + 0.015, y - 0.009, z + k * width * 0.844],
      [0, 0, tilt],
      leather,
    );
    if (!rear)
      c.line(
        f.trim,
        points(6, (u) => point(0.501 + k * 0.346, 0.103 + u * 0.793, 0.012)),
        0.0025,
        7,
        false,
        thread,
      );
  }
  for (const v of [0.201, 0.348, 0.51, 0.685, 0.82]) {
    c.patch(f.trim, 5, 1, (u, t) => point(0.184 + 0.631 * u, v + 0.006 * t, 0.005), false, carbon);
  }
  if (!rear)
    c.rounded(f.dark, [0.584, 0.168, 0.573], 1, 0.074, [x + 0.238, y - 0.297, z], [0, 0, 0.079], leather);
  const headY = rear ? y + 0.338 : y + 0.447;
  const headX = x - (rear ? 0.069 : 0.129);
  for (const k of SIDES)
    c.mesh(
      f.bright,
      new CylinderGeometry(0.011, 0.011, 0.147, 8),
      [headX, headY - 0.145, z + k * 0.081],
      [0, 0, tilt],
      [1, 1, 1],
      nickel,
    );
  const pad = (u: number, v: number, extra = 0): XYZ => {
    const a = TAU * u,
      t = PI * (v - 0.5);
    const sq = (b: number) => Math.sign(b) * Math.abs(b) ** 0.531;
    const dy = sq(sine(t));
    const dx = sq(cosine(t));
    return [
      headX + 0.036 * dy + dx * sq(cosine(a)) * (0.089 + extra),
      headY + dy * ((rear ? 0.099 : 0.124) + extra),
      z + dx * sq(sine(a)) * (0.147 + extra) * (1 - 0.085 * dy),
    ];
  };
  c.patch(f.dark, 18, 8, pad, false, leather);
  if (!rear)
    for (const d of SIDES) {
      c.line(
        f.dark,
        points(10, (u) => pad(0.5 + d * 0.319, u, 0.0015)),
        0.0025,
        10,
        false,
        '#222327',
      );
      c.line(
        f.trim,
        points(10, (u) => pad(0.5 + d * 0.339, u, 0.0017)),
        0.001,
        10,
        false,
        golf ? '#37383d' : '#731f1c',
      );
    }
}

function screen(c: Coachwork, golf: boolean) {
  return c.studio.material('vehicle/console/' + golf, () => {
    const map = c.studio.texture('veh/console/' + golf, 256, 144, (ctx) => {
      ctx.fillStyle = '#06102b';
      ctx.fillRect(0, 0, 256, 144);
      if (golf) {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = ['#0994cb', '#2f99a1', '#e9922f', '#e94632', '#1c9587', '#2769b5'][i];
          ctx.fillRect(19 + (i % 3) * 78, 13 + Math.floor(i / 3) * 63, 64, 49);
          ctx.fillStyle = '#f0f3f5';
          ctx.fillRect(31 + (i % 3) * 78, 51 + Math.floor(i / 3) * 63, 37, 2);
        }
      } else {
        const bloom = ctx.createRadialGradient(122, 76, 5, 122, 76, 116);
        bloom.addColorStop(0, '#5087dc');
        bloom.addColorStop(1, '#111a47');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, 256, 144);
        ctx.strokeStyle = '#fffded';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(128, 74, 63, 29, 0, 0, TAU);
        ctx.stroke();
        ovalScript(ctx, 128, 74, 114);
      }
    });
    return new MeshStandardMaterial({
      map,
      emissive: '#ffffff',
      emissiveMap: map,
      emissiveIntensity: 1.04,
      side: DoubleSide,
    });
  });
}

function dashboard(c: Coachwork, m: Measures, f: Finishes) {
  const { golf } = m;
  const y = golf ? 0.952 : 1.007;
  const top = (z: number) => y + 0.046 - 0.041 * z * z + 0.077 * Math.exp(-Math.pow((z + 0.464) * 4.91, 2));
  const dash = (u: number, v: number, r = 0): XYZ => {
    const z = (u - 0.5) * 1.749;
    return [0.475 + 0.06 * v + 0.037 * z * z - r, y - 0.212 + v * (top(z) - y + 0.212), z];
  };
  c.patch(f.trim, 22, 4, (u, v) => dash(u, v), true, '#20242c');
  c.patch(
    f.dark,
    22,
    4,
    (u, v) => {
      const start = dash(u, 1);
      return [mix(start[0], 1.254, v), start[1] - 0.028 * v, start[2]];
    },
    false,
    '#30353d',
  );
  c.patch(f.bright, 22, 1, (u, v) => dash(u, 0.582 + 0.042 * v, 0.005), true, '#a4a8a9');
  for (const k of SIDES) {
    for (let i = 0; i < 4; i++)
      c.patch(
        f.trim,
        5,
        1,
        (u, v) => dash(0.5 + k * 0.387 + 0.08 * (u - 0.5), 0.628 + 0.067 * i + 0.045 * v, 0.008),
        true,
        piano,
      );
    c.rounded(f.trim, [0.081, 0.182, 0.098], 1, 0.018, [0.497, y + 0.003, k * 0.163], [0, 0, 0], piano);
    for (let j = 0; j < 3; j++) {
      c.line(
        f.bright,
        [
          [0.448, y + 0.058 * j - 0.056, k * 0.114],
          [0.448, y + 0.058 * j - 0.056, k * 0.213],
        ],
        0.005,
        2,
        false,
        nickel,
      );
    }
    const a = 2.21 * k;
    c.mesh(
      f.bright,
      new CylinderGeometry(0.024, 0.024, 0.022, 12),
      [0.442, y - 0.106, k * 0.119],
      [0, 0, PI / 2],
      [1, 1, 1],
      silver,
    );
    c.mesh(
      f.trim,
      new CylinderGeometry(0.017, 0.017, 0.024, 12),
      [0.439, y - 0.106, k * 0.119],
      [0, 0, PI / 2],
      [1, 1, 1],
      piano,
    );
    c.line(
      f.lamp,
      [
        [0.421, y - 0.106 + 0.017 * sine(a), k * 0.119 + 0.017 * cosine(a)],
        [0.421, y - 0.106 + 0.011 * sine(a), k * 0.119 + 0.011 * cosine(a)],
      ],
      0.0025,
      1,
    );
  }
  for (const d of SIDES) {
    const cx = 0.519,
      cy = y - 0.006,
      z = -0.472 + d * 0.081;
    c.mesh(
      f.trim,
      new CylinderGeometry(0.075, 0.075, 0.025, 20),
      [cx, cy, z],
      [0, 0, PI / 2],
      [1, 1, 1],
      '#132953',
    );
    c.mesh(
      f.bright,
      new TorusGeometry(0.075, 0.005, 4, 24),
      [cx - 0.018, cy, z],
      [0, PI / 2, 0],
      [1, 1, 1],
      nickel,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      c.patch(f.lamp, 1, 1, (u, v) => [
        cx - 0.022,
        cy + (0.054 + v * 0.011) * sine(a + 0.065 * u),
        z + (0.054 + v * 0.011) * cosine(a + 0.065 * u),
      ]);
    }
    c.line(
      f.red,
      [
        [cx - 0.021, cy, z],
        [cx - 0.021, cy + 0.031, z + d * 0.041],
      ],
      0.003,
      2,
    );
  }
  const screenY = golf ? y - 0.047 : y + 0.091,
    sx = golf ? 0.414 : 0.471;
  c.rounded(f.trim, [0.047, 0.151, 0.277], 1, 0.017, [sx, screenY, 0], [0, 0, 0.122], piano);
  c.patch(screen(c, golf), 2, 2, (u, v) => [
    sx - 0.03 - (v - 0.5) * 0.021,
    screenY + (v - 0.5) * 0.13,
    (u - 0.5) * 0.245,
  ]);
  c.rounded(f.trim, [0.754, 0.205, 0.28], 1, 0.055, [0.07, 0.57, 0], [0, 0, 0.069], '#292e35');
  c.rounded(f.bright, [0.236, 0.035, 0.191], 1, 0.023, [0.203, 0.684, 0], [0, 0, 0.068], nickel);
  c.mesh(
    f.trim,
    new CylinderGeometry(0.024, 0.065, 0.132, 10),
    [0.203, 0.749, 0],
    [0, 0, 0.155],
    [1, 1, 1],
    piano,
  );
  c.mesh(f.bright, new SphereGeometry(0.041, 10, 7), [0.194, 0.82, 0], [0, 0, 0], [1, 1.3, 1], nickel);
}

function driverControls(c: Coachwork, world: Group, m: Measures, f: Finishes) {
  const y = m.golf ? 0.931 : 0.997;
  c.mesh(
    f.trim,
    new CylinderGeometry(0.059, 0.068, 0.271, 16),
    [0.442, y - 0.058, -0.47],
    [0, 0, 1.291],
    [1, 1, 1],
    carbon,
  );
  const wheel = new Group();
  world.add(wheel);
  wheel.name = 'Dirección';
  wheel.position.set(0.325, y, -0.47);
  wheel.rotation.set(0, 0, -0.257, 'ZXY');
  // A separate origin along the column keeps the wheel inside the cockpit while it turns.
  const path = points(48, (u) => [0, Math.max(-0.165, sine(TAU * u) * 0.181), cosine(TAU * u) * 0.181]);
  const w = new Coachwork(c.studio, c.prefix + '/steering');
  w.line(f.trim, path.slice(0, -1), 0.021, 42, true, '#151921');
  w.rounded(f.trim, [0.076, 0.124, 0.189], 2, 0.039, [0, 0, 0], [0, 0, 0], '#2d323d');
  for (const k of SIDES) {
    w.line(
      f.trim,
      [
        [0, 0.003, k * 0.082],
        [0, 0.004, k * 0.17],
      ],
      0.023,
      3,
      false,
      carbon,
    );
    w.line(
      f.bright,
      [
        [0, -0.027, k * 0.077],
        [0, -0.153, k * 0.051],
      ],
      0.014,
      4,
      false,
      nickel,
    );
  }
  w.mesh(
    f.bright,
    new CylinderGeometry(0.022, 0.022, 0.01, 12),
    [-0.039, 0, 0],
    [0, 0, PI / 2],
    [1, 1, m.golf ? 1 : 1.86],
    silver,
  );
  w.finish(wheel);
  return wheel;
}

export function cabin(c: Coachwork, world: Group, m: Measures, f: Finishes, passenger = false) {
  for (const d of SIDES) {
    if (!passenger || d > 0) stool(c, f, m.golf, false, d);
    stool(c, f, m.golf, true, d);
    c.rounded(f.dark, [1.562, 0.357, 0.076], 1, 0.035, [0, 0.754, d * 0.864], [0, 0, 0], carbon);
    c.patch(f.dark, 3, 7, (u, v) => m.cell(-0.518 + 0.119 * u, v, d, -0.021), d < 0, carbon);
    c.line(
      f.dark,
      points(9, (t) => m.cell(-0.453, t, d, -0.047)),
      0.018,
      9,
      false,
      '#1c1e22',
    );
  }
  c.rounded(f.dark, [0.249, 0.395, 1.523], 1, 0.094, [-1.137, 0.836, 0], [0, 0, 0.202], carbon);
  c.rounded(f.dark, [0.15, 0.168, 0.258], 1, 0.048, [-1.147, 1.249, 0], [0, 0, 0], '#13161b');
  // Replace only the distant dashboard when looking through the driver's eyes.
  const fascia = new Group();
  fascia.name = 'Salpicadero';
  const low = new Coachwork(c.studio, c.prefix + '/dash');
  dashboard(low, m, f);
  low.finish(fascia);
  world.add(fascia);
  const mount = m.top(0.472, 0);
  const y = m.golf ? 1.427 : 1.463;
  c.rounded(f.dark, [0.144, 0.052, 0.122], 1, 0.012, [0.467, mount[1] - 0.023, 0], [0, 0, -0.487], piano);
  c.line(
    f.trim,
    [
      [0.483, mount[1] - 0.024, 0],
      [0.367, y, -0.044],
    ],
    0.019,
    3,
    false,
    carbon,
  );
  c.rounded(f.trim, [0.061, 0.101, 0.267], 2, 0.027, [0.392, y, -0.044], [0, -0.249, 0], carbon);
  c.rounded(f.bright, [0.011, 0.078, 0.24], 1, 0.008, [0.357, y, -0.044], [0, -0.249, 0], '#7396ae');
  return driverControls(c, world, m, f);
}
