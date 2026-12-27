import { rise, stair, swatches, type Design } from './plan';

export type Shape =
  | 'box'
  | 'soft'
  | 'round'
  | 'ball'
  | 'glass'
  | 'shine'
  | 'screen'
  | 'timber'
  | 'brick'
  | 'tile'
  | 'marble'
  | 'glow'
  | 'linen'
  | 'alloy'
  | 'lime'
  | 'shade'
  | 'bulb';
type Kit = {
  piece: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    shape?: Shape,
    turn?: number,
    tilt?: number,
    lean?: number,
  ) => void;
  solid: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle?: number,
    tread?: number,
  ) => void;
  finish: (paint: number) => Shape;
};
const ink = '#263132',
  white = '#f3ecdb',
  cedar = '#aa6c40',
  brass = '#c18d54',
  lamp = '#ffe0a2';
const { west, east, back, front, steps } = stair;
const run = (east - west) / steps,
  step = rise / steps,
  lane = (back + front) / 2;

/** Split both the collision deck and the floor finish around the real stairwell. */
export function deck(plan: Design, kit: Kit) {
  const { piece, solid, finish } = kit;
  const color = swatches[plan.ceiling],
    kind = finish(plan.ceiling);
  for (const [x0, x1, z0, z1] of [
    [-0.28, west, 3.7, 12.36],
    [east, 18.28, 3.7, 12.36],
    [west, east, 3.7, back],
    [west, east, front, 12.36],
  ]) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    solid(x, rise - 0.16, z, x1 - x0, 0.32, z1 - z0);
    piece(x, rise - 0.185, z, x1 - x0, 0.27, z1 - z0, color, kind);
  }
  for (const z of [3.7, 12.36]) {
    piece(9, rise - 0.12, z, 18.64, 0.24, 0.069, ink, 'alloy');
    piece(9, rise - 0.15, z + (z > 8 ? 0.041 : -0.041), 18.6, 0.037, 0.018, brass, 'alloy');
  }
  for (const x of [-0.28, 18.28]) piece(x, rise - 0.12, 8.03, 0.069, 0.24, 8.73, ink, 'alloy');
  piece(14, rise - 0.26, 5.51, 5.61, 0.14, 0.12, ink);
}

export function staircase({ piece, solid }: Kit, cut: boolean) {
  // Facing local -X. The ramp filter and peer interpolation use the physical
  // tread height and yaw, including on the five rotated housing plots.
  for (let i = 0; i < steps; i++) {
    const x = east - run * (i + 0.5),
      y = (i + 1) * (cut ? 0.032 : step);
    solid(x, y / 2, lane, front - back, y, run, Math.PI / 2, step);
    if (!cut) piece(x, (y - 0.061) / 2, lane, run + 0.001, y - 0.061, front - back - 0.05, '#c7af91', 'lime');
    piece(x + 0.012, y - 0.032, lane, run + 0.029, 0.063, front - back, cedar, 'timber');
    piece(x + run * 0.5 + 0.019, y - 0.028, lane, 0.017, 0.024, front - back - 0.02, brass, 'alloy');
    if (i % 3 === 0 && !cut) piece(x + run * 0.5 + 0.004, y - 0.084, lane, 0.012, 0.014, 1.08, lamp, 'shine');
    const railHeight = cut ? 0.2 : 1.04;
    piece(x, y + railHeight * 0.48, front - 0.037, 0.032, railHeight, 0.036, ink, 'alloy');
    solid(x, y + railHeight * 0.48, front - 0.027, run, railHeight, 0.068);
  }
  if (cut) return;
  const pitch = -Math.atan2(rise, east - west);
  for (const z of [back + 0.037, front - 0.037]) {
    piece(
      (west + east) / 2,
      rise * 0.5 + 1.106,
      z,
      Math.hypot(east - west, rise),
      0.064,
      0.067,
      cedar,
      'timber',
      0,
      0,
      pitch,
    );
    piece(
      (west + east) / 2,
      rise * 0.5 + 1.064,
      z,
      Math.hypot(east - west, rise),
      0.023,
      0.04,
      ink,
      'alloy',
      0,
      0,
      pitch,
    );
    for (let i = 0; i < steps; i += 3)
      piece(east - run * (i + 0.5), (i + 1) * step + 0.97, z, 0.05, 0.22, 0.06, brass, 'alloy');
  }
  // Terrace screen shields the stair opening but leaves the landing clear.
  const length = east - west + 0.1,
    mid = (east + west) * 0.5;
  for (const z of [back - 0.04, front + 0.04]) {
    solid(mid, rise + 0.539, z, length, 1.078, 0.075);
    piece(mid, rise + 0.552, z, length, 0.975, 0.036, '#98b9b8', 'glass');
    for (const dy of [0.064, 1.067]) piece(mid, rise + dy, z, length + 0.05, 0.072, 0.062, ink, 'alloy');
    for (let i = 0; i <= 5; i++)
      piece(mid + (i / 5 - 0.5) * length, rise + 0.54, z, 0.04, 1.068, 0.064, ink, 'alloy');
  }
  solid(east + 0.04, rise + 0.54, lane, 0.07, 1.08, front - back + 0.13);
  piece(east + 0.04, rise + 0.54, lane, 0.04, 1.018, front - back + 0.13, '#9bcbcb', 'glass');
  piece(east + 0.04, rise + 1.067, lane, 0.068, 0.071, front - back + 0.13, ink, 'alloy');
}

export function terrace(plan: Design, { solid, piece, finish }: Kit, cut: boolean) {
  if (!plan.upper) return;
  // Preserve the tile scale at the edges of the well. No overlaid faces.
  for (let i = 0; i < 144; i++) {
    const x = i % 18,
      z = 4 + Math.floor(i / 18),
      n = plan.upper.tiles[i];
    function tile(x0: number, x1: number, z0: number, z1: number) {
      if (x0 >= x1 || z0 >= z1) return;
      piece(
        (x0 + x1) / 2,
        -0.025,
        (z0 + z1) / 2,
        x1 - x0 - 0.001,
        0.05,
        z1 - z0 - 0.001,
        swatches[n],
        finish(n),
      );
    }
    if (x + 1 <= west || x >= east || z + 1 <= back || z >= front) tile(x, x + 1, z, z + 1);
    else {
      tile(x, west, z, z + 1);
      tile(east, x + 1, z, z + 1);
      tile(Math.max(x, west), Math.min(x + 1, east), z, back);
      tile(Math.max(x, west), Math.min(x + 1, east), front, z + 1);
    }
  }
  for (const [x, z, v] of [
    [14, 12, false],
    [18, 8, true],
    [14, 4, false],
  ] as const) {
    const h = cut ? 0.34 : 1.09;
    solid(x, h / 2, z, v ? 0.099 : 8, h, v ? 8 : 0.099);
    piece(x, h / 2, z, v ? 0.048 : 8, h - 0.1, v ? 8 : 0.048, '#9bbdb7', 'glass');
    for (let j = 0; j <= 8; j++)
      piece(x + (v ? 0 : j - 4), h / 2, z + (v ? j - 4 : 0), 0.044, h, 0.044, ink, 'alloy');
    for (const y of [0.05, h])
      piece(
        x,
        y,
        z,
        v ? 0.088 : 8.08,
        0.078,
        v ? 8.08 : 0.088,
        y === h ? cedar : ink,
        y === h ? 'timber' : 'alloy',
      );
    if (!cut)
      for (let j = -3; j <= 3; j += 2) {
        const xx = x + (v ? 0 : j),
          zz = z + (v ? j : 0);
        piece(xx, 0.728, zz, 0.07, 0.29, 0.07, lamp, 'shine');
        piece(xx, 0.91, zz, 0.096, 0.075, 0.096, brass, 'alloy');
      }
  }
  if (cut) return;
  // Deep eaves, ribbed soffit and recessed shadow line around the sleeping wing.
  const ceiling = plan.upper.ceiling;
  solid(5, 3.18, 8.02, 10.96, 0.32, 9.12);
  piece(5, 3.145, 8.02, 10.91, 0.25, 9.08, swatches[ceiling], finish(ceiling));
  piece(5, 3.29, 8.02, 11.01, 0.102, 9.17, ink, 'alloy');
  piece(5, 3.345, 8.02, 10.86, 0.035, 9.02, '#c4bcb1', 'lime');
  for (const z of [3.55, 12.49]) {
    piece(5, 3.12, z, 10.99, 0.23, 0.156, white, 'lime');
    piece(5, 2.994, z, 10.97, 0.049, 0.153, ink, 'alloy');
    piece(5, 2.966, z, 9.64, 0.01, 0.028, lamp, 'shine');
    for (let i = 0; i < 6; i++)
      piece(5, 3.006, z + (z > 8 ? -1 : 1) * (0.078 + i * 0.058), 10.85, 0.042, 0.049, cedar, 'timber');
  }
  for (const x of [0, 5, 10]) {
    piece(x, 1.498, 12.063, 0.17, 3, 0.206, ink, 'alloy');
    for (let slat = -2; slat <= 2; slat++)
      piece(x + slat * 0.134, 1.492, 12.211, 0.073, 2.982, 0.147, cedar, 'timber', -0.21);
  }
  // Two custom exterior doors, always open.
  for (const z of [6.5, 9.5]) {
    for (const s of [-1, 1]) piece(10, 1.276, z + s * 0.48, 0.18, 2.552, 0.044, ink, 'alloy');
    piece(10, 2.773, z, 0.17, 0.502, 1, white, 'lime');
    piece(10, 2.509, z, 0.23, 0.041, 1.025, ink, 'alloy');
    solid(10, 2.773, z, 0.17, 0.502, 1);
  }
  // Cantilevered brise-soleil. No posts in the terrace or its walking line.
  for (const z of [5.87, 8.36, 11.38]) {
    piece(11.13, 2.932, z, 2.42, 0.105, 0.088, ink, 'alloy');
    piece(10.47, 2.714, z, 0.91, 0.065, 0.044, brass, 'alloy', 0, 0, 0.37);
  }
  for (let i = 0; i < 13; i++)
    piece(10.48 + i * 0.149, 3.027, 8.71, 0.066, 0.132, 6.17, cedar, 'timber', 0, 0, 0.32);
  piece(12.32, 2.94, 8.71, 0.081, 0.178, 6.25, ink, 'alloy');
  piece(12.32, 2.846, 8.71, 0.028, 0.011, 5.83, lamp, 'shine');
  for (const x of [2.5, 7.5]) {
    piece(x, 2.624, 12.148, 4.35, 0.105, 0.159, ink, 'alloy');
    piece(x, 2.554, 12.19, 3.89, 0.025, 0.033, brass, 'alloy');
    piece(x, 0.055, 12.147, 4.42, 0.107, 0.194, '#bbad93', 'marble');
  }
}
