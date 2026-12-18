/* eslint-disable @typescript-eslint/no-require-imports -- Offline Node graphics toolkit. */
const path = require('node:path');
const { createCanvas, GlobalFonts, loadImage, Path2D } = require('@napi-rs/canvas');
const { readFileSync } = require('node:fs');
const out = path.resolve('.local/curso-build/r4');
const W = 1920,
  H = 1080;
const C = {
  ink: '#080d14',
  paper: '#f3f5ef',
  slate: '#192533',
  charcoal: '#101a26',
  navy: '#112b3f',
  cyan: '#66e3ff',
  light: '#f6f7f4',
  gold: '#ffbd71',
  muted: '#b2c5d3',
  indigo: '#315070',
  line: '#384758',
  pencil: '#405064',
  green: '#98edc5',
  red: '#ff967d',
};
const { PI, sin, cos, min, max } = Math;
const TWO = 2 * PI;
const clamp = (t) => min(1, max(0, t));
const ease = (t) => 1 - (1 - clamp(t)) ** 4;
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const map = (v, a, b) => clamp((v - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const two = (v) => String(v).padStart(2, '0');
const frames = (time, fps = 30) => Math.round(time * fps);
const getJson = (file) => JSON.parse(readFileSync(path.resolve(out, file), 'utf8'));

const F = {
  head: 'Syne-720',
  display: 'Syne-655',
  regular: 'Geist-480',
  bold: 'Geist-600',
  heavy: 'Geist-720',
  mono: 'GeistMono-550',
};
for (const face of Object.values(F)) {
  const file = path.resolve(out, face + '.ttf');
  if (!GlobalFonts.registerFromPath(file, face)) throw new Error('Fuente ausente ' + file);
}
const scaleText = { head: -0.063, display: -0.06, regular: -0.024, bold: -0.034, heavy: -0.043, mono: 0 };
const pictograms = {
  phone: 'M6 4 Q4 4 4 6 L4 9 Q5 17 15 20 L18 20 Q20 20 20 18 L20 15 L15 13 L13 15 Q10 14 9 11 L11 9 L9 4 Z',
  screen: 'M4 4H20V17H4ZM8 21H16M12 17V21',
  check: 'M4 13L9 18L20 6',
  sms: 'M3 4H21V16H11L5 20V16H3ZM7 8H17M7 12H13',
  building: 'M3 20H21M6 20V5H17V20M10 20V16H13V20M9 9H10M13 9H14M9 12H10M13 12H14',
  pin: 'M19 10C19 14 12 21 12 21S5 14 5 10A7 7 0 0 1 19 10ZM15 10A3 3 0 1 0 9 10A3 3 0 1 0 15 10',
  clock: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 6V12L16 14',
  calendar: 'M3.5 6H20.5V21H3.5ZM3.5 10H20.5M8 3V8M16 3V8M7 14H10M13 14H16M7 17H10',
  shop: 'M4 10V20H20V10M2 9L5 4H19L22 9Q22 13 17 10Q12 13 7 10Q2 13 2 9M9 20V15H15V20',
  car: 'M3 15V11L5 10L7 5H17L19 10L21 11V17H3ZM6 17V20M18 17V20M6 13H8M16 13H18M5 10H19',
  person: 'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21C4 11 20 11 20 21',
  pen: 'M3 21L4 16L16 4L20 8L8 20ZM14 6L18 10M13 20H21',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  lens: 'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21',
  pointer: 'M5 3L21 13L14 14L18 21L15 22L11 15L6 20Z',
  file: 'M6 3H14L19 8V21H6ZM14 3V8H19M9 12H16M9 16H14',
  tag: 'M3 4H12L21 13L13 21L3 11ZM9 8A1 1 0 1 1 7 8A1 1 0 1 1 9 8',
  map: 'M3 5L9 3L15 5L21 3V19L15 21L9 19L3 21ZM9 3V19M15 5V21',
  clockBack: 'M4 5V10H9M4 10A8.5 8.5 0 1 1 6 18M12 7V12L15 14',
  bolt: 'M13 2L5 14H11L10 22L20 9H13Z',
  mail: 'M3 5H21V19H3ZM3 6L12 13L21 6',
  eyeOff: 'M2 3L21 22M4 8Q0 14 12 19L17 18M7 6Q16 3 22 12L19 15',
  plus: 'M4 12H20M12 4V20',
  down: 'M12 3V21M6 15L12 21L18 15',
  cart: 'M3 4H6L8 15H19L21 7H7M10 20A1 1 0 1 1 8 20A1 1 0 1 1 10 20M20 20A1 1 0 1 1 18 20A1 1 0 1 1 20 20',
  arrow: 'M3 12H21M14 5L21 12L14 19',
  corner: 'M4 20L19 5M6 5H19V18',
  x: 'M5 5L19 19M5 19L19 5',
};
const paths = Object.fromEntries(Object.entries(pictograms).map(([k, v]) => [k, new Path2D(v)]));
async function getAssets(plan) {
  const images = {};
  const need = new Set(['brand/latech-logo.webp', 'equipo/fundadores/foto.jpeg']);
  for (const { project, still } of plan.shots) {
    need.add(still.slice(1));
    need.add('district/backdrops/' + project + '.webp');
    need.add('district/' + project + '.webp');
  }
  for (const file of [
    'estudio/ford-kuga.webp',
    'estudio/t-roc.webp',
    'estudio/duna.webp',
    'estudio/vera.webp',
    'estudio/tienda-05.webp',
    'estudio/120-mark-ii.webp',
    'estudio/agora-montijo.webp',
    'estudio/q-cinco.webp',
  ])
    need.add(file);
  await Promise.all(
    [...need].map(async (name) => {
      images['/' + name] = await loadImage(path.resolve('public', name));
    }),
  );
  return images;
}

function kit(canvas, images, plan, debug = false) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const widthCache = new Map();
  function layer(f) {
    ctx.save();
    f();
    ctx.restore();
  }
  function move(x, y, f, scale = 1, angle = 0) {
    layer(() => {
      ctx.translate(x, y);
      if (angle) ctx.rotate(angle);
      if (scale !== 1) ctx.scale(scale, scale);
      f();
    });
  }
  function fade(op, f) {
    if (op > 0.001)
      layer(() => {
        ctx.globalAlpha *= clamp(op);
        f();
      });
  }
  function box(x, y, w, h, r = 0, bg = C.paper, stroke = null, sw = 2) {
    if (w <= 0 || h <= 0) return;
    if (!r && !stroke) {
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, w, h);
      }
      return;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.max(0, Math.min(w / 2, h / 2, r)));
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = sw;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  function windowed(x, y, w, h, r, f) {
    layer(() => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.clip();
      f();
    });
  }
  function disk(x, y, r, bg, stroke = null, sw = 2) {
    if (r < 0.01) return;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TWO);
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = sw;
      ctx.stroke();
    }
  }
  function ring(x, y, r, start, length, sw, fg) {
    ctx.beginPath();
    ctx.arc(x, y, r, start, start + length);
    ctx.strokeStyle = fg;
    ctx.lineWidth = sw;
    ctx.stroke();
  }
  function line(x1, y1, x2, y2, stroke = C.line, sw = 2, dashes = []) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = sw;
    if (dashes.length) ctx.setLineDash(dashes);
    ctx.stroke();
    if (dashes.length) ctx.setLineDash([]);
  }
  function font(size, face) {
    ctx.font = size + 'px "' + F[face] + '"';
    ctx.letterSpacing = (size * scaleText[face]).toFixed(2) + 'px';
  }
  function measure(str, size, face = 'regular') {
    const k = face + '-' + size + '-' + str;
    if (widthCache.has(k)) return widthCache.get(k);
    font(size, face);
    const w = ctx.measureText(String(str)).width;
    if (widthCache.size > 6400) widthCache.clear();
    widthCache.set(k, w);
    return w;
  }
  function txt(str, x, y, size, color = C.light, face = 'regular', align = 'left', maxW = 0) {
    if (str === undefined || str === null) throw Error('Texto sin definir');
    const w = maxW ? measure(str, size, face) : 0;
    if (maxW && w > maxW) size *= maxW / w;
    font(size, face);
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = align;
    if (debug && maxW && size < 21) console.log('Tipo pequeño', str, Math.round(size));
    ctx.fillText(String(str), x, y);
  }
  function wrap(
    str,
    x,
    y,
    width,
    size,
    color = C.light,
    face = 'regular',
    lh = size * 1.12,
    align = 'left',
  ) {
    const lines = [];
    for (const paragraph of str.split('\n')) {
      let current = '';
      for (const word of paragraph.split(' ')) {
        const candidate = current ? current + ' ' + word : word;
        if (current && measure(candidate, size, face) > width) {
          lines.push(current);
          current = word;
        } else current = candidate;
      }
      if (current) lines.push(current);
    }
    for (let i = 0; i < lines.length; i++) txt(lines[i], x, y + i * lh, size, color, face, align, width);
    return lines.length;
  }
  function icon(name, x, y, size = 54, color = C.cyan, weight = 1.6) {
    if (!paths[name]) throw new Error('Falta el símbolo ' + name);
    move(
      x - size / 2,
      y - size / 2,
      () => {
        ctx.strokeStyle = color;
        ctx.lineWidth = weight;
        ctx.stroke(paths[name]);
      },
      size / 24,
    );
  }
  function photo(src, x, y, w, h, fit = 'cover', ax = 0.5, ay = 0.5) {
    const image = typeof src === 'string' ? images[src] : src;
    if (!image) throw Error('Falta imagen ' + src);
    const ratio = (fit === 'contain' ? min : max)(w / image.width, h / image.height);
    const iw = image.width * ratio,
      ih = image.height * ratio;
    if (fit === 'cover') {
      const sw = w / ratio,
        sh = h / ratio;
      ctx.drawImage(image, (image.width - sw) * ax, (image.height - sh) * ay, sw, sh, x, y, w, h);
    } else ctx.drawImage(image, x + (w - iw) * ax, y + (h - ih) * ay, iw, ih);
  }
  function tag(str, x, y, fg = C.cyan, fill = null, light = false) {
    const w = measure(str, 27, 'mono') + 44;
    box(x, y, w, 54, 27, fill, fill ? null : light ? '#2a3848' : C.line);
    txt(str, x + 22, y + 36, 27, fg, 'mono');
    return w;
  }
  function tick(x, y, t, col = C.cyan) {
    disk(x, y, 24 * ease(t), col);
    if (t > 0.18) fade(ease((t - 0.18) * 2), () => icon('check', x, y, 29, C.ink, 2.4));
  }
  function click(x, y, t) {
    if (t < 0 || t > 1.3) return;
    const u = smooth(t / 1.3);
    fade(1 - u, () => {
      disk(x, y, 21 + 48 * u, '#61d6fd27', C.cyan, 4);
      disk(x, y, 9, C.cyan);
    });
  }
  function grid(x, y, w, h, color, spacing = 70) {
    for (let i = x; i <= x + w; i += spacing) line(i, y, i, y + h, color, 1);
    for (let j = y; j <= y + h; j += spacing) line(x, j, x + w, j, color, 1);
  }
  function wipe(src, x, y, w, h, r, u, zoom = 1, ax = 0.5) {
    const v = ease(u);
    if (v <= 0) return;
    windowed(x, y, w * v, h, r, () =>
      photo(src, x - (zoom - 1) * w * 0.5, y - (zoom - 1) * h * 0.5, w * zoom, h * zoom, 'cover', ax),
    );
  }
  const api = {
    ctx,
    plan,
    images,
    layer,
    move,
    fade,
    box,
    windowed,
    disk,
    ring,
    line,
    txt,
    measure,
    wrap,
    icon,
    photo,
    tag,
    tick,
    click,
    grid,
    wipe,
  };
  return api;
}
module.exports = {
  getJson,
  getAssets,
  createCanvas,
  kit,
  F,
  W,
  H,
  C,
  TWO,
  PI,
  clamp,
  smooth,
  mix,
  ease,
  map,
  two,
  frames,
  out,
  sin,
  cos,
};
