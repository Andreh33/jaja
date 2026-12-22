import type { Part } from '../city';
import type { Yard } from './puebla';
import { sign } from './cabrillas-viario';
import { barrierBase } from './barriers';
import { claim, type Slice } from './masking';

type Pair=[number,number];
type Point=[number,number,number];
const {atan2,cos,sin,hypot,abs,PI}=Math;
const ivory=0xf5f2e7,cream=0xe0d5ba,paint=0xefe9d8;
const endYaw=-.445;
const redX=2797.96,redZ=443.906;
export const westSpine:Pair[]=[[redX,redZ],[2813.6,436.44],[2829.32,429.63],
  [2841.19,426.61],[2854.83,424.722],[2871.98,423.024],[2905,420.23],[2941.6,417.16]];
const offset=(x:number,z:number,yaw:number,u:number,v:number):Pair=>[
  x+cos(yaw)*u-sin(yaw)*v,z+sin(yaw)*u+cos(yaw)*v,
];
const tip=(u:number,v:number)=>offset(redX,redZ,endYaw,u,v);
const corners:Pair[]=[tip(-6.07,1.076),tip(-6.07,-1.184),tip(0,-1.184)];
const walks:Pair[]=[...westSpine,[2967,414.9],[2992,412.7],[3029.8,409.25],[3033,408.3],[3052.1,399.7]];
const path:Pair[]=[[2713.12,492.419],[2732.8,480.752],[2753.2,468.3],tip(-6.07,0),...walks];
for(let i=1;i<walks.length;i++){
  const [x,z]=walks[i], [u,v]=walks[i-1];
  corners.push(offset(x,z,atan2(z-v,x-u),0,-1.184));
}
// Use the original distance between posts for both collision and rendering.
// One impact opens one bay instead of deleting the whole stretch to a bend.
const barriers=corners.slice(1).flatMap(([x,z],i)=>{
  const [u,v]=corners[i];
  const length=hypot(x-u,z-v),n=Math.ceil(length/2.95);
  return Array.from({length:n},(_,j)=>{
    const t=(j+.5)/n;
    return {x:u+(x-u)*t,z:v+(z-v)*t,y:.605,h:1.21,w:length/n,d:.082,ry:-atan2(z-v,x-u)};
  });
});

// Side streets enter from the south. The second pair has raised striped
// tables. The cycle track itself continues past both ramps without a step.
const crossings=[
  [2727.422,489.987,-.551,1],
  [2786.45,451.36,-.551,0],
  [2803.81,446.76,endYaw,0],
  [2872.43,428.11,-.094,1],
  [2933.94,422.99,-.085,1],
  [2951.37,421.467,-.09,1],
];
const posts=crossings.slice(1).flatMap(([x,z,a])=>[-1,1].map(side=>{
  const [u,v]=offset(x,z,a,-side*2.45,side*4.144);
  return {x:u,z:v,a:a+side*PI/2};
}));
const bins=[0,1,2].map(i=>offset(2732.8,486.39,-.551,i*1.52,-4.491));

export function pozoSolids():Part[]{
  const steel={fixed:true,color:'#f5f2e7',surface:'steel' as const};
  const parts:Part[]=barriers.map((box,i)=>({...box,...steel,breakaway:barrierBase.pozoquebrao+i}));
  for(const {x,z} of posts)parts.push({...steel,x,z,y:1.39,h:2.78,w:.115,d:.115,shape:'cylinder'});
  for(const [x,z] of bins)parts.push({...steel,x,z,y:.583,w:1.259,d:.849,h:1.166,ry:.551});
  return parts;
}

export function pozoLevel(x:number,z:number){
  if(x<2713||x>3054||z<397||z>503)return;
  for(const [u,v,a,hump] of crossings){
    if(!hump||abs(x-u)>3.4)continue;
    const t=abs(cos(a)*(x-u)+sin(a)*(z-v));
    if(t<2.573 && abs(cos(a)*(z-v)-sin(a)*(x-u))<3.99)
      return .09+.087*Math.min(1,(2.573-t)/.86);
  }
  for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1],[a,b]=path[i];
    if(x<u-.7||x>a+.7)continue;
    const d=(z-v-(x-u)*(b-v)/(a-u))/hypot(1,(b-v)/(a-u));
    if(i>3 && abs(d)<1.224)return .115;
    if(d>=1.224 && d<9.22 && x<3034)return .087;
  }
}

// Lamp profile from the low single-head streetlights next to the signs.
function lantern(f:Yard,x:number,z:number,a:number){
  f.place(x,z,a);
  f.rod([0,.09,0],[0,6.677,0],.087,0x939390,9,.044,6);
  f.box(0,6.66,.196,.231,.063,.527,0xa7a8a2);
  f.box(0,6.619,.243,.189,.024,.395,0xffe6bc,4);
}

function zebra(f:Yard,x:number,z:number,a:number,raised:number){
  f.place(x,z,a);
  const road=0x5c5953,top=raised?.177:.094;
  const band=(l:number,r:number,m:number,n:number,color:number,coat:number,v:number,w:number)=>{
    f.quad([l,m,v],[l,m,w],[r,n,w],[r,n,v],color,coat);
  };
  if(raised) {
    band(-1.713,1.713,top,top,road,7,-3.984,3.984);
    for(const t of [-1,1])band(t*1.713,t*2.573,top,.09,road,7,-3.984,3.984);
  }
  for(let j=0;j<10;j++){
    const v=(j-4.5)*.787;
    band(-1.632,1.632,top+.008,top+.008,paint,6,v-.212,v+.212);
    if(raised)for(const t of [-1,1])f.quad(
      [t*1.631,top+.008,v-.212],[t*1.631,top+.008,v+.212],
      [t*2.45,.111,v+.008],[t*2.45,.111,v-.008],paint,6);
  }
}

// The three-bar rail folds back at the pale paved apron beyond the red
// surface. A small route panel is drawn with solid enamel inlays.
function terminal(f:Yard,slices:Slice[]){
  f.place(redX,redZ,endYaw);
  f.box(-3.035,.051,0,6.07,.128,2.553,cream,10);
  for(const x of [1.73,3.231])f.box(x,.121,0,.112,.006,2.143,paint,6);
  const stroke=(x:number,z:number,a:number,b:number)=>{
    const l=hypot(a-x,b-z),p=.046*(b-z)/l,q=.046*(x-a)/l;
    f.quad([x-p,.125,z-q],[x+p,.125,z+q],[a+p,.125,b+q],[a-p,.125,b-q],paint,6);
  };
  stroke(1.982,.848,1.982,-.598);
  stroke(1.982,-.598,2.971,.136);
  stroke(2.971,.136,1.982,.848);
  const first=f.ids.length;
  f.place(...tip(-6.011,-.078),endYaw-PI/2);
  f.box(0,.851,0,2.166,.429,.043,ivory);
  f.panel(-.63,.851,.028,.84,.345,0x2d6877);
  f.panel(.421,.851,.029,1.209,.345,0xc96a34);
  f.panel(-.439,.864,.033,.29,.031,cream);
  f.panel(.501,.873,.034,.616,.034,cream);
  for(const s of [-1,1])f.rod([-.764,.849,.041],[-.901,.849+s*.088,.041],.028,cream,0,.028,5);
  claim(slices,barrierBase.pozoquebrao,first,f.ids.length);
}

export function pozo(f:Yard,mobile:boolean,slices:Slice[]=[]){
  // Wide asphalt and the light tiled southern footpath. The strips share
  // vertices across changes of heading so the joins do not flicker.
  const knots=path.map(([x,z],i)=>{
    const [a,b]=path[Math.max(0,i-1)], [u,v]=path[Math.min(path.length-1,i+1)];
    const yaw=atan2(v-b,u-a);
    return {x,p:(d:number,y:number):Point=>[x-sin(yaw)*d,y,z+cos(yaw)*d]};
  });
  // Keep the new asphalt on the relief grid at intersections. Long
  // triangles would sink into the old slabs as the road changes grade.
  const layers=[knots[0]];
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1],b=knots[i],n=Math.ceil((b.x-a.x)/2.3);
    for(let j=1;j<=n;j++){
      const t=j/n;
      layers.push({x:a.x+(b.x-a.x)*t,p:(d:number,y:number):Point=>{
        const [u,,v]=a.p(d,y),[r,,s]=b.p(d,y);
        return [u+t*(r-u),y,v+t*(s-v)];
      }});
    }
  }
  f.place();
  for(let i=1;i<layers.length;i++){
    const a=layers[i-1],b=layers[i];
    if(a.x>3030)break;
    const strip=(u:number,v:number,h:number,tint:number,coat:number)=>{
      const n=Math.ceil((v-u)/2.93);
      for(let j=0;j<n;j++){
        const lo=u+(v-u)*j/n,hi=u+(v-u)*(j+1)/n;
        f.quad(a.p(lo,h),a.p(hi,h),b.p(hi,h),b.p(lo,h),tint,coat);
      }
    };
    strip(1.082,9.23,.087,0x736d64,7);
    strip(1.087,1.256,.112,cream,1);
    if(b.x>2801&&a.x<3028 && (b.x<2938 || a.x>2945)){
      strip(9.222,10.994,.131,cream,10);
      strip(9.206,9.386,.138,0xbfb5a4,1);
      f.quad(a.p(9.206,.138),b.p(9.206,.138),b.p(9.206,.051),a.p(9.206,.051),0x897a67,1);
    }
  }
  for(const [x,z,a,h] of crossings)zebra(f,x,z,a,h);
  for(const {x,z,a} of posts)sign(f,x,z,a);
  for(const [x,z,a] of [[2952.828,417.113,-.09],[2937.17,426.88,-.08],[2911,420.91,-.085],[2883.26,423.06,-.085],[2866,433.913,-.09],[2787.53,455.83,-.55]])
    lantern(f,x,z,a);
  for(const [i,{x,z,w,ry}] of barriers.entries()){
    const first=f.ids.length;
    f.place(x,z,-ry);
    f.box(-w*.5,.659,0,.054,1.108,.061,ivory);
    if(!mobile)f.box(-w*.5,.149,0,.121,.055,.119,0xb1aaa0,9);
    for(const y of [.48,.829,1.188])f.box(0,y,0,w,y>1?.058:.047,.046,ivory);
    if(i===barriers.length-1)f.box(w*.5,.659,0,.054,1.108,.061,ivory);
    claim(slices,barrierBase.pozoquebrao+i,first,f.ids.length);
  }
  terminal(f,slices);
  for(const [i,[x,z]] of bins.entries()){
    f.place(x,z,-.551);
    const tint=i===2?0x536454:0xdfa71b;
    f.box(0,.635,0,1.247,.93,.821,tint,9);
    f.box(0,1.12,0,1.305,.131,.885,tint,9);
    f.panel(0,.73,.413,.321,.154,ivory);
    for(const s of [-1,1])f.rod([s*.448,.151,-.382],[s*.448,.151,.382],.101,0x302d28,9,.101,6);
  }
  f.place();
}
