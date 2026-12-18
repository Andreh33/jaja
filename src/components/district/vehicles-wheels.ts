import { CylinderGeometry, DoubleSide, Group, MeshStandardMaterial, TorusGeometry } from 'three';
import { Coachwork, type Shop, mix, PI, TAU, cosine, sine } from './vehicles-kit';
import { carbon, ends, piano, SIDES, silver, type Measures, type Finishes } from './vehicles-body';

// The tread and lettering share one UV strip around the circumference.
// Shallow grooves come from a bump map, not thousands of moving triangles.
function rubber(c: Coachwork, golf: boolean) {
  return c.studio.material('vehicle/tyre/' + golf, () => {
    const map = c.studio.texture('veh/tread/' + golf, 1024, 256, (ctx) => {
      ctx.scale(0.5, 0.5);
      ctx.fillStyle = '#151518';
      ctx.fillRect(0, 0, 2048, 512);
      ctx.fillStyle = '#070809';
      for (const row of [18, 37, 42, 119, 124, 151, 363, 468]) ctx.fillRect(0, row, 2048, 3);
      ctx.fillStyle = '#30333a';
      for (const row of [15, 34, 40, 115, 121, 147, 360, 464]) ctx.fillRect(0, row, 2048, 2);
      ctx.font = '600 22px Arial';
      ctx.textAlign = 'center';
      for (let i = 0; i < 4; i++) {
        const x = i * 512;
        ctx.fillStyle = '#2c3035';
        ctx.save();
        ctx.translate(x + 256, 70);
        ctx.scale(1, -1);
        ctx.fillText(i % 2 ? (golf ? '225 / 45 R17' : '225 / 55 R18') : 'RADIAL  ·  TUBELESS', 0, 9);
        ctx.restore();
        ctx.fillStyle = '#272c31';
        for (let j = 0; j < 7; j++) {
          ctx.beginPath();
          ctx.moveTo(x + 24 + j * 12, 56);
          ctx.lineTo(x + 37 + j * 12, 86);
          ctx.lineTo(x + 44 + j * 12, 86);
          ctx.lineTo(x + 32 + j * 12, 56);
          ctx.fill();
        }
      }
      for (let j = 0; j < 320; j++) {
        const x = 6.4 * j;
        ctx.fillStyle = j % 4 ? '#27292b' : '#303235';
        ctx.fillRect(x, 18, 2, 15);
        ctx.fillRect(x, 100, 2, 12);
        ctx.fillStyle = '#0c0c0f';
        ctx.fillRect(x + 3, 19, 1, 14);
      }
      for (const y of [195, 234, 273, 313]) {
        ctx.fillStyle = '#070809';
        ctx.fillRect(0, y, 2048, 10);
        ctx.fillStyle = '#26272b';
        ctx.fillRect(0, y + 11, 2048, 3);
      }
      for (let i = -1; i <= 64; i++) {
        const x = i * 32;
        for (const y of [133, 201, 245, 279, 316]) {
          const w = y === 133 || y === 316 ? 54 : 24;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 9, y + w * 0.35);
          ctx.lineTo(x + 14, y + w);
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#040506';
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + 4, y);
          ctx.lineTo(x + 13, y + w * 0.35);
          ctx.lineTo(x + 18, y + w);
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#363638';
          ctx.stroke();
        }
      }
    });
    return new MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.0046, roughness: 0.677, side: DoubleSide });
  });
}

export function wheels(
  c: Coachwork,
  world: Group,
  shop: Shop,
  m: Measures,
  f: Finishes,
  wheelAngle?: () => number,
) {
  const road = !!wheelAngle;
  const { golf, axle, radius: r } = m;
  const t = golf ? 0.124 : 0.132;
  const steel = (golf ? 0.749 : 0.73) * r;
  const center = (golf ? 0.998 : 0.993) - t;
  const hubs: { hub: Group; brake?: Group; end: number; d: number }[] = [];
  function build(w: Coachwork, d: number) {
    const slices = road ? 24 : 48;
    const steps = road
      ? [
          [0.68, 1],
          [0.84, 1],
          [1, 0.81],
          [1, -0.8],
          [0.83, -1],
          [0.68, -1],
        ]
      : [
          [0.711, 0.923],
          [0.751, 1],
          [0.79, 1.012],
          [0.845, 1.045],
          [0.904, 1.039],
          [0.936, 0.992],
          [0.966, 0.951],
          [0.99, 0.78],
          [1, 0.62],
          [1, 0],
          [1, -0.5],
          [0.98, -0.84],
          [0.914, -0.952],
          [0.676, -1],
        ];
    const polar = (theta: number, rad: number, z: number): [number, number, number] => [
      cosine(theta) * rad,
      sine(theta) * rad,
      d * z,
    ];
    const material = road ? f.dark : rubber(c, golf);
    const tyre = w.batch(material);
    const count = tyre.position.length / 3;
    w.patch(
      material,
      slices,
      steps.length - 1,
      (u, v) => {
        const index = Math.round(v * (steps.length - 1));
        return polar(u * TAU, r * steps[index][0], t * steps[index][1]);
      },
      d > 0,
      '#262930',
    );
    if (!road) {
      const fractions = [0, 0.03, 0.067, 0.135, 0.211, 0.25, 0.29, 0.327, 0.352, 0.51, 0.671, 0.735, 0.79, 1];
      for (let j = 0; j < steps.length; j++) {
        const left = count + j * (slices + 1),
          right = left + slices;
        for (let k = 0; k < 3; k++) tyre.normal[right * 3 + k] = tyre.normal[left * 3 + k];
        for (let i = 0; i <= slices; i++) {
          tyre.uv[(left + i) * 2] = d > 0 ? 1 - i / slices : i / slices;
          tyre.uv[(left + i) * 2 + 1] = 1 - fractions[j];
        }
      }
    }
    const disc = (radius: number, z: number, h: number, hex: string, discrete = false) => {
      w.mesh(
        discrete ? f.dark : f.bright,
        new CylinderGeometry(radius, radius, h, radius < 0.09 ? 18 : slices),
        [0, 0, d * z],
        [PI / 2, 0, 0],
        [1, 1, 1],
        hex,
      );
    };
    disc(steel, -0.009, 0.122, '#040506', true);
    if (!road) {
      // Brushed radial bands. The countersunk holes and fixed caliper
      // belong to different buffers so that only the rotor spins.
      disc(0.761 * steel, 0.077, 0.012, '#343332');
      const rotor = w.batch(f.bright),
        first = rotor.color.length;
      w.patch(f.bright, 36, 3, (u, v) => polar(u * TAU, steel * (0.434 + 0.313 * v), 0.0835), d > 0, '#44413b');
      for (let j = first; j < rotor.color.length; j++) {
        const i = Math.floor((j - first) / 3),
          a = (TAU * (i % 37)) / 36;
        const glow = 0.5 + Math.pow(Math.abs(cosine(a - 0.873)), 5);
        rotor.color[j] *= glow * [0.61, 1.2, 1.12, 0.8][Math.floor(i / 37)];
      }
      for (const inner of [0.421, 0.439, 0.493, 0.503, 0.601, 0.683, 0.75]) {
        w.patch(f.bright, 32, 1, (u, v) => polar(u * TAU, (inner + 0.006 * v) * steel, 0.0842), d > 0, '#363637');
      }
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * TAU;
        w.patch(f.dark, 1, 1, (u, v) => polar(a + u * 0.026, steel * (0.636 + 0.043 * v), 0.084), d > 0, piano);
      }
      w.patch(f.bright, 36, 1, (u, v) => polar(u * TAU, steel * 0.959, mix(0.047, t, v)), d > 0, '#393b41');
    }
    w.mesh(f.bright, new TorusGeometry(steel, 0.006, 4, slices), [0, 0, d * t], [0, 0, 0], [1, 1, 1], silver);
    if (!road) {
      // Painted drop centre, lathe-cut front lip and rubber bead.
      w.patch(
        f.bright,
        slices,
        1,
        (u, v) => polar(u * TAU, (0.932 + 0.037 * v) * steel, t - 0.009 + 0.018 * v),
        d > 0,
        '#15171a',
      );
      w.patch(
        f.trim,
        slices,
        1,
        (u, v) => polar(u * TAU, (0.962 + 0.048 * v) * steel, t + 0.008 + 0.0007 * v),
        d > 0,
        '#dadbdd',
      );
      w.patch(
        f.dark,
        slices,
        1,
        (u, v) => polar(u * TAU, (1.012 + 0.029 * v) * steel, t + 0.007 - 0.004 * v),
        d > 0,
        '#111215',
      );
      const a = golf ? -0.49 * PI : -0.43 * PI;
      w.mesh(
        f.dark,
        new CylinderGeometry(0.004, 0.006, 0.02, 6),
        polar(a, steel * 0.926, t),
        [0, 0, a + PI / 2],
        [1, 1, 1],
        piano,
      );
      w.mesh(
        f.bright,
        new CylinderGeometry(0.004, 0.004, 0.006, 6),
        polar(a, steel * 0.89, t),
        [0, 0, a + PI / 2],
        [1, 1, 1],
        '#73757a',
      );
    }
    for (let i = 0; i < 5; i++) {
      const phase = (i * TAU) / 5 + (golf ? 0.488 : 0.298);
      for (const mirror of SIDES) {
        const spoke = (u: number, v: number, raised = 0) => {
          const rad = steel * mix(0.2, 0.978, u);
          const base = golf ? 0.019 + 0.024 * u : 0.003 + 0.027 * u;
          const thickness = golf ? 0.423 - 0.175 * u : 0.514 - 0.006 * u;
          const delta = mirror * (base + thickness * v);
          const lip = golf ? 0.021 : 0.011;
          const bevel = lip * (v < 0.35 ? -0.78 + 2.25 * v : 0.191 * (1 - v));
          return polar(
            phase + d * delta,
            rad,
            t + 0.009 + 0.005 * (1 - u) + 0.005 * sine(u * PI) + bevel + raised,
          );
        };
        if (road) {
          w.patch(f.bright, 2, 2, (u, v) => spoke(u, v), d * mirror < 0, '#93979b');
        } else {
          const edge = (u: number) => (golf ? 0.216 - 0.045 * u : 0.806 - 0.146 * u);
          const shoulder = (u: number) => (golf ? 0.332 - 0.107 * u : 0.827 - 0.117 * u);
          const bands = [() => 0, edge, shoulder, () => 0.941, () => 1];
          for (let index = 0; index < 4; index++) {
            const first = w.batch(f.trim).color.length;
            const color = ['#08090b', '#383c3d', '#dedee1', '#6b7779'][index];
            w.patch(
              index === 2 ? f.trim : f.bright,
              5,
              1,
              (u, v) => {
                const angle = phase + d * mirror * 0.221;
                const taper = 0.005 * sine(u * PI) * sine(angle + PI * 0.5);
                const facets = [-0.007, -0.001, 0.0017, 0.003, 0];
                return spoke(
                  u,
                  mix(bands[index](u), bands[index + 1](u), v),
                  mix(facets[index], facets[index + 1], v) + taper,
                );
              },
              d * mirror < 0,
              color,
            );
            if (index === 2) {
              // A bright outer cut ends at the painted recess by the bolts.
              const cut = w.batch(f.trim).color;
              for (let j = first; j < cut.length; j++) {
                const along = Math.floor((j - first) / 3) % 6;
                cut[j] *= [0.21, 0.57, 0.895, 1.08, 1.15, 1.12][along];
              }
            }
          }
          for (const k of [0, 1]) w.patch(f.bright, 5, 1, (u, v) => spoke(u, k, -0.035 * v), k === 0, '#121518');
        }
      }
    }
    disc(0.216 * steel, t + 0.008, 0.026, '#535763');
    if (!road) {
      w.patch(
        f.bright,
        28,
        2,
        (u, v) => polar(TAU * u, steel * (0.196 + 0.037 * v), t + 0.022 - 0.011 * v),
        d > 0,
        '#999a9a',
      );
      w.patch(
        f.bright,
        28,
        1,
        (u, v) => polar(TAU * u, steel * (0.154 + 0.042 * v), t + 0.022 + 0.001 * v),
        d > 0,
        '#959597',
      );
    }
    disc(0.156 * steel, t + 0.024, 0.008, carbon, true);
    if (!road) {
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 + PI / 5 + (golf ? 0.488 : 0.298);
        w.mesh(
          f.bright,
          new CylinderGeometry(0.012, 0.012, 0.008, 9),
          polar(a, 0.053, t + 0.021),
          [PI / 2, 0, 0],
          [1, 1, 1],
          '#14171a',
        );
        w.mesh(
          f.bright,
          new CylinderGeometry(0.005, 0.007, 0.011, 6),
          polar(a, 0.053, t + 0.024),
          [PI / 2, 0, 0],
          [1, 1, 1],
          '#545862',
        );
      }
      if (golf) {
        w.mesh(
          f.bright,
          new TorusGeometry(0.032, 0.0038, 4, 22),
          [0, 0, d * (t + 0.03)],
          [0, 0, 0],
          [1, 1, 1],
          silver,
        );
        for (const k of SIDES) {
          w.line(
            f.bright,
            [
              [0.014 * k, 0.028, d * (t + 0.03)],
              [0, 0.002, d * (t + 0.03)],
            ],
            0.0042,
            2,
            false,
            silver,
          );
          w.line(
            f.bright,
            [
              [0.029 * k, 0.012, d * (t + 0.03)],
              [0.016 * k, -0.021, d * (t + 0.03)],
              [0, -0.002, d * (t + 0.03)],
            ],
            0.0044,
            2,
            false,
            silver,
          );
        }
      } else {
        w.patch(
          f.bright,
          16,
          1,
          (u, v) => [0.03 * v * cosine(TAU * u), 0.015 * v * sine(TAU * u), d * (t + 0.031)],
          true,
          '#29527e',
        );
        w.patch(
          f.trim,
          22,
          1,
          (u, v) => [(0.029 - 0.002 * v) * cosine(TAU * u), (0.015 - 0.002 * v) * sine(TAU * u), d * (t + 0.032)],
          true,
          silver,
        );
        const emblem = (pts: number[][]) =>
          w.line(
            f.trim,
            pts.map(([x, y]) => [0.001 * d * x, 0.001 * y, d * (t + 0.033)]),
            0.001,
            pts.length,
            false,
            '#eaedee',
          );
        emblem([
          [-16, -3],
          [-13, -5],
          [-10, -2],
          [-8, 4],
          [-6, 6],
        ]);
        emblem([
          [-15, 4],
          [-11, 7],
          [-2, 5],
          [2, 6],
        ]);
        emblem([
          [-12, 0],
          [-8, 0],
          [-5, 1],
        ]);
        emblem([
          [-1, -3],
          [0, 1],
          [-3, 1],
          [-5, -2],
          [-4, -4],
          [-2, -4],
          [1, -1],
          [4, 2],
          [5, 0],
          [8, 1],
        ]);
        emblem([
          [10, 1],
          [7, 0],
          [6, -4],
          [9, -4],
          [17, 6],
          [12, -3],
          [14, -3],
          [18, 0],
        ]);
      }
    }
  }
  function caliper(d: number) {
    const fixed = new Coachwork(c.studio, 'vehicle/' + shop + '/brake/' + d);
    const block = (u: number, v: number, z: number): [number, number, number] => {
      const a = PI + (u - 0.5) * 1.034;
      const rad = steel * (0.484 + 0.071 * Math.pow(Math.abs(u * 2 - 1), 3) + v * 0.268);
      return [cosine(a) * rad, sine(a) * rad, d * z];
    };
    fixed.patch(f.bright, 12, 4, (u, v) => block(u, v, 0.092 + 0.011 * sine(PI * v)), d > 0, '#77716b');
    for (const k of [0, 1]) {
      fixed.patch(f.bright, 12, 1, (u, v) => block(u, k, 0.092 - v * 0.024), k > 0, '#41403e');
      fixed.patch(
        f.bright,
        1,
        4,
        (u, v) => block(k, v, 0.092 + 0.011 * sine(PI * v) - u * 0.028),
        k > 0,
        '#393938',
      );
    }
    for (const j of [0.12, 0.713]) {
      fixed.patch(
        f.bright,
        3,
        2,
        (u, v) => block(j + 0.184 * u, v, 0.106 + 0.004 * sine(u * PI)),
        d > 0,
        '#a8a39c',
      );
    }
    for (let i = 0; i < 4; i++)
      fixed.patch(
        f.bright,
        1,
        1,
        (u, v) => block(0.369 + i * 0.056 + 0.025 * u, 0.197 + 0.59 * v, 0.104),
        d > 0,
        '#282723',
      );
    const brake = new Group();
    brake.name = 'Pinza de freno';
    fixed.finish(brake);
    return brake;
  }
  for (const d of SIDES) {
    const w = new Coachwork(c.studio, 'vehicle/' + shop + '/tyre/' + d + (road ? '/lite' : ''));
    build(w, d);
    const original = new Group();
    w.finish(original);
    const bracket = road ? undefined : caliper(d);
    for (const end of ends) {
      const hub = original.clone();
      hub.position.set(end * axle, r, d * center);
      world.add(hub);
      const brake = bracket?.clone();
      if (brake) {
        // The rotor is part of the hub while its caliper steers but never spins.
        if (end < 0) brake.scale.setScalar(0.921);
        hub.add(brake);
      }
      hubs.push({ hub, brake, end, d });
      if (wheelAngle)
        c.studio.turns.push(() => {
          hub.rotation.z = wheelAngle();
        });
    }
  }
  return { hubs, center };
}
