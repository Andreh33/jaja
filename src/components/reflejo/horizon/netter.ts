import { finish, turn, type Point } from './batch';
import { Frame } from './frame';
import { cable, marine, salt, steel, timber, type loft } from './hulls';

const rust=0x9d5034, orange=0xe27532, varnish=0x9d714d;
function cork(f:Frame,x:number,y:number,z:number,r:number,color:number) {
  const pos=(h:number):Point=>[x,y+h*r,z];
  f.beam(pos(-1),pos(-.64),r*.27,color,finish.enamel,r*.84,6);
  f.beam(pos(-.64),pos(.31),r*.84,color,finish.enamel,r,6);
  f.beam(pos(.31),pos(.84),r,color,finish.enamel,r*.65,6);
  f.beam(pos(.84),pos(1.05),r*.65,marine,finish.metal,r*.27,6,true);
}

function flag(f:Frame,n:number) {
  f.beam([.078,.0,0],[-.069,2.184,0],.024,salt,finish.metal,.018,6,true);
  f.beam([-.067,2.179,0],[-.067,2.236,0],.047,0xe2ba75,finish.metal,.029,6,true);
  const piece=(u:number,v:number):Point=>{
    const d=.93*u;
    const r=.49*v;
    return [-.054-d+.056*r,2.064-r-.231*u,.061*Math.sin(6.7*u+.64*v)];
  };
  for(let i=0;i<n;i++)for(let j=0;j<4;j++) {
    const a=i/n,b=(i+1)/n,c=j*.25,d=c+.25;
    f.quad(piece(a,c),piece(b,c),piece(b,d),piece(a,d),
      j===0||j===3?0xb32721:0xf1ad2f,finish.pennant);
  }
}

function focsle(f:Frame) {
  const cap=0x536666;
  const g=f.at(4.723,1.321,0);
  g.box(0,.134,0,.68,.252,.774,0x26373e,finish.metal);
  g.beam([0,.288,-.631],[0,.288,.667],.113,cap,finish.metal,.118,8,true);
  for(const s of [-1,1]){
    g.beam([0,.288,s*.392],[0,.288,s*.437],.307,timber,finish.oak,.31,9,true);
    g.beam([0,.288,s*.147],[0,.288,s*.178],.299,steel,finish.metal,.311,9,true);
    g.beam([0,.288,s*.171],[0,.288,s*.397],.243,cable,finish.metal,.242,9,true);
    g.beam([0,.521,s*.253],[1.637,.41,s*.286],.031,steel);
    g.beam([1.511,.439,s*.293],[1.511,.691,s*.297],.051,steel,finish.metal,.051,5,true);
    g.beam([1.49,.674,s*.293],[1.602,.674,s*.297],.043,cap);
  }
}

export function fittings(f:Frame, shape:ReturnType<typeof loft>,compact:boolean) {
  // A capped sheer strake, guards enclosing the aft working area and
  // cutouts for the hauling cables at the stern.
  for(const s of [-1,1]){
    shape.guard(s,.031,.738,.592,compact?6:9,1);
    const count=compact?11:19;
    for(let i=0;i<count;i++){
      const a=shape.section(i/count,1,s);
      const b=shape.section((i+1)/count,1,s);
      f.beam(a,b,.061,varnish,finish.oak,.061,5);
    }
    const p=f.at(-4.48,2.16,s*1.196,s>0?0:Math.PI);
    p.beam([0,0,0],[0,0,.137],.196,steel,finish.metal,.143,8,true);
    f.b.near(()=>{
      for(let i=0;i<6;i++) {
        const a=i*turn/6, u=Math.cos(a),v=Math.sin(a);
        p.beam([.137*u,.137*v,-.061],[.673*u,.673*v,-.067],.038,0xc17e51,finish.metal,.034,5);
        p.beam([.521*u,.521*v,-.065],[.521*u,.521*v,-.022],.042,steel,finish.metal,.044,6,true);
      }
      f.beam([-5.342,1.766,1.83*s],[-6.063,5.63,1.47*s],.04,rust);
      for(let k=0;k<4;k++) {
        const a=k*.23,b=a+.23;
        f.beam([-5.27-.79*a,1.27+4.35*a,s*(1.85-.38*a)],
          [-3.26-2.8*b,1.2+4.29*b,s*(1.84-.37*b)],.037,orange);
        f.beam([-5.27-.79*b,1.27+4.35*b,s*(1.85-.38*b)],
          [-3.26-2.8*b,1.2+4.29*b,s*(1.84-.37*b)],.034,rust);
      }
    });
    f.beam([-5.501,2.651,s*1.722],[-4.241,2.649,s*1.714],.061,rust);
    f.beam([-6.035,5.549,s*1.42],[-6.036,4.914,s*1.42],.033,salt);
    f.beam([-6.035,4.918,s*1.42],[-6.035,5.539,s*.785],.047,rust);
    f.beam([-7.01,1.42,s*1.41],[-7.026,1.97,s*1.41],.079,steel,finish.metal,.101,7,true);
    f.beam([-7.01,1.838,s*1.41],[-7.01,1.838,s*1.82],.052,salt);
  }
  flag(f.at(-1.69,1.35,1.835),compact?5:9);
  f.beam([-.62,3.54,1.54],[-1.668,3.403,1.835],.033,steel);
  f.beam([1.341,6.016,-.59],[.992,6.83,-.59],.024,steel);
  f.beam([1.34,6.016,.656],[1.48,7.901,.69],.018,steel);
  f.beam([-6.08,5.643,-.041],[-6.076,6.241,-.041],.028,steel);
  f.beam([-6.076,6.241,-.041],[-6.076,6.421,-.041],.081,0xefaf73,finish.bulb,.079,7,true);
  // A loaded working net at the port rail. Floats track its rolled edge.
  const g=f.at(-1.998,1.302,-1.558,-.092);
  g.beam([-.81,.131,0],[.84,.151,0],.284,0x30504a,finish.canvas,.222,8,true);
  g.beam([-.61,.329,.053],[.677,.354,.086],.223,0x376958,finish.canvas,.179,7,true);
  const n=compact?4:8;
  for(let i=0;i<n;i++) {
    const u=i/(n-1);
    const x=-.73+1.487*u;
    const y=.523+.093*Math.sin(u*4);
    cork(g,x,y,-.123,.091,i%3?orange:0xe8c292);
  }
  f.b.near(()=>{
    focsle(f);
    for(let i=0;i<12;i++){
      const x=-.769+i*.136;
      g.beam([x,.07,-.284],[x+.218,.473,-.167],.008,0x829576);
      g.beam([x,.07,-.277],[x-.192,.474,-.166],.009,0x708d78);
    }
    for(let i=0;i<6;i++){
      const p=f.at(-.983,1.398+i*.411,.29);
      p.beam([-.148,.03,.19],[-.148,.03,-.19],.027,salt);
    }
    for(const s of [-1,1]) {
      f.beam([-1.129,1.32,.29+.191*s],[-1.129,3.718,.29+.191*s],.028,salt);
    }
  });
}
