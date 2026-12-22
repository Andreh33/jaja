import type { Yard } from './puebla';
import { tile, zinc } from './avenidas-acabados';

type XZ = [number, number];
type Point = [number, number, number];
type Line = (t: number, inset: number) => XZ;
const yellow = 0xe7b648, chalk = 0xe4e1d6, grey = 0xb8b09f, red = 0xb86853;
const at = ([x, z]: XZ, y: number): Point => [x, y, z];
// Lane stations in metres, relative to the centre of face 8 of shell 16744.
// Inset is positive on the pavement. Follow the surveyed carriageways even
// where they diverge slightly from the wall. Both are tangent to a 1.23 m radius.
const puente: Line = (t, u) => [-11.72531 + .99994*t - .010984*u, 2.47943 - .010984*t - .99994*u];
const carolina: Line = (t, u) => [-9.10238 + .101225*t + .994864*u, 5.59295 - .994864*t + .101225*u];
const centre: XZ = [-7.41927, 1.20206];
const turn: Line = (t, u) => [
  centre[0] + (1.23-u)*Math.cos(t), centre[1] + (1.23-u)*Math.sin(t),
];

function curb(f: Yard, line: Line, a: number, b: number, tint: number, ramp = false) {
  const high = ramp ? .094 : .108;
  const foot = ramp ? .039 : .028;
  const band = (i: number, j: number, y: number, h: number, col: number) => {
    const A = at(line(a, i), y), B = at(line(b, i), y);
    const C = at(line(b, j), h), D = at(line(a, j), h);
    if (line === puente) f.quad(A, B, C, D, col);
    else f.quad(B, A, D, C, col);
  };
  if (ramp) {
    band(-.008, .22, foot, high, tint);
  } else {
    band(-.008, -.008, foot, high - .016, tint);
    band(-.008, .019, high - .016, high, 0xead6a6);
    band(.019, .208, high, high, tint);
    band(.208, .22, high, .089, 0x928268);
  }
}

// Red tactile bands run across the path behind each crossing. The fine grey
// four-by-four scoring is provided by the shared street material.
function path(f: Yard, line: Line, end: number, mobile: boolean) {
  const front = line === puente;
  const start = front ? 4.31981 : 4.53871;
  const corner = front ? 6.28256 : 5.93195;
  const zebra = front ? 13.39 : 5.763;
  const limit = zebra + 2.42;
  function wall(t: number): XZ {
    if (t < corner) {
      const k = (t-start)/(corner-start);
      return [centre[0] + (-5.47-centre[0])*k, centre[1]*(1-k)];
    }
    const l = t-corner;
    return front ? [-5.47+l*1.00006, 0] : [-5.47+.04212*l, -1.00074*l];
  }
  const cuts = front ? [start, corner, 7.39, 14.06, 15.13, end] : [start, corner, 7.06, end];
  for (let i=1; i<cuts.length; i++) {
    const a=cuts[i-1], b=cuts[i];
    const colour=i%2 ? grey : red;
    const A=at(line(a,.218),.089), B=at(line(b,.218),.089), C=at(wall(b),.089), D=at(wall(a),.089);
    if (front) f.quad(A,B,C,D,colour,tile);
    else f.quad(B,A,D,C,colour,tile);
    if (i%2 || mobile) continue;
    const count=Math.floor(Math.hypot(D[0]-A[0],D[2]-A[2])/.111);
    for(let n=0;n<9;n++) for(let j=0;j<count;j++){
      const u=(n+.5)/9,v=(j+.5)/count;
      const x=(A[0]*(1-u)+B[0]*u)*(1-v)+(D[0]*(1-u)+C[0]*u)*v;
      const z=(A[2]*(1-u)+B[2]*u)*(1-v)+(D[2]*(1-u)+C[2]*u)*v;
      f.quad([x-.018,.091,z],[x,.094,z+.018],[x+.018,.094,z],[x,.091,z-.018],0xc57a63);
    }
  }
  for(const [a,b,tint] of [[start,zebra,yellow],[zebra,limit,chalk],[limit,end,grey]]) {
    const low=tint===chalk, n=Math.ceil((b-a)/(low?.615:.748));
    for(let i=0;i<n;i++){
      const s=a+(b-a)*i/n, t=a+(b-a)*(i+1)/n;
      curb(f,line,s,t-.011,i%3===2 && tint===yellow?0xd4a347:tint,low);
      curb(f,line,t-.011,t,low?0xb9b7ac:0x84775f,low);
    }
  }
}

function bend(f: Yard, mobile: boolean) {
  const n=mobile?8:14;
  const angle=(i:number)=>1.559812+1.683179*i/n;
  // The generic pavement has a square apex. Shade just the crescent
  // outside the fillet as gutter, without repainting the traffic lanes.
  const tip: XZ=[-8.7823,2.4471];
  for(let i=0;i<n;i++){
    const a=angle(i), b=angle(i+1);
    curb(f, turn, a, b-.012, i%3 ? yellow : 0xeebf51);
    curb(f, turn, b-.012, b, 0x867758);
    if(i%2===0){
      const c=angle(i+2);
      f.quad(at(centre,.089),at(turn(c,.218),.089),at(turn(b,.218),.089),at(turn(a,.218),.089),grey,tile);
      f.quad(at(tip,.087),at(turn(a,0),.087),at(turn(b,0),.087),at(turn(c,0),.087),0x6a6460);
    }
  }
}

function drain(f: Yard, mobile: boolean) {
  const [x,z]=puente(11.822,-.191);
  f.place(x,z,-.010984);
  const plate=(w:number,d:number,h:number,tint:number,u=0,v=0) =>
    f.quad([u-w,h,v+d],[u+w,h,v+d],[u+w,h,v-d],[u-w,h,v-d],tint,zinc);
  plate(.228,.173,.027,0x443832);
  plate(.211,.153,.031,0x876353);
  plate(.186,.129,.034,0x241e1b);
  for(let i=-5;i<=5;i++)plate(.008,.127,.036,0x886553,i*.033);
  for(let j=-2;j<=2;j++)plate(.187,.007,.037,0x765a49,0,j*.048);
  if(!mobile)for(const u of [-.199,.199])for(const v of [-.139,.139])
    f.rod([u,.03,v],[u,.036,v],.009,0x554d42,zinc,.009,6);
  f.place();
}

function noParking(f: Yard, mobile: boolean) {
  const steel=0xa2a39b, rim=0xc94031, h=2.415;
  // Between the two barred windows, facing the approach along Carolina.
  f.place(-5.306,-7.34,.042);
  f.rod([0,.086,0],[0,2.717,0],.038,steel,zinc,.033,8);
  for(const y of [.51,2.085])f.box(.047,y,0,.139,.054,.072,0x777974,zinc);
  for(const y of [h-.154,h+.154])f.box(-.213,y,-.021,.452,.031,.034,steel,zinc);
  const disc=(z:number,r:number,col:number) =>
    f.rod([-.405,h,z],[-.405,h,z+.011],r,col,0,r,mobile?18:32);
  disc(.001,.309,steel);
  disc(.012,.301,chalk);
  disc(.023,.289,rim);
  disc(.034,.219,0x235594);
  f.quad([-.598,h+.141,.048],[-.264,h-.193,.048],[-.212,h-.141,.048],[-.546,h+.193,.048],rim);
  f.place();
}

export function puenteCalzada(f: Yard, mobile: boolean) {
  f.place();
  path(f, puente, 17.219, mobile);
  path(f, carolina, 17.35, mobile);
  bend(f, mobile);
  drain(f, mobile);
  noParking(f, mobile);
}
