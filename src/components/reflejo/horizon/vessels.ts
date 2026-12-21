import { finish, type Point } from './batch';
import { Frame } from './frame';
import { cable, crossTree, lantern, loft, marine, runningLights, salt, steel, timber } from './hulls';

const sides = [-1, 1];

/** A wooden Mediterranean fishing boat, with a forward wheelhouse and net winch aft. */
export function trawler(f: Frame, compact: boolean) {
  const shape = loft(f, {
    length: 14.5, breadth: 4.65, freeboard: 1.26, stern: .76, bow: .5,
    hull: 0x156275, gunwale: salt, deck: 0x8e7c64,
  }, compact ? 15 : 24);
  for (const sign of sides) {
    shape.guard(sign,.762,1,.62,compact?3:6,2);
    for(let i=0;i<5;i++) {
      const t=.1+.139*i;
      const a=shape.section(t,.89,sign), b=shape.section(t,.45,sign);
      b[2]+=sign*.29;
      a[2]+=sign*.09;
      f.beam(a,b,.137,0x29302c,finish.metal,.126,6,true);
      if(!compact)f.beam([a[0],a[1]+.17,a[2]-.16*sign],a,.027,timber);
    }
    const p=f.at(1.37,1.3,1.47*sign,sign===1?0:Math.PI);
    p.panel(-1.16*sign,.99,.02,.88,1.81,0x8a583f);
    p.panel(-1.16*sign,1.45,.04,.62,.7,0x254655,finish.room);
    p.panel(.38*sign,.34,.02,.77,.33,marine,finish.glass);
    for (let i=0;i<3;i++) p.panel((i-.28)*.78*sign,1.55,.025,.63,.94,0x203c43,i===0?finish.room:finish.glass);
    f.beam([-5.27,1.27,1.85*sign],[-6.06,5.62,1.47*sign],.121,0xcd6b37,finish.metal,.106,6);
    f.beam([-3.26,1.2,1.84*sign],[-6.06,5.49,1.47*sign],.067,0xcd6b37);
    f.beam([-5.99,5.16,1.09*sign],[-4.58,2.4,.74*sign],.032,cable);
    f.beam([-5.99,5.16,1.09*sign],[-7.04,1.48,1.39*sign],.029,cable);
    f.box(-4.46,1.72,1.1*sign,.74,.92,.19,0x384343,finish.metal);
    f.beam([-4.48,2.16,1.12*sign],[-4.48,2.16,.94*sign],.74,timber,finish.metal,.74,12,true);
    f.beam([-6,5.31,1.36*sign],[-6,5.31,1.13*sign],.26,0x39423f,finish.metal,.26,7,true);
  }
  f.box(1.37,2.45,0,3.8,2.35,2.94,salt);
  f.box(1.37,3.6,0,4.23,.17,3.42,0x195160,finish.metal);
  f.box(1.37,3.74,0,4.31,.13,3.52,salt);
  const front=f.at(3.29,1.3,0,Math.PI*.5);
  for (let i=-1;i<=1;i++) {
    front.panel(i*.91,1.54,0,.79,1.03,i===0?0x223845:0x233d48,i===0?finish.room:finish.glass);
    f.beam([3.26,2.27,i*.9],[3.58,3.61,i*.9],.041,salt);
  }
  runningLights(f,2.72,3.89,1.47);
  crossTree(f,1.4,3.76,1.86,3.53);
  f.beam([1.37,7.05,0],[6.56,1.85,0],.024,cable);
  f.beam([-.67,1.2,-.81],[-.81,4.34,-.81],.18,steel,finish.metal,.16,8,true);
  f.beam([-.81,4.34,-.81],[-.97,4.88,-.81],.19,cable,finish.metal,.17,8,true);
  f.beam([-.04,3.9,.26],[-.04,4.57,.26],.26,salt,finish.metal,.26,9,true);
  f.beam([-.04,4.57,-.61],[-.04,4.57,1.13],.108,salt,finish.metal,.12,7,true);
  f.beam([-6.06,5.62,-1.62],[-6.06,5.62,1.62],.129,0xd97542);
  f.box(-6.06,5.39,0,.36,.25,.47,lantern,finish.bulb);
  f.beam([-4.48,2.16,-.93],[-4.48,2.16,.93],.59,0x285248,finish.canvas,.59,12,true);
  for(let i=-3;i<=3;i++) {
    const z=i*.25;
    f.beam([-4.48,2.16,z-.04],[-4.48,2.16,z+.04],.604,0x657659,finish.canvas,.61,10);
  }
  for(let i=-1;i<=1;i++) for(let layer=0;layer<(i===0?1:2);layer++) {
    const box=f.at(-2.32,1.32+layer*.44,i*.85);
    box.box(0,.21,0,.93,.42,.71,layer===0?0x4d736a:0xc98043,finish.metal);
    box.box(0,.38,0,1.06,.062,.76,0xbfb395,finish.metal);
  }
}

/** Full triangular sails are swept around a curved luff with increasing twist aloft. */
function canvas(f: Frame, tack: Point, clew: Point, head: Point, color: number, panel: number, compact: boolean) {
  const columns = compact ? 4 : 7, tiers = compact ? 7 : 12;
  const point = (i: number, j: number):Point => {
    const u = i/columns, v=j/tiers;
    const blend = (axis: number) => (tack[axis]*(1-u) + clew[axis]*u)*(1-v)+head[axis]*v;
    const belly = Math.sin(u*Math.PI)*Math.pow(1-v,.79);
    return [
      blend(0) + .17*belly - .18*u*Math.sin(v*Math.PI),
      blend(1) - .07*belly,
      blend(2) + .86*belly - .42*u*Math.sin(v*Math.PI),
    ];
  };
  for (let i=0;i<columns;i++) for(let j=0;j<tiers;j++) {
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
    const shade=(j===1 || j===tiers-3) && i>=2 ? panel : color;
    if(j===tiers-1)f.tri(a,b,c,shade,finish.canvas);
    else f.quad(a,b,c,d,shade,finish.canvas,.92);
    if(!compact && j%3===0) f.beam(a,b,.009,0xcac0a6,finish.canvas);
    if(i===columns-1) f.beam(b,c,.016,0xe6e1d5,finish.canvas);
  }
}

export function sloop(f: Frame, compact: boolean, warm: boolean) {
  const shape = loft(f, {
    length: 10.77, breadth: 3.35, freeboard: .94, stern: .43, bow: .24, fine: true,
    hull: salt, gunwale: marine, deck: timber,
  }, compact ? 11 : 17);
  for (const s of sides) {
    if(!compact)shape.guard(s,.09,1,.43,10,1);
    f.beam([.38,11.67,0],[.12,.94,1.54*s],.021,steel);
    f.beam([.38,8.86,0],[-1.28,.94,1.43*s],.019,steel);
    f.beam([.38,6.65,0],[.38,6.61,1.06*s],.041,salt);
    f.at(0,0,0,s===1?0:Math.PI).panel(-.42*s,1.25,1.074,3.89,.2,marine,finish.glass);
  }
  f.box(-.42,1.17,0,4.12,.47,2.11,salt);
  f.box(-.42,1.43,0,4.31,.11,2.27,salt);
  f.beam([.38,1.19,0],[.38,13.21,0],.092,salt,finish.metal,.048,7,true);
  f.beam([.38,2.24,0],[-4.2,2.59,-1.26],.062,timber);
  f.beam([.38,12.85,0],[-4.59,1.06,0],.019,steel);
  f.beam([.38,12.85,0],[5.28,1.09,0],.019,steel);
  f.beam([.38,13.12,0],[.38,13.42,0],.105,lantern,finish.bulb,.094,6,true);
  f.beam([-4.2,2.59,-1.26],[-3.97,.94,-.77],.032,cable);
  canvas(f,[.31,2.27,0],[-4.2,2.59,-1.26],[.32,12.97,.02],warm?0xffefcf:0xe4e3de,warm?0xae4934:0x477082,compact);
  canvas(f,[5.23,1.24,0],[.85,2.26,.66],[.45,12.72,0],warm?0xc37851:0xf8f2e5,0xe6d6b7,compact);
  runningLights(f,2.38,1.21,.81,.67);
}

/** Small traditional open fishing skiff. */
export function skiff(f: Frame, color: number) {
  const { section } = loft(f,{
    length:4.7,breadth:1.55,freeboard:.52,stern:.52,bow:.32,hull:color,gunwale:salt,deck:0x665342,fine:true,
  },10);
  for(const t of [.22,.44,.74]) {
    const [x,y,z] = section(t,1,1);
    f.box(x,y+.04,0,.29,.097,z*1.86,0x977150,finish.metal);
  }
  f.box(-2.31,.67,0,.39,.39,.29,0x37423e,finish.metal);
  f.beam([-2.28,.36,0],[-2.44,-.13,0],.088,steel);
  f.beam([1.37,.7,-.51],[-1.57,.73,.6],.042,timber);
}
