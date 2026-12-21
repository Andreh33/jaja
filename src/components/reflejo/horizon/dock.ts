import { sea } from '../ground';
import { finish, random, tinted, type Point } from './batch';
import { Frame } from './frame';
import { cable, crossTree, lantern, loft, marine, port, runningLights, salt, steel } from './hulls';
import { shoreline, type Scenery } from './land';
import { pitched } from './town';

const containers = [0x6e8b8b, 0x984636, 0x344953, 0xbb512f, 0x42797f, 0x8c4a34, 0x9e9c90, 0x314858, 0xaf7732];
const oxide = 0x9f4b35, primer = 0xd89532, deep = 0x2b494d;
const sides = [-1, 1];
function boxcar(f: Frame, color: number, close: boolean) {
  f.box(0, 1.28, 0, 6.05, 2.56, 2.44, color, finish.storage, .63);
  if (!close) return;
  for (const s of sides) {
    f.box(0, 1.28 + s*1.21, 0, 6.08, .13, 2.49, tinted(color,.69), finish.metal);
    f.panel(2.94*s, 1.28, 1.249, .11, 2.54, tinted(color,.76), finish.metal);
    const doors = f.at(3.045*s, 1.28, 0, s*Math.PI*.5);
    doors.panel(0,0,0,2.25,2.28,tinted(color,.78),finish.metal);
    for(const z of [-.93,-.18,.18,.93]) doors.panel(z,0,.026,.067,2.31,0xb7b8ae,finish.metal);
  }
  f.panel(-2.2,1.76,1.26,.94,.18,0xe5dcc3);
  f.panel(-2.3,1.54,1.26,.74,.07,0xe5dcc3);
  f.panel(2.48,1.71,1.26,.34,.36,0xd4a949);
}

/** Short sea feeder with an aft deckhouse and partially unloaded forward holds. */
function freighter(f: Frame, compact: boolean) {
  const shape = loft(f, {
    length: 58, breadth: 10.1, freeboard: 3.81, bow: .36, stern: .76,
    hull: marine, gunwale: 0x262f35, deck: 0x6c5a50,
  }, compact ? 17 : 30);
  const next = random(3517);
  f.box(.31, 4.12, 0, 40.2, .75, 8.86, 0x67504b, finish.metal);
  for (const side of sides) {
    shape.guard(side,.78,1,.81,compact ? 5 : 10,compact ? 1 : 2);
    shape.guard(side,.005,.238,.91,compact ? 5 : 9,compact ? 1 : 2);
    for (let i=0;i<8;i++) {
      const t = .16 + .092*i;
      const position = shape.section(t,.8,side);
      f.box(...position, .68, .25, .079, 0x172327, finish.shade);
    }
  }
  for (let i=0;i<6;i++) for (let j=-1;j<=1;j++) {
    const stack = Math.max(0,Math.floor(next()*2.9)+(j===-1?1:0) - (i===5?1:0));
    for (let k=0;k<stack;k++) {
      const container = f.at(6.26*(i-2.5)+1.58,4.52+2.59*k,j*2.7);
      boxcar(container,containers[Math.floor(next()*containers.length)],!compact && j===1);
    }
  }
  const deckhouse = f.at(-20.69,4.04,0);
  deckhouse.box(0,2.52,0,6.53,5.25,7.63,0xe0d5be);
  deckhouse.box(0,5.48,0,6.76,.36,9.37,0x40504c,finish.metal);
  deckhouse.box(.43,6.46,0,5.36,1.88,8.85,salt);
  deckhouse.box(.43,7.4,0,5.85,.32,9.21,salt,finish.metal);
  for(const s of sides) {
    const side = deckhouse.at(0,0,0,s===1?0:Math.PI);
    for (const y of [1.32,3.8]) for(let i=0;i<3;i++) {
      side.panel((i-1)*1.84,y,3.84,.77,.71,i===0 ? 0x1e3336 : 0x315664,i===0?finish.room:finish.glass);
    }
    for (let i=0;i<4;i++) side.panel((i-1.5)*1.2+.43*s,6.73,4.45,1.01,1.03,0x273b3e,finish.glass);
    side.box(0,2.74,4.06,6.79,.16,.71,salt,finish.metal);
    side.beam([-3.3,3.5,4.29],[3.3,3.5,4.29],.047,salt);
    for(let i=-2;i<=2;i++) side.beam([1.62*i,2.74,4.29],[1.62*i,3.5,4.29],.04,salt);
  }
  const wing = deckhouse.at(3.14, 6.78, 0, Math.PI*.5);
  for(let i=-3;i<=3;i++) wing.panel(i*1.14,0,.02,1.01,.92,0x233d44,i===1?finish.room:finish.glass);
  for(const side of sides) {
    deckhouse.beam([-2.2,7.64,side*3.35],[-2.2,11.31,side*3.35],.044,steel);
    deckhouse.box(2.14,7.92,side*3.36,.41,.62,.47,salt,finish.metal);
  }
  crossTree(deckhouse, .72, 7.24, 2.46, 5.83);
  runningLights(deckhouse, .8,7.65,4.48,1.53);
  deckhouse.box(-4.37,4.03,0,2.89,8.31,3.1,oxide,finish.metal);
  deckhouse.box(-4.37,8.35,0,2.96,1.36,3.12,0x303338,finish.metal);
  for(const s of sides)deckhouse.beam([-4.39,8.91,s*.68],[-4.74,9.94,s*.68],.42,cable,finish.metal,.37,8,true);
  crossTree(f,24.7,4.72,1.3,4.19);
  f.box(24.4,4.83,0,2.36,.84,3.36,0xa36f4a,finish.metal);
  f.beam([23.69,4.76,-1.62],[31.46,1.92,-9.6],.072,0x745a41);
  f.beam([-25.32,4.81,-2.16],[-34.02,1.92,-9.6],.071,0x745a41);
}

function portal(f: Frame, coating: number, angle: number, compact: boolean) {
  const foot = 4.19, cab = 12.43;
  for (const side of sides) {
    f.box(side*foot,.88,0,2.01,1.1,9.44,deep,finish.metal);
    f.box(side*foot,.22,0,2.17,.43,9.46,steel,finish.metal);
    for (const sign of sides) {
      f.beam([side*foot,.87,sign*3.76],[side*2.47,cab,sign*2.16],.96,coating,finish.metal,.67);
      f.beam([side*foot,1.16,sign*3.76],[side*1.68,cab,sign*-2.16],.24,coating);
    }
    f.box(side*2.46,cab-.44,0,1.41,.84,8.13,deep,finish.metal);
    f.box(side*3.29,cab+1.07,0,.22,.93,.58,lantern,finish.bulb);
  }
  f.box(0,cab,0,7.52,1.63,7.14,coating,finish.metal);
  f.beam([0,cab+.74,0],[0,cab+1.93,0],3.72,deep,finish.metal,3.44,12,true);
  const top = f.at(0,cab+1.8,0,angle);
  top.box(0,.63,-1.72,5.71,1.38,11.11,coating,finish.metal);
  top.box(0,2.65,-4.76,5.16,3.44,4.17,0xe1caaa,finish.metal);
  top.box(0,4.36,-4.76,5.33,.27,4.43,deep,finish.metal);
  top.box(2.21,2.75,2.34,2.18,2.86,3.23,salt);
  top.box(2.21,3.11,2.57,2.26,1.42,3.01,0x2a4248,finish.glass);
  top.box(2.21,4.31,2.34,2.46,.21,3.59,coating,finish.metal);
  const head = 14.19;
  const length = 28.77;
  const rise = 14.52;
  for (const side of sides) {
    const x = side*1.36;
    top.beam([x,1.1,.94],[x,head,-4.88],.31,coating);
    top.beam([x,1.1,-6.12],[x,head,-4.88],.29,coating);
    top.beam([x,head,-4.88],[x*.45,rise,length],.077,cable);
    top.beam([x,head,-4.88],[x*.72,rise*.55,length*.51],.086,cable);
    top.beam([x,head,-4.88],[x,3.6,-7.11],.119,cable);
    const truss = (t: number, h: number):Point =>
      [x*(1-.63*t),1.01+t*rise+h*(2.61-1.34*t),2.1+t*length];
    for (const h of [0,1]) top.beam(truss(0,h),truss(1,h),.2,coating,finish.metal,.12);
    const spans = compact ? 8 : 13;
    for (let i=0;i<spans;i++) {
      const p=i/spans,q=(i+1)/spans;
      top.beam(truss(p,i%2),truss(q,(i+1)%2),.126,coating,finish.metal,.095);
      if (side===1 && i%2===0) {
        const a=truss(p,0);
        top.beam(a,[-a[0],a[1],a[2]],.14,coating);
      }
    }
    top.beam([x,head,-4.88],truss(1,1),.072,cable);
    top.beam(truss(1,1),[x*.29,4.14,length+2.1],.046,cable);
  }
  top.box(0,head,-4.88,3.31,.54,.67,coating,finish.metal);
  top.box(0,head+.32,-4.88,.41,.39,.39,port,finish.buoy);
  top.box(0,4.04,2.1+length,1.09,.73,.77,steel,finish.metal);
  top.box(0,16.91,2.1+length,1.38,1.92,.8,coating,finish.metal);
  top.box(0,17.92,2.1+length,.39,.41,.36,port,finish.buoy);
  top.beam([0,3.93,2.1+length],[0,2.53,2.1+length],.132,cable);
}

function sheds(f: Frame, compact: boolean, seed: number) {
  const next = random(seed);
  for (let i=-1;i<=1;i++) {
    const g = f.at(i*13.8,0,0);
    const h = 6.29+next()*1.9;
    const c = i===0 ? 0x8e6150 : i===1 ? 0xb9a892 : 0xb19274;
    g.box(0,h*.5,0,13.4,h,22.64,c,finish.masonry,.44);
    pitched(g.at(0,0,0,Math.PI*.5),22.64,h,13.41,2.05,0x667277,c,0);
    g.panel(0,2.48,11.35,6.88,4.96,i===-1?deep:0x475254,finish.storage);
    g.panel(0,5.59,11.37,11.24,.94,0x334547,finish.glass);
    for(const s of sides) {
      g.panel(s*5.73,h*.5,11.41,.31,h,0x91644c,finish.masonry);
      if(!compact) g.box(s*3.62,2.56,11.5,.29,5.16,.39,steel,finish.metal);
    }
  }
}

export function harbour(context: Scenery) {
  const { build, compact, edges } = context;
  const { east, north, south, z } = shoreline(edges);
  const head = north - 12, end = south - 106;
  const quay = (end + head) * .5;
  const width = end - head;
  const dx = east + 40;
  const cargo = z - 10;
  build('Dársena de Levante',batch => {
    const f = new Frame(batch,dx,.86,quay,-Math.PI*.5);
    f.box(0,-2.89,-21.04,width,5.78,42.08,0x817b6e,finish.masonry,.34);
    f.box(0,.064,-21.07,width+.16,.17,42.31,0x858176,finish.cement);
    f.panel(0,-1.41,.023,width,.68,0x485246,finish.masonry,.36);
    f.box(0,.23,.087,width,.34,.49,0xaba28f,finish.masonry);
    for (let i=1.3;i<width;i+=5.92) {
      const x = i-width*.5;
      f.box(x,-.56,.18,.54,1.72,.49,0x2f3937,finish.metal);
      f.box(x,.57,0,.57,.45,.48,0xdba343,finish.metal);
    }
    for(const x of [-width*.42,-12,width*.39]) {
      const pole = f.at(x,.12,-13.6);
      pole.beam([0,0,0],[0,15,0],.25,steel,finish.metal,.115,7);
      pole.box(0,15.2,0,3.2,.89,.26,cable,finish.metal);
      for(const s of [-1,0,1])pole.panel(s*.97,15.2,.16,.81,.62,0xffcb86,finish.bulb);
    }
    const repeats=Math.max(2,Math.floor(width/52));
    for (let i=0;i<repeats;i++) {
      const x=width*((i+.5)/repeats-.5);
      sheds(f.at(x,.15,-28.47),compact,781+i);
    }
    const next = random(3678);
    for(let i=0;i<width-10;i+=6.34) {
      const x=i-width*.5+5, world=quay+x;
      const pile=Math.floor(3.8*next());
      if((Math.abs(world-(cargo-23))<8 || Math.abs(world-(cargo+29))<8))continue;
      for(let j=0;j<pile;j++) boxcar(f.at(x,.16+2.62*j,-6.4),containers[Math.floor(next()*containers.length)],!compact);
    }
  });
  build('Grúas de pluma',batch=>{
    portal(new Frame(batch,dx+8,1.04,cargo-23,-Math.PI*.5+.97),oxide,.05,compact);
    portal(new Frame(batch,dx+8,1.04,cargo+29,-Math.PI*.5-.81),primer,.17,compact);
  });
  build('Cabotaje',batch=>{
    freighter(new Frame(batch,dx-8.04,sea,cargo,-Math.PI*.5), compact);
  });
}
