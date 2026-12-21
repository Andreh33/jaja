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
  // Sample the exact same longitudinal stations for the side wall, deck,
  // bonnet and canopy to seal the silhouette even on the short tail.
  const steps = 4;
  const panels = 7;
  const stations = [
    ...Array.from({ length: steps }, (_, i) => mix(-L, A, i / steps)),
    ...Array.from({ length: panels }, (_, i) => mix(A, B, i / panels)),
    ...Array.from({ length: steps + 1 }, (_, i) => mix(B, L, i / steps)),
  ];
  for (const s of sides) {
    c.panel(
      stations.length - 1,
      3,
      (u, v) => {
        const z = stations[Math.round(u * (stations.length - 1))];
        return wall(z, mix(bottom, beltline(z), v), s);
      },
      paint,
    );
    c.panel(panels, 3, (u, v) => canopy(s, u, v), window);
    const mirror = canopy(s, l.end - 0.039, 0.057);
    c.ball([s * (W + 0.077), mirror[1] + 0.076, mirror[2] - 0.04], [0.145, 0.069, 0.094], trim, undefined, 6);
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
    const z = s > 0 ? B : A;
    c.line(
      points(8, (u) => top(z, (2 * u - 1) * baseWidth(z))),
      0.023,
      ink,
      8,
    );
    c.panel(8, 3, (u, v) => l.screen(s, 2 * u - 1, v), window);
    c.panel(
      8,
      steps,
      (u, v) => {
        const Z = mix(z, L * s, v);
        return top(Z, (u * 2 - 1) * baseWidth(Z));
      },
      paint,
    );
    c.panel(
      8,
      3,
      (u, v) => {
        const Z = L * s;
        const k = 2 * u - 1;
        const y = mix(bottom, top(Z, k * baseWidth(Z))[1], v);
        return ends(s, k * wall(Z, y, 1)[0], y);
      },
      paint,
    );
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
    panels,
    (u, v) => {
      const z = mix(C, D, v);
      return head(z, windowW(z) * (u * 2 - 1));
    },
    roof,
  );
  c.block([0, bottom + 0.041, 0], [1.551, 0.099, 2 * L - 0.395], ink, 0);
  return bake(c);
}
