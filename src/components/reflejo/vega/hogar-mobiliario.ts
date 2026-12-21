import type { Batch } from './geometry';
import type { Fixture } from './hogar';

// Existing atlas entries. Geometry is appended to the one surviving masonry
// mesh, so each damaged lot still has the same number of draw calls.
const oak = 4,
  iron = 5,
  textile = 10,
  tile = 9,
  stone = 14,
  brass = 15;
const walnut = [0x865637, 0x70472f, 0x976440, 0xb2875a, 0x774e36];
const linen = [0x607a72, 0x9a7462, 0x626e80, 0xb5a490, 0x697565, 0x99533d];
const enamel = [0x667864, 0x395866, 0x843d30, 0x9e7447, 0x49645c, 0x647284];
const jackets = [0x84472d, 0xc0ad87, 0x406465, 0x403436, 0xa88240, 0xbdb6a0];
const dark = 0x342c28,
  matte = 0x212528,
  porcelain = 0xe7ded0,
  steel = 0x868986;
const signs = [-1, 1];
const { min, max, cos, sin } = Math;

export function furnish(
  b: Batch,
  f: Fixture,
  mobile: boolean,
  broken: boolean,
  floor: number,
  upperSupport: boolean,
) {
  const { w, d, seed, c, s, style } = f;
  const wood = walnut[(seed >>> 5) % walnut.length],
    fabric = linen[seed % linen.length],
    paint = enamel[(seed >>> 11) % enamel.length];
  const p = (x: number, y: number, z: number, col: number, u: number, v: number, map: number, ao: number) => {
    b.point(f.x + c * x + s * z, floor + y, f.z - s * x + c * z, col, u, v, map, ao);
  };
  // Chamfered profile. Indexed side strips and small inset lids keep the
  // upholstery from reading like rectilinear wall blocks at player height.
  function body(
    x: number,
    base: number,
    z: number,
    width: number,
    h: number,
    depth: number,
    col: number,
    map = oak,
    r = 0,
    angle = 0,
  ) {
    const a = width * 0.5,
      e = depth * 0.5;
    const inset = min(r, a * 0.6, e * 0.6);
    const dx = cos(angle),
      dz = sin(angle);
    const point = (u: number, v: number, y: number, shade: number, side = false) => {
      p(
        x + dx * u + dz * v,
        y,
        z - dz * u + dx * v,
        col,
        (side ? v : u) + 0.137,
        (side ? 0 : v) + y * 0.71 + 0.31,
        map,
        shade,
      );
    };
    const contour =
      inset > 0.001
        ? [
            [-a + inset, -e],
            [a - inset, -e],
            [a, -e + inset],
            [a, e - inset],
            [a - inset, e],
            [-a + inset, e],
            [-a, e - inset],
            [-a, -e + inset],
          ]
        : [
            [-a, -e],
            [a, -e],
            [a, e],
            [-a, e],
          ];
    const count = contour.length,
      k = b.pts.length / 3,
      top = base + h;
    for (let i = 0; i < count; i++) {
      const [u, v] = contour[i];
      point(u, v, top, 0.92);
      if (i > 0 && i < count - 1) b.ids.push(k, k + i + 1, k + i);
    }
    const bevel = min(inset * 0.58, h * 0.17);
    for (let i = 0; i < count; i++) {
      const [u, v] = contour[i],
        [U, V] = contour[(i + 1) % count],
        j = b.pts.length / 3;
      const left = angle ? 0 : v === V ? (v > 0 ? 0.94 : 0.62) : 0.8;
      const ao = left || 0.78;
      const spread = (q: number, m: number) => q * (1 + bevel / m);
      const side = u === U;
      point(u, v, base, 0.48, side);
      point(U, V, base, 0.48, side);
      if (bevel > 0) {
        point(spread(u, a), spread(v, e), top - bevel, ao * 0.92, side);
        point(spread(U, a), spread(V, e), top - bevel, ao * 0.92, side);
        b.ids.push(j, j + 2, j + 3, j, j + 3, j + 1, j + 2, j + 4, j + 5, j + 2, j + 5, j + 3);
      } else b.ids.push(j, j + 2, j + 3, j, j + 3, j + 1);
      point(u, v, top, ao, side);
      point(U, V, top, ao, side);
    }
  }
  function round(
    x: number,
    y: number,
    z: number,
    h: number,
    lower: number,
    upper: number,
    col: number,
    map = iron,
  ) {
    b.column(f.x + c * x + s * z, f.z - s * x + c * z, y + floor, h, lower, upper, col, map, mobile ? 6 : 10);
  }
  function legs(width: number, depth: number, height: number, colour = dark, thick = 0.052) {
    for (const i of signs)
      for (const j of signs) body(i * width * 0.5, 0, j * depth * 0.5, thick, height, thick, colour);
  }
  function stripe(x: number, y: number, z: number, width: number, h: number, col: number, map = oak) {
    const k = b.pts.length / 3;
    for (const [a, t] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      p(x + a * width * 0.5, y + h * t, z, col, a * width * 0.5, t * h, map, t ? 0.9 : 0.68);
    }
    b.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  function mug(x: number, y: number, z: number) {
    round(x, y, z, 0.114, 0.046, 0.054, porcelain, stone);
    round(x, y + 0.114, z, 0.001, 0.039, 0.039, 0x482d17);
    body(x + 0.06, y + 0.019, z, 0.026, 0.068, 0.017, porcelain, stone);
  }
  function planter(x: number, y: number, z: number) {
    round(x, y, z, 0.169, 0.074, 0.112, 0xa35937, stone);
    round(x, y + 0.169, z, 0.026, 0.117, 0.117, 0xbc754e, stone);
    round(x, y + 0.195, z, 0.002, 0.102, 0.102, dark);
    for (let j = 0; j < (mobile ? 4 : 9); j++) {
      const t = j * 2.4,
        u = cos(t),
        v = sin(t),
        r = 0.091 + (j % 3) * 0.035;
      const k = b.pts.length / 3,
        colour = j % 2 ? 0x576635 : 0x75814d;
      const h = y + 0.27 + 0.091 * (j % 3);
      p(x, y + 0.19, z, colour, 0, 0, 10, 0.42);
      p(x + r * u * 0.7 - 0.043 * v, h, z + r * v * 0.7 + 0.043 * u, colour, 0, 0.4, 10, 0.84);
      p(x + r * u, h + 0.042, z + r * v, colour, 0.5, 1, 10, 1);
      p(x + r * u * 0.7 + 0.043 * v, h, z + r * v * 0.7 - 0.043 * u, colour, 1, 0.4, 10, 0.82);
      b.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  if (broken) {
    // Wreckage is reconstructed from the same immutable furniture seed on
    // every client. Keep all fragments inside the old footprint, at rest.
    let noise = seed;
    const rand = () => (noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0) / 4294967296;
    const soft = style === 'sofa' || style === 'bed' || style === 'loveseat' || style === 'single';
    const metal = style === 'rack' || style === 'goods' || style === 'workshop';
    const n = max(3, min(mobile ? 6 : 11, Math.ceil(w * d * 7)));
    for (let i = 0; i < n; i++) {
      const angle = (rand() - 0.5) * 0.81;
      const length = min(w * 0.41, d * 0.66, 0.69) * (0.38 + rand() * 0.62);
      const width = min(d * 0.21, length * 0.39);
      const x = (rand() - 0.5) * (w - length * 1.25),
        z = (rand() - 0.5) * (d - length * 1.25);
      const col = i % 3 === 0 ? (soft ? fabric : paint) : metal ? steel : i % 2 ? wood : dark;
      body(
        x,
        0,
        z,
        length,
        0.033 + rand() * (soft ? 0.12 : 0.071),
        width,
        col,
        metal ? iron : soft ? textile : oak,
        0,
        angle,
      );
    }
    return;
  }
  const front = d * 0.5;
  // An inset walnut frame above the sofa / headboard. All surfaces share
  // the rear wall's support. The low sun and overlapping hills form a print.
  if (upperSupport && (style === 'sofa' || style === 'bed')) {
    const depth = -front - 0.036;
    body(0, 1.259, depth, 1.295, 0.741, 0.082, dark, oak);
    stripe(0, 1.296, depth + 0.043, 1.227, 0.67, porcelain, 13);
    const morning = style === 'bed';
    stripe(0, 1.361, depth + 0.047, 1.086, 0.526, morning ? 0x9ba6ab : 0xe5bd8d, 13);
    const k = b.pts.length / 3,
      sun = seed & 1 ? 0.282 : -0.243;
    for (let i = 0; i < 16; i++) {
      const t = i * 0.392699;
      p(
        sun + 0.097 * cos(t),
        1.726 + 0.097 * sin(t),
        depth + 0.051,
        morning ? 0xffe6bc : 0xbd6038,
        cos(t),
        sin(t),
        13,
        0.86,
      );
      if (i > 1) b.ids.push(k, k + i - 1, k + i);
    }
    for (let j = 0; j < 3; j++) {
      const start = b.pts.length / 3;
      for (let i = 0; i <= 12; i++) {
        const x = (i / 12 - 0.5) * 1.086;
        const y = 1.638 - 0.08 * j + 0.04 * sin(i * 0.93 + j * 3) + 0.037 * cos(x * 8 + (seed % 11));
        const col = (morning ? [0x697a89, 0x545e73, 0x363745] : [0x978161, 0x59706a, 0x324846])[j];
        p(x, 1.361, depth + 0.054 + 0.003 * j, col, x, 0, 13, 0.83);
        p(x, y, depth + 0.054 + 0.003 * j, col, x, y - 1.36, 13, 0.94);
        if (i > 0) {
          const a = start + 2 * i;
          b.ids.push(a - 2, a, a + 1, a - 2, a + 1, a - 1);
        }
      }
    }
  }
  switch (style) {
    case 'bath':
    case 'wash': {
      const rear = -front + 0.09;
      const glaze = seed % 2 ? 0xb9c9bc : 0xb0c3c6;
      body(0, 0, rear - 0.045, w, f.h, 0.09, glaze, tile);
      if (style === 'bath') {
        for (const sign of signs) body(sign * (w * 0.5 - 0.045), 0, 0.045, 0.09, f.h, d - 0.09, glaze, tile);
        body(0.57, 0, front - 0.045, 0.54, f.h, 0.09, glaze, tile);
        body(0, 0.001, 0, w - 0.18, 0.012, d - 0.18, 0xc0ad96, stone);
        body(0.285, 0, front - 0.045, 0.034, f.h, 0.113, wood);
      }
      // Recessed mirror, basin and warm oak vanity.
      body(-0.39, 0.012, rear + 0.258, 0.73, 0.75, 0.516, wood, oak, 0.016);
      body(-0.39, 0.762, rear + 0.269, 0.764, 0.06, 0.538, porcelain, stone, 0.022);
      body(-0.39, 0.822, rear + 0.291, 0.508, 0.081, 0.346, 0xeceae1, stone, 0.064);
      body(-0.39, 0.902, rear + 0.291, 0.431, 0.003, 0.271, 0x939d98, stone, 0.061);
      round(-0.39, 0.822, rear + 0.079, 0.221, 0.018, 0.018, steel);
      body(-0.39, 1.017, rear + 0.15, 0.032, 0.029, 0.15, steel, iron, 0.009);
      body(-0.39, 1.133, rear + 0.022, 0.66, 0.784, 0.044, wood, oak, 0.013);
      stripe(-0.39, 1.165, rear + 0.045, 0.606, 0.72, 0x99aeb4, iron);
      stripe(-0.39, 0.43, rear + 0.517, 0.694, 0.018, dark);
      // The concealed cistern and bowl leave a clear route to the doorway.
      body(0.388, 0.012, rear + 0.106, 0.435, 0.8, 0.212, porcelain, stone, 0.04);
      round(0.388, 0.012, rear + 0.422, 0.355, 0.133, 0.227, porcelain, stone);
      body(0.388, 0.366, rear + 0.41, 0.414, 0.075, 0.49, 0xeee7db, stone, 0.11);
      if (!mobile) {
        body(0.388, 0.812, rear + 0.097, 0.095, 0.011, 0.046, steel, iron, 0.011);
        body(-0.668, 0.822, rear + 0.2, 0.087, 0.134, 0.09, paint, stone, 0.023);
        body(-0.668, 0.956, rear + 0.2, 0.038, 0.045, 0.038, steel, iron);
        stripe(-0.39, 1.889, rear + 0.046, 0.58, 0.018, 0xf3e7d6, brass);
      }
      break;
    }
    case 'loveseat':
    case 'sofa': {
      const seat = (w - 0.46) * 0.5;
      legs(w - 0.29, d - 0.21, 0.136);
      body(0, 0.132, 0, w - 0.06, 0.183, d - 0.06, fabric, textile, 0.044);
      body(0, 0.276, -0.317, w - 0.24, 0.57, 0.204, fabric, textile, 0.043);
      for (const i of signs) {
        body(i * (w / 2 - 0.121), 0.19, 0.014, 0.174, 0.47, 0.843, fabric, textile, 0.047);
        body((seat * 0.5 + 0.006) * i, 0.295, 0.088, seat - 0.009, 0.178, 0.678, fabric, textile, 0.06);
        body((seat * 0.5 + 0.006) * i, 0.47, -0.201, seat - 0.01, 0.394, 0.169, fabric, textile, 0.046);
        if (!mobile)
          body(
            seat * 0.746 * i,
            0.458,
            -0.007,
            0.337,
            0.301,
            0.153,
            i < 0 ? 0xc99758 : porcelain,
            textile,
            0.046,
            i * 0.19,
          );
      }
      break;
    }
    case 'single': {
      legs(w - 0.21, d - 0.18, 0.154);
      body(0, 0.134, 0, w, 0.162, d, wood);
      body(-0.96, 0.122, 0, 0.088, 0.82, d, wood);
      body(0.024, 0.286, 0, w - 0.11, 0.231, d - 0.08, porcelain, textile, 0.044);
      body(0.322, 0.51, 0, 1.31, 0.074, d - 0.054, fabric, textile, 0.044);
      body(-0.244, 0.58, 0, 0.19, 0.031, d - 0.052, 0xc4b698, textile, 0.016);
      body(-0.66, 0.51, 0, 0.396, 0.138, 0.72, 0xf2e5d0, textile, 0.072);
      break;
    }
    case 'bed': {
      legs(w - 0.19, d - 0.26, 0.156);
      body(0, 0.136, 0.035, w, 0.164, d - 0.13, wood);
      body(0, 0.09, -0.995, w, 0.943, 0.088, wood);
      body(0, 0.284, 0.037, w - 0.094, 0.268, d - 0.218, porcelain, textile, 0.043);
      body(0, 0.535, 0.31, w - 0.061, 0.084, 1.309, fabric, textile, 0.038);
      body(0, 0.607, -0.201, w - 0.055, 0.035, 0.231, 0xc4b698, textile, 0.021);
      for (const i of signs) body(i * 0.366, 0.54, -0.652, 0.624, 0.134, 0.372, 0xf2e5d0, textile, 0.075);
      break;
    }
    case 'wardrobe':
    case 'dresser':
    case 'media': {
      const cabinet = f.h - 0.06;
      body(0, 0, 0, w - 0.082, 0.068, d - 0.093, dark);
      body(0, 0.06, -0.024, w, cabinet, d - 0.048, wood);
      const panels = style === 'dresser' ? 3 : 1;
      for (let j = 0; j < panels; j++) {
        const dy = cabinet / panels;
        for (const i of signs) {
          const y = 0.06 + j * dy;
          body(i * w * 0.248, y + 0.011, front - 0.029, w * 0.48, dy - 0.027, 0.039, j === 1 ? dark : wood);
          body(
            i * (panels > 1 ? w * 0.25 : 0.074),
            y + dy * 0.5,
            front - 0.008,
            0.079,
            0.023,
            0.02,
            0xc39857,
            brass,
          );
        }
      }
      if (style === 'media') {
        for (const i of signs) body(0.514 * i, f.h, -0.04, 0.086, 0.124, 0.088, matte, iron);
        body(0, 0.68, -0.055, 1.36, 0.79, 0.074, matte, iron);
        stripe(0, 0.701, -0.016, 1.318, 0.744, 0x35444a, iron);
        stripe(0.593, 0.688, -0.014, 0.016, 0.009, 0xc27358, iron);
      } else if (style === 'dresser') {
        planter(-0.408, f.h, 0.006);
        body(0.257, f.h, 0.012, 0.33, 0.043, 0.245, paint, textile);
        body(0.282, f.h + 0.043, 0, 0.304, 0.034, 0.203, porcelain, textile);
      }
      break;
    }
    case 'kitchen': {
      body(0, 0, 0, w - 0.097, 0.136, d - 0.114, dark);
      body(0, 0.12, -0.029, w - 0.02, 0.778, d - 0.058, paint);
      body(0, 0.9, 0, w, 0.04, d, 0xc3b9a2, stone);
      body(0, 0.94, -0.32, w, 0.497, 0.036, porcelain, tile);
      body(0, 1.434, -0.17, w, 0.66, 0.35, wood);
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * 0.516;
        body(x, 0.137, 0.29, 0.505, 0.743, 0.058, paint);
        body(x, 0.815, 0.324, 0.178, 0.027, 0.039, steel, iron);
        stripe(x, 1.45, 0.009, 0.505, 0.628, porcelain);
        if (!mobile) body(x, 1.49, 0.018, 0.147, 0.024, 0.021, dark, iron);
      }
      body(-0.607, 0.94, 0, 0.619, 0.01, 0.412, steel, iron, 0.025);
      body(-0.607, 0.95, 0, 0.55, 0.013, 0.342, 0x3c4748, iron, 0.027);
      round(-0.607, 0.94, -0.222, 0.248, 0.017, 0.017, steel);
      body(-0.607, 1.165, -0.161, 0.032, 0.031, 0.135, steel, iron);
      body(0.65, 0.94, 0, 0.61, 0.018, 0.444, matte, iron);
      for (const i of signs)
        for (const j of signs) round(0.65 + i * 0.147, 0.958, j * 0.104, 0.008, 0.084, 0.085, 0x555454);
      break;
    }
    case 'desk':
    case 'table':
    case 'workshop':
    case 'stool': {
      const work = style === 'workshop',
        study = style === 'desk',
        tall = f.h - 0.064;
      legs(w - 0.139, d - 0.119, tall, work ? paint : dark, work ? 0.069 : 0.054);
      body(0, tall, 0, w, 0.064, d, work ? 0xb68756 : wood, oak, 0.016);
      if (style === 'stool') break;
      if (study) {
        body(0, f.h, -0.14, 0.287, 0.021, 0.167, dark, iron);
        body(0, f.h, -0.14, 0.07, 0.224, 0.057, matte, iron);
        body(0, 0.92, -0.14, 0.62, 0.4, 0.065, matte, iron);
        stripe(0, 0.937, -0.105, 0.587, 0.366, 0x567781, iron);
        body(0, f.h, 0.164, 0.408, 0.029, 0.134, matte, iron);
        if (!mobile)
          for (let i = 0; i < 4; i++)
            body(0, f.h + 0.029, 0.117 + 0.031 * i, 0.37, 0.012, 0.019, steel, iron);
        mug(0.493, f.h, 0.096);
      } else if (work) {
        body(0.422, f.h, -0.032, 0.642, 0.256, 0.344, 0x9f4b35, iron);
        body(0.422, f.h + 0.239, -0.032, 0.655, 0.053, 0.364, matte, iron);
        body(0.422, f.h + 0.292, -0.032, 0.162, 0.059, 0.063, steel, iron);
        body(-0.48, 0, 0, 0.62, 0.856, 0.564, paint, iron);
        for (let i = 0; i < 4; i++) body(-0.48, 0.24 + 0.156 * i, 0.285, 0.523, 0.048, 0.045, steel, iron);
      } else {
        planter(0.519, f.h, 0);
        mug(-0.53, f.h, 0.17);
        body(-0.091, f.h, 0.044, 0.377, 0.021, 0.244, porcelain, textile, 0, 0.07);
        if (!mobile) body(-0.1, f.h + 0.021, 0.107, 0.166, 0.014, 0.017, paint, iron, 0, -0.17);
      }
      break;
    }
    case 'stock':
    case 'crate': {
      const n = style === 'stock' ? 2 : 1,
        span = w / n;
      for (const i of signs) body(i * w * 0.367, 0, 0, 0.096, 0.117, d, wood);
      body(0, 0.111, 0, w, 0.037, d, wood);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) * 0.5) * span,
            y = 0.148 + j * 0.463;
          body(x, y, 0, span - 0.038, n === 1 ? 0.4 : 0.46, d - 0.08, 0xb68b5b, 13);
          body(x, y + 0.004, front - 0.037, 0.063, n === 1 ? 0.39 : 0.444, 0.01, 0xd7b079, textile);
          stripe(x + 0.11, y + 0.086, front - 0.029, 0.135, 0.087, porcelain, 13);
        }
      break;
    }
    case 'books':
    case 'rack':
    case 'goods': {
      const library = style === 'books',
        storage = style === 'rack';
      const planks = storage ? 3 : 4,
        span = (f.h - 0.117) / planks;
      const metal = library ? wood : paint;
      body(0, 0, -front + 0.03, w, f.h, 0.06, library ? dark : 0x737777, library ? oak : iron);
      for (const i of signs) body(i * (w * 0.5 - 0.035), 0, 0, 0.068, f.h, d, metal, library ? oak : iron);
      for (let j = 0; j <= planks; j++) {
        const y = 0.066 + span * j;
        body(
          0,
          y,
          -0.022,
          w - 0.136,
          0.047,
          d - 0.044,
          library ? wood : storage ? 0xb36a24 : steel,
          library ? oak : iron,
        );
        if (j === planks) break;
        const n = library ? (mobile ? 5 : 9) : storage ? 3 : 5;
        const width = (w - 0.199) / n;
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) * 0.5) * width;
          const variant = ((seed >>> 8) + i * 13 + j * 23) % 37;
          if (!library && variant % 5 === 1) continue;
          const colour =
            library || !storage ? jackets[variant % jackets.length] : variant % 2 ? 0xb48b61 : 0x9d754a;
          const h = (span - 0.074) * (0.59 + (variant % 11) * 0.036);
          body(x, y + 0.047, 0.009, width - 0.012, h, d - 0.171, colour, library ? textile : 13);
          if (!mobile || storage)
            stripe(
              x,
              y + 0.071 + h * 0.56,
              front - 0.074,
              width * 0.67,
              library ? 0.013 : 0.058,
              porcelain,
              13,
            );
        }
      }
      break;
    }
  }
}
