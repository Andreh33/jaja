import { Group, Mesh, MeshStandardMaterial, type Raycaster, type Scene, type WebGLRenderer } from 'three';
import { Coachwork, type XYZ, mix, points, sine, PI } from './vehicles-kit';
import { type Measures, type Finishes, carbon, piano, SIDES } from './vehicles-body';
import { bevel, cockpitFinishes, print, type CoachPaint } from './vehicles-trim';
import { driverDash } from './vehicles-dashboard';
import { steeringWheel } from './vehicles-helm';
import { rearView } from './vehicles-mirrors';
import { windscreen } from './vehicles-rain';

export type CockpitHook = {
  set: (active: boolean) => void;
  hit: (ray: Raycaster) => 'horn' | 'gps' | null;
  update: (renderer: WebGLRenderer, scene: Scene, t: number) => void;
};

function upholstery(c: Coachwork, f: CoachPaint, golf: boolean, passenger: boolean) {
  // The portion of the front seats that can be seen from the driver's
  // eye. Reuse the grain, perforation and thread finishes of the wheel.
  const level = (golf ? 0.908 : 0.986) - 0.297;
  for (const d of SIDES) {
    if (passenger && d < 0) continue;
    const z = d * 0.469;
    const cushion = (u: number, v: number, r = 0): XYZ => {
      const w = 2 * u - 1;
      const bolster = 0.041 * Math.abs(w) ** 3;
      return [
        -0.251 + 0.471 * v - 0.023 * w * w,
        level + 0.083 + 0.04 * (v - 0.5) + bolster + 0.009 * sine(v * PI) + 0.0023 * sine(v * PI * 11) + r,
        z + w * 0.232 * (1 - 0.09 * v),
      ];
    };
    c.patch(f.leather, 18, 14, (u, v) => cushion(u, v), d > 0);
    c.patch(f.rim, 13, 16, (u, v) => cushion(0.166 + 0.668 * u, 0.05 + v * 0.901, 0.001));
    for (let i = 1; i < 6; i++)
      c.line(
        f.black,
        points(12, (u) => cushion(0.171 + 0.658 * u, 0.057 + i * 0.145, 0.002)),
        0.00179,
        12,
      );
    for (const edge of [0, 1]) {
      const flank = (u: number, v: number): XYZ => {
        const p = cushion(edge, u);
        return [
          p[0],
          p[1] - 0.069 * v + 0.004 * sine(PI * v),
          p[2] + (2 * edge - 1) * (0.034 * sine(v * PI * 0.52)),
        ];
      };
      c.patch(f.leather, 14, 4, flank, edge === 1);
      const thread = golf ? '#76797f' : '#a52b23';
      for (const row of [0.032, 0.052]) {
        c.line(
          f.trim,
          points(14, (u) => cushion(edge ? 1 - row : row, u, 0.0014)),
          0.001,
          14,
          false,
          thread,
        );
      }
    }
    c.patch(f.leather, 16, 6, (u, v) => {
      const p = cushion(u, 1);
      return [p[0] + 0.039 * sine(v * PI * 0.55), p[1] - 0.077 * v, p[2]];
    });
    // Close the join between the wrap-around shoulder and the heavier
    // side bolster. The buckle sits in the gap beside the centre tunnel.
    for (const k of SIDES) {
      const edge = (u: number, v: number): XYZ => {
        const y = level + 0.297 + 0.623 * (v - 0.5);
        const outer = 0.292 * (1 - 0.18 * v);
        const lip = -0.044 - 0.213 * v + 0.015 * sine(PI * v);
        return [
          mix(lip, lip - 0.134 + 0.061 * v, u),
          mix(y, y - 0.071 * (2 * v - 1), u),
          z + k * mix(outer, 0.239 - 0.031 * v, u) + k * 0.029 * sine(PI * u),
        ];
      };
      c.patch(f.leather, 8, 12, edge, k < 0);
      c.line(
        f.black,
        points(12, (u) => edge(0.028, u)),
        0.002,
        12,
      );
      c.line(
        f.trim,
        points(12, (u) => edge(0.072, u)),
        0.001,
        12,
        false,
        golf ? '#76797f' : '#a52b23',
      );
    }
    bevel(c, f.black, [0.053, 0.125, 0.043], [-0.136, level + 0.093, d * 0.182], 0.012, [0, 0, -0.224]);
    bevel(c, f.trim, [0.038, 0.017, 0.031], [-0.122, level + 0.152, d * 0.18], 0.005, [0, 0, -0.224], '#d42537');
  }
}

function surround(c: Coachwork, m: Measures, f: CoachPaint, passenger: boolean) {
  const { golf, side, cell, belt } = m;
  // Join the interior edge of each door to the bottom of its window.
  for (const d of SIDES) {
    c.patch(
      f.dark,
      24,
      3,
      (u, v) => {
        const x = -1.42 + 2.486 * u;
        const p = side(x, belt(x), d, -0.012);
        return [x, p[1] - 0.016 * v, d * (Math.abs(p[2]) - 0.091 * v)];
      },
      d < 0,
      carbon,
    );
    c.patch(
      f.dark,
      24,
      4,
      (u, v) => {
        const x = -1.42 + 2.486 * u;
        const p = side(x, belt(x), d, -0.107);
        return [x, p[1] - 0.016 - v * 0.57, p[2]];
      },
      d < 0,
      '#1c1e22',
    );
    // Velvet-finished A and B pillars, including the concealed belt anchor.
    const pillar = (u: number, v: number): XYZ => {
      const x = 0.327 + 0.951 * u;
      const p = cell(x, 0.891 + v * 0.107, d, -0.025);
      p[1] -= 0.011;
      return p;
    };
    c.patch(f.dark, 18, 4, pillar, d < 0, carbon);
    c.patch(f.leather, 5, 10, (u, v) => cell(-0.521 + u * 0.129, v, d, -0.046));
    const sash = (u: number, v: number): XYZ => {
      const x = 0.336 + 0.941 * u;
      return m.top(x, d * (0.913 + 0.088 * v), -0.024 - 0.011 * v - 0.019 * sine(PI * v));
    };
    c.patch(f.leather, 21, 6, sash, d > 0);
    c.line(
      f.black,
      points(22, (u) => sash(u, 0)),
      0.011,
      22,
    );
    c.patch(
      f.black,
      22,
      3,
      (u, v) => {
        const p = sash(u, 1);
        const q = pillar(u, 0);
        return [mix(p[0], q[0], v), mix(p[1], q[1], v), mix(p[2], q[2], v)];
      },
      d < 0,
    );
    bevel(c, f.black, [0.106, 0.102, 0.049], [-0.449, 1.321, d * 0.769], 0.021);
    c.line(
      f.satin,
      [
        [-0.478, 1.326, d * 0.745],
        [-0.459, 1.293, d * 0.741],
        [-0.419, 1.327, d * 0.745],
      ],
      0.007,
      7,
    );
    c.patch(
      f.dark,
      4,
      14,
      (u, v) => [-0.437 - 0.119 * v + 0.056 * u, 1.321 - 0.687 * v - 0.014 * u, d * (0.729 - 0.049 * v)],
      false,
      '#212227',
    );
    // The full sill wraps over the bare metal and seals against both posts.
    const sill = (u: number, v: number): XYZ => {
      const x = -0.552 + 1.512 * u;
      return [x, belt(x) + 0.021 - 0.152 * v, d * (0.792 + 0.017 * v + 0.015 * u)];
    };
    c.patch(f.leather, 18, 4, sill, d > 0);
    c.patch(
      f.leather,
      18,
      5,
      (u, v) => {
        const p = sill(u, 0);
        return [p[0], p[1] + 0.014 * v + 0.006 * sine(PI * v), d * (Math.abs(p[2]) + 0.116 * v)];
      },
      d > 0,
    );
    c.line(
      f.black,
      points(22, (u) => {
        const a = sill(u, 0);
        return [a[0], a[1] + 0.011, d * (Math.abs(a[2]) + 0.107)];
      }),
      0.009,
      22,
    );
    // Moulded sail panel with a perforated tweeter at the mirror stalk.
    const corner = (u: number, v: number): XYZ => {
      const x = 0.618 + 0.236 * u * (1 - v) + v * 0.117;
      return [
        x,
        belt(x) + 0.019 + v * (golf ? 0.15 : 0.159),
        d * (0.804 + 0.064 * u - 0.014 * v - 0.033 * sine(PI * u) * (1 - v)),
      ];
    };
    c.patch(f.rim, 13, 9, corner, d > 0);
    for (const edge of [0, 1])
      c.patch(f.black, 8, 2, (u, v) => {
        const p = corner(edge, u);
        p[2] = mix(p[2], d * (0.912 - 0.047 * u), v);
        return p;
      });
    c.line(
      f.black,
      points(12, (u) => corner(0, u)),
      0.006,
      12,
    );
    c.line(
      f.black,
      points(12, (u) => corner(1, u)),
      0.006,
      12,
    );
    const trim = (u: number): XYZ => [
      0.047 + 0.512 * u,
      0.975 + 0.02 * u + 0.031 * u * u,
      d * (0.793 + 0.009 * u),
    ];
    c.patch(f.black, 12, 6, (u, v) => {
      const p = trim(u);
      return [p[0], p[1] - 0.073 * v, d * (Math.abs(p[2]) + 0.028 * v)];
    });
    c.line(f.satin, points(12, trim), 0.006, 12);
    c.line(
      golf ? f.whiteInk : f.blueInk,
      points(12, (u) => {
        const p = trim(u);
        p[1] -= 0.006;
        return p;
      }),
      0.001,
      12,
    );
    // A recessed pull and its surround form one pocket. Bring the
    // chrome grip out towards the occupant, not into the door skin.
    const inset = (u: number, v: number, pad = 0): XYZ => {
      const a = PI * 2 * u;
      const shape = (t: number) => Math.sign(t) * Math.abs(t) ** 0.42;
      const h = shape(Math.sin(a)),
        w = shape(Math.cos(a));
      const rim = 0.048 + 0.011 * w;
      const depth = 0.776 + 0.037 * (1 - v * v) + pad;
      return [0.198 + v * (0.159 * w - 0.021 * h), 0.888 + rim * h * v, d * depth];
    };
    c.patch(f.black, 32, 5, inset, d > 0);
    c.line(f.satin, points(32, (u) => inset(u, 1)).slice(0, -1), 0.005, 32, true);
    c.line(f.black, points(32, (u) => inset(u, 0.948)).slice(0, -1), 0.006, 32, true);
    const grip = (u: number, v: number, raise = 0): XYZ => {
      const elbow = 0.5 + 0.5 * Math.tanh((u - 0.812) * 12);
      return [
        0.103 + u * 0.211,
        0.866 + 0.047 * elbow + v * 0.015,
        d * (0.769 - 0.018 * sine(PI * u) + 0.022 * elbow - raise),
      ];
    };
    c.patch(f.bright, 20, 3, (u, v) => grip(u, v), d < 0, '#a8b1bc');
    c.line(
      f.satin,
      points(18, (u) => grip(u, 0)),
      0.005,
      18,
    );
    c.line(
      f.bright,
      points(18, (u) => grip(u, 1)),
      0.003,
      18,
      false,
      '#adb9cd',
    );
    for (const edge of [0, 1]) c.patch(f.satin, 2, 2, (u, v) => grip(edge, u, -v * 0.028));
    // Door cards have a soft upper roll and a flush switch recess.
    bevel(c, f.leather, [0.632, 0.121, 0.173], [0.141, 0.753, d * 0.765], 0.048, [0, 0, 0.026]);
    c.line(
      f.black,
      [
        [0.036, 0.805, d * 0.695],
        [0.311, 0.81, d * 0.695],
        [0.42, 0.817, d * 0.707],
      ],
      0.004,
      8,
    );
    c.line(
      f.satin,
      [
        [0.046, 0.803, d * 0.694],
        [0.312, 0.808, d * 0.694],
        [0.42, 0.815, d * 0.706],
      ],
      0.0016,
      8,
    );
    const count = d < 0 ? 2 : 1;
    bevel(c, f.gloss, [count * 0.059 + 0.019, 0.016, 0.093], [0.352 - 0.029 * count, 0.817, d * 0.749], 0.007);
    for (let i = 0; i < count; i++) {
      const xx = 0.323 - i * 0.059;
      for (const row of d < 0 ? [-1, 1] : [0]) {
        const zz = d * 0.749 + 0.019 * row;
        bevel(c, f.black, [0.052, 0.014, 0.033], [xx, 0.831, zz], 0.004, [0, 0, -0.116]);
        bevel(c, f.satin, [0.007, 0.014, 0.032], [xx - 0.022, 0.834, zz], 0.003, [0, 0, -0.116]);
        c.line(
          f.whiteInk,
          [
            [xx - 0.005, 0.839, zz - 0.007],
            [xx + 0.007, 0.838, zz - 0.005],
            [xx + 0.007, 0.838, zz + 0.006],
            [xx - 0.005, 0.839, zz + 0.006],
          ],
          0.00088,
          3,
        );
      }
    }
    const speaker = (u: number, v: number): XYZ => {
      const a = PI * 2 * u;
      return [0.371 + Math.cos(a) * 0.143 * v, 0.589 + Math.sin(a) * 0.109 * v, d * (0.778 + 0.024 * v * v)];
    };
    c.patch(f.rim, 24, 5, speaker, d > 0);
    c.line(f.satin, points(24, (u) => speaker(u, 1)).slice(0, -1), 0.004, 24, true);
  }
  // A continuous headliner bridges the inner glass seals. The folded
  // sunshades and light cluster are visible when looking up from the seat.
  const ceiling = (u: number, v: number) => m.top(-1.789 + 2.151 * u, 2 * v - 1, -0.027);
  c.patch(f.leather, 22, 14, ceiling);
  for (const d of SIDES) {
    c.patch(
      f.black,
      24,
      3,
      (u, v) => {
        const x = -1.783 + 2.149 * u;
        const p = m.top(x, d, -0.026);
        const q = m.cell(x, 0.89, d, -0.031);
        return [mix(p[0], q[0], v), mix(p[1], q[1], v), mix(p[2], q[2], v)];
      },
      d > 0,
    );
    c.line(
      f.black,
      points(20, (u) => cell(-1.69 + 2.021 * u, 0.895, d, -0.022)),
      0.013,
      20,
    );
    const y = golf ? 1.612 : 1.602;
    bevel(c, f.black, [0.192, 0.031, 0.416], [0.169, y, d * 0.386], 0.015, [d * -0.098, 0, -0.139]);
    bevel(c, f.leather, [0.164, 0.019, 0.387], [0.166, y - 0.018, d * 0.386], 0.008, [d * -0.098, 0, -0.139]);
    bevel(c, f.trim, [0.09, 0.009, 0.176], [0.163, y - 0.031, d * 0.368], 0.004, [d * -0.098, 0, -0.139], carbon);
    c.line(
      f.black,
      [
        [0.228, y - 0.018, d * 0.209],
        [0.244, y - 0.022, d * 0.207],
        [0.247, y - 0.023, d * 0.178],
        [0.228, y - 0.018, d * 0.175],
      ],
      0.005,
      7,
    );
    const grab = golf ? 1.578 : 1.603;
    for (const x of [-0.208, 0.058]) {
      bevel(c, f.black, [0.046, 0.049, 0.047], [x, grab + 0.03, d * 0.663], 0.017);
    }
    c.line(
      f.leather,
      [
        [-0.208, grab + 0.023, d * 0.663],
        [-0.193, grab, d * 0.641],
        [-0.131, grab - 0.004, d * 0.635],
        [0.031, grab, d * 0.639],
        [0.058, grab + 0.023, d * 0.663],
      ],
      0.014,
      15,
    );
  }
  const lampY = golf ? 1.597 : 1.592;
  bevel(c, f.black, [0.265, 0.053, 0.299], [0.241, lampY, 0], 0.022, [0, 0, -0.141]);
  bevel(c, f.leather, [0.183, 0.029, 0.245], [0.228, lampY - 0.025, 0], 0.012, [0, 0, -0.141]);
  for (const d of SIDES) {
    bevel(c, f.rim, [0.075, 0.024, 0.026], [0.231, lampY - 0.036, d * 0.069], 0.012);
    bevel(c, f.whiteInk, [0.053, 0.009, 0.039], [0.186, lampY - 0.042, d * 0.068], 0.004);
  }
  // Carpeting, tunnels and all three pedal pads under the dash.
  c.patch(f.dark, 12, 4, (u, v) => [-0.352 + 1.846 * u, 0.41, (v - 0.5) * 1.78], false, '#0d1014');
  c.patch(f.dark, 12, 4, (u, v) => [0.767, 0.385 + 0.565 * v, (u - 0.5) * 1.78], true, '#0d1014');
  for (const z of [-0.61, -0.459, -0.33]) {
    c.line(
      f.black,
      [
        [0.648, 0.677, z],
        [0.568, 0.615, z],
        [0.536, 0.519, z],
      ],
      0.014,
      6,
    );
    const gas = z > -0.4;
    bevel(c, f.black, [0.025, gas ? 0.108 : 0.079, gas ? 0.045 : 0.083], [0.529, 0.509, z], 0.007, [0, 0, -0.35]);
    for (let i = 0; i < 5; i++) {
      const delta = (i - 2) * 0.012;
      bevel(c, f.satin, [0.004, 0.003, gas ? 0.033 : 0.071], [0.514 + 0.35 * delta, 0.51 + delta, z], 0.001);
    }
  }
  // A rear-facing shell prevents reversed writing on the display card.
  if (!golf && !passenger) {
    const tag = print(c, 'vehicle-tag', 408, 298, (ctx) => {
      ctx.fillStyle = '#d3d5d3';
      ctx.fillRect(0, 0, 408, 298);
      ctx.fillStyle = '#122040';
      ctx.fillRect(9, 9, 390, 280);
      ctx.fillStyle = '#f3454c';
      ctx.fillRect(11, 97, 386, 5);
      ctx.font = 'italic 700 58px Arial';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'white';
      ctx.fillText('Autos RS', 204, 72);
      ctx.font = 'bold 54px Arial';
      ctx.fillText('KUGA', 204, 183);
      ctx.font = '500 33px Arial';
      ctx.fillStyle = '#a1cffb';
      ctx.fillText('MONTIJO', 204, 252);
    });
    c.patch(tag, 4, 4, (u, v) => [0.971 - 0.151 * v, 1.128 + 0.187 * v, 0.339 + 0.241 * u - 0.038 * v]);
  }
}

export function cockpit(
  base: Coachwork,
  world: Group,
  m: Measures,
  f: Finishes,
  steering: Group,
  traffic?: Group,
): CockpitHook {
  const c = new Coachwork(base.studio, base.prefix + '/driver');
  const inside = new Group();
  inside.name = 'Habitáculo';
  world.add(inside);
  const mats = cockpitFinishes(c, f);
  const oldRim = steering.children.slice();
  const { grip, horn } = steeringWheel(new Coachwork(c.studio, c.prefix + '/wheel'), mats, m.golf, steering);
  surround(c, m, mats, !!traffic);
  upholstery(c, mats, m.golf, !!traffic);
  if (traffic) windscreen(c, m, inside, traffic);
  const oldDash = world.getObjectByName('Salpicadero');
  const indicators = driverDash(c, mats, traffic ?? world, m.golf, inside);
  let now = 0,
    honk = -1;
  base.studio.turns.push((t) => {
    now = t;
    if (!inside.visible) return;
    const phase = Math.min(1, Math.max(0, (t - honk) / 0.276));
    horn.position.x = phase === 1 ? 0 : 0.013 * sine(PI * Math.sqrt(phase));
    indicators.tick(t);
  });
  const x = 0.344,
    y = m.golf ? 1.427 : 1.463,
    z = -0.044;
  c.rounded(f.dark, [0.04, 0.11, 0.286], 2, 0.015, [x + 0.023, y, z], [0, -0.249, 0], piano);
  c.line(
    mats.black,
    [
      [0.372, y + 0.16, 0],
      [0.44, y + 0.122, 0],
      [0.381, y + 0.029, z],
    ],
    0.032,
    8,
    false,
    carbon,
  );
  const mirror = new Group();
  inside.add(mirror);
  const glass = new Coachwork(c.studio, c.prefix + '/rear');
  const update = rearView(glass, world, mirror, m.golf, !!traffic);
  glass.finish(mirror);
  c.finish(inside);
  const display = inside.children.find((obj) => obj instanceof Mesh && obj.material === indicators.radio);
  return {
    hit: (ray) => {
      if (!inside.visible || base.studio.disposed) return null;
      horn.updateWorldMatrix(true, true);
      if (ray.intersectObject(horn, true).length) {
        honk = now;
        horn.position.x = 0.006;
        return 'horn';
      }
      if (display && world.userData.gear !== 'R') {
        display.updateWorldMatrix(true, false);
        if (ray.intersectObject(display, false).length) {
          indicators.toggle();
          return 'gps';
        }
      }
      return null;
    },
    set: (active: boolean) => {
      inside.visible = active;
      if (active) indicators.start(base.studio.time.value);
      else {
        horn.position.x = 0;
        honk = -1;
      }
      if (oldDash) oldDash.visible = !active;
      for (const obj of oldRim) obj.visible = !active;
      grip.visible = active;
      const glazing = f.glass as MeshStandardMaterial;
      glazing.opacity = active ? 0.084 : traffic ? 1 : 0.361;
      if (traffic && glazing.transparent !== active) {
        glazing.transparent = active;
        glazing.depthWrite = !active;
        glazing.needsUpdate = true;
      }
    },
    update,
  };
}
