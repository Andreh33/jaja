import type { Yard } from './puebla';
import type { Part } from '../city';
import { lens, zinc } from './avenidas-acabados';
import { fixture, glazing, type Pose } from './mercoguadiana-kit';

export type Parked = [u:number, v:number, yaw:number, paint:number, estate?:boolean];
type Point = [number, number, number];
const dark = 0x21242a, alloy = 0xa2a6a8;
const sides = [-1, 1];

export function parkedSolids(axis: Pose, cars: Parked[]) {
  return cars.map(([x, z, turn, , estate]) =>
    fixture(axis, x, z, 1.814, estate ? 4.44 : 4.19, estate ? 1.609 : 1.497, turn));
}

// Cross sections run rear to nose. Front and rear lights wrap around
// the casting. The tyre profile touches the asphalt at y=.046.
export function parked(f: Yard, [x, z, turn, paint, estate]: Parked, mobile: boolean) {
  f.place(x, z, -turn);
  const height = estate ? 1.606 : 1.467, tail = estate ? -2.296 : -2.086;
  const levels = [
    [tail, .767, .794], [tail + .177, .857, .941], [-1.426, .886, .975],
    [.755, .884, .907], [1.617, .85, .824], [1.979, .783, .747], [2.089, .692, .597],
  ];
  f.box(0, .055, 0, 1.693, .009, 3.97, 0x494848);
  for (let i = 1; i < levels.length; i++) {
    const [a, u, h] = levels[i - 1], [b, v, t] = levels[i];
    f.quad([-u, h, a], [-v, t, b], [v, t, b], [u, h, a], paint, zinc);
    for (const k of sides) {
      f.quad([k*u, h, a], [k*v, t, b], [k*(v+.028), t-.146, b], [k*(u+.028), h-.146, a], paint, zinc);
      f.quad([k*(u+.028), h-.146, a], [k*(v+.028), t-.146, b], [k*(v-.036), .284, b], [k*(u-.036), .284, a], paint);
    }
  }
  for (const k of sides) {
    const d = k < 0 ? tail : 2.089, w = k < 0 ? .767 : .692;
    const h = k < 0 ? .794 : .597;
    f.panel(0, (h+.284)*.5, d, 2*w, h-.284, paint, zinc);
    f.panel(0, .44, d+k*.008, 1.11, .219, 0x20232b);
    f.panel(0, .46, d+k*.012, .444, .123, 0xf0f0ec);
  }
  const rear = estate ? tail + .169 : -1.685;
  const roof = estate ? tail + .372 : -1.003;
  const glass = 0x32404a;
  f.quad([-.826,.947,rear], [-.678,height,roof], [.678,height,roof], [.826,.947,rear], glass, glazing);
  f.quad([-.652,height,.442], [-.816,.888,1.083], [.816,.888,1.083], [.652,height,.442], glass, glazing);
  f.quad([-.678,height,roof], [-.652,height,.442], [.652,height,.442], [.678,height,roof], paint, zinc);
  for (const s of sides) {
    const a: Point = [s*.826,.947,rear], b: Point = [s*.678,height,roof];
    const c: Point = [s*.652,height,.442], d: Point = [s*.816,.888,1.083];
    f.quad(a,b,c,d,glass,glazing);
    for (const [p,q] of [[a,b],[b,c],[c,d]]) f.rod(p,q,.038,paint,zinc,.042,4);
    f.rod([s*.846,.946,-.288], [s*.676,height,-.288], .052,dark,0,.047,4);
    f.box(s*.967,.994,.763,.201,.106,.183,paint,zinc);
    f.box(s*.603,.694,tail+.047,.333,.138,.113,0x972721);
    f.box(s*.591,.675,1.998,.357,.113,.126,0xd3dbde);
    f.box(s*.857,.261,-.007,.102,.069,2.18,dark);
    if (!mobile) {
      f.rod([s*.92,.301,-.26], [s*.916,.882,-.26], .007, dark, 0,.007,4);
      for (const u of [-1.036,.013]) f.box(s*.915,.741,u,.019,.032,.157,alloy,zinc);
    }
    for (const u of [-1.318,1.302]) {
      const n = mobile ? 8 : 12;
      f.rod([s*.711,.367,u], [s*.948,.367,u], .321,dark,0,.321,n);
      f.rod([s*.947,.367,u], [s*.957,.367,u], .204,alloy,zinc,.204,n);
      f.rod([s*.955,.367,u], [s*.968,.367,u], .086,slate,zinc,.082,6);
      if (!mobile) for (let i = 0; i < 5; i++) {
        const a = i*Math.PI*.4;
        f.rod([s*.96,.367+.118*Math.cos(a),u+.118*Math.sin(a)],
          [s*.962,.367+.118*Math.cos(a),u+.118*Math.sin(a)], .038,dark,0,.039,4);
      }
    }
  }
  f.place();
}

const slate = 0x46484a;
export function pole(f: Yard, x: number, z: number, h: number, twin: boolean) {
  f.rod([x,.04,z], [x,.287,z], .128,slate,0,.092);
  f.rod([x,.232,z], [x,h,z], .087,alloy,zinc,.044);
  for (const s of twin ? sides : [1]) {
    f.rod([x,h-.168,z], [x+s*.427,h+.011,z-.073], .032,alloy,zinc,.024,5);
    f.box(x+s*.494,h,z-.077,.451,.114,.277,slate,zinc);
    f.box(x+s*.494,h-.057,z-.077,.383,.024,.223,0xffefd0,lens);
  }
}
export function streetPoles(axis: Pose, poles: number[][]): Part[] {
  return poles.map(([x,z,h])=>({...fixture(axis,x,z,.19,.19,h),shape:'cylinder'}));
}
