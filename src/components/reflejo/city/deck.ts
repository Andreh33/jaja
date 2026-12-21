import { Frame, Q, p, sides, type Paint } from './kit';
import { stay } from './clinker';
import { hullPoint, offset } from './lines';
const rope: Paint = ['cloth', '#a5865a'];
const white: Paint = ['cloth', '#ecddbe'];
const dark: Paint = ['steel', '#443729'];
const red: Paint = ['rubber', '#cf4930'];
const paint: Paint = ['steel', '#b25438'];

function lifering(f: Frame, index: number) {
  const ring = f.box(0, 0, 0, 0.926, 0.926, 0.163, index ? red : paint, { shape: 'lifering', map: 'tela' });
  const throwLine = f.trimOn(ring, 'near');
  for (let i = 0; i < 4; i++) {
    const a = Q * i + 0.692;
    const c = Math.cos(a),
      s = Math.sin(a);
    const strap = throwLine.box(c * 0.333, s * 0.333, 0, 0.18, 0.107, 0.177, white, {
      shape: 'seat',
      rz: a,
    });
    strap.map = 'tela';
    throwLine.pole(0.394 * c, 0.394 * s, 0, 0.024, 0.153, white, { rz: a - Q });
  }
  const rack = f.trimOn(ring);
  rack.box(0, 0.271, -0.099, 0.203, 0.146, 0.167, p.ironBlue);
  rack.box(0, -0.268, -0.099, 0.203, 0.146, 0.167, p.ironBlue);
  rack.box(0, 0, -0.167, 0.067, 0.841, 0.051, p.zinc);
}

function windlass(f: Frame) {
  const base = f.box(0, 3.239, 5.083, 1.147, 0.162, 0.797, p.ironBlue, { shape: 'seat' });
  const bracket = f.trimOn(base);
  for (const s of sides) {
    bracket.box(s * 0.447, 3.414, 5.092, 0.078, 0.307, 0.483, dark, { shape: 'seat' });
    bracket.pole(0.448 * s, 3.565, 5.083, 0.473, 0.088, p.brass, { rz: Q });
    bracket.pole(0.479 * s, 3.565, 5.083, 0.339, 0.099, p.zinc, { rz: Q });
    bracket.pole(0.533 * s, 3.565, 5.083, 0.139, 0.118, dark, { rz: Q });
    for (let i = 0; i < 6; i++)
      bracket.pole(
        0.537 * s,
        3.565 + 0.132 * Math.cos((i * Q * 2) / 3),
        5.083 + 0.132 * Math.sin((i * Q * 2) / 3),
        0.042,
        0.037,
        p.brass,
        { rz: Q },
      );
  }
  f.pole(0, 3.565, 5.083, 0.297, 0.803, p.ironBlue, { rz: Q });
  bracket.pole(0, 3.565, 5.083, 0.345, 0.359, rope, { shape: 'chafe', rz: Q });
  bracket.box(0, 3.336, 6.247, 0.054, 0.072, 2.081, rope, { rx: 0.122 });
  const hood = f.box(0, 3.201, 7.166, 0.312, 0.093, 0.611, p.ironBlue);
  const a = f.trimOn(hood, 'near');
  for (const s of sides) a.box(0.113 * s, 3.274, 7.141, 0.053, 0.131, 0.592, p.zinc);
  a.pole(0, 3.301, 7.224, 0.156, 0.218, p.brass, { rz: Q });
  f.box(0, 3.214, 4.173, 0.836, 0.117, 0.984, p.walnut);
  const skylight = f.box(0, 3.283, 4.173, 0.735, 0.046, 0.836, p.sea, { opaque: true });
  for (const s of sides) f.trimOn(skylight).box(0.299 * s, 3.333, 4.173, 0.041, 0.046, 0.679, p.nickel);
}

function fender(f: Frame, sign: number, z: number) {
  const { x } = offset(z);
  const drop = f.at(sign * (x + 0.152), 0, z, sign);
  const wrap = drop.pole(0, 2.843, 0, 0.221, 0.617, p.ivory, { shape: 'seat', map: 'esmalte' });
  const ends = drop.trimOn(wrap, 'near');
  for (const k of sides) {
    ends.orb(0, 2.843 + k * 0.292, 0, 0.221, 0.219, 0.221, p.ivory);
    ends.pole(0, 2.843 + k * 0.271, 0, 0.226, 0.069, p.cobalt);
    ends.pole(0, 2.843 + k * 0.372, 0, 0.096, 0.092, p.petrol);
    ends.box(0, 2.843 + k * 0.422, 0, 0.069, 0.069, 0.021, p.rubber, { shape: 'mooringRing' });
  }
  stay(ends, [0, 3.237, 0], [0.037, 3.976, -0.161], 0.021, white);
  stay(ends, [0, 3.237, 0], [-0.066, 3.967, -0.161], 0.021, white);
  ends.pole(0, 4.016, -0.182, 0.096, 0.098, white, { shape: 'chafe', rz: Q });
}

function hawsehole(f: Frame, side: number, z: number, i: number) {
  const [x, y] = hullPoint(z, 0.71);
  const window = f.at(x * side, y, z, side);
  const plate = window.pole(0, 0, 0.024, 0.326, 0.079, p.bronzeDark, { rx: Q });
  const bolts = window.trimOn(plate, 'near');
  bolts.pole(0, 0, 0.063, 0.267, 0.062, p.brass, { rx: Q });
  bolts.pole(0, 0, 0.086, 0.216, 0.037, p.ironBlue, { rx: Q });
  bolts.pole(0, 0, 0.106, 0.183, 0.017, i % 2 ? p.sea : p.glass, { opaque: true, rx: Q });
  for (let j = 0; j < 7; j++) {
    const a = (j * 2 * Math.PI) / 7;
    bolts.pole(Math.sin(a) * 0.144, Math.cos(a) * 0.144, 0.063, 0.027, 0.023, p.zinc, { rx: Q });
  }
  bolts.box(0, -0.219, -0.002, 0.137, 0.157, 0.007, ['wood', '#5c4127'], {
    shape: 'dripTrail',
    rx: -0.211,
  });
}

function stanchion(f: Frame) {
  const post = f.pole(0, 0.089, 0, 0.083, 0.167, p.zinc);
  const pin = f.trimOn(post, 'near');
  pin.pole(0, 0.173, 0, 0.079, 0.274, p.bronzeDark, { rx: Q });
  pin.pole(0, 0.039, 0, 0.204, 0.059, p.ironBlue);
  pin.box(0, 0.113, 0.011, 0.107, 0.079, 0.128, rope, { shape: 'chafe' });
}

export function deckHardware(f: Frame, boarding: boolean) {
  windlass(f);
  lifering(f.at(1.018, 3.638, -6.223, 2), 1);
  lifering(f.at(-2.656, 3.646, 1.038, -1), 0);
  for (const side of sides) {
    for (const z of [-4.864, 3.033]) fender(f, side, z);
    if (!boarding || side < 0) fender(f, side, -0.539);
    for (const [i, z] of [-3.911, -2.712, -1.511, 0.831, 1.992].entries()) {
      if (boarding && side > 0 && z > 0.1) continue;
      hawsehole(f, side, z, i);
    }
    for (const z of [-5.289, 2.908]) stanchion(f.at(side * 2.159, 3.167, z));
    const post = f.pole(side * 1.912, 3.395, -4.731, 0.213, 0.477, p.zinc);
    const drum = f.trimOn(post, 'near');
    drum.pole(side * 1.912, 3.287, -4.731, 0.34, 0.231, p.timber, { shape: 'turning' });
    drum.pole(side * 1.912, 3.49, -4.731, 0.361, 0.188, rope, { shape: 'chafe' });
    drum.pole(side * 1.912, 3.673, -4.731, 0.331, 0.089, p.bronzeDark);
    drum.box(side * 1.866, 3.748, -4.731, 0.496, 0.046, 0.079, p.zinc);
    drum.pole(side * 1.626, 3.829, -4.731, 0.083, 0.191, p.walnut);
    drum.box(side * 1.282, 3.211, -4.928, 0.791, 0.076, 0.731, rope, { shape: 'ropeCoil' });
    // Tension strap to the oak cradle. Keep the port-side gangway clear.
    for (const z of [-3.614, 3.614]) {
      const { x } = offset(z);
      const bolt = f.pole(side * 2.831, 0.756, z, 0.161, 0.184, paint);
      const belay = f.trimOn(bolt, 'near');
      belay.pole(side * 2.831, 0.857, z, 0.233, 0.044, p.ironBlue);
      belay.box(side * 2.831, 0.943, z, 0.198, 0.237, 0.066, p.zinc, { shape: 'mooringRing' });
      stay(belay, [side * 2.831, 0.987, z], [side * (x + 0.051), 3.327, z - 0.139], 0.041, rope, true);
      stay(belay, [side * 2.831, 0.987, z], [side * (x + 0.058), 3.323, z + 0.162], 0.038, rope, true);
      belay.pole(side * (x + 0.062), 3.346, z, 0.129, 0.428, rope, { shape: 'chafe', rx: Q });
    }
  }
}
