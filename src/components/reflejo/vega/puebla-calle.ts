import { paintBar, roadInk } from '../road-wear';
import type { Yard } from './puebla';
import type { Part } from '../city';

const iron = 11, cream = 0xf1eddd, zinc = 0x838981, slate = 0x353c3b;
const bins = [[-15.58, 8.19], [-13.48, -13.72], [10.55, 13.41], [12.42, -11.31]];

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

  // The actual stairs and their stone sides belong to plazaPaving. Keep
  // both the landing and the foot of each flight clear of extra fixtures.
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

// Built at road level, before the plinth offset used for the gardens.
// The east side of the street widens towards the church. The ordinary
// lane mesh stops short of the wall here, so also lay the asphalt apron.
export function parkingPuebla(f: Yard) {
  f.place(17.92, 0, 0.1015);
  const surface = 0.023;
  f.prism([-0.25,-11.04,4.27,-11.04,4.27,11.04,-0.25,11.04], -0.024, surface, 0x676564, 24);
  const stripe = (x: number, z: number, w: number, d: number, colour: number, y = surface + 0.007) =>
    f.quad([x-w/2,y,z+d/2], [x+w/2,y,z+d/2], [x+w/2,y,z-d/2], [x-w/2,y,z-d/2], colour, roadInk);
  const yellow = 0xe9b33a, blue = 0x27679b;
  for (let i = 0; i <= 9; i++) stripe(2.04, (i - 4.5) * 2.39, 3.99, 0.093, cream);
  // P50-1/2, looking east. The accessible bay is next to the bank
  // across the aisle, not beside the raised garden. Keep the two rows
  // independent as the kerbs converge towards the north.
  f.place();
  f.ground([22.76,-7.42,30.3,-6.59,32.06,9.33,35,11.38,34.8,16.1,
    28.18,20.16,19.65,19.1,17.53,21.14,14.9,19.2,17.08,13.88,
    17.91,11.15,20.78,11.46],surface+.001,0x6a6865,24);
  f.place(28.63,7.61,-.108);
  stripe(0,0,4.07,2.62,blue,.027);
  for(const z of [-8.45,-6.07,-3.69,-1.31,1.31])stripe(0,z,4.09,.084,cream,.031);
  for(let i=0;i<4;i++)stripe(-1.979,-.96+i*.641,.098,.37,yellow,.031);
  // Broken ring and angled seat of the ground pictogram. Only top
  // faces so the paint never extrudes when viewed from the kerb.
  const mark=(x:number,z:number,u:number,v:number,w:number)=>{
    const dx=u-x,dz=v-z;
    f.place(28.63,7.61,-.108);
    const [a,,b]=f.point((x+u)/2,0,(z+v)/2);
    f.place(a,b,Math.atan2(dz,dx)-.108);
    paintBar(f,0,.031,0,Math.hypot(dx,dz)+.013,w,cream);
  };
  for(let i=0;i<18;i++){
    const a=1.03+i*.27,b=a+.27;
    mark(.382*Math.cos(a)-.165,.382*Math.sin(a)-.106,
      .382*Math.cos(b)-.165,.382*Math.sin(b)-.106,.084);
  }
  mark(.42,-.19,-.072,-.1,.109);
  mark(.18,-.148,.18,.221,.088);
  mark(-.072,-.1,-.078,.313,.098);
  mark(-.078,.313,-.436,.476,.094);
  mark(-.436,.476,-.392,.62,.086);
  mark(.537,-.19,.601,-.19,.161);
  f.place();
}
