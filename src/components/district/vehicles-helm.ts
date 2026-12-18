import { Group } from 'three';
import { Coachwork, type XYZ, mix, PI, TAU, cosine, sine, points, smooth } from './vehicles-kit';
import { type CoachPaint, bevel, disc, face, print } from './vehicles-trim';

import { ovalScript } from './vehicles-markings';

const sides = [-1, 1] as const;

function rim(c: Coachwork, f: CoachPaint, golf: boolean) {
  const outer = (angle: number, roll: number, inset = 0): XYZ => {
    const a = cosine(angle),
      b = sine(angle);
    const grip = 1 - smooth((Math.abs(b - 0.22) - 0.053) / 0.262);
    const core = golf ? 0.18 : 0.179;
    const tube = 0.019 + 0.005 * grip + inset;
    const r = tube * cosine(roll);
    const base = core * b;
    const flat = golf ? -0.162 : -0.171;
    const y = base <= flat ? flat : base;
    const corner = smooth((flat - base + 0.007) / 0.032);
    return [
      tube * 1.17 * sine(roll) - 0.003 * grip,
      y + mix(b, -1, corner) * r,
      (core + r * (1 - corner * 0.351)) * a,
    ];
  };
  const theta = (u: number) => (u - 0.5) * TAU;
  const elbow = 0.717;
  const borders = [-PI, -PI + elbow, -elbow, elbow, PI - elbow, PI];
  for (let i = 0; i < 5; i++) {
    const lo = borders[i],
      hi = borders[i + 1];
    const fn = (u: number, v: number) => outer(mix(lo, hi, u), theta(v));
    c.patch((golf ? i % 2 === 1 : i % 2 === 0) ? f.rim : f.leather, Math.ceil(24 * (hi - lo)), 15, fn);
    if (i > 0)
      c.line(f.trim, points(18, (v) => outer(lo, theta(v), 0.0004)).slice(0, -1), 0.001, 18, true, '#060709');
  }
  // Twin saddle stitch follows the inside curve, never the wheel's centre.
  for (const thread of [0.115, 0.146]) {
    const path = (u: number) => outer(u * TAU, theta(thread), 0.0008);
    c.line(f.black, points(108, path).slice(0, -1), 0.00156, 108, true);
  }
  for (let i = 0; i < 152; i++) {
    const a = (TAU * i) / 152;
    c.patch(
      f.trim,
      1,
      1,
      (u, v) => outer(a + u * 0.026, theta(0.13 + v * 0.014), 0.002),
      false,
      golf ? '#818388' : '#a92622',
    );
  }
}

function hub(c: Coachwork, f: CoachPaint, golf: boolean) {
  const pad = (u: number, v: number, raise = 0): XYZ => {
    const a = TAU * u,
      t = cosine(a),
      b = sine(a);
    const k = golf ? 0.631 : 0.738;
    const flat = Math.sign(t) * Math.pow(Math.abs(t), k);
    const flank = t * 0.2 + 0.8 * flat;
    const height = Math.sign(b) * Math.pow(Math.abs(b), k);
    const scale = 0.093 + 0.023 * height;
    return [-0.049 + 0.021 * v ** 3.8 - raise, (0.072 * height - 0.021) * v - 0.008, flank * v * scale];
  };
  c.patch(f.leather, 50, 6, (u, v) => pad(u, v), false);
  c.patch(f.black, 50, 2, (u, v) => pad(u, 1, -v * 0.048));
  c.line(f.satin, points(48, (u) => pad(u, 0.983, 0.001)).slice(0, -1), 0.0021, 48, true);
  // Embossed claxon on the horn pad.
  const x = -0.051;
  const stamp = (y: number, z: number): XYZ => [-0.047, y - 0.055, z];
  const mark = [
    [-0.004, -0.012],
    [-0.004, -0.005],
    [-0.009, 0.004],
    [0.009, 0.004],
    [0.004, -0.005],
    [0.004, -0.012],
  ];
  c.line(
    f.satin,
    mark.map(([a, b]) => stamp(a, b)),
    0.001,
    mark.length,
    true,
  );
  for (const z of [0.008, 0.013])
    c.line(
      f.satin,
      points(6, (u) => stamp(0.012 * (u - 0.5), z + 0.003 * sine(PI * u))),
      0.00094,
      6,
    );
  if (golf) {
    disc(c, f.satin, [x, 0, 0], 0.035, 0.007);
    disc(c, f.gloss, [x - 0.004, 0, 0], 0.031, 0.006);
    c.line(
      f.bright,
      points(32, (u) => [x - 0.008, sine(TAU * u) * 0.0315, cosine(TAU * u) * 0.0315]).slice(0, -1),
      0.00148,
      32,
      true,
      '#c7c9cb',
    );
    for (const k of sides) {
      const shape = [
        [
          [0.014 * k, 0.028],
          [0.001 * k, 0.002],
        ],
        [
          [0.028 * k, 0.012],
          [0.015 * k, -0.021],
        ],
        [
          [0.015 * k, -0.021],
          [0, -0.002],
        ],
      ];
      for (const [[a, b], [d, e]] of shape) {
        const l = Math.hypot(d - a, e - b);
        c.patch(
          f.bright,
          1,
          1,
          (u, v) => [
            x - 0.009,
            mix(b, e, u) + (0.005 * (d - a) * (v - 0.5)) / l,
            mix(a, d, u) - (0.005 * (e - b) * (v - 0.5)) / l,
          ],
          false,
          '#d7dfde',
        );
      }
    }
  } else {
    disc(c, f.satin, [x, 0, 0], 0.017, 0.007, 2.426);
    disc(c, f.trim, [x - 0.005, 0, 0], 0.0145, 0.006, 2.614, '#16345e');
    const ink = print(c, 'wheel-oval', 240, 96, (ctx) => {
      ctx.strokeStyle = '#e7e7e7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(120, 48, 114, 42, 0, 0, TAU);
      ctx.stroke();
      ovalScript(ctx, 120, 48, 207);
    });
    face(c, ink, [x - 0.009, 0, 0], 0.079, 0.03);
  }
}

function spokes(c: Coachwork, f: CoachPaint, golf: boolean) {
  for (const k of sides) {
    const support = (u: number, v: number, x = 0): XYZ => {
      const a = v * v;
      const z = k * (mix(0.053, 0.169, a) + 0.014 * (1 - u) * a);
      const y = mix(-0.045, 0.027, u) - 0.01 * a + 0.012 * (1 - a);
      return [-0.019 - 0.004 * sine(u * PI) + x, y, z];
    };
    c.patch(f.black, 5, 8, (u, v) => support(u, v));
    for (const edge of [0, 1]) c.patch(f.black, 6, 1, (u, v) => support(edge, u, 0.034 * v));
    c.line(
      f.satin,
      points(10, (u) => support(0, u, -0.003)),
      0.004,
      10,
    );
    const leg = (u: number, v: number, x = 0): XYZ => {
      const a = u - 0.5;
      const z = k * (mix(0.076, 0.03, v) + a * mix(0.035, 0.026, v));
      const y = mix(-0.047, -0.166, v) - a * 0.024 * (1 - v);
      return [x - 0.016 - 0.003 * v + 0.004 * a * a, y, z];
    };
    c.patch(f.black, 5, 7, (u, v) => leg(u, v));
    c.patch(f.satin, 4, 6, (u, v) => leg(u * 0.726 + 0.07, v, -0.003));
    c.patch(f.bright, 1, 6, (u, v) => leg(u * 0.107 + 0.107, v, -0.004), false, '#d0d5d8');
    c.line(
      f.black,
      points(12, (u) => leg(1, u)),
      0.0057,
      12,
    );
  }
  if (!golf) bevel(c, f.satin, [0.014, 0.016, 0.079], [-0.015, -0.154, 0], 0.006);
}

function switches(c: Coachwork, f: CoachPaint, golf: boolean) {
  for (const k of sides) {
    const ink = print(c, 'switches/' + k, 336, 216, (ctx) => {
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(0, 0, 336, 216);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) {
          const x = i * 111 + 3,
            y = j * 107 + 3;
          const gradient = ctx.createLinearGradient(0, y, 0, y + 96);
          gradient.addColorStop(0, '#2f373f');
          gradient.addColorStop(1, '#141920');
          ctx.fillStyle = gradient;
          ctx.beginPath();
          ctx.roundRect(x, y, 108, 103, 10);
          ctx.fill();
          ctx.fillStyle = golf ? '#e7e8e8' : '#a1deff';
          ctx.font = '500 37px Arial';
          ctx.textAlign = 'center';
          const words = k < 0 ? ['−', 'SET', '+', '‹', 'RES', '›'] : ['‹', 'OK', '›', '−', 'VOL', '+'];
          ctx.fillText(words[i + j * 3], x + 54, y + 64);
        }
    });
    bevel(c, f.black, [0.018, 0.047, 0.07], [-0.026, 0.004, k * 0.126], 0.007);
    face(c, ink, [-0.0358, 0.005, k * 0.126], 0.063, 0.041);
    for (const j of sides)
      bevel(c, f.satin, [0.004, 0.003, 0.053], [-0.032, 0.004 + 0.023 * j, k * 0.126], 0.001);
  }
}

export function steeringWheel(c: Coachwork, f: CoachPaint, golf: boolean, parent: Group) {
  const grip = new Group();
  grip.name = 'Volante y mandos';
  parent.add(grip);
  rim(c, f, golf);
  spokes(c, f, golf);
  switches(c, f, golf);
  c.finish(grip);
  const horn = new Group();
  horn.name = 'Claxon';
  grip.add(horn);
  const pad = new Coachwork(c.studio, c.prefix + '/horn');
  hub(pad, f, golf);
  pad.finish(horn);
  return { grip, horn };
}
