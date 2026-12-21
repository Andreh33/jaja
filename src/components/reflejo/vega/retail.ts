import * as T from 'three';
import type { Front } from './facades';
import {
  Room,
  type Theme,
  fittingsMaterial,
  ink,
  nickel,
  paper,
  wood,
  grain,
  brushed,
  lamp,
  slat,
  sides,
  floor,
  oak,
} from './retail-room';
import { merchandise } from './retail-stock';

const { PI, cos, sin, min, max, ceil } = Math;
const iron = 0x304050;
function theme(f: Front): Theme {
  switch (f.project) {
    case 'zonasport':
      return {
        trim: 0x17337a,
        face: 0xc52c33,
        wall: 0xe6e5dc,
        tile: 0xc88750,
        words: ['RUNNING', 'TENIS   /   PÁDEL'],
        warm: true,
      };
    case 'autoescuela-agora':
      return {
        trim: 0x163d77,
        face: 0x643a83,
        wall: 0xe5e7e7,
        tile: 0xb8b4ae,
        words: f.town ? ['AULA DE TEORÍA', 'PRÁCTICAS'] : ['FORMACIÓN VIAL', 'PERMISO B'],
      };
    case 'jdc-gallery':
      return {
        trim: 0x925452,
        face: 0xb89356,
        wall: 0xefdace,
        tile: 0xc19571,
        words: ['COLECCIÓN', 'FIESTA'],
        warm: true,
      };
    case '05-maquinaria':
      return {
        trim: f.address?.includes('Huertas') ? 0x1b355e : 0x244634,
        face: 0xe96418,
        wall: 0xe2dfd7,
        tile: 0x838989,
        words: f.address?.includes('Huertas') ? ['RECAMBIOS', 'SERVICIO TÉCNICO'] : ['FORESTAL', 'JARDÍN'],
      };
    case 'gonzalez-del-viejo':
      return {
        trim: 0x2c3539,
        face: f.address?.includes('Colón') ? 0xe3b522 : 0x99b72c,
        wall: 0xe3e4db,
        tile: 0x9b9c9b,
        words: f.address?.includes('Colón') ? ['PINTURA', 'HERRAMIENTAS'] : ['FERRETERÍA', 'BRICOLAJE'],
      };
    case 'precios-locos':
      return { trim: 0xb92623, face: 0xe8a224, wall: 0xebedea, tile: 0xb9c0be, words: ['LAVADO', 'FRÍO'] };
    case 'panelex':
      return {
        trim: 0x1b2b58,
        face: 0xc65f29,
        wall: 0xcbd1ce,
        tile: 0x858d90,
        words: ['CUBIERTAS', 'FACHADAS'],
      };
    default:
      return {
        trim: 0x173153,
        face: 0xae3425,
        wall: 0xced1d2,
        tile: 0x777e81,
        words: ['LLANTAS', 'OCASIÓN'],
      };
  }
}
function room(r: Room) {
  const {
    depth: d,
    width: w,
    half: a,
    height: h,
    theme: { trim, face, tile, wall, warm },
    f,
  } = r;
  const fashion = f.project === 'jdc-gallery',
    sport = f.project === 'zonasport';
  const ceiling = fashion ? 0xebe2d5 : 0x54585b;
  r.box(0, 0.01, -d * 0.5, w, 0.02, d, tile, warm ? oak : floor);
  r.box(0, h + 0.018, -d * 0.5, w, 0.036, d, ceiling);
  r.box(0, h * 0.5, -d, w, h, 0.041, wall);
  const runners = ceil(d / 1.82);
  for (const s of sides) {
    const x = s * (a - 0.82);
    r.box(a * s, h * 0.5, -d * 0.5, 0.04, h, d, wall);
    r.box((a - 0.04) * s, 0.079, -d * 0.5, 0.045, 0.112, d, ink);
    r.box((a - 0.09) * s, h - 0.117, -d * 0.5, 0.176, 0.224, d, trim);
    r.box((a - 0.088) * s, h - 0.231, -d * 0.5, 0.092, 0.012, d, paper, lamp);
    r.box(x, h - 0.087, -d * 0.5, 0.082, 0.054, d - 0.241, ink);
    r.box(x, h - 0.122, -d * 0.5, 0.046, 0.023, d - 0.341, 0xf6f1e4, lamp);
    for (let i = 0; i < runners; i++) {
      const z = (-(i + 0.5) * d) / runners;
      r.rod([x, h - 0.114, z], [x + s * 0.083, h - 0.223, z], 0.057, ink, brushed, 0.076, 12);
      r.rod([x + s * 0.081, h - 0.224, z], [x + s * 0.089, h - 0.233, z], 0.056, 0xffedc9, lamp, 0.054, 12);
      if (s > 0) r.box(0, h - 0.032, z, w - 0.324, 0.062, 0.047, ceiling);
    }
    if (fashion) {
      for (let j = 0; j < 3; j++) {
        const x = s * (1.238 + 0.116 * j),
          y = h - 0.486 - 0.129 * cos(3 * j + s);
        r.rod([x, y, -d + 0.792], [x, h, -d + 0.792], 0.006, face, brushed);
        r.rod([x, y - 0.016, -d + 0.792], [x, y + 0.065, -d + 0.792], 0.036, face, brushed);
        r.rod([x, y - 0.036, -d + 0.792], [x, y - 0.246, -d + 0.792], 0.059, 0xffdfae, lamp, 0.054, 12);
      }
    }
    if (sport) {
      r.box(s * (a - 0.832), 0.024, -d * 0.5, 0.032, 0.006, d - 0.095, paper);
      r.box(s * (a - 0.867), 0.024, -d * 0.5, 0.016, 0.006, d - 0.095, face);
    }
  }
  if (sport) r.ring(0, 0.023, -d * 0.5, 0.709, 0.033, paper, 0, 44);
  const center = min(2.94, w - 1.11);
  const faceColour = fashion ? 0xbf9a76 : trim;
  r.box(0, h * 0.5, -d + 0.039, center + 0.06, h, 0.04, faceColour);
  const count = Math.floor(center / 0.071);
  for (let i = 0; i < count; i++)
    r.box(
      center * ((i + 0.5) / count - 0.5),
      h * 0.5,
      -d + 0.075,
      0.036,
      h,
      0.036,
      faceColour,
      fashion ? grain : 0,
    );
  for (const s of sides) r.box(s * center * 0.5, h * 0.5, -d + 0.097, 0.019, h - 0.14, 0.027, paper, lamp);
  const bg = f.project === 'precios-locos' ? 0xcf1d14 : f.project === 'panelex' ? 0x1b2b58 : paper;
  const logo = min(center - 0.147, f.project === 'zonasport' || f.project === 'panelex' ? 1.391 : 2.33);
  const name = f.place ?? '';
  r.box(0, 1.869, -d + 0.149, logo + 0.046, 0.773, 0.103, ink);
  r.box(0, 1.869, -d + 0.202, logo + 0.021, 0.753, 0.016, paper, lamp);
  r.sign(0, 1.869, -d + 0.215, logo, 0.737, name, bg, trim, -1);
  // A low counter and a point of sale, entirely within the last 77 cm.
  const span = min(2.613, w - 0.96);
  r.box(0, 0.469, -d + 0.395, span, 0.876, 0.624, fashion ? 0xbe906c : trim, fashion ? grain : slat);
  r.box(0, 0.103, -d + 0.431, span + 0.02, 0.136, 0.578, ink);
  r.box(0, 0.889, -d + 0.415, span + 0.064, 0.082, 0.689, warm ? wood : paper, warm ? grain : 0);
  r.box(0, 0.825, -d + 0.712, span - 0.025, 0.022, 0.033, paper, lamp);
  r.box(0, 0.197, -d + 0.71, span - 0.025, 0.018, 0.032, face, brushed);
  const till = span * 0.296;
  r.box(till, 0.947, -d + 0.411, 0.315, 0.029, 0.21, ink);
  r.box(till, 1.034, -d + 0.392, 0.073, 0.189, 0.078, nickel, brushed);
  r.box(till, 1.184, -d + 0.428, 0.432, 0.26, 0.038, ink);
  r.box(till, 1.184, -d + 0.453, 0.103, 0.015, 0.013, nickel, brushed);
  r.box(till - 0.309, 0.974, -d + 0.573, 0.112, 0.082, 0.188, ink);
  r.box(till - 0.309, 1.017, -d + 0.55, 0.097, 0.012, 0.078, 0x597282, brushed);
  for (let j = 0; j < 4; j++)
    r.box(-till + j * 0.014, 0.948 + j * 0.033, -d + 0.52, 0.333, 0.032, 0.222, [face, paper, trim, wall][j]);
  const address = f.address ?? '';
  if (address) r.sign(0, 0.493, -d + 0.712, span * 0.827, 0.19, address, fashion ? 0x855047 : trim);
  // Use the full existing returns for framed campaigns where the frontage
  // is wide. Narrow lots keep the same sight line to the till from outside.
  const extra = (w - center) / 2 - 0.42;
  if (extra > 0.907) {
    for (const s of sides) {
      const px = s * (center * 0.5 + extra * 0.5 + 0.116);
      const portrait = fashion && s < 0;
      const pw = min(extra - 0.089, portrait ? 1.07 : 2.112),
        ph = pw / (portrait ? 0.665 : 1.504);
      r.box(px, 1.464, -d + 0.113, pw + 0.103, ph + 0.093, 0.088, ink);
      r.sign(px, 1.464, -d + 0.164, pw, ph, '', iron, paper, portrait ? 1 : s < 0 ? 2 : 3);
      r.box(px, 1.434 + ph * 0.5 + 0.153, -d + 0.145, pw * 0.77, 0.023, 0.067, paper, lamp);
    }
  }
}

export function retail(f: Front, centre: number, width: number, depth: number, mobile: boolean): T.Group {
  const root = new T.Group();
  root.name = 'Interior · ' + f.place + ' · ' + f.address;
  root.position.set(f.x + centre * cos(f.yaw), 0, f.z - centre * sin(f.yaw));
  root.position.y = .128;
  root.rotation.y = f.yaw;
  const r = new Room(f, width, depth, mobile, theme(f));
  room(r);
  const span = depth - 1.416;
  const count = max(1, Math.floor(span / 1.864));
  const bay = span / count;
  for (const s of sides) {
    for (let i = 0; i < count; i++) {
      const z = -0.523 - (count - i - 0.5) * bay;
      r.place(s * r.half, z, (s * PI) / 2);
      merchandise(r, s, i, bay - 0.061);
    }
  }
  const geo = r.finish();
  const mesh = new T.Mesh(geo, fittingsMaterial(r));
  mesh.layers.enable(5);
  root.add(mesh);
  const art = r.printMesh();
  if (art) {
    art.layers.enable(5);
    root.add(art);
  }
  return root;
}
