import * as T from 'three';
import type { Part } from '../city';
import { type Shell, type Valley } from './data';
import { entry } from './access';
import { Yard } from './puebla';
import { brick, furnish, lens, plaster, tile, timber, zinc } from './avenidas-acabados';
import { fixture, groupAt } from './mercoguadiana-kit';

type P=[number,number,number];
type Pair=[number,number];
type Run=[number,number,number,number];
type House={
  id:number;face:number;base:number;finish:number;flanks:number[];sides:number[];
  walls:Run[];posts:number[];pad:[number,number,number][];
};
const {cos,sin,PI}=Math;
const white=0xf7f4ea,cal=0xf2eee6,shadow=0xd0c6b6,iron=0x343838;
const trim=0xfaf8f1,clay=0xa85838;
const lr=[-1,1];
const block={x:2676.89,z:-648.38,yaw:-Math.atan2(29,-21.72)};
const c=cos(block.yaw),s=sin(block.yaw);
const curb=-4.665;
const front=(x:number,u:number):Run=>[x,curb,u,curb];
const side=(x:number,v:number):Run=>[x,v,x,curb];

// One shared return at each party line. The edge of the porch sits on
// private ground even at the bend in María Enríquez. All three openings
// align with the existing thresholds rather than the centre of each lot.
const houses:House[]=[
  {id:2826,face:5,base:0x516e8b,finish:plaster,flanks:[1,7],sides:[0,6],
    walls:[side(-6.436,-5.91),front(-6.436,-4.631),front(-2.194,-1.708),front(.255,.939)],
    posts:[-6.436,-4.631,-2.194,-1.708,.255],pad:[[-6.43,-4.56,-5.889],[-2.264,.94,-6.077]]},
  {id:2825,face:5,base:0x894936,finish:brick,flanks:[3,7],sides:[4,6],
    walls:[side(.94,-6.001),front(.94,3.349),front(5.43,8.026)],
    posts:[.94,3.349,5.43],pad:[[.94,3.028,-5.99],[2.99,5.94,-5.038],[5.901,8.026,-6.177]]},
  {id:2823,face:7,base:0x999995,finish:plaster,flanks:[1,5],sides:[0,6],
    walls:[side(8.026,-6.149),front(8.026,9.911),front(11.917,14.315),side(14.315,-6.449)],
    posts:[8.026,9.911,11.917,14.315],
    pad:[[8.026,9.698,-6.14],[9.694,12.167,-5.085],[12.15,14.314,-6.452]]},
];
export const porcheFront=(id?:number,face?:number)=>houses.some(h=>h.id===id&&h.face===face);
export function porcheSolids(data:Valley):Part[]{
  const parts:Part[]=[];
  for(const h of houses)for(const [x,z,u,v] of h.walls){
    parts.push({...fixture(block,(x+u)/2,(z+v)/2,Math.hypot(u-x,v-z)+.183,.178,1.173,
      Math.atan2(z-v,u-x)),surface:'stone'});
  }
  for(const [plots] of Object.values(data.tiles))for(const row of plots){
    if(row[4]<2823||row[4]>2826||!houses.some(h=>h.id===row[4]))continue;
    const door=entry(row);
    if(door)parts.push({...fixture(door,0,.147,1.735,.452,.208),surface:'stone'});
  }
  return parts;
}

// Each flower is a real opening. Sample its four petals and the outer
// square on the same rays so the reveals stay continuous at the corners.
function flower(f:Yard,x:number,y:number,w:number,mobile:boolean){
  const n=mobile?16:24;
  function point(i:number,edge:boolean,d:number):P{
    const a=2*PI*i/n,u=cos(a),v=sin(a);
    const r=edge ? .497/Math.max(Math.abs(u),Math.abs(v)) : .315+.116*cos(a*4);
    return [x+u*w*r,y+v*.266*r,d];
  }
  for(let i=0;i<n;i++){
    const a=point(i,false,.051),b=point(i+1,false,.051);
    const k=point(i,false,-.051),l=point(i+1,false,-.051);
    f.quad(a,point(i,true,.051),point(i+1,true,.051),b,trim);
    f.quad(a,b,l,k,shadow);
    if(!mobile)f.quad(k,l,point(i+1,true,-.051),point(i,true,-.051),cal);
  }
}

function walls(f:Yard,h:House,mobile:boolean){
  for(const [a,b,x,z] of h.walls){
    const length=f.face(a,b,x,z),remaining=length-(a===x?.151:.197);
    f.box(0,.334,0,length,.539,.148,h.base,h.finish);
    f.box(0,.127,0,length,.089,.172,0xa59c90);
    f.box(0,.592,0,length,.046,.183,white);
    f.box(0,1.167,0,length,.053,.156,white,plaster);
    const n=Math.max(1,Math.round(remaining/.267)),pitch=remaining/n;
    for(let i=0;i<n;i++){
      const u=(i+.5-n/2)*pitch;
      for(const row of [0,1])flower(f,u,.746+.266*row,pitch,mobile);
      if(i)f.box(u-pitch/2,.879,0,.006,.531,.104,0xd4cfc5);
    }
    f.box(0,.88,0,remaining,.006,.104,0xd4cfc5);
  }
  f.place();
  for(const x of h.posts){
    f.box(x,.647,curb,.199,1.16,.192,white,plaster);
    f.box(x,1.216,curb,.238,.068,.232,shadow);
    f.box(x,1.261,curb,.221,.044,.219,trim);
  }
  for(const [x,u,z] of h.pad)f.box((x+u)/2,.094,(z+curb)/2,u-x,.048,curb-z,0xd3c5af,tile);
}

function tileRoof(f:Yard,w:number,d:number,y:number,mobile:boolean){
  f.box(0,y-.056,d*.48,w,.112,d,white,plaster);
  f.box(0,y-.086,d-.014,w+.074,.098,.129,0xe2d6c6);
  const h=(z:number)=>y+.251-z*.215/d;
  f.quad([-w/2,h(0),0],[-w/2,h(d),d],[w/2,h(d),d],[w/2,h(0),0],clay);
  const count=Math.ceil(w/.192),pitch=w/count;
  for(let i=0;i<count;i++){
    const x=(i+.5-count/2)*pitch;
    const runs=mobile?1:3;
    for(let j=0;j<runs;j++){
      const a=j*d/runs,b=(j+1)*d/runs+.049;
      f.rod([x,h(a),a],[x,h(b),b],pitch*.386,
        [0xb36545,0xa65737,0xad5d3c,0x9c5037][(i+j)%4],0,pitch*.453,mobile?6:8);
    }
  }
  for(const t of lr){
    const edge=t*w*.5;
    f.quad([edge,y,0],[edge,y,d],[edge,h(d),d],[edge,h(0),0],white,plaster);
    const x=t*(w/2-.138);
    f.box(x,y-.111,d*.32,.094,.084,d*.65,0x694730,timber);
    f.rod([x,y-.475,.129],[x,y-.13,d*.602],.045,0x845d42,timber,.044,4);
  }
}

function windowUnit(f:Yard,x:number,y:number,w:number,h:number,mobile:boolean){
  f.box(x,y,.072,w,.01+h,.061,0x424e56,zinc);
  f.panel(x,y-h*.09,.109,w-.084,h*.626,0x526372,zinc);
  const closed=.298+.113*sin(x+y*31);
  f.box(x,y+h*(.5-closed*.5),.126,w-.036,h*closed,.056,0xe5e2d9,zinc);
  if(!mobile)for(let i=1;i<h*closed/.051;i++)
    f.box(x,y+h*.5-i*.051,.156,w-.05,.008,.01,0xbfb8a9);
  for(const t of lr){
    f.box(x+t*w/2,y,.14,.071,h+.083,.111,trim);
    f.box(x,y+t*h/2,.143,w+.169,.078,.152,t<0?shadow:white);
  }
  f.box(x,y,.125,.043,h,.045,white);
  if(y<3){
    for(const t of lr)f.box(x,y+t*.439,.229,w+.106,.033,.036,iron,zinc);
    const n=Math.ceil(w/.144);
    for(let i=0;i<=n;i++)f.box(x+(i/n-.5)*w,y,.223,.02,h,.022,iron,zinc);
  }
}

function entryway(f:Yard,h:House,row:Shell,mobile:boolean){
  const door=entry(row);
  if(!door||door.face!==h.face)return;
  const local=(x:number,z:number):Pair=>[c*(x-block.x)-s*(z-block.z),s*(x-block.x)+c*(z-block.z)];
  const pt=(i:number)=>local(row[6][2*i]*.01,row[6][2*i+1]*.01);
  const height=row[0]*.01;
  // Side reveals and neighbouring bays share the surveyed party walls.
  const face=(i:number)=>f.face(...pt((i+1)%row[5][0]),...pt(i));
  for(const i of [...h.sides,...h.flanks]){
    const w=face(i);
    f.box(0,height*.5,.014,w-.008,height,.039,cal,plaster);
    f.box(0,.554,.044,w-.008,.985,.035,h.base,h.finish);
    f.box(0,1.067,.064,w,.047,.067,shadow);
    f.box(0,height-.051,.076,w,.101,.2,trim);
    if(h.flanks.includes(i)){
      const span=Math.min(w-.339,1.338);
      windowUnit(f,0,1.815,span,1.242,mobile);
      windowUnit(f,0,height-1.566,span,1.575,mobile);
    }
  }
  const w=face(h.face),half=door.half;
  for(const t of lr){
    const x=t*(w/4+half/2),span=w/2-half;
    f.box(x,height*.5,.022,span,height,.052,white,plaster);
    f.box(x,.558,.052,span,.988,.038,h.base,h.finish);
    f.box(x,1.064,.079,span,.048,.079,shadow);
    f.box(t*(half+.092),1.197,.096,.184,2.284,.182,0xe3dacb,plaster);
    f.box(t*(half+.03),1.195,.089,.092,2.197,.217,0x714026,timber);
    f.box(t*(half+.018),1.198,.209,.035,2.146,.025,0x995936,timber);
  }
  f.box(0,(height+2.291)/2,.023,half*2,height-2.291,.057,white,plaster);
  f.box(0,2.322,.092,half*2+.392,.137,.205,0xe3dacb,plaster);
  f.box(0,2.278,.121,half*2+.113,.076,.212,0x734227,timber);
  f.box(0,2.584,.096,.168,.213,.138,0x4c4335,zinc);
  f.box(0,2.578,.147,.147,.143,.073,0xf6e7c8,lens);
  f.box(0,.146,.134,1.721,.088,.443,0xc0ad99,plaster);
  f.box(0,.192,.147,1.735,.032,.452,0xe5ddd0);
  f.box(0,height-.1,.067,w,.199,.161,white,plaster);
  windowUnit(f,0,height-1.556,Math.min(w-.612,1.649),1.543,mobile);
  tileRoof(f,Math.min(w-.103,2.391),h.id===2826?1.291:.677,2.911,mobile);

  // The paneled leaf folds against the inside of the jamb.
  const [x,,z]=f.point(-half+.071,0,-.669);
  f.place(x,z,block.yaw-door.yaw-1.511);
  f.box(0,1.179,0,1.346,2.128,.074,0x784226,timber);
  for(const d of lr){
    f.box(d*.612,1.175,.04,.109,2.096,.036,0x925638,timber);
    for(const y of [.569,1.253,1.887]){
      f.box(d*.285,y,.047,.491,.523,.036,0x60351f,timber);
      f.box(d*.285,y,.072,.428,.458,.039,0x8e5030,timber);
    }
  }
  f.box(.529,1.129,.134,.152,.036,.091,0xd5a45e,zinc);
  f.place();
}
export function porches(data:Valley,mobile:boolean,canopy:T.Texture):T.Group[]{
  const groups:T.Group[]=[];
  for(const [plots] of Object.values(data.tiles))for(const row of plots){
    if(row[4]<2823||row[4]>2826)continue;
    const h=houses.find(p=>p.id===row[4]);
    if(!h)continue;
    const g=groupAt('María Enríquez · Celosías de porche',block,h.id);
    const f=new Yard();
    walls(f,h,mobile);
    entryway(f,h,row,mobile);
    furnish(g,f,[],canopy,mobile,true);
    g.userData.carmenRange=mobile?118:160;
    groups.push(g);
  }
  return groups;
}
