import { finish, tinted, type Point } from './batch';
import { Frame } from './frame';
import { cable, loft, marine, salt, steel } from './hulls';

const cedar = 0xb79368;
const alder = 0x794025;
const brass = 0xb48b4e;

function motor(f: Frame) {
  // Tapered lower unit, circulating-water intake and shaded mounting yoke.
  f.beam([.08,.62,0],[.08,.44,0],.084,steel,finish.metal,.079,6);
  f.beam([.08,.54,0],[-.13,.53,0],.066,cable);
  f.beam([-.12,.64,0],[-.17,.15,0],.12,steel,finish.metal,.061,7);
  f.beam([-.17,.16,0],[-.21,-.19,0],.072,marine,finish.metal,.058,8);
  f.beam([-.17,.093,0],[-.17,.072,0],.167,cable,finish.metal,.155,8,true);
  f.beam([-.08,.575,0],[-.1,.677,0],.149,cable,finish.metal,.21,9);
  f.beam([-.1,.677,0],[-.1,.696,0],.211,0xb2472b,finish.enamel,.211,9);
  f.beam([-.1,.696,0],[-.1,.821,0],.21,marine,finish.enamel,.212,9);
  f.beam([-.1,.821,0],[-.1,.892,0],.212,marine,finish.enamel,.176,9,true);
  f.b.near(()=>{
    f.beam([.03,.633,.07],[.41,.7,.13],.024,steel,finish.metal,.029,6);
    f.beam([.38,.69,.13],[.52,.715,.15],.032,cable,finish.metal,.027,6,true);
    for(const s of [-1,1]) {
      f.beam([.016,.53,s*.093],[.14,.525,s*.093],.026,steel);
      f.beam([.136,.525,s*.093],[.136,.46,s*.093],.016,steel);
      for(let j=0;j<3;j++)
        f.panel(-.075,.741+j*.024,s*.203,.078,.012,0x141b1e,finish.metal);
    }
  });
}

function oar(f: Frame) {
  f.beam([-.91,0,0],[1.04,.008,0],.028,cedar,finish.oak,.018,7,true);
  f.beam([.84,.008,0],[1.04,.008,0],.023,alder,finish.oak,.022,6,true);
  f.beam([-.09,.004,0],[.13,.004,0],.029,0x394244,finish.enamel,.03,6,true);
  for(const s of [-1,1]) {
    const y=s*.013;
    f.quad([-.83,y,-.021],[-1.28,y,-.087],[-1.28,y,.087],[-.83,y,.021],cedar,finish.oak);
    f.quad([-1.28,y,-.087],[-1.49,y,-.092],[-1.49,y,.092],[-1.28,y,.087],alder,finish.oak);
    f.quad([-1.49,y,-.092],[-1.56,y,-.079],[-1.56,y,.079],[-1.49,y,.092],salt,finish.enamel);
    f.beam([-1.55,0,.079*s],[-.83,0,.019*s],.011,alder,finish.oak,.012,5);
  }
  f.box(-1.55,0,0,.013,.028,.157,cedar,finish.oak);
}

export function mooringBit(f: Frame, x:number, y:number, z:number, size=1) {
  const b=f.at(x,y,z);
  for(const s of [-1,1]) {
    b.beam([s*.041*size,0,0],[s*.049*size,.066*size,0],.025*size,steel,finish.metal,.021*size,6);
  }
  b.beam([-.137*size,.077*size,0],[.137*size,.077*size,0],.027*size,0x777a72,finish.metal,.027*size,6,true);
}

export type Tack = { ties:Point[]; fenders:Point[] };

/** A caulked open hull. The sole sits above the sea even during heave.
 * Ribs, bent inwales and brightwork are sectioned on the same station grid. */
export function skiff(f: Frame, color: number, style:number, compact:boolean):Tack {
  const n=compact?13:18;
  const { section }=loft(f,{
    length:4.7,breadth:1.55,freeboard:.52,stern:.52,bow:.32,hull:color,gunwale:salt,deck:0x665342,fine:true,open:true,
  },n);
  const inward=(u:number,h:number,side:number,offset=.041):Point=>{
    const [x,y,z]=section(u,h,side);
    return [x,y,z-Math.min(Math.abs(z)*.74,offset)*side];
  };
  const top=(u:number,side:number)=>section(u,1,side);
  const sill=(u:number,side:number):Point => {
    const [x,,z]=inward(u,.319,side,.051);
    return [x,.176,z];
  };
  for(let i=0;i<n;i++) {
    const a=i/n,b=(i+1)/n;
    f.quad(sill(a,1),sill(b,1),sill(b,-1),sill(a,-1),0x6b4c39,finish.oak,.57);
    for(const s of [-1,1]) {
      f.quad(sill(a,s),sill(b,s),inward(b,1,s),inward(a,1,s),0xae9875,finish.oak,.31);
      f.quad(top(a,s),top(b,s),inward(b,1,s),inward(a,1,s),alder,finish.oak);
      f.beam(top(a,s),top(b,s),.026,alder,finish.oak,.026,4);
      f.b.near(()=>{
        f.beam(inward(a,1,s),inward(b,1,s),.021,cedar,finish.oak,.021,4);
        for(const h of (compact?[.61]:[.368,.61,.812])) {
          const p=section(a,h,s),q=section(b,h,s);
          f.beam(p,q,.0054,tinted(color,.53),finish.enamel,.0054,3);
        }
        f.beam(inward(a,.665,s),inward(b,.665,s),.021,0x886040,finish.oak);
      });
    }
  }
  const stern=top(0,1);
  f.box(stern[0]+.024,.379,0,.06,.424,stern[2]*1.95,alder,finish.oak);
  f.beam([stern[0],stern[1],-stern[2]],stern,.045,alder,finish.oak,.045,6,true);
  // Raised bow seat, open stern locker and a pair of thwart seats.
  for(let i=Math.round(n*.828);i<n;i++) {
    const a=i/n,b=(i+1)/n;
    f.quad(inward(a,.958,1),inward(b,.958,1),inward(b,.958,-1),inward(a,.958,-1),cedar,finish.oak);
  }
  for(const t of [.126,.425,.719]) {
    const [x,y,z]=inward(t,.723,1);
    const q=Math.min(z,inward(t+.036,.709,1)[2],inward(t-.036,.709,1)[2]);
    f.box(x,y,0,.31,.052,q*2+.051,cedar,finish.oak,.66);
    f.b.near(()=>{
      for(const sign of [-1,1]) {
        f.box(x-.015,y-.067,sign*(q-.085),.285,.099,.042,alder,finish.oak);
        for(const offset of [-.079,.079])
          f.beam([x+offset,y+.018,sign*(q-.085)],[x+offset,y+.028,sign*(q-.085)],.012,brass,finish.metal,.012,5,true);
      }
    });
  }
  if(style%3!==1) motor(f.at(-2.37,0,0));
  else {
    f.beam([-2.29,.35,.08],[-2.525,.37,.09],.041,steel);
    f.box(-2.48,.185,.09,.18,.645,.066,color,finish.enamel);
    f.beam([-2.48,.52,.09],[-1.92,.66,.23],.038,alder,finish.oak,.023,6,true);
  }
  f.b.near(()=>{
    for(const s of [-1,1]) {
      for(let i=1;i<n-1;i+=compact?2:1) {
        const t=i/n;
        const p=inward(t,.29,s,.057);
        f.beam(p,inward(t,.935,s,.062),.026,0x80553a,finish.oak,.029,4);
      }
      const lock=top(.508,s);
      f.beam(lock,[lock[0],lock[1]+.077,lock[2]],.015,brass,finish.metal,.017,6,true);
      f.beam([lock[0]-.042,lock[1]+.075,lock[2]],[lock[0]+.042,lock[1]+.075,lock[2]],.017,brass);
    }
    for(let i=-3;i<=3;i++) {
      const z=Math.abs(i)*.132+.079;
      let start=0,end=n;
      while(start<n&&sill(start/n,1)[2]<z)start++;
      while(end>0&&sill(end/n,1)[2]<z)end--;
      const left=Math.max(-2.234,sill(start/n,1)[0]+.03),right=sill(end/n,1)[0]-.028;
      f.box((left+right)*.5,.194,i*.132,right-left,.033,.122,tinted(0x865939,1+.132*Math.sin(i*17)),finish.oak);
    }
    oar(f.at(.018,.442,-.24,.104));
    oar(f.at(-.3,.436,.315,Math.PI+.031));
    if(style%2===0) {
      const p=f.at(-1.06,.213,.074);
      p.beam([0,0,0],[0,.21,0],.102,0x47605c,finish.enamel,.135,10,true);
      p.beam([0,.21,0],[0,.223,0],.141,0x9ca392,finish.metal,.141,10,true);
      p.beam([0,.224,0],[0,.226,0],.116,cable,finish.metal,.116,10,true);
    } else {
      const p=f.at(-1.04,.216,0,.13);
      p.box(0,.084,0,.48,.175,.332,0x9e593b,finish.oak);
      p.box(0,.16,0,.505,.037,.353,0xc58b5e,finish.oak);
      p.box(0,.181,0,.462,.009,.31,0x3a3027,finish.oak);
      for(let i=0;i<4;i++) p.beam([-.16+i*.106,.157,-.113],[-.16+i*.106,.177,.119],.041,i%2?0xa64a24:0x5c806c,finish.enamel);
    }
  });
  const ties: Point[]=[], fenders:Point[]=[];
  for(const t of [.118,.875]) {
    const p=inward(t,1,-1,.026);
    mooringBit(f,...p,.73);
    ties.push([p[0],p[1]+.046,p[2]]);
  }
  for(const t of [.274,.646]) {
    const p=top(t,-1);
    fenders.push([p[0],p[1]+.022,p[2]-.01]);
  }
  return {ties,fenders};
}
