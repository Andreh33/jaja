import { Group, Mesh, type BufferAttribute } from 'three';
import { Coachwork, type XYZ, mix, TAU, cosine, sine, points, smooth } from './vehicles-kit';
import { type CoachPaint, bevel, print } from './vehicles-trim';

type Lever = 'N' | 'R' | '1' | '2' | '3';

// D is the touring animation state, P the parked state. Both pictured
// cars have three pedals. Show the driver's gate, with hysteresis so the
// shifter never chatters when the touring camera eases in or out of a stop.
export function selectedGear(state: string, speed: number, previous: Lever): Lever {
  if (state === 'R' || state === '1') return state;
  if (state !== 'D' || speed < 0.16) return 'N';
  if (speed >= 31 || (previous === '3' && speed >= 25)) return '3';
  if (speed >= 17 || ((previous === '2' || previous === '3') && speed >= 11)) return '2';
  return '1';
}

const gates = {
  N: [0, 0],
  R: [0.036, -0.069],
  '1': [0.035, -0.036],
  '2': [-0.035, -0.036],
  '3': [0.035, 0],
} as const;

// Selector and trim share a short boot with an anchored lower edge.
// Translate the knob while shearing the gaiter. Keep its original vertices
// so changing gears repeatedly cannot slowly deform the leather.
function selector(parent: Group, base: Coachwork, f: CoachPaint, golf: boolean) {
  const lever = new Group();
  lever.name = 'Palanca de cambios';
  parent.add(lever);
  const c = new Coachwork(base.studio, base.prefix + '/selector');
  const top = golf ? 0.82 : 0.849;
  const boot = (u: number, v: number): XYZ => {
    const a = TAU * u;
    const rx = mix(0.106, 0.021, v),
      rz = mix(0.083, 0.019, v);
    const wrinkle = 0.995 + 0.076 * sine(7 * a + 0.8 * v) + 0.023 * sine(18 * a + v);
    return [0.214 + rx * cosine(a) * wrinkle - 0.026 * v, 0.697 + v * (top - 0.718), rz * sine(a) * wrinkle];
  };
  c.patch(f.leather, 52, 9, (u, v) => boot(u, v));
  c.line(f.satin, points(48, (u) => boot(u, 0.063)).slice(0, -1), 0.003, 48, true);
  for (const z of [0.48, 0.52])
    c.line(
      golf ? f.satin : f.redInk,
      points(9, (u) => boot(z, u)),
      0.00088,
      9,
    );
  c.rounded(f.satin, [0.084, 0.083, 0.073], 3, 0.035, [0.185, top, 0]);
  c.rounded(f.leather, [0.087, 0.071, 0.082], 3, 0.032, [0.185, top - 0.008, 0]);
  const ink = print(c, 'gears', 212, 177, (ctx) => {
    ctx.fillStyle = '#192027';
    ctx.fillRect(0, 0, 212, 177);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 30px Arial';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const x = 45 + i * 41;
      ctx.fillText(i === 0 ? 'R' : String(i * 2 - 1), x, 58);
      if (i) ctx.fillText(String(i * 2), x, 143);
      ctx.moveTo(x, 62);
      ctx.lineTo(x, i ? 113 : 87);
    }
    ctx.moveTo(45, 87);
    ctx.lineTo(168, 87);
    ctx.stroke();
  });
  const cap = (u: number, v: number, raise = 0): XYZ => {
    // A round, domed insert, clipped to the knob instead of a floating card.
    const a = TAU * u;
    return [0.184 + 0.032 * v * cosine(a), top + 0.044 - 0.004 * v * v + raise, 0.03 * v * sine(a)];
  };
  c.patch(ink, 36, 5, cap);
  const uv = c.batch(ink).uv;
  for (let i = 0; i < uv.length; i += 2) {
    const a = uv[i] * TAU,
      v = uv[i + 1];
    uv[i] = 0.5 + 0.5 * v * sine(a);
    uv[i + 1] = 0.5 + 0.5 * v * cosine(a);
  }
  c.line(f.satin, points(36, (u) => cap(u, 1)).slice(0, -1), 0.0025, 36, true);
  c.finish(lever);
  const parts = lever.children.flatMap((item) => {
    if (!(item instanceof Mesh)) return [];
    const vertex = item.geometry.attributes.position as BufferAttribute;
    const rest = vertex.array.slice();
    const weight = new Float32Array(vertex.count);
    for (let i = 0; i < weight.length; i++) weight[i] = smooth((rest[i * 3 + 1] - 0.703) / (top - 0.742));
    if (item.geometry.boundingSphere) item.geometry.boundingSphere.radius += 0.09;
    return [{ vertex, rest, weight }];
  });
  let x = 0,
    z = 0;
  let previous: Lever = 'N';
  return (mode: string, speed: number, delta: number) => {
    const choice = selectedGear(mode, speed, previous);
    previous = choice;
    const [dx, dz] = gates[choice];
    if (delta === 0 || (x === dx && z === dz)) return choice;
    // The H gate has one transverse channel in neutral. Cross it first,
    // then move along the selected slot. 1 -> 2 stays in its own slot.
    const approach = (from: number, to: number, step: number) =>
      from + Math.sign(to - from) * Math.min(step, Math.abs(to - from));
    const rate = delta * 0.536;
    if (Math.abs(z - dz) > 0.0001) {
      if (Math.abs(x) > 0.0001) x = approach(x, 0, rate);
      else z = approach(z, dz, rate);
    } else {
      z = dz;
      x = approach(x, dx, rate);
    }
    for (const { vertex, rest, weight } of parts) {
      for (let i = 0; i < weight.length; i++) {
        vertex.array[i * 3] = rest[i * 3] + weight[i] * x;
        vertex.array[i * 3 + 2] = rest[i * 3 + 2] + weight[i] * z;
      }
      vertex.needsUpdate = true;
    }
    return choice;
  };
}

export function gearConsole(c: Coachwork, f: CoachPaint, golf: boolean, parent: Group) {
  bevel(c, f.black, [0.912, 0.188, 0.328], [0.098, 0.572, 0], 0.055, [0, 0, 0.069]);
  bevel(c, f.satin, [0.339, 0.031, 0.236], [0.208, 0.681, 0], 0.011, [0, 0, 0.068]);
  bevel(c, f.gloss, [0.328, 0.027, 0.221], [0.203, 0.688, 0], 0.009, [0, 0, 0.064]);
  for (const d of [-1, 1]) {
    bevel(c, f.black, [0.238, 0.014, 0.026], [0.192, 0.695, d * 0.124], 0.006, [0, 0, 0.061]);
    for (let i = 0; i < 3; i++) {
      const x = 0.119 + i * 0.076;
      bevel(c, f.satin, [0.067, 0.014, 0.021], [x, 0.701 + i * 0.0046, d * 0.124], 0.005, [0, 0, 0.061]);
      bevel(c, f.blueInk, [0.007, 0.002, 0.006], [x, 0.709 + i * 0.0046, d * 0.124], 0.001);
    }
    const tip = golf ? 0.729 : 0.795;
    c.line(
      f.black,
      [
        [0.301, 0.697, d * 0.138],
        [0.368, 0.719, d * 0.141],
        [0.421, tip, d * 0.147],
      ],
      0.017,
      9,
    );
    c.line(
      f.satin,
      [
        [0.307, 0.705, d * 0.134],
        [0.367, 0.728, d * 0.135],
        [0.421, tip + 0.006, d * 0.142],
      ],
      0.009,
      7,
    );
  }
  bevel(c, f.gloss, [0.175, 0.021, 0.141], [-0.061, 0.668, 0.047], 0.01, [0, 0, 0.068]);
  for (let i = 0; i < 13; i++)
    bevel(
      c,
      f.trim,
      [0.01, 0.003, 0.126],
      [-0.133 + 0.012 * i, 0.675 + 0.00081 * i, 0.047],
      0.001,
      [0, 0, 0.068],
      '#181c22',
    );
  return selector(parent, c, f, golf);
}
