import { finish, type Point } from './batch';
import { Frame } from './frame';

export const steel = 0x454947, salt = 0xdcd9c8, timber = 0x866044, marine = 0x143740, cable = 0x2a2928;
export const lantern = 0xffc777, starboard = 0x2dbb72, port = 0xe63c26;
export type Vessel = {
  length: number; breadth: number; freeboard: number; hull: number;
  gunwale: number; deck: number; bow: number; stern: number; fine?: boolean; open?: boolean;
};

/** Loft a vessel along sections perpendicular to its keel (+X always forward).
 * The flared bow, vertical topsides, painted bootstripe and rubbing strake
 * follow a common sheer line, so the waterline can stay level. */
export function loft(f: Frame, boat: Vessel, steps: number) {
  const { length, breadth, freeboard, stern, bow, fine } = boat;
  const half = length * .5;
  function section(t: number, height: number, side: number): Point {
    const forward = Math.max(0, t * 2 - 1);
    const aft = Math.max(0, 1 - t * 2);
    const sheer = freeboard * (1 + bow * Math.pow(forward, 2.45) + .13 * aft * aft);
    const under = Math.max(0, 1 - height);
    const entry = 1 - Math.pow(forward, fine ? 1.82 : 3.17);
    const width = Math.pow(Math.max(.00006, entry * (1 - (1 - stern) * aft ** 3)), fine ? .87 : .92);
    const sweep = fine ? .079 : .053;
    const x = length * t - half + length * (aft * .02 - forward ** 2 * sweep) * under;
    const y = Math.max(0, height) * sheer + Math.min(height, 0) * freeboard;
    const z = side * breadth * .5 * width * Math.max(.18, 1 - (.12 + .48 * forward ** 3) * under);
    return [x, y, z];
  }
  const paint = boat.open ? finish.enamel : finish.metal;
  const rings = [-.78, .08, .152, .88, 1];
  const colors = [0x823b28, boat.gunwale, boat.hull, boat.gunwale];
  for (let i = 0; i < steps; i++) {
    const left = i / steps, right = (i + 1) / steps;
    for (const sign of [-1, 1]) {
      for (let j = 0; j < rings.length - 1; j++) {
        const a = rings[j], b = rings[j + 1];
        f.quad(section(left,a,sign),section(right,a,sign),section(right,b,sign),section(left,b,sign),
          colors[j], paint, j < 3 ? .45 : .78);
      }
    }
    if(!boat.open) f.quad(section(left,1,1),section(right,1,1),section(right,1,-1),section(left,1,-1),boat.deck,finish.oak);
  }
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j], b = rings[j + 1];
    f.quad(section(0,a,-1),section(0,a,1),section(0,b,1),section(0,b,-1),colors[j],paint,.7);
  }
  function guard(side: number, t0: number, t1: number, high: number, members: number, bars: number) {
    const r = Math.max(.02, Math.min(.058, high * .042));
    for (let i = 0; i <= members; i++) {
      const t = t0 + (t1 - t0) * i / members;
      const a = section(t,1,side);
      f.beam(a,[a[0],a[1]+high,a[2]],r,salt);
      if (i === members) continue;
      const b = section(t + (t1 - t0) / members,1,side);
      for (let j = 1; j <= bars; j++) {
        const y = high * j / bars;
        f.beam([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],r,salt);
      }
    }
  }
  return { section, guard };
}

export function runningLights(f: Frame, x: number, y: number, halfWidth: number, scale = 1) {
  for (const s of [-1, 1]) {
    const z = s * halfWidth;
    f.box(x, y, z, .29 * scale, .18 * scale, .2 * scale, s === 1 ? starboard : port, finish.bulb);
  }
}

export function crossTree(f: Frame, x: number, y: number, spread: number, height: number) {
  const r = Math.min(.11, height * .028);
  f.beam([x,y,0], [x-.13,y+height,0], r, salt, finish.metal, r * .36, 7);
  f.beam([x-.07,y+.61*height,-spread],[x-.07,y+.61*height,spread], r*.55,salt);
  f.beam([x-.13,y+height,0],[x-.13,y+height+.19,0],r*1.39,lantern,finish.bulb,r*1.4,6,true);
  for (const sign of [-1,1]) {
    f.beam([x-.04,y+.44*height,0],[x-.07,y+.61*height,spread*sign*.85], r*.42,salt);
    f.beam([x-.07,y+.61*height,spread*sign],[x-.07,y+.77*height,spread*sign],r*.23,cable);
  }
}
