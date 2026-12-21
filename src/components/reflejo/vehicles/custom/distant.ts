import type { Layout, Vec } from './layout';
import {
  bake,
  Casting,
  sides,
  points,
  mix,
  PI,
  sin,
  cos,
  ink,
  paint,
  window,
  bright,
  tail,
  steel,
  roof,
  trim,
} from './layout';

// Above the practical reading distance of a plate the entire car is one
// draw. A solid smoked canopy, lamp signals and tyres retain its silhouette.
export function distant(l: Layout) {
  const c = new Casting();
  const {
    R,
    J,
    F,
    L,
    W,
    track,
    bottom,
    wall,
    top,
    head,
    beltline,
    baseWidth,
    windowW,
    canopy,
    A,
    B,
    C,
    D,
    ends,
  } = l;
  const stations = [-L, J - 0.325, J, J + 0.369, 0, F - 0.355, F, F + 0.334, L];
  for (const s of sides) {
    c.panel(
      stations.length - 1,
      2,
      (u, v) => {
        const z = stations[Math.round(u * (stations.length - 1))];
        return wall(z, mix(bottom, beltline(z), v), s, -0.012);
      },
      paint,
    );
    c.panel(6, 2, (u, v) => canopy(s, u, v), window);
    for (const k of [0, l.post, 1])
      c.line(
        points(2, (u) => canopy(s, k, u, 0.012)),
        k === l.post ? 0.038 : 0.065,
        k === l.post ? ink : paint,
        2,
      );
    for (const end of [0, 1])
      c.line(
        points(5, (u) => canopy(s, u, end, 0.011)),
        0.033,
        paint,
        5,
      );
    const z = s > 0 ? B : A,
      t = s > 0 ? D : C;
    c.line(
      points(8, (u) => top(z, (2 * u - 1) * baseWidth(z))),
      0.023,
      ink,
      8,
    );
    c.panel(
      6,
      3,
      (u, v) => {
        const x = u * 2 - 1,
          a = top(z, x * baseWidth(z)),
          b = head(t, x * windowW(t));
        return [mix(a[0], b[0], v), mix(a[1], b[1], v), mix(z, t, v)];
      },
      window,
    );
    c.panel(
      8,
      3,
      (u, v) => {
        const Z = mix(z, L * s, v);
        const p = top(Z, (u * 2 - 1) * (baseWidth(Z) + 0.013));
        p[1] += 0.011;
        return p;
      },
      paint,
    );
    c.panel(8, 3, (u, v) => ends(s, (2 * u - 1) * baseWidth(L * s), mix(bottom, beltline(L * s), v)), paint);
    const y = beltline(L * s) - 0.119;
    c.panel(
      4,
      1,
      (u, v) => ends(s, (u - 0.5) * 0.794, bottom + 0.033 + v * (y - bottom - 0.014), 0.046),
      ink,
    );
    for (const k of sides) {
      c.panel(
        3,
        1,
        (u, v) => ends(s, k * (0.354 + u * (W - 0.573)), y - 0.045 + 0.086 * v + 0.038 * u, 0.031),
        s > 0 ? bright : tail,
      );
      c.panel(
        1,
        2,
        (u, v) => {
          const Z = L * s;
          const a = ends(s, k * baseWidth(Z), mix(bottom, beltline(Z), v)),
            b = wall(Z, mix(bottom, beltline(Z), v), k);
          return [mix(a[0], b[0], u), a[1], mix(a[2], b[2], u)];
        },
        paint,
      );
    }
    for (const z of [J, F]) {
      const at = (u: number, r: number, x: number): Vec => [
        s * x,
        R + r * sin(u * PI * 2),
        z + r * cos(u * PI * 2),
      ];
      const x = Math.max(W + 0.018, track * 0.5 + 0.112);
      c.panel(13, 1, (u, v) => at(u, R * (1.021 - 0.373 * v), x + 0.012 * v), ink);
      c.panel(13, 1, (u, v) => at(u, R * 0.989, x - 0.194 * v), ink);
      c.pipe([s * (x + 0.004), R, z], R * 0.653, 0.019, steel, [0, 0, PI * 0.5], 12);
      c.pipe([s * (x + 0.019), R, z], R * 0.27, 0.019, trim, [0, 0, PI * 0.5], 7);
    }
  }
  c.panel(
    8,
    5,
    (u, v) => {
      const z = mix(C, D, v);
      return head(z, windowW(z) * (u * 2 - 1));
    },
    roof,
  );
  c.block([0, bottom + 0.041, 0], [1.551, 0.099, 2 * L - 0.395], ink, 0);
  return bake(c);
}
