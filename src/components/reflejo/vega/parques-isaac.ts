import * as T from 'three';
import type { Batch, Pair } from './parques-plano';
import { sections } from './parques-relieve';
import { barrierBase } from './barriers';
import { claim, type Masking, type Slice } from './masking';

type Frame={x:number;z:number;angle:number};
type Fixture=(a:Pair,b:Pair,d:number,h:number,breakaway?:number)=>void;
type Strip=(a:Pair,b:Pair,y:number,h:number,d:number,tint:number)=>void;
const {sin,cos,hypot}=Math;
const iron=0x235940, enamel=0x327151, stone=0xb9ac94, white=0xede8d9;
// In the local park frame. Positive depth faces the street.
const main={x:-66.728,z:95.057,angle:Math.atan2(6.72,37.37)};
const side={x:62.714,z:54.79,angle:Math.atan2(19.16,23.56)};
const at=(p:Frame,u:number,v=0):Pair=>[
 p.x+cos(p.angle)*u+sin(p.angle)*v,p.z-sin(p.angle)*u+cos(p.angle)*v,
];
const entry=(u:number,v=0)=>at(main,u,v);
const wicket=(u:number,v=0)=>at(side,u,v);
// Offset joins follow the changes of bearing of Isaac Peral. A 3.36 m
// pavement remains in front of the plinth, clear of the white corner house.
const courses:Pair[][]=[
 [entry(2.35),[-61.388,94.097],[-29.109,84.622],[3.511,75.043],[27.141,68.364],
  [50.746,61.693],[56.061,60.2],wicket(-1.22)],
 [wicket(1.22),wicket(10.69),wicket(10.69,-8.32)],
];
const gateLeaf:Pair[]=[wicket(-1.175,-.078),wicket(-1.31,-2.36)];
const lerp=(a:Pair,b:Pair,t:number):Pair=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
const panels=courses.flatMap(line=>line.slice(1).flatMap((b,i)=>{
 const a=line[i],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/3.038);
 return Array.from({length:n},(_,j)=>({
  a:lerp(a,b,j/n),b:lerp(a,b,(j+1)/n),end:i===line.length-2&&j===n-1,
  brace:j%8===0,returnBrace:j===n-1,
 }));
}));
const leafId=barrierBase.isaac+panels.length;
const post=(f:Batch,p:Pair,a:number,b:number,r:number,c=iron,n=7,tip=r)=>{
 f.bar([p[0],a,p[1]],[p[0],b,p[1]],r,c,n,tip);
};
const rod=(f:Batch,p:Pair,h:number,q:Pair,y:number,r:number,c=iron)=>{
 f.bar([p[0],h,p[1]],[q[0],y,q[1]],r,c,6);
};

// A single two-sided pass for the diamond weave, independent of resolution.
// Integrate thin wires over the pixel footprint instead of flickering strips.
export function isaacMesh(origin:Pair,masks?:Masking){
 const slices:Slice[]=[];
 const geo=new T.BufferGeometry(),positions:number[]=[],uv:number[]=[],ix:number[]=[];
 const panel=(a:Pair,b:Pair,low:number,high:number)=>{
  const marks=sections(origin,a,b),width=hypot(b[0]-a[0],b[1]-a[1]);
  for(const t of marks){
   const [x,z]=lerp(a,b,t),i=positions.length/3;
   positions.push(x,low,z,x,high,z);uv.push(t*width,low,t*width,high);
   if(t)ix.push(i-2,i,i+1,i-2,i+1,i-1);
  }
 };
 for(const [i,{a,b}] of panels.entries()){
  const first=ix.length;
  panel(a,b,.596,1.602);
  claim(slices,barrierBase.isaac+i,first,ix.length);
 }
 const start=ix.length;
 panel(gateLeaf[0],gateLeaf[1],.181,1.63);
 claim(slices,leafId,start,ix.length);
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(ix);geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({color:iron,roughness:.53,metalness:.18,
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
 material.customProgramCacheKey=()=> 'isaac-malla-1';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vWeave;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\n vWeave=uv;');
  shader.fragmentShader='varying vec2 vWeave;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 cell = vec2(vWeave.x*11.7+vWeave.y*10.4,vWeave.x*11.7-vWeave.y*10.4);
   vec2 d = abs(fract(cell+.5)-.5);
   vec2 w = max(fwidth(cell),vec2(.0001));
   vec2 cover = clamp((.031+.5*w-d)/w,vec2(0.),min(vec2(1.),.062/w));
   cover = mix(cover,vec2(.062),smoothstep(.42,1.,w));
   diffuseColor.a *= 1.-(1.-cover.x)*(1.-cover.y);
  `);
 };
 const mesh=new T.Mesh(geo,material);
 masks?.indexed(mesh,slices);
 mesh.name='Isaac Peral · malla de simple torsión';
 return mesh;
}

export function isaacGate(strip:Strip,solid?:Fixture,f?:Batch,mobile=false,slices:Slice[]=[]){
 for(const [i,{a,b,end,brace,returnBrace}] of panels.entries()){
  const id=barrierBase.isaac+i;
  solid?.(a,b,.216,1.642,id);
  if(!f)continue;
  const first=f.indexCount;
  strip(a,b,.302,.529,.211,white);
  strip(a,b,.123,.102,.218,0xbfb8a6);
  strip(a,b,.564,.065,.247,0xd7d1c3);
  strip(a,b,1.605,.031,.036,iron);
  strip(a,b,.617,.022,.026,iron);
  for(const p of end?[a,b]:[a]){
   post(f,p,.563,1.653,.034,iron,mobile?5:8);
   post(f,p,1.637,1.673,.042,enamel,6,.035);
  }
  if(brace)rod(f,a,1.501,lerp(a,b,.44),.592,.023);
  if(returnBrace)rod(f,b,1.501,lerp(a,b,.56),.592,.023);
  claim(slices,id,first,f.indexCount);
 }
 // Street-facing wicket, clipped open against the inside of the garden.
 const [u,v]=gateLeaf;
 solid?.(u,v,.071,1.665,leafId);
 if(f)post(f,wicket(1.22),.07,1.704,.051);
 const first=f?.indexCount??0;
 for(const p of [u,v]){
  if(f)post(f,p,.07,1.704,.051);
 }
 for(const y of [.178,.839,1.636])strip(u,v,y,.052,.054,iron);
 if(f){
  rod(f,u,.205,v,1.61,.022);
  const [x,z]=lerp(u,v,.918);
  f.box(x,.948,z,.117,.18,.108,0x35463c);
  claim(slices,leafId,first,f.indexCount);
 }
 // Short return of the white masonry at the east corner.
 const a=wicket(10.69,-8.32),b=wicket(10.69,-11.52);
 solid?.(a,b,.261,2.079);
 strip(a,b,1.046,2.092,.261,white);
 strip(a,b,2.083,.062,.316,stone);
 // Close the narrow joint from the left gate pier to the chamfer of 8342.
 const jamb:Pair=[-69.56,95.124];
 solid?.(jamb,entry(-2.35),.203,1.618);
 strip(jamb,entry(-2.35),.829,1.571,.203,white);
 strip(jamb,entry(-2.35),1.608,.054,.237,stone);
 // A stepped threshold and a parallel ramp. Split its walkable surface
 // into short risers (< 3 cm) to keep Ground's support under both wheels.
 const deck=(lo:number,hi:number,start:number,end:number,y0:number,y1:number)=>{
  const n=Math.max(1,Math.ceil(Math.abs(y1-y0)/.026));
  for(let i=0;i<n;i++){
   const z=start+(end-start)*(i+.5)/n;
   solid?.(entry(lo,z),entry(hi,z),Math.abs(start-end)/n,y0+(y1-y0)*(i+.5)/n);
  }
  if(!f)return;
  const geo=new T.BoxGeometry(hi-lo,1,Math.abs(end-start));
  const p=geo.attributes.position;
  for(let j=0;j<p.count;j++)p.setY(j,p.getY(j)>0?(y0+y1)*.5+(p.getZ(j)/(end-start))*(y1-y0):.034);
  geo.computeVertexNormals();
  const [x,z]=entry((lo+hi)*.5,(start+end)*.5);
  f.put(geo.rotateY(main.angle),x,0,z,stone);
 };
 deck(-2.086,.526,.492,-.207,.167,.167);
 deck(-2.086,.526,-.207,-2.331,.265,.265);
 deck(.526,2.083,.492,-2.331,.082,.265);
 deck(-2.086,2.083,-2.331,-3.522,.265,.265);
 deck(-2.086,2.083,-3.522,-6.037,.265,.071);
 for(const [z,y] of [[.492,.166],[-.207,.265]]){
  strip(entry(-2.087,z),entry(.526,z),y-.058,.114,.046,0xb4a38b);
  strip(entry(-2.087,z-.039),entry(.526,z-.039),y+.003,.009,.114,0xe3d8bf);
 }
 for(const s of [-1,1]){
  const x=s*2.35;
  solid?.(entry(x-.237),entry(x+.237),.514,2.315);
  strip(entry(x-.251),entry(x+.251),1.121,2.173,.507,stone);
  strip(entry(x-.288),entry(x+.288),.229,.317,.589,0x928779);
  strip(entry(x-.302),entry(x+.302),2.212,.101,.598,0xd1c4ac);
  strip(entry(x-.265),entry(x+.265),2.29,.063,.527,white);
  // Both iron leaves are folded inwards. Running down the centre stays clear.
  const left=entry(2.036*s,-.042),right=entry(s<0?-1.884:2.127,-2.096);
  const id=leafId+(s<0?1:2),start=f?.indexCount??0;
  solid?.(left,right,.082,2.061,id);
  for(const y of [.317,.758,1.79,1.958])strip(left,right,y,.056,.06,iron);
  strip(left,right,.537,.398,.048,enamel);
  if(!f)continue;
  for(let j=0;j<=14;j++){
   const p=lerp(left,right,j/14);
   post(f,p,.275,2.006,j%7?.016:.031,iron,5);
   post(f,p,1.993,2.101,.039,enamel,4,.004);
  }
  claim(slices,id,start,f.indexCount);
  for(let j=0;j<9;j++)strip(entry(x-.252),entry(x+.252),.456+.187*j,.009,.513,0x897d6d);
  const pot=entry(x,.682);
  post(f,pot,.078,.547,.192,iron,10,.298);
  post(f,pot,.501,.589,.317,enamel,10);
  post(f,pot,.589,.599,.273,0x544336,10);
  for(let j=0;j<13;j++){
   const q=entry(x+.31*sin(j*2.4),.682+.292*cos(j*2.4));
   f.bar([pot[0],.577,pot[1]],[q[0],.71+.21*sin(j*.36),q[1]],.063,
    j%2?0x788738:0x425e32,4,.002);
  }
 }
 const start=entry(.526,.534),last=entry(.526,-2.59);
 solid?.(start,last,.081,1.196);
 solid?.(entry(4.385,.611),entry(4.535,.611),.156,3.713);
 for(const d of [-2.338,2.338])solid?.(entry(d-.229,.682),entry(d+.229,.682),.493,.825);
 // Warm promenade stone links the two landings to the albero paths.
 const landing=entry(0,-6.037),path:Pair=[-67.231,87.294],sidePath:Pair=[57.31,50.019];
 solid?.(landing,path,3.86,.078);
 solid?.(wicket(0,.1),sidePath,2.2,.09);
 strip(landing,path,.071,.016,3.86,0xd5b98c);
 strip(wicket(0,.1),sidePath,.084,.018,2.201,0xd5b98c);
 if(!f)return;
 for(const [q,y] of [[.492,.126],[-.916,.194],[-2.331,.265]])post(f,entry(.526,q),y,y+.953,.033);
 for(const h of [.643,.954])rod(f,start,h+.124,last,h+.276,.035);
}

export function entryLight(f:Batch,bulbs:Batch){
 const spot=entry(4.46,.611);
 post(f,spot,.057,.509,.128,iron,8,.106);
 post(f,spot,.507,3.211,.064,iron,8,.047);
 post(f,spot,3.144,3.275,.076,enamel,8,.144);
 bulbs.put(new T.SphereGeometry(.257,12,8),spot[0],3.472,spot[1],0xfffaeb);
}
