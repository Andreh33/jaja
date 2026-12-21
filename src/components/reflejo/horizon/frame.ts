import { Batch, finish, type Finish, type Pigment, type Point } from './batch';

/** Local +Z points from a building out to the water. */
export class Frame {
  private u: number;
  private v: number;
  constructor(readonly b: Batch, readonly x: number, readonly y: number, readonly z: number, readonly yaw = 0) {
    this.u = Math.cos(yaw);
    this.v = Math.sin(yaw);
  }
  p(x: number, y: number, z: number): Point {
    return [this.x + this.u * x + this.v * z, this.y + y, this.z + this.u * z - this.v * x];
  }
  at(x: number, y: number, z: number, yaw = 0) {
    return new Frame(this.b, ...this.p(x, y, z), this.yaw + yaw);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number,
      c: Pigment, type: Finish = finish.plaster, lower = .8) {
    this.b.box(...this.p(x, y, z), w, h, d, c, type, this.yaw, lower);
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: Pigment, type: Finish = finish.plaster, lower = 1) {
    this.b.quad(this.p(...a), this.p(...b), this.p(...c), this.p(...d), color, type, lower);
  }
  tri(a: Point, b: Point, c: Point, color: Pigment, type: Finish = finish.plaster) {
    this.b.tri(this.p(...a), this.p(...b), this.p(...c), color, type);
  }
  beam(a: Point, b: Point, r: number, color: Pigment, type: Finish = finish.metal, taper = r, n = 4, cap = false) {
    this.b.beam(this.p(...a), this.p(...b), r, color, type, taper, n, cap);
  }
  panel(x: number, y: number, z: number, w: number, h: number, c: Pigment, type: Finish = finish.plaster, lower = .7) {
    if (type===finish.bulb || type===finish.buoy) {
      this.b.lamps.push({p:this.p(x,y,z),radius:Math.max(.41,2.1*w),color:c,type});
    }
    const l = x - w * .5, r = l + w, b = y - h * .5, t = b + h;
    this.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,type,lower);
  }
}
