import type { Shell } from './data';
import type { Batch } from './geometry';

// House 16744. Local u follows Puente from the corner towards the adjoining
// house. Positive d points into the plot. The two party lines are not parallel.
export function cubiertaPuente(b: Batch, row: Shell): void {
  const [, , , , , , xy, triangles] = row;
  const h = row[0] * .01;
  const x = xy[18] * .01, z = xy[19] * .01;
  const dx = xy[16] * .01 - x, dz = z - xy[17] * .01;
  const width = Math.hypot(dx, dz), c = dx / width, s = dz / width;
  const side = (i: number) => {
    const du = xy[i * 2] * .01 - x, dv = xy[i * 2 + 1] * .01 - z;
    return [(du * c - dv * s), -du * s - dv * c] as const;
  };
  const [u0, d0] = side(0), [u7, d7] = side(7);
  const left = (d: number) => d * u0 / d0;
  const right = (d: number) => width + (u7 - width) * d / d7;
  const end = 11.2, ridge = 5.57, rise = 1.63, drip = -.211;
  const level = (d: number) => .021 + (rise - .021) *
    (d < ridge ? (d - drip) / (ridge - drip) : (end - d) / (end - ridge));
  const white = 0xf6f1e9, cream = 0xe7d9c6;
  const clay = [0xbb6142, 0xc36a48, 0xae5539, 0xc57750, 0xbd6746];
  const point = (u: number, d: number, y: number, col: number, ao = 1, map = 7) => {
    const k = b.pts.length / 3;
    b.point(x + u * c - d * s, h + y, z - u * s - d * c, col, u / 1.82, (d + y * .21) / 1.82, map, ao);
    return k;
  };
  const quad = (a: number, q: number, r: number, t: number) => {
    b.ids.push(a, q, r, a, r, t);
  };

  // Sliding the original two frontage vertices back along their own edges
  // retains the surveyed rear notches and the original earcut diagonals.
  const start = b.pts.length / 3;
  for (let i = 0; i < 10; i++) {
    const [u, d] = side(i);
    point(i === 8 ? right(end) : i === 9 ? left(end) : u, i < 8 ? d : end, 0, 0x99533c);
  }
  for (let i = 0; i < triangles.length; i += 3)
    b.ids.push(start + triangles[i], start + triangles[i + 2], start + triangles[i + 1]);

  // Both gables close against the wall head. A thin limewashed fillet
  // follows the roof verge above the windows on Carolina Coronado.
  for (const edge of [left, right]) {
    const stop = (d: number, y: number) => point(edge(d), d, y, white, y > 0 ? .98 : 1.04, 0);
    const a = stop(0, 0), b0 = stop(end, 0), t = stop(ridge, rise);
    b.ids.push(a, b0, t, a, t, stop(0, level(0)), b0, stop(end, level(end)), t);
  }
  for (const [d, next] of [[drip, ridge], [ridge, end]]) {
    const verge = (v: number, drop: number) => point(left(v) - .036, v, level(v) - drop, white, .93, 0);
    quad(verge(d, .062), verge(next, .062), verge(next, 0), verge(d, 0));
    // Short, overlapping side tiles give the fine stepped edge seen from below.
    const n = Math.ceil((next - d) / .37);
    for (let j = 0; j < n; j++) {
      const lo = d + (next - d) * j / n, hi = d + (next - d) * (j + 1) / n;
      const rim = (v: number, dy: number, shade: number) =>
        point(left(v) - .047, v, level(v) + dy, clay[j % clay.length], shade);
      quad(rim(lo, -.018, .58), rim(hi, -.018, .58), rim(hi, .039, .96), rim(lo, .039, 1));
      quad(rim(lo, .039, 1), point(left(lo) + .053, lo, level(lo) + .051, clay[j % 5]),
        point(left(hi) + .053, hi, level(hi) + .051, clay[j % 5]), rim(hi, .039, 1));
    }
  }

  // Folded soffit and the small shadow line below the cream cornice.
  const profile = [[0, -.096], [-.082, -.096], [-.082, -.073], [-.15, -.046], [-.15, .043], [0, level(0)]];
  for (let j = 1; j < profile.length; j++) {
    const trim = (i: number, outer: boolean) => {
      const [d, y] = profile[i];
      return point(outer ? right(d) : left(d) - .029, d, y, j === 4 ? white : cream, j < 3 ? .71 : 1, 0);
    };
    quad(trim(j - 1, false), trim(j - 1, true), trim(j, true), trim(j, false));
  }

  // A continuous pan-and-cover section shares the ridge ring. Only the
  // exposed ends have dark reveals. The atlas supplies the transverse joints.
  const courses = Math.round(width / .226);
  const sections = [[0, .003, .63], [.15, .062, .94], [.37, .079, 1.12], [.61, .062, .95], [.76, .003, .62]];
  const strip = (d: number) => {
    const first = b.pts.length / 3;
    for (let i = 0; i < courses; i++) {
      const col = clay[(i * 13 + Math.floor(i / 3)) % clay.length];
      for (const [f, dy, ao] of sections)
        point(left(d) + (right(d) - left(d)) * (i + f) / courses, d, level(d) + dy, col, ao);
    }
    point(right(d), d, level(d) + .003, clay[0], .63);
    return first;
  };
  const front = strip(drip), top = strip(ridge), back = strip(end);
  for (let i = 0; i < courses * sections.length; i++) {
    quad(front + i, front + i + 1, top + i + 1, top + i);
    quad(top + i, top + i + 1, back + i + 1, back + i);
  }
  for (let i = 0; i < courses; i++) {
    const d = drip + .015;
    const mouth = (f: number, dy: number) =>
      point(left(d) + (right(d) - left(d)) * (i + f) / courses, d, level(d) + dy - .008, 0x633827, .52, 16);
    const a = mouth(0, .003), q = mouth(.15, .062), r = mouth(.37, .079);
    const t = mouth(.61, .062), v = mouth(.76, .003);
    b.ids.push(a, q, r, a, r, v, r, t, v);
  }

  for (const d of [drip + .019, end]) {
    const closure = (u: number, y: number) => point(u, d, y, d === end ? 0x944c35 : 0x954e37, .82);
    quad(closure(left(d), 0), closure(right(d), 0), closure(right(d), level(d) + .003), closure(left(d), level(d) + .003));
  }

  // Round clay ridge cap, continuous across the full width of the house.
  const cap = b.pts.length / 3;
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * i / 6, d = ridge - .183 * Math.cos(a);
    const y = rise - .054 + Math.sin(a) * .219;
    for (const u of [left(d) - .057, right(d)]) point(u, d, y, 0xbd6846);
    if (i) {
      const k = cap + 2 * i;
      quad(k - 2, k - 1, k + 1, k);
      if (i > 1) b.ids.push(cap, k - 2, k, cap + 1, k + 1, k - 1);
    }
  }
}
