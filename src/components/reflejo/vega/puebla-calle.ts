import type { Yard } from './puebla';
import type { Part } from '../city';

const iron = 11, marble = 6, cream = 0xf1eddd, zinc = 0x838981, slate = 0x353c3b;
const bins = [[-15.58, 8.19], [-13.48, -13.72], [10.55, 13.41], [12.42, -11.31]];
const corners = [[-17.4, 13.3, 0.827], [14.3, 16.57, -0.83]];
const east = [16.75, -10.51, 14.02, 12.12] as const;
const south = [9.68, 16.96, -15.23, 14.02] as const;
export const extraSeats = [-0.47, 0, 0.47];

// The original four benches on each side still have their colliders in
// valle.json. Only add the three interleaved seats to the two longer rows.
export function pueblaSolids([cx, cz]: readonly number[]): Part[] {
  const fixtures: Part[] = [];
  function solid(x: number, z: number, w: number, d: number, h: number, ry = 0) {
    fixtures.push({ x: cx + x, y: h / 2, z: cz + z, w, d, h, ry, fixed: true,
      shape: w === d ? 'cylinder' : 'box', color: '#787970', surface: 'steel' });
  }
  for (const [a, b, x, z] of [east, south]) {
    const yaw = Math.atan2(z - b, x - a);
    for (const t of extraSeats)
      solid((a + x + (x - a) * t) / 2 - 2.062 * Math.sin(yaw),
        (b + z + (z - b) * t) / 2 + 2.062 * Math.cos(yaw), 2.01, 0.55, 1.05, -yaw);
  }
  for (const [x, z] of bins) solid(x, z, 0.49, 0.49, 1.01);
  for (const [x, z, a] of corners)
    for (const s of [-1, 1]) solid(x + s * 1.52 * Math.cos(a), z + s * 1.52 * Math.sin(a), 0.37, 0.37, 0.62, -a);
  return fixtures;
}

export function streetEdge(f: Yard, mobile: boolean) {
  for (const [x, z] of bins) {
    f.place(x, z, Math.atan2(x, -z));
    const n = mobile ? 8 : 14;
    const ring = (a: number, b: number, r: number, top: number, col: number) =>
      f.rod([0, a, 0], [0, b, 0], r, col, iron, top, n);
    ring(0.071, 0.118, 0.174, 0.137, slate);
    ring(0.118, 0.326, 0.061, 0.063, zinc);
    ring(0.297, 0.935, 0.181, 0.218, slate);
    ring(0.918, 0.975, 0.235, 0.221, zinc);
    ring(0.975, 0.979, 0.198, 0.198, 0x161b1c);
    for (let j = 0; j < n; j++) {
      const a = 2 * Math.PI * j / n, c = Math.cos(a), s = Math.sin(a);
      f.rod([0.185*c, 0.337, 0.185*s], [0.218*c, 0.909, 0.218*s], 0.012, zinc, iron, 0.012, mobile ? 3 : 5);
    }
    for (const s of [-1, 1]) f.box(s * 0.24, 0.542, 0, 0.037, 0.94, 0.054, zinc, iron);
  }

  for (const [x, z, a] of corners) {
    f.place(x, z, a);
    // Two shallow stone noses follow the chamfer, with the sides left open.
    for (let i = 0; i < 2; i++) {
      const h = 0.075 - i * 0.026;
      f.box(0, h / 2, i * 0.294, 3.19, h, 0.294, 0xbeb2a2, marble);
      f.box(0, h, i * 0.294 + 0.108, 3.19, 0.006, 0.034, 0x867c6d);
    }
    for (const s of [-1, 1]) {
      f.box(s * 1.52, 0.295, -0.087, 0.336, 0.52, 0.354, 0xac9d8b, marble);
      f.box(s * 1.52, 0.548, -0.087, 0.417, 0.078, 0.417, 0xdbcdb7, marble);
      f.box(s * 1.52, 0.604, -0.087, 0.353, 0.036, 0.353, 0xc3b7a3, marble);
    }
  }

  // The S-18 stand faces the eastern approach. Mark the perpendicular bays
  // with paint on the asphalt itself, leaving the zebra clear on both ends.
  f.place(17.92, 0, 0.1015);
  const stripe = (x: number, z: number, w: number, d: number, colour: number, y = 0.033) =>
    f.quad([x-w/2,y,z+d/2], [x+w/2,y,z+d/2], [x+w/2,y,z-d/2], [x-w/2,y,z-d/2], colour);
  const yellow = 0xe9b33a, blue = 0x27679b;
  stripe(2.01, 8.385, 4.02, 4.68, blue, 0.028);
  for (let i = 0; i <= 9; i++) stripe(2.04, (i - 4.5) * 2.39, 3.99, 0.093, cream);
  stripe(0.093, 8.355, 0.132, 4.62, yellow);
  for (let i = 0; i < 4; i++) stripe(3.964, 6.54 + i * 1.196, 0.136, 0.842, yellow);
  // R-400a. The plate, rolled rim and clamps share the plaza material.
  f.place(-16.43, 11.29, 1.42);
  f.rod([0, 0.051, 0], [0, 2.49, 0], 0.036, zinc, iron, 0.032, 7);
  for (const h of [2.223, 2.529]) f.box(0, h, 0.027, 0.412, 0.036, 0.045, zinc, iron);
  const disc = (z: number, r: number, col: number) =>
    f.rod([0, 2.38, z], [0, 2.38, z + 0.011], r, col, 0, r, mobile ? 16 : 24);
  disc(0.053, 0.317, 0xa2a39b);
  disc(0.064, 0.311, cream);
  disc(0.075, 0.292, 0x105794);
  f.panel(-0.038, 2.38, 0.089, 0.342, 0.072, cream);
  for (const s of [-1, 1])
    f.quad([0.023, 2.38+0.138*s, 0.09], [0.092, 2.38+0.138*s, 0.09],
      [0.231, 2.38, 0.09], [0.135, 2.38, 0.09], cream);
  f.place();
}
