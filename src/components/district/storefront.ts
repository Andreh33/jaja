import type { Group } from 'three';
import { Workshop, black, steel, paper } from './studio';
import { finish, glazing, mural, paintBox, plane } from './surfaces';
import { finishes } from './brand-catalog';
import { shops } from './street';
import { sportsFront, storeDetails } from './store-details';
import { displays } from './window-displays';

type Wall = Parameters<typeof finish>[1];
type Front = readonly [surface: Wall, color: string, edge: string, accent: string, floor: Wall, tint: string, lamp: string];
const fronts: Front[] = [
  ['powder', '#1c2936', '#566981', '#a9c5ed', 'slate', '#607184', '#daeeff'],
  ['limestone', '#b99782', '#9c744b', '#ffc096', 'plank', '#96614a', '#ffdab2'],
  ['timber', '#735444', '#af9160', '#f4e3bf', 'marble', '#cfc0aa', '#ffe3bd'],
  ['stucco', '#b9babc', '#484b50', '#dae5e7', 'slate', '#a0a9ad', '#fff6df'],
  ['brick', '#b06540', '#804c36', '#d2cf84', 'plank', '#74543b', '#ffd69c'],
  ['brick', '#9a543b', '#244d31', '#ffe18e', 'flagstone', '#877866', '#ffdd8d'],
  ['limestone', '#bfaa84', '#263e35', '#fdc770', 'slate', '#969378', '#ffdc9c'],
  ['granite', '#555054', '#bbbcc0', '#ffffff', 'marble', '#726866', '#e5efff'],
  ['powder', '#334265', '#8390ac', '#ff8847', 'slate', '#596b7c', '#dcf4ff'],
  ['stucco', '#c9946f', '#443736', '#ffd265', 'slate', '#9a9590', '#ffd596'],
  ['marble', '#d5cdc7', '#a1876a', '#f7dec5', 'marble', '#c0ab9d', '#ffead9'],
  ['timber', '#342e2a', '#a5814d', '#e1b572', 'plank', '#755844', '#ffd489'],
  ['stucco', '#906361', '#aaa29a', '#f7a94e', 'plank', '#ab7851', '#f8f6dd'],
  ['brick', '#983b35', '#b82222', '#ffc953', 'slate', '#b0a599', '#ffe2ab'],
  ['powder', '#181a20', '#414653', '#fa7433', 'plank', '#cabca8', '#dbe7ff'],
  ['brick', '#7a463a', '#473736', '#ffac49', 'plank', '#945e3e', '#ffcc7e'],
  ['powder', '#183a2c', '#315e39', '#b4d45c', 'plank', '#d5b68b', '#fff5dc'],
  ['powder', '#193358', '#124db2', '#85b6ff', 'slate', '#86949f', '#dcefff'],
];

const labels: Record<string, string> = {
  'colegio-santo-tomas': 'Colegio Santo Tomás',
  monopatinmonkey: 'MONOPATÍN MONKEY',
  'granja-orea': 'Orea Camp',
  'los-leones-nuptiae': 'Los Leones · Nuptiae',
};
const captions = [
  'Vehículos de ocasión',
  'Moda y complementos',
  'Promoción inmobiliaria',
  'Estudio de arquitectura',
  'Granja escuela',
  'Frutas y verduras',
  'Colegio',
  'Autoescuela',
  'Panel sándwich',
  'Protección solar',
  'Estudio capilar',
  'Ceremonia',
  'Deportes',
  'Electrodomésticos',
  'Movilidad eléctrica',
  'Street food',
  'Maquinaria forestal',
  'Ferretería',
];

function signage(s: Workshop, p: Group, i: number) {
  if (i === 12) {
    sportsFront(s, p);
    return;
  }
  const shop = shops[i],
    id = shop.id;
  const { aspect, back, iconOnly } = finishes[id];
  const [, , edge, accent] = fronts[i];
  const mount = s.metal(edge, 0.31);
  const x = i === 7 ? -0.923 : i === 3 ? -1.743 : 0;
  const y = 4.574,
    z = 1.583;
  const h = [3, 7].includes(i) ? 1.02 : i === 6 ? 1.196 : 1.324;
  const panelWidth = [
    9.917, 6.617, 9.584, 5.417, 6.774, 7.503, 8.483, 6.354, 4.729, 3.407, 5.814, 8.566, 4.93, 6.128, 8.243, 5.638, 10.32,
    7.284,
  ][i];
  s.box(p, x, y, z - 0.128, panelWidth + 0.085, h + 0.082, 0.259, mount, 0.033);
  s.box(p, x, y, z + 0.025, panelWidth, h, 0.081, paintBox(s, back, 0.874), 0.027);
  s.box(p, x, y + h * 0.5 + 0.08, z - 0.058, panelWidth + 0.24, 0.048, 0.619, mount);
  s.box(p, x, y + h * 0.5 + 0.042, z + 0.209, panelWidth - 0.075, 0.024, 0.044, s.lamp('#fff8dc', 1.31));
  const logoHeight = Math.min(h * 0.881, (panelWidth - 0.471) / aspect);
  const size = logoHeight * aspect;
  const label = labels[id];
  const signX = iconOnly ? x - panelWidth / 2 + size / 2 + 0.577 : x;
  const sign = mural(s, p, '/district/brands/' + id + '.webp', signX, y, z + 0.081, size, logoHeight, aspect, 1);
  sign.renderOrder = 0.84;
  if (i === 14) {
    const x = -1.613,
      depth = z + 0.124;
    s.text(p, x, 4.939, depth, 1.883, 0.419, 'MONO', '#e32d27', 'italic 900 106px Arial');
    s.text(p, 1.148, 4.934, depth, 1.773, 0.249, 'SINCE 2017', '#eee4ce', 'italic bold 102px Arial');
    s.text(p, -0.062, 4.553, depth, 4.983, 0.674, 'PATIN', '#697cde', 'italic 900 107px Arial');
    s.text(p, -0.07, 4.11, depth, 4.226, 0.236, 'la casa de los patinetes', '#e9dfc5', 'italic bold 103px Georgia');
    return;
  }
  if (iconOnly && label) {
    const lettering = panelWidth - size - 1.383;
    const letterColor = i === 6 ? '#123f31' : '#2d2924';
    const font = 'bold 119px Georgia';
    s.text(p, x + size / 2 + 0.121, y, z + 0.095, lettering, Math.min(0.959, h * 0.84), label, letterColor, font);
  }
  for (const d of [-1, 1]) {
    s.light(p, x + d * panelWidth * 0.26, y, z + 0.138, panelWidth * 0.871, h * 1.35, '#ffecce', 0.068, 'wall');
    if (i !== 7 && i !== 3 && panelWidth < 9.5) {
      const px = panelWidth * 0.25 + 2.608;
      s.tube(p, px * d, 4.591, 1.473, 0.097, 0.382, mount);
      s.tube(p, px * d, 4.38, 1.473, 0.076, 0.031, s.lamp('#ffdb98'));
      s.light(p, px * d, 4.216, 1.531, 1.933, 1.312, '#ffe9b9', 0.432, 'wall');
      s.light(p, px * d, 4.997, 1.531, 1.277, 1.107, '#ffdc96', 0.249, 'wall');
    }
  }
  if (i === 7) {
    return;
  }
  if (i === 9) {
    for (const d of [-1, 1])
      s.text(p, 2.608 * d, 4.52, 1.492, 1.139, 0.27, d < 0 ? 'PROTECCIÓN' : 'SOLAR', '#ffde98', '600 89px Arial');
  }
  if (i === 3) {
    s.text(p, 2.788, 4.526, 1.516, 2.69, 0.363, 'ARQUITECTURA', '#eff6fa', '500 91px Arial');
    return;
  }
  // Projecting, two-sided enamel blade with the original artwork.
  const plate = s.group(p, 4.939, 3.757, 2.205);
  s.box(plate, 0, 0.574, -0.433, 0.064, 0.071, 1.822, mount);
  for (const dir of [-1, 1]) s.tube(plate, 0, 0.481, dir * 0.319, 0.036, 0.223, mount);
  s.box(plate, 0, 0, 0, 0.178, 0.917, 1.037, mount, 0.055);
  s.box(plate, 0, 0, 0, 0.204, 0.863, 0.988, paintBox(s, back, 0.717), 0.054);
  const bladeH = Math.min(0.793, 0.895 / aspect);
  for (const d of [-1, 1]) {
    const logo = mural(s, plate, districtBrand(id), d * 0.106, 0, 0, bladeH * aspect, bladeH, aspect, 0.934);
    logo.rotation.y = (d * Math.PI) / 2;
  }
  s.light(plate, 0, 0.491, 0.58, 0.67, 0.67, accent, 0.173);
}

const districtBrand = (id: string) => '/district/brands/' + id + '.webp';

function entrance(s: Workshop, p: Group, index: number) {
  const [, , metal, accent] = fronts[index],
    framemat = s.metal(metal, 0.283);
  const street = shops[index];
  const stone = finish(s, 'kerb', '#62635f');
  // Mullions, recessed door, gasket, push bar, threshold and a small information plaque.
  const left = index === 7 ? 2.617 : 2.923;
  const right = 4.499;
  const w = right - left;
  const prefix = String(index + 1).padStart(2, '0');
  const centre = (left + right) * 0.5;
  const height = 3.276;
  const y = 0.53 + height / 2;
  const glass = glazing(s);
  for (const x of [-4.503, left, right]) {
    s.box(p, x, y, 1.085, 0.102, height, 0.182, framemat);
    s.box(p, x, y, 1.183, 0.042, height, 0.012, black);
  }
  for (const at of [0.568, 3.763]) {
    s.box(p, (left - 4.5) / 2, at, 1.076, left + 4.5, 0.098, 0.179, framemat);
    s.box(p, (left - 4.5) / 2, at + 0.054, 1.157, left + 4.443, 0.019, 0.012, black);
  }
  for (const x of [-4.115, left - 0.065]) s.box(p, x, 2.19, 1.082, 0.025, 3.095, 0.082, framemat);
  const pane = plane(s, p, (left - 4.5) / 2, y, 1.086, left + 4.496, height - 0.096, glass);
  pane.renderOrder = 2;
  // Fine frosted edge and clear glass at eye level.
  s.box(p, (left - 4.5) / 2, 0.661, 1.09, left + 4.49, 0.018, 0.012, metal);
  s.box(p, centre, 3.589, 1.103, w, 0.432, 0.222, framemat);
  s.box(p, centre, 3.593, 1.233, w - 0.054, 0.363, 0.041, '#202830');
  s.text(p, centre, 3.58, 1.266, w * 0.687, 0.287, prefix, accent, 'bold 118px Arial');
  s.box(p, centre, 0.503, 1.464, w, 0.054, 0.805, stone);
  const depth = index === 7 ? 0.191 : 0.782;
  for (const side of [left, right]) s.box(p, side, 1.911, depth, 0.063, 2.671, 0.126, framemat);
  s.box(p, centre, 3.239, depth, w, 0.109, 0.126, framemat);
  s.box(p, centre, 0.623, depth, w, 0.122, 0.128, framemat);
  const door = plane(s, p, centre, 1.929, depth + 0.019, w - 0.077, 2.564, glass);
  door.renderOrder = 2;
  const pull = s.metal('#d6d5cd', 0.201);
  s.tube(p, left + 0.201, 1.579, depth + 0.181, 0.024, 0.916, pull);
  for (const py of [1.216, 1.956]) s.box(p, left + 0.201, py, depth + 0.113, 0.039, 0.037, 0.14, pull);
  const addr = 4.855;
  s.box(p, addr, 2.037, 1.464, 0.439, 0.598, 0.065, framemat);
  s.box(p, addr, 2.037, 1.511, 0.342, 0.506, 0.063, black);
  for (let k = 0; k < 4; k++) s.box(p, addr, 2.225 - k * 0.047, 1.548, 0.26, 0.013, 0.019, steel);
  s.box(p, addr, 1.977, 1.55, 0.148, 0.037, 0.019, paper);
  s.box(p, addr, 1.904, 1.551, 0.048, 0.025, 0.02, s.lamp('#dff79f'));
  s.box(p, 4.199, 2.032, depth + 0.123, 0.39, 0.489, 0.019, '#ebede4');
  s.text(p, 4.199, 2.16, depth + 0.137, 0.314, 0.087, 'HORARIOS', '#111826');
  for (let i = 0; i < 4; i++) s.box(p, 4.199, 2.032 - i * 0.042, depth + 0.14, 0.237, 0.011, 0.014, black);
  if (index !== 7) {
    const line = s.text(p, centre, 2.875, depth + 0.126, w * 0.813, 0.146, street.domain, '#f9f8f3', '500 97px Arial');
    if (index === 0) {
      s.box(p, centre, 2.875, depth + 0.108, w * 0.841, 0.167, 0.019, black);
      const innerText = s.text(p, centre, 2.875, depth + 0.086, w * 0.714, 0.132, 'SALIDA', '#eeffff', '700 108px Arial');
      innerText.rotation.y = Math.PI;
      line.position.z = depth + 0.134;
    }
  }
}

function interior(s: Workshop, p: Group, i: number) {
  const shop = shops[i],
    [, , , accent, floor, tint, lamp] = fronts[i];
  const panel = finishes[shop.id];
  const automotive = i === 0 || i === 7;
  const ceiling = s.metal(i === 0 || i === 14 ? '#344152' : i >= 16 ? '#f8f6f1' : '#b6aea2', 0.557);
  const chrome = s.metal('#b6bfc5', 0.25);
  s.box(p, 0, 0.4875, -1.991, 10.156, 0.098, 7.507, finish(s, floor, tint));
  s.box(p, 0, 3.866, -2.253, 10.38, 0.118, 7.326, ceiling);
  const framed = [3, 5, 12, 17].includes(i);
  const wood = [5, 12].includes(i);
  const rear = wood
    ? finish(s, 'plank', i === 5 ? '#775641' : '#57433a')
    : i === 7
      ? '#c5c6cf'
      : i === 0
        ? '#1e2b3a'
        : i === 3
          ? '#aeaca6'
          : i === 16
            ? '#415541'
            : i === 17
              ? '#b8b9b4'
              : '#5b514a';
  s.box(p, 0, 2.16, -5.644, 9.611, 3.227, 0.235, rear);
  if (panel.photo) {
    const wall = automotive ? 3.16 : i === 3 ? 3.296 : i === 17 ? 2.005 : wood ? 2.662 : 9.06;
    const h = automotive || framed ? wall / (panel.photoAspect ?? 16 / 9) : 3.231;
    const x = i === 7 ? -2.516 : i === 0 ? -2.431 : i === 3 ? -2.421 : wood ? -2.236 : 0;
    const y = automotive ? 2.38 : i === 3 ? 2.432 : i === 17 ? 2.947 : wood ? 2.754 : 2.181;
    const z = -5.463;
    s.box(p, x, y, z - 0.018, wall + 0.076, h + 0.077, 0.059, chrome);
    const strength = automotive ? 0.911 : [2, 3, 5, 10, 12, 13].includes(i) ? 0.49 : 0.723;
    mural(s, p, '/district/backdrops/' + shop.id + '.webp', x, y, z + 0.033, wall, h, panel.photoAspect ?? 16 / 9, strength);
    if (wood) {
      s.box(p, 1.492, 2.644, z - 0.038, 3.346, 1.268, 0.091, paintBox(s, panel.back, 0.74));
      const size = Math.min(0.929, 3.033 / panel.aspect);
      mural(s, p, districtBrand(shop.id), 1.492, 2.644, z + 0.026, size * panel.aspect, size, panel.aspect);
    }
    if (i === 0) {
      s.box(p, 1.452, 2.34, -5.464, 4.06, 1.325, 0.111, paintBox(s, panel.back, 0.74));
      const size = Math.min(0.943, 3.73 / panel.aspect);
      mural(s, p, districtBrand(shop.id), 1.452, 2.34, -5.391, size * panel.aspect, size, panel.aspect);
      s.text(p, 1.452, 1.352, -5.389, 3.811, 0.237, captions[i], '#faf8f2', '600 96px Arial');
    }
  }
  const led = s.lamp(lamp, 1.32);
  for (const x of [-3.996, -2.034, 0, 2.034, 3.996]) {
    for (const z of [-4.471, -2.113, 0.178]) {
      if (automotive || i === 3 || i === 8 || i >= 16) {
        s.box(p, x, 3.772, z, 1.943, 0.046, 0.138, chrome);
        s.box(p, x, 3.736, z, 1.928, 0.014, 0.101, led);
      } else {
        s.tube(p, x, 3.735, z, 0.089, 0.148, black);
        s.tube(p, x, 3.656, z, 0.078, 0.024, led);
      }
    }
    s.light(p, x, 3.646, 0.324, 1.751, 1.073, lamp, 0.34);
    s.light(p, x, 0.549, 0.288, 3.542, 3.79, lamp, 0.22, 'floor');
  }
  for (const d of [-1, 1]) {
    s.box(
      p,
      4.505 * d,
      2.173,
      -2.307,
      0.093,
      3.278,
      6.786,
      finish(
        s,
        i % 2 && i !== 17 ? 'plank' : 'powder',
        i === 16 ? '#b8c2ac' : i === 17 ? '#b5b9b7' : i % 2 ? '#7a5a46' : '#465263',
      ),
    );
    s.box(p, 4.398 * d, 0.59, -2.309, 0.119, 0.099, 6.722, chrome);
    s.box(p, 4.352 * d, 3.751, -2.339, 0.111, 0.094, 6.747, led);
    for (let n = 0; n < 6; n++) s.box(p, 4.424 * d, 2.174, -4.891 + n * 0.974, 0.074, 3.151, 0.054, chrome);
    s.shadow(p, d * 4.374, 0.55, -2.351, 2.573, 8.66, 0.711);
    s.light(p, d * 3.939, 2.064, -5.366, 2.179, 3.17, accent, 0.231, 'wall');
  }
  s.shadow(p, 0, 0.551, -5.431, 12.81, 3.262, 0.642);
  const showroom = s.group(p, 0, 0.54, -1.636);
  // A separate batch lets long, oblique views skip the detailed merchandise hidden
  // by the piers, without dropping the illumination, glass or opening itself.
  s.batch.add(showroom);
  s.showrooms.set(i, showroom);
  displays(s, showroom, shop.id);
}

export function store(s: Workshop, p: Group, i: number) {
  const [stone, color, metal, glow] = fronts[i];
  const face = finish(s, stone, color);
  const trim = s.metal(metal, 0.283);
  const base = finish(s, 'kerb', i % 3 === 0 ? '#34353b' : '#807a76');
  // Recessed display, full-height stone piers and a separate service entrance.
  s.box(p, 0, 2.708, -7.55, 11.741, 5.344, 4.214, color);
  s.box(p, 0, 0.244, -2.03, 11.798, 0.489, 7.775, base);
  for (const d of [-1, 1]) {
    s.box(p, 5.164 * d, 2.711, -2.276, 1.246, 5.344, 7.421, face);
    s.box(p, 5.172 * d, 0.417, 1.462, 1.201, 0.318, 0.183, base);
    s.box(p, 4.564 * d, 2.209, 1.426, 0.034, 3.232, 0.177, trim);
    s.box(p, 5.748 * d, 2.696, 1.454, 0.041, 5.274, 0.077, trim);
  }
  s.box(p, 0, 4.596, -2.89, 11.584, 1.463, 8.617, face);
  s.box(p, 0, 5.32, -3.307, 11.788, 0.166, 9.874, trim);
  const inset = i === 14 ? 0.809 : 0;
  s.box(p, -inset, 0.351, 1.916, 9.12 - 2 * inset, 0.148, 0.317, base);
  s.box(p, -inset, 0.297, 2.175, 9.12 - 2 * inset, 0.052, 0.25, base);
  for (const x of [-4.424, 4.424]) {
    s.light(p, x, 2.271, 1.419, 1.24, 4.749, glow, 0.114, 'wall');
    s.shadow(p, x, 0.292, 1.89, 2.744, 3.983, 0.487);
  }
  interior(s, p, i);
  entrance(s, p, i);
  signage(s, p, i);
  storeDetails(s, p, i);
  if ([5, 13, 15].includes(i)) {
    const cover = s.group(p, 0, 3.86, 1.492);
    const count = i === 13 ? 21 : 17;
    const width = 9.207 / count;
    const color = i === 5 ? '#327443' : i === 13 ? '#b6261e' : '#c26327';
    for (let n = 0; n < count; n++) {
      const stripe = n % 2 === 0 ? color : i === 15 ? '#3f2a22' : '#f6ead9';
      const x = (n - (count - 1) * 0.5) * width;
      s.box(cover, x, -0.18, 0.591, width + 0.003, 0.034, 1.271, stripe).rotation.x = 0.294;
      s.box(cover, x, -0.462, 1.201, width, 0.198, 0.035, stripe, 0.073);
    }
    for (const d of [-1, 1]) s.pole(cover, [d * 4.429, -0.911, -0.075], [d * 4.429, -0.384, 1.206], 0.021, trim);
  }
}
