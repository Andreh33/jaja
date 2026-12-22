import * as T from 'three';
import type {Part} from '../city';
import {assembly} from '../pistas-formas';
import {sections} from './parques-relieve';
import {isaacGate} from './parques-isaac';
import {barrierBase} from './barriers';
import {claim,type Slice} from './masking';

// UTM 29N. Pond outlines and walks adapted from OpenStreetMap contributors
// (ODbL): ways 654308465, 654307773, 653967293 and 653967283.
export type Pair=[number,number];
export type Row=[number,number,number];
export type Batch=ReturnType<typeof assembly>;
export const centers:Pair[]=[[3588,-1235],[2929,1289]];
export const ponds:Pair[][]=[
 [[-7.6,-15.8],[-9.2,-10],[-11.6,-5.5],[2.1,16.6],[12.1,-.2]],
 [[-5.4,-9.1],[-4,10.7],[5.5,10],[4.1,-9.8]],
];
export const grass:Pair[][]=[
 [[-95,-36],[124,-34],[120,2],[60,56],[-61.39,94.08],[-69.14,95.34],[-74.56,71.81]],
 [[-51.5,-33.5],[45,-45.5],[46,38.5],[-40,38.5]],
];
export const paths:Pair[][][]=[
 [
  [[-67,89],[-47,47],[-34,5],[-20,-13]],
  [[-85,14],[-25,2],[-17,32],[-10,67]],
  [[-19,-20],[-7,-20],[23,-14],[64,-6],[114,4]],
  [[-15,-6],[1.9,20.3],[14.1,-.1],[22.6,-14.4]],
  [[-9.4,-19.1],[14.1,-.1],[31.7,14.1]],
  [[-18,30],[1.9,23.5],[31.7,14.1],[58,5],[81,-2.3]],
  [[-47,47],[-20,36],[-14,47.6],[56,24],[80,15]],
  [[-11,54],[28,45],[57,35],[96,22]],
  [[-13,67],[31,57],[61,49]],
 ],
 [
  [[-18.85,-37.62],[-14.3,-14.7],[-13.55,2.17],[-12.2,28.5],[-11.1,39]],
  [[-45.9,-29.6],[-30.5,-13.9],[-26.3,29.8],[-25.4,39]],
  [[-30.5,-13.9],[-14.3,-14.7],[26.8,-17],[45,-18.2]],
  [[-26.3,29.8],[-12.2,28.5],[28.8,25.1],[30,40]],
  [[24.8,-43],[26.8,-17],[30,2],[28.8,25.1]],
  [[-12.6,17],[.4,16.4],[29,14.9]],
  [[-13,-11.8],[0,-12.7],[26.9,-14]],
  [[-44.09,14.89],[-38.81,14.26],[-33.27,12.11],[-28.13,12.31]],
 ],
];
export const benches:Row[][]=[
 [[-7,18,.166],[6,19,-.144],[14,6,1.493],[14,-7,2.211],[-14,1,-1.099],[-27,8,-2.195],[9,32,.122],[-19,20,.17]],
 [[-6,13,-.092],[5,13,.057],[8.65,4,1.47],[8.3,-6,1.57],[-9.5,-9,-.465],[-6,-17.6,3.11],[20,12,.111],[-20,18,.19]],
];
export const lamps:Pair[][]=[
 [[-10,15],[9,15],[-4,-20],[-23,0],[12,-13],[-32,-11],[8,25],[-29,30],[-12,41]],
 [[-16,-26],[-11,-18],[6,-19],[19,-13],[-10,15],[8,14],[18,10],[-23,7],[18,22]],
];
// Height denotes the base of a Washingtonia crown; broadleaf entries
// below 10 metres are ornamental plums and mature shade trees.
export const trees:Row[][]=[
 [[-31,-28,8],[-20,-26,13],[-8,-29,7],[4,-23,14],[15,-24,8],[33,-15,6],
  [-34,-7,8],[-28,3,6],[-16,4,5],[-12,12,8],[-5,13,6.6],[-4,-14,5],[11,8,7.3],
  [19,-5,8],[27,6,7],[38,6,6],[-29,19,6],[1,30,7],[23,30,8],[0,41,12],
  [-46,15,7],[-44,26,8],[-34,33,5],[-27,40,9],[-55,46,6],[-31,54,8],
  [-62,-15,6],[-73,3,7],[-53,8,7],[-41,-16,11],[48,45,7],[65,31,7],
  [37,-21,8],[45,-18,8],[57,-16,7],[83,4,9],[87,9,7],[99,8,7]],
 [[-25,-31,17.1],[-23.2,-23.3,11.8],[-11.4,-26.8,16.2],[-8,-36,14.3],[2,-35,12.4],[14,-35,17.5],
  [20,-33,14.8],[22,-21,11.2],[32,-23,12],[32,-15,13.3],[25,2,17],[18,15,13.8],
  [-7,20.5,14.7],[13,21,15.2],[-22,16,12.1],[-21,-16,11.6],[-23,-33,4],[-14,-32,4.1],
  [-22,-28,3.45],[-11,-21,4.3],[-16,12,5.1],[-7,10.6,4.5],[8.2,8,6.2],
  [-23,2,7],[-22,10,7.2],[8,-9,4.6],[17,-6,6.1],[23,9,5.87],
  [-35,9,7],[-32,15,7],[-30,28,8],[5,22,7],[32,17,7],[20,20,6],[40,-4,8],[38,-14,8],
  [-22,24,7],[-8,34,6],[12,32,8],[23,31,6],[35,23,6],[32,-31,6]],
];
export const gate:Pair=[2910.15-2929,1251.38-1289];
export const westGate:Pair=[-44.09,14.89];
const west=(z:number):Pair=>[-52.3+12.3*(z+33.5)/72.5,z];
const {sin,cos,hypot,atan2}=Math;
const fence:Pair[][]=[
 [[-52.3,-33.5],[-20.97,-37.36]],[[-16.73,-37.88],[45.5,-45.5]],
 [[45.5,-45.5],[45.8,-20.3]],[[45.8,-15.3],[46,39]],
 [[46,39],[32.4,39]],[[27.6,39],[-8.9,39]],[[-13.4,39],[-23.5,39]],
 [[-27.8,39],[-40,39]],[[-40,39],west(17.01)],[west(12.76),[-52.3,-33.5]],
];
const brick=0xab5338,red=0x913626,white=0xf5ebd6,stone=0xc6ba9d;
const bays=fence.flatMap(([a,b])=>{
 const n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/3.148);
 const point=(k:number):Pair=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];
 return Array.from({length:n},(_,k)=>({a:point(k),b:point(k+1),last:k===n-1}));
});
export function span(f:Batch,a:Pair,b:Pair,y:number,h:number,d:number,tint:number,origin?:Pair){
 const u=b[0]-a[0],v=b[1]-a[1];
 const length=hypot(u,v),cuts=origin?sections(origin,a,b):[0,1];
 const n=cuts.length-1;
 const geo=new T.BoxGeometry(length,h,d,n,1,Math.ceil(d/2.5));
 if(n>1){
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
   const j=Math.round(n*(p.getX(i)/length+.5));
   p.setX(i,(cuts[j]-.5)*length);
  }
 }
 f.put(geo.rotateY(atan2(-v,u)),(a[0]+b[0])/2,y,(a[1]+b[1])/2,tint);
}
type Fixture=(a:Pair,b:Pair,d:number,h:number,breakaway?:number)=>void;
export function border(i:number,solid?:Fixture,f?:Batch,mobile=false,slices:Slice[]=[]){
 const ring=ponds[i];
 const strip=(a:Pair,b:Pair,y:number,h:number,d:number,tint:number)=>{
  if(f)span(f,a,b,y,h,d,tint,centers[i]);
 };
 for(let j=0;j<ring.length;j++){
  const a=ring[j],b=ring[(j+1)%ring.length];
  solid?.(a,b,.192,1.047);
  if(!f)continue;
  const iron=i===0?0x385d53:0xf7f6ec;
  strip(a,b,.155,.31,.217,stone);strip(a,b,.331,.064,.276,white);
  strip(a,b,1.018,.049,.048,iron);
  strip(a,b,.574,.035,.038,iron);
  const n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.69);
  for(let k=0;k<n;k++){
   const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
   f.box(x,.693,z,.036,.68,.036,iron);
   if(i===1){
    const r=.331+.116*sin(k*9.462+j);
    f.put(new T.IcosahedronGeometry(1,0).scale(r,.243,r).rotateY(k*2.39),x,.188,z,
     [0x93816f,0x645443,0xaa9584,0x867969][k%4]);
   }
  }
 }
 if(i===0)return isaacGate(strip,solid,f,mobile,slices);
 let next=barrierBase.patos;
 for(const {a,b,last} of bays){
  const id=next++;
  solid?.(a,b,.276,1.923,id);
  for(const [x,z] of last?[a,b]:[a]){
   const entry=hypot(x-gate[0],z-gate[1])<2.31||hypot(x-westGate[0],z-westGate[1])<2.31;
   if(entry)solid?.([x-.245,z],[x+.245,z],.49,2.146);
   if(!f)continue;
   const first=f.indexCount;
   const h=entry?2.146:1.923,w=entry?.49:.335;
   f.box(x,h*.5,z,w,h,w,brick);
   if(entry||(z< -30&&Math.abs(x-gate[0])<15)){
    for(let j=1;j<h/.093;j++)f.box(x,j*.093,z,w+.005,.008,w+.005,stone);
   }
   f.box(x,h,z,w+.08,.087,w+.08,0xb7b8b2);
   f.box(x,h+.064,z,w+.035,.043,w+.035,stone);
   if(entry)f.put(new T.ConeGeometry(.378,.183,4).rotateY(Math.PI/4),x,h+.172,z,brick);
   else claim(slices,id,first,f.indexCount);
  }
  if(!f)continue;
  const first=f.indexCount;
  const dx=b[0]-a[0],dz=b[1]-a[1],length=hypot(dx,dz);
  const front=a[1]<-30&&b[1]<-30;
  strip(a,b,.281,.562,.235,white);
  strip(a,b,.568,.063,.297,brick);
  strip(a,b,.647,.054,.054,red);
  strip(a,b,1.819,.051,.056,red);
  for(let j=1;j<5;j++)strip(a,b,.647+j*.233,.016,.026,red);
  const bars=Math.ceil(length/(mobile&&!front?.422:front?.132:.229));
  for(let k=0;k<bars;k++){
   const x=a[0]+dx*k/bars,z=a[1]+dz*k/bars;
   f.box(x,1.211,z,.023,1.252,.023,red);
  }
  claim(slices,id,first,f.indexCount);
 }
 // Against the blind flank of the school, finish the path in a shallow
 // recess. The backing panel stays behind the existing arrival point.
 const closure:Pair[]=[[45.8,-20.3],[46.212,-20.3],[46.27,-15.3],[45.8,-15.3]];
 for(let j=1;j<closure.length;j++){
  const a=closure[j-1],b=closure[j];
  const id=next++,first=f?.indexCount??0;
  solid?.(a,b,.064,1.9,id);
  strip(a,b,.296,.592,.064,white);
  for(const y of [.625,1.002,1.42,1.857])strip(a,b,y,.053,.054,red);
  if(f)for(let k=0,n=Math.ceil(hypot(a[0]-b[0],a[1]-b[1])/.164);k<n;k++){
   f.box(a[0]+(b[0]-a[0])*k/n,1.228,a[1]+(b[1]-a[1])*k/n,.026,1.317,.026,red);
  }
  if(f)claim(slices,id,first,f.indexCount);
 }
 // Two scarlet leaves are pinned open against the inside fence. Leave
 // the entire centre of the entrance unobstructed, including the posts.
 for(const side of [-1,1]){
  const a=west(westGate[1]+side*2.176),b=west(westGate[1]+side*4.196);
  a[0]+=.316;b[0]+=.316;
  const id=next++,first=f?.indexCount??0;
  solid?.(a,b,.09,1.89,id);
  strip(a,b,.356,.534,.081,red);
  for(const y of [.668,1.674,1.842])strip(a,b,y,.064,.071,red);
  if(f)for(let k=0;k<=15;k++){
   const x=a[0]+(b[0]-a[0])*k/15,z=a[1]+(b[1]-a[1])*k/15;
   f.box(x,1.24,z,.038,1.296,.038,red);
   if(k%3===0)f.bar([x,1.888,z],[x,1.982,z],.05,red,4,.005);
  }
  if(f)claim(slices,id,first,f.indexCount);
 }
 const heading=.121,yaw=cos(heading),rot=sin(heading);
 const point=(x:number,z:number):Pair=>[-13.7+x*yaw+z*rot,-50+x*-rot+z*yaw];
 // The recessed entrance between two white wings stays open to the pavement.
 for(const [a,b] of [[1.155,7.38],[10.67,30.763]]){
  solid?.(point(a,5.13),point(b,5.13),9.78,4.091);
  if(!f)continue;
  strip(point(a,5.13),point(b,5.13),2.055,4.073,9.78,white);
  strip(point(a-.01,5.13),point(b+.01,5.13),.427,.831,9.844,0x964737);
  strip(point(a-.089,5.13),point(b+.089,5.13),4.13,.124,10.063,stone);
  for(let k=a+1.904;k<b-1;k+=3.214){
   span(f,point(k-.763,.175),point(k+.763,.175),2,.998,.129,0x405253);
   span(f,point(k-.866,.145),point(k+.866,.145),1.473,.094,.212,stone);
   for(let j=-4;j<=4;j++){
    const [x,z]=point(k+j*.179,.084);
    f.box(x,2,z,.031,1.055,.043,red);
   }
  }
 }
 solid?.(point(7.38,4.05),point(10.67,4.05),.19,3.81);
 if(f){
  strip(point(7.22,5),point(10.84,5),3.915,.331,10,white);
  span(f,point(7.38,4.05),point(10.67,4.05),1.915,3.81,.16,0x47433a);
  for(let k=0;k<18;k++){
   const [x,z]=point(7.5+.177*k,3.952);
   f.box(x,1.615,z,.042,3.23,.04,0x303b37);
  }
 }
}

export function parquesSolids():Part[]{
 const result:Part[]=[];
 centers.forEach(([cx,cz],i)=>{
  const place=(x:number,z:number,w:number,d:number,h:number,ry:number,cylinder=false)=>{
   result.push({x:x+cx,y:h*.5,z:z+cz,w,d,h,ry,color:'#706b54',surface:'stone',fixed:true,shape:cylinder?'cylinder':'box'});
  };
  border(i,([x,z],[u,v],d,h,id)=>{
   place((x+u)/2,(z+v)/2,hypot(u-x,v-z)+.048,d,h,atan2(z-v,u-x));
   if(id!==undefined)result[result.length-1].breakaway=id;
  });
  for(const [x,z,h] of trees[i])place(x,z,.364,.364,h,0,true);
  for(const [x,z,ry] of benches[i])place(x,z,1.947,.563,.943,ry);
  for(const [x,z] of lamps[i])place(x,z,.181,.181,4.08,0,true);
 });
 return result;
}
