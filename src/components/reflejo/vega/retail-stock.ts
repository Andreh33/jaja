import { Color } from 'three';
import { fittings } from '../city/drapery';
import { running } from '../vehicles/trainer';
import { racket } from '../vehicles/court';
import { tool } from '../vehicles/parts';
import { wheel } from '../vehicles/custom/wheel';
import { blueprint } from '../vehicles/badges';
import {
  Room,
  brushed,
  grain,
  lamp,
  glass,
  slat,
  weave,
  pegboard,
  ink,
  nickel,
  paper,
  wood,
  sides,
} from './retail-room';

const { PI, cos, sin, max, min, floor } = Math;
const lacquer = 0xe8792c,
  gold = 0xc6a270,
  navy = 0x284778,
  steel = 0x686f76;
const tones = [0xb13c2d, 0x18446c, 0x246764, 0xb4844d, 0xd3c5a7, 0x444447];

function shelf(r: Room, y: number, width: number, depth = 0.421, timber = false) {
  r.box(0, y, 0.057 + depth / 2, width, 0.048, depth, timber ? wood : paper, timber ? grain : 0);
  r.box(0, y - 0.014, 0.058 + depth, width, 0.052, 0.025, ink);
  r.box(0, y - 0.038, 0.04 + depth, width - 0.094, 0.007, 0.024, paper, lamp);
  if (y < 0.19) return;
  for (const s of sides)
    r.rod(
      [s * width * 0.394, y - 0.143, 0.083],
      [s * width * 0.394, y - 0.022, 0.321],
      0.011,
      nickel,
      brushed,
    );
}

function picture(r: Room, x: number, y: number, w: number, h: number, slot: number, z = 0.118) {
  r.box(x, y, z, w + 0.063, h + 0.063, 0.047, ink);
  r.box(x, y, z + 0.024, w + 0.033, h + 0.033, 0.009, paper);
  r.sign(x, y, z + 0.037, w, h, '', r.theme.trim, paper, slot);
}

function monitor(r: Room, x: number, y: number) {
  r.box(x, y, 0.299, 0.208, 0.028, 0.147, ink);
  r.box(x, y + 0.094, 0.299, 0.045, 0.195, 0.041, steel, brushed);
  r.box(x, y + 0.239, 0.285, 0.431, 0.258, 0.047, ink);
  r.panel(x, y + 0.239, 0.314, 0.402, 0.228, 0x23416a, glass);
  for (let i = 0; i < 4; i++)
    r.panel(x + 0.047, y + 0.293 - i * 0.03, 0.318, 0.183 - 0.012 * i, 0.011, i === 3 ? r.theme.face : paper);
  r.rod([x - 0.107, y + 0.244, 0.315], [x - 0.107, y + 0.244, 0.322], 0.054, 0xe55733, 0, 0.054, 12);
  r.rod([x - 0.107, y + 0.244, 0.323], [x - 0.107, y + 0.244, 0.329], 0.042, paper, 0, 0.042, 12);
  r.panel(x - 0.107, y + 0.244, 0.331, 0.093, 0.027, 0xe55733);
  r.box(x, y + 0.011, 0.458, 0.304, 0.019, 0.099, ink);
  for (let j = 0; j < 3; j++) r.box(x, y + 0.023, 0.425 + j * 0.031, 0.279, 0.008, 0.004, steel);
}

function agora(r: Room, s: number, w: number) {
  const n = max(1, floor(w / 0.856));
  shelf(r, 0.791, w, 0.461, true);
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) / n - 0.5) * w;
    monitor(r, x, 0.831);
    for (const k of sides) {
      r.rod([x + k * 0.147, 0.021, 0.51], [x + k * 0.139, 0.501, 0.463], 0.015, steel, brushed);
      r.rod([x + k * 0.147, 0.021, 0.265], [x + k * 0.139, 0.419, 0.269], 0.015, steel, brushed);
    }
    r.box(x, 0.465, 0.387, 0.374, 0.047, 0.294, navy, weave);
    r.box(x, 0.677, 0.519, 0.387, 0.364, 0.047, r.theme.face, weave);
    r.box(x, 0.681, 0.553, 0.156, 0.041, 0.013, ink);
  }
  if (s < 0) picture(r, 0, 1.853, min(w - 0.229, 1.178), 0.661, r.f.town ? 2 : 1);
  else {
    // Raised training signs use the same local datum as the display cards.
    const spacing = min(w * 0.291, 0.57);
    for (let i = -1; i <= 1; i++) {
      const x = spacing * i;
      if (i < 0) {
        r.rod([x, 1.836, 0.094], [x, 1.836, 0.162], 0.186, paper, 0, 0.186, 8);
        r.rod([x, 1.836, 0.158], [x, 1.836, 0.169], 0.17, 0xd42e21, 0, 0.17, 8);
        r.sign(x, 1.836, 0.176, 0.257, 0.122, 'STOP', 0xd42e21);
      } else if (!i) {
        for (const [a, z, k] of [
          [0.217, 0.167, 0xce2317],
          [0.149, 0.171, paper],
        ]) {
          r.quad(
            [x - a, 1.976 - (0.217 - a) * 0.53, z],
            [x, 1.976 - (0.217 - a) * 0.53 - 1.715 * a, z],
            [x + a, 1.976 - (0.217 - a) * 0.53, z],
            [x, 1.976 - (0.217 - a) * 0.53, z],
            k,
          );
        }
      } else {
        r.rod([x, 1.836, 0.094], [x, 1.836, 0.162], 0.187, 0x1f53a1, 0, 0.187, 21);
        r.box(x, 1.836, 0.168, 0.21, 0.036, 0.014, paper);
        for (const q of sides)
          r.rod([x + 0.105, 1.836, 0.17], [x + 0.009, 1.836 + q * 0.087, 0.17], 0.021, paper);
      }
    }
  }
}

function autos(r: Room, s: number, w: number) {
  if (s < 0) {
    // Use the same forged wheel drawings as Autos RS' tuning carousel.
    const n = max(1, min(3, floor((w - 0.08) / 0.751)));
    for (let j = 0; j < n; j++) {
      const g = wheel([1, 0, 2][j], true);
      g.rotateY(-PI * 0.5);
      const detail = g.getAttribute('detail'),
        color = g.getAttribute('color');
      const recolour: Record<number, number> = {
        2: 0xbba486,
        8: 0xc9d2dc,
        14: 0x202023,
        15: 0x696b6b,
        16: 0x343b44,
      };
      const tone = new Color();
      for (let i = 0; i < detail.count; i++) {
        const key = detail.getX(i);
        if (!recolour[key]) continue;
        tone.setHex(recolour[key]);
        color.setXYZ(i, tone.r, tone.g, tone.b);
      }
      r.item(g, ((j + 0.5) / n - 0.5) * w, 1.624, 0.26, 1, 1, 1, brushed);
      g.dispose();
    }
    shelf(r, 0.936, w);
    const book = blueprint(true);
    r.item(book, 0, 0.547, 0.113, 1.395, 0.537, 0.052, brushed);
    book.dispose();
  } else {
    for (const q of sides) {
      const size = min(w * 0.417, 1.251);
      picture(r, w * 0.238 * q, 1.581, size, size / 1.49, q < 0 ? 2 : 3);
      r.sign(
        w * 0.238 * q,
        1.481 - size * 0.336,
        0.133,
        size,
        0.108,
        q < 0 ? 'FORD KUGA' : 'MINI COUNTRYMAN',
        ink,
      );
    }
    shelf(r, 0.922, w, 0.417);
    for (let i = 0; i < 6; i++) {
      const hue = [0x243450, 0x823234, 0xe4d9c9, 0x305c49, 0xbaa289, 0x131824][i];
      const x = ((i + 0.5) / 6 - 0.5) * w;
      r.box(x, 0.566, 0.123, min(w / 6 - 0.064, 0.32), 0.444, 0.095, hue, brushed);
      r.box(x, 0.414, 0.182, 0.128, 0.057, 0.024, paper);
    }
  }
}

function home(r: Room, s: number, w: number) {
  const n = max(1, floor((w - 0.04) / 0.645));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w;
    const c = i % 3 === 0 ? 0xc0c6c8 : i % 3 === 1 ? paper : 0x373d42;
    const chrome = i % 3 === 1 ? paper : nickel;
    const b = s < 0 ? 0.459 : 0.038;
    const h = s < 0 ? 0.864 : 1.946;
    r.box(x, b + h / 2, 0.287, 0.607, h, 0.43, c, brushed);
    if (s < 0) {
      r.box(x, 0.25, 0.263, 0.624, 0.422, 0.403, r.theme.trim);
      r.box(x, 0.435, 0.291, 0.641, 0.049, 0.454, nickel, brushed);
      r.box(x, b + 0.432, 0.507, 0.597, 0.801, 0.028, c);
      const y = b + 0.379;
      for (const [k, z, colour] of [
        [0.237, 0.528, ink],
        [0.221, 0.546, nickel],
        [0.199, 0.553, 0x453e44],
        [0.17, 0.562, 0x233541],
      ])
        r.rod([x, y, z - 0.022], [x, y, z], k, colour, colour === nickel ? brushed : glass, k, 26);
      r.box(x, b + 0.765, 0.507, 0.589, 0.14, 0.069, c);
      r.box(x + 0.161, b + 0.765, 0.545, 0.197, 0.082, 0.021, ink);
      r.rod([x, b + 0.765, 0.54], [x, b + 0.765, 0.574], 0.046, steel, brushed, 0.042, 16);
      r.box(x - 0.151, b + 0.764, 0.544, 0.157, 0.019, 0.023, steel);
      r.sign(x + 0.161, b + 0.765, 0.557, 0.12, 0.046, '1:20', ink, 0x8edee4);
      r.box(x, b + 0.029, 0.526, 0.566, 0.023, 0.022, steel);
      if (i === 0) picture(r, 0, 1.794, min(w - 0.219, 1.061), 0.664, 2);
    } else {
      for (const [y, height] of [
        [0.356, 0.641],
        [1.339, 1.281],
      ]) {
        r.box(x, y, 0.511, 0.593, height, 0.041, c, brushed);
        r.box(x, y - height / 2 + 0.011, 0.538, 0.575, 0.011, 0.007, ink);
        const top = height > 0.8 ? 1.328 : 0.583;
        const low = height > 0.8 ? 0.811 : 0.277;
        r.rod([x - 0.218, low, 0.57], [x - 0.218, top, 0.57], 0.016, chrome, brushed);
        for (const t of [low, top]) r.box(x - 0.218, t, 0.547, 0.027, 0.02, 0.042, chrome, brushed);
      }
      r.box(x, 1.548, 0.536, 0.186, 0.154, 0.019, ink);
      r.sign(x, 1.558, 0.548, 0.119, 0.047, '−18°   4°', ink, 0x94cbd9);
      r.box(x + 0.14, 1.889, 0.536, 0.104, 0.026, 0.008, nickel, brushed);
    }
  }
}

function dresses(r: Room, s: number, w: number) {
  const count = max(2, floor(w / 0.607));
  const fabric = fittings('dress')!;
  r.rod([-w / 2, 2.088, 0.288], [w / 2, 2.088, 0.288], 0.015, gold, brushed);
  for (const side of sides)
    r.rod(
      [side * (w * 0.5 - 0.031), 0.055, 0.287],
      [side * (w * 0.5 - 0.031), 2.235, 0.287],
      0.017,
      gold,
      brushed,
    );
  const hue = [0x434553, 0xbd8683, 0x903d4b, 0xe5caaf, 0x28423b, 0x643456];
  for (let j = 0; j < count; j++) {
    const x = ((j + 0.5) / count - 0.5) * w;
    const height = 1.27 + 0.232 * sin((j + 1) * 1.46 + s);
    const span = min(0.558, w / count - 0.035);
    r.item(
      fabric,
      x,
      1.883 - height * 0.5,
      0.299,
      span,
      height,
      0.296,
      weave,
      hue[(j + (s < 0 ? 0 : 3)) % hue.length],
      sin(j * 3.1 + s) * 0.32,
    );
    r.rod([x, 1.945, 0.285], [x, 2.091, 0.285], 0.007, gold, brushed);
    for (const t of sides) {
      r.rod([x, 1.986, 0.285], [x + span * 0.351 * t, 1.837, 0.285], 0.012, wood, grain);
      r.rod([x, 1.893, 0.38], [x + t * 0.066, 1.789, 0.388], 0.004, gold, brushed);
      r.rod([x + t * 0.066, 1.789, 0.388], [x, 1.733, 0.405], 0.004, gold, brushed);
    }
    r.rod([x, 1.723, 0.394], [x, 1.723, 0.413], 0.018, gold, brushed);
    r.box(x, 1.887 - 0.23 * height, 0.302, span * 0.547, 0.027, 0.212, gold, brushed);
  }
  fabric.dispose();
  shelf(r, 0.125, w, 0.439, true);
}

function sports(r: Room, s: number, w: number) {
  const brand = r.theme.trim;
  if (s < 0) {
    shelf(r, 0.818, w, 0.461, true);
    const shoe = running(false),
      size = min(1.134, w - 0.154);
    r.item(shoe, 0, 0.843 + size * 0.198, 0.311, size, size * 0.391, size * 0.387, weave);
    shoe.dispose();
    picture(r, 0, 1.848, 0.956, 0.527, 1);
    const cols = max(2, floor(w / 0.425));
    for (let j = 0; j < cols; j++) {
      const x = w * ((j + 0.5) / cols - 0.5),
        width = w / cols - 0.041;
      for (let k = 0; k < 3; k++) {
        const y = 0.251 + 0.218 * k;
        const hue = [0x31588d, 0xb84536, 0xd8ccb0, navy][(3 * j + k) % 4];
        r.box(x, y, 0.246, width, 0.206, 0.344, hue);
        r.box(x, y + 0.079, 0.249, width + 0.009, 0.05, 0.353, hue);
        r.box(x, y + 0.048, 0.428, width, 0.007, 0.008, ink);
        r.box(x - 0.046, y - 0.025, 0.422, 0.171, 0.071, 0.008, paper);
        for (let l = 0; l < 4; l++) r.box(x - 0.096 + l * 0.014, y - 0.025, 0.428, 0.005, 0.045, 0.003, ink);
      }
    }
  } else {
    const t = racket(false),
      n = max(2, min(3, floor(w / 0.491)));
    for (let j = 0; j < n; j++) {
      const x = w * ((j + 0.5) / n - 0.5);
      r.item(t, x, 1.601, 0.209, 0.361, 0.839, 0.057);
      r.rod([x, 1.922, 0.054], [x, 1.922, 0.284], 0.01, nickel, brushed);
    }
    t.dispose();
    shelf(r, 0.532, w);
    const nBalls = floor((w - 0.127) / 0.215);
    for (let i = 0; i < nBalls; i++) {
      const x = w * ((i + 0.5) / nBalls - 0.5);
      r.rod([x, 0.562, 0.291], [x, 0.971, 0.291], 0.087, brand, 0, 0.087, 13);
      r.rod([x, 0.914, 0.291], [x, 0.967, 0.291], 0.09, 0xb8db43, 0, 0.09, 13);
      r.rod([x, 0.649, 0.291], [x, 0.723, 0.291], 0.089, r.theme.face, 0, 0.089, 13);
    }
  }
}

function panels(r: Room, s: number, w: number) {
  if (s < 0) {
    const samples = max(1, min(3, floor(w / 0.92)));
    for (let j = 0; j < samples; j++) {
      const x = w * ((j + 0.5) / samples - 0.5),
        wide = w / samples - 0.083;
      const tones = [0x97452f, 0x4e565f, 0xc17a54];
      for (let y = 0; y < 5; y++) {
        const height = 0.391 + y * 0.313;
        const stripes = max(3, floor(wide / 0.185));
        const cut = wide / stripes;
        for (let i = 0; i < stripes; i++) {
          const center = x - wide * 0.5 + cut * (i + 0.5);
          const edge = (u: number, k: number): [number, number, number] => [
            center + (u - 0.5) * cut,
            height + 0.315 * k,
            0.204 + (1 - k) * 0.046 + 0.055 * cos(PI * u) ** 2,
          ];
          for (let b = 0; b < 8; b++)
            r.quad(
              edge(b / 8, 0),
              edge((b + 1) / 8, 0),
              edge((b + 1) / 8, 1),
              edge(b / 8, 1),
              tones[j],
              brushed,
            );
        }
      }
    }
  } else {
    picture(r, 0, 1.647, min(w - 0.193, 1.426), 0.951, 2);
    for (let i = 0; i < 5; i++) {
      const y = 0.231 + i * 0.157;
      const c = [0xc9cfd4, 0x54606b, 0xba5d39, paper, 0x45535d][i];
      r.box(0, y, 0.301, w - 0.161, 0.112, 0.418, 0xe3c692);
      for (const s of sides) r.box(0, y + s * 0.061, 0.301, w - 0.121, 0.013, 0.441, c, brushed);
      for (let j = -4; j <= 4; j++)
        r.box((j * (w - 0.326)) / 8, y + 0.079, 0.292, 0.051, 0.041, 0.399, c, brushed);
    }
  }
  shelf(r, 0.112, w, 0.45, true);
}

function supplies(r: Room, s: number, w: number, machine: boolean) {
  const { face, trim } = r.theme;
  const span = min(w - 0.241, 1.414);
  shelf(r, 0.703, w, 0.423, true);
  if (machine) {
    const saw = s < 0 !== !!r.f.address?.includes('Huertas');
    const g = tool(saw ? 'chainsaw' : 'trimmer');
    const size = min(span, 1.084),
      height = size * (saw ? 0.435 : 0.201);
    r.item(g, 0, 0.728 + 0.5 * height, 0.298, size, height, size * (saw ? 0.316 : 0.187));
    g.dispose();
    if (saw) r.sign(-0.248, 0.728 + height * 0.381, 0.304, 0.257, 0.058, 'Husqvarna', paper, navy);
    picture(r, 0, 1.734, 1.043, 0.692, saw ? 1 : 3);
  } else if (s < 0) {
    picture(r, 0, 1.731, 1.016, 0.677, r.f.address?.includes('Colón') ? 3 : 2);
    const n = max(2, min(4, floor(w / 0.528)));
    for (let j = 0; j < n; j++) {
      const x = w * ((j + 0.5) / n - 0.5) - 0.066;
      const col = [0x23818a, 0xe5a926, 0x334671, 0x9e4930][j];
      r.box(x, 0.781, 0.323, 0.215, 0.102, 0.127, ink);
      r.box(x, 0.813, 0.326, 0.219, 0.026, 0.129, col);
      r.rod([x, 0.812, 0.331], [x + 0.028, 1.058, 0.331], 0.047, ink, 0, 0.051);
      r.box(x + 0.045, 0.978, 0.327, 0.052, 0.069, 0.056, 0xb32e14);
      for (const [a, b, k, tint] of [
        [-0.137, 0.087, 0.078, col],
        [0.087, 0.14, 0.076, ink],
        [0.14, 0.186, 0.062, nickel],
        [0.186, 0.234, 0.046, ink],
        [0.234, 0.29, 0.012, nickel],
      ])
        r.rod([x + a, 1.081, 0.328], [x + b, 1.081, 0.328], k, tint, brushed, k, 12);
      r.box(x - 0.052, 1.076, 0.409, 0.126, 0.041, 0.009, paper);
    }
  } else {
    for (let j = 0; j < 3; j++) {
      const y = 0.776 + j * 0.443;
      const n = floor(w / 0.286);
      const hues = [0x90403f, 0xc48b3a, 0x426369, 0x133c58, 0x8e9270, 0x746657];
      for (let k = 0; k < n; k++) {
        const x = w * ((k + 0.5) / n - 0.5),
          colour = hues[(k + j * 2) % 6];
        r.rod([x, y, 0.296], [x, y + 0.311, 0.296], 0.116, colour, 0, 0.116, 14);
        r.rod([x, y + 0.061, 0.296], [x, y + 0.201, 0.296], 0.118, paper, 0, 0.118, 14);
        r.rod([x, y + 0.309, 0.296], [x, y + 0.329, 0.296], 0.124, nickel, brushed, 0.124, 14);
        r.box(x, y + 0.137, 0.414, 0.088, 0.051, 0.011, colour);
      }
      if (j < 2) shelf(r, y + 0.361, w);
    }
  }
  const n = max(2, floor(w / 0.419));
  for (let j = 0; j < n; j++) {
    const x = w * ((j + 0.5) / n - 0.5),
      breadth = w / n - 0.039;
    r.box(x, 0.354, 0.267, breadth, 0.392, 0.319, machine ? tones[j % 6] : trim);
    r.box(x, 0.479, 0.269, breadth + 0.007, 0.119, 0.327, machine ? lacquer : face);
    r.box(x, 0.333, 0.435, breadth * 0.571, 0.114, 0.019, paper);
    for (const s of sides) r.box(x + s * breadth * 0.347, 0.449, 0.443, 0.026, 0.092, 0.032, nickel, brushed);
    r.rod([x - 0.054, 0.583, 0.267], [x + 0.054, 0.583, 0.267], 0.012, ink);
    for (const s of sides) r.rod([x + s * 0.054, 0.541, 0.267], [x + s * 0.054, 0.583, 0.267], 0.012, ink);
  }
  shelf(r, 0.118, w);
}

export function merchandise(r: Room, s: number, i: number, w: number) {
  const {
    theme: { trim, face, words },
    f,
  } = r;
  const design = f.project;
  const hanger = design === 'jdc-gallery';
  const stock = design === '05-maquinaria' || design === 'gonzalez-del-viejo';
  r.box(
    0,
    1.249,
    0.055,
    w,
    2.451,
    0.062,
    hanger ? 0xd9beac : stock ? 0xb5bab6 : 0xcccac4,
    stock ? pegboard : slat,
  );
  for (const side of sides)
    r.box(side * (w * 0.5 - 0.019), 1.236, 0.161, 0.035, 2.434, 0.275, hanger ? gold : ink, brushed);
  r.box(0, 2.338, 0.171, w, 0.233, 0.251, trim);
  r.box(0, 2.238, 0.263, w, 0.024, 0.041, face);
  r.box(0, 2.215, 0.197, w - 0.066, 0.017, 0.087, paper, lamp);
  const category = words[s < 0 ? 0 : 1];
  if (i === 0) r.sign(0, 2.352, 0.301, min(w - 0.092, 1.541), 0.183, category, trim);
  if (i % 2 === 1) {
    const slot = design === 'jdc-gallery' ? (s < 0 ? 3 : 2) : s < 0 ? 1 : 3;
    const portrait = design === 'jdc-gallery' && slot === 2;
    const width = portrait ? 0.991 : min(w - 0.198, 2.179);
    picture(r, 0, 1.212, width, portrait ? 1.49 : width / 1.5, slot);
    return;
  }
  switch (design) {
    case 'zonasport':
      sports(r, s, w);
      break;
    case 'jdc-gallery':
      dresses(r, s, w);
      break;
    case 'precios-locos':
      home(r, s, w);
      break;
    case 'autoescuela-agora':
      agora(r, s, w);
      break;
    case 'autos-rs-montijo':
      autos(r, s, w);
      break;
    case 'panelex':
      panels(r, s, w);
      break;
    default:
      supplies(r, s, w, design === '05-maquinaria');
  }
}
