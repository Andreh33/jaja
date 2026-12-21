import { Box3, Euler, Matrix4, Quaternion, Ray, Vector3 } from 'three';
import type { Part, Place } from './city';

export const bounds = { west: -118, east: 118, north: -70.8, south:118 };
export const canal = { x:59, near:39.7, far:54.7, center:47.2, width:4.4 };
export const desk = {x:4, z:5};
export const sea = -1.02;
export const radius = .32, height = 1.63;
export const yard = (x:number,z:number)=> Math.abs(x)<canal.x && z>canal.near && z<canal.far;
export const clamp = (n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export const dist = (a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
export const liftAngle=1.32;
const halfLength=7.5;
const bank=(z:number)=>z<canal.center?canal.near:canal.far;
// The leaves rotate around the two quay edges. Keep a rider attached to
// the moving deck until it is steep enough to slide back towards the quay.
export function deck(x:number,z:number,opening:number){
 if(Math.abs(x)>canal.width/2+.03||z<canal.near||z>canal.far)return null;
 const theta=liftAngle*opening;
 const run=Math.abs(z-bank(z));
 return run<=halfLength*Math.cos(theta)+.0001 ? run*Math.tan(theta) : null;
}
const cell=6;
const unit = new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5));
const half=unit.clone();half.min.y=0;
const cellIndex = (i:number,j:number)=>i*256+j;
const bin=(v:number)=> Math.floor(v/cell);
const v=new Vector3(),p=new Vector3();
const probe=new Ray();
const zero=new Vector3();
export type Piece={
 id:number;part:Part;box:Box3;matrix:Matrix4;inverse:Matrix4;dead:boolean;seen:number;
};
export type Body = {x:number;y:number;z:number;vx:number;vy:number;vz:number;grounded:boolean;swimming:boolean};
export const bodyAt=(x=0,z=9,y=0):Body=>({x,y,z,vx:0,vy:0,vz:0,grounded:true,swimming:false});
export function pieceAt(part:Part,id:number):Piece{
 const {x,y,z,w,h,d,rx=0,ry=0,rz=0}=part;
 const matrix=new Matrix4().compose(new Vector3(x,y,z),new Quaternion().setFromEuler(new Euler(rx,ry,rz)),new Vector3(w,h,d));
 return {id,part,matrix,inverse:matrix.clone().invert(),box:(part.shape==='dome'?half:unit).clone().applyMatrix4(matrix),dead:false,seen:0}
}
export function works(){
 const parts:Part[]=[];
 const add=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,surface:Part['surface'],extra:Partial<Part>={})=>parts.push({x,y,z,w,h,d,color,surface,...extra});
 const brass='#da9840',iron='#224349';
 // The brass handle, base and slab stay reachable even after a complete collapse.
 add(4,.41,5,1.35,.8,.95,iron,'steel',{fixed:true});
 add(4,.83,5,2.1,.11,1.55,brass,'gold',{fixed:true});
 add(4,.91,5,2.04,.05,1.49,'#306d76','glass',{fixed:true});
 add(4,.56,5.49,1.25,.25,.07,iron,'steel',{fixed:true,solid:false,text:'PASARELA'});
 for(const s of [-1,1]){
 add(4+s*.77,.92,5,.06,.12,1.42,brass,'gold',{fixed:true,solid:false});
 for(const z of [canal.near-.7,canal.far+.7]){
 add(s*2.52,.47,z,.46,.94,.46,iron,'steel',{fixed:true,shape:'cylinder'});
 add(s*2.52,.97,z,.48,.12,.48,brass,'gold',{fixed:true,shape:'cylinder'});
 add(s*2.52,1.06,z,.38,.09,.38,'#ffb937','light',{fixed:true,shape:'cylinder'});
 }
 }
 return parts;
}
const solid=(o:Piece)=>!o.dead&&o.part.solid!==false;
function contain(body:Pick<Body,'x'|'y'|'z'>,box:Box3,r=radius){
 return box.max.x>body.x-r && box.min.x<body.x+r && box.max.z>body.z-r && box.min.z<body.z+r;
}
export function intersects(body:Pick<Body,'x'|'y'|'z'>,box:Box3){
 return contain(body,box)&&body.y+height>box.min.y+.005 && body.y<box.max.y-.005;
}
export class Ground {
 readonly pieces:Piece[]=[];
 readonly broken=new Set<number>();
 readonly groups=new Map<string,Piece[]>();
 private grid=new Map<number,Piece[]>();
 private seq=0;
 private scratch:Piece[]=[];
 opening=0;
 revision=0;
 constructor(parts:Part[]){
 for(const part of parts){
  const piece=pieceAt(part,this.pieces.length);
  const {min,max}=piece.box;
  this.pieces.push(piece);
  if(part.group){
   if(!this.groups.has(part.group))this.groups.set(part.group,[]);
   this.groups.get(part.group)!.push(piece);
  }
  const pad='motion' in part&&part.motion?2:0;
  for(let i=bin(min.x-pad);i<=bin(max.x+pad);i++)for(let j=bin(min.z-pad);j<=bin(max.z+pad);j++){
   const k=cellIndex(i,j);
   if(!this.grid.has(k))this.grid.set(k,[]);
   this.grid.get(k)!.push(piece);
  }
 }
 }
 private area(x:number,z:number,w:number,d:number){
  const a=this.scratch;
  a.length=0;
  const n=++this.seq;
  for(let i=bin(x);i<=bin(w);i++)for(let j=bin(z);j<=bin(d);j++){
   const bucket=this.grid.get(cellIndex(i,j));
   if(!bucket)continue;
   for(const o of bucket)if(o.seen!==n){o.seen=n; a.push(o)}
  }
  return a;
 }
 local(x:number,z:number,r:number){return this.area(x-r,z-r,x+r,z+r)}
 floor(x:number,z:number){
  if(!yard(x,z))return 0;
  return deck(x,z,this.opening)??sea-.66;
 }
 tide(body:Body,value:number,dt:number){
  const before=this.opening;
  const after=before+clamp(value-before,-dt*.62,dt*.62);
  const old=deck(body.x,body.z,before);
  this.opening=after;
  if(old!==null&&body.grounded&&Math.abs(body.y-old)<.09){
   const anchor=bank(body.z);
   const sign=body.z<canal.center?1:-1;
   let t=Math.abs(body.z-anchor)/Math.cos(before*liftAngle);
   const slipping=clamp((after-.26)*2.7,0,1);
   t-=slipping*dt*9.5;
   if(t<=0&&slipping>0){
    body.z=anchor-sign*.14;body.y=0;body.vz=-sign*2.35;return;
   }
   body.z=anchor+sign*t*Math.cos(after*liftAngle);
   body.y=t*Math.sin(after*liftAngle);
   if(slipping>.32)body.vz=0;
  }
  // Descending leaves push swimmers to the nearest open side.
  const next=deck(body.x,body.z,after);
  if(next!==null&&body.y<next-.14&&body.y+height>next-.22){
   body.x=Math.sign(body.x||1)*(canal.width*.5+.51);
  }
 }
 set(id:number,dead:boolean){
  const item=this.pieces[id];
  if(!item||item.dead===dead||item.part.fixed)return;
  item.dead=dead;this.revision++;
  if(dead)this.broken.add(id);else this.broken.delete(id);
  return item;
 }
 ray(origin:Vector3,dir:Vector3,limit:number,mode:'aim'|'camera'|'repair'|'grab'='aim'){
  const dest=v.copy(dir).multiplyScalar(limit).add(origin);
  const a=this.area(Math.min(origin.x,dest.x),Math.min(origin.z,dest.z),Math.max(origin.x,dest.x),Math.max(origin.z,dest.z));
  const trace=new Ray(origin,dir);
  let length=limit, item:Piece|undefined;
  for(const o of a){
   if(mode==='repair'?!o.dead:o.dead)continue;
   if(mode==='camera'&&(!solid(o)||o.part.surface==='glass'))continue;
   if(mode==='grab'&&o.part.fixed)continue;
   if(!trace.intersectsBox(o.box))continue;
   probe.copy(trace).applyMatrix4(o.inverse);
   if(!probe.intersectBox(o.part.shape==='dome'?half:unit,p))continue;
   if(o.part.shape==='sphere'&&probe.distanceSqToPoint(zero)>.25)continue;
   const d=p.applyMatrix4(o.matrix).distanceTo(origin);
   if(d<length){length=d; item=o}
  }
  if(mode==='camera'&&this.opening>.001&&Math.abs(origin.z-canal.center)<limit+9&&Math.abs(origin.x)<limit+3){
   // Sample at short intervals to stop an orbit before it crosses a moving board.
   for(let d=.05;d<length;d+=.05){
    const sample=trace.at(d,p);
    const y=deck(sample.x,sample.z,this.opening);
    if(y!==null&&Math.abs(y-sample.y)<.22){length=d;break}
   }
  }
  return {length,item,point:trace.at(length,new Vector3())};
 }
 // Collect whole fasteners with the panel they are attached to. A repair reverses that exact unit.
 cluster(at:Vector3,r:number,dead:boolean,center?:Piece){
  const ids=new Set<number>();
  const add=(o:Piece)=>{
   if(o.part.fixed||o.dead!==dead||ids.has(o.id))return;
   const others=o.part.group&&this.groups.get(o.part.group);
   if(others){for(const m of others)if(!m.part.fixed&&m.dead===dead)ids.add(m.id)}
   else ids.add(o.id);
  };
  if(center)add(center);
  const batch=this.local(at.x,at.z,r).filter(t=>t.dead===dead&&!t.part.fixed&&t.box.distanceToPoint(at)<=r);
  batch.sort((a,b)=>a.box.distanceToPoint(at)-b.box.distanceToPoint(at));
  for(const m of batch){if(ids.size>228)break;add(m)}
  return Array.from(ids);
 }
 safe(body:Body,groundOnly=false){
  if(groundOnly&&body.y<this.floor(body.x,body.z)-.01)return false;
  return !this.local(body.x,body.z,radius).some(t=>solid(t)&&intersects(body,t.box));
 }
 recover(body:Body,place?:Pick<Place,'x'|'z'|'y'>){
  const x=place?.x??body.x,z=place?.z??body.z,y=place?.y??body.y;
  for(let i=0;i<180;i++){
   const px=clamp(x+Math.cos(i*2.4)*Math.sqrt(i)*.56,bounds.west+radius,bounds.east-radius);
   const pz=clamp(z+Math.sin(i*2.4)*Math.sqrt(i)*.56,bounds.north+radius,bounds.south-radius);
   const trial=bodyAt(px,pz,this.floor(px,pz));
   for(const t of this.local(px,pz,radius))if(solid(t)&&contain(trial,t.box)&&t.box.max.y<Math.max(y,0)+.35)trial.y=Math.max(trial.y,t.box.max.y);
   if(this.safe(trial,true)&&trial.y>sea){Object.assign(body,trial);return}
  }
  Object.assign(body,bodyAt());
 }
 private step(body:Body,axis:'x'|'z',dt:number){
  const d=(axis==='x'?body.vx:body.vz)*dt;
  if(!d)return;
  const old=body[axis];
  const level=body.y;
  body[axis]=axis==='x'?clamp(old+d,bounds.west+radius,bounds.east-radius):clamp(old+d,bounds.north+radius,bounds.south-radius);
  let target=this.floor(body.x,body.z);
  if(target>body.y+height+.18&&yard(body.x,body.z))target=sea-.66;
  if(this.opening>.44&&target>level+.001&&yard(body.x,body.z)&&!body.swimming){
   body[axis]=old;
   return;
  }
  const candidates=this.local(body.x,body.z,radius);
  for(const t of candidates){
   if(!solid(t)||!intersects(body,t.box))continue;
   target=Math.max(target,t.box.max.y);
  }
  if(target<=level+.001)return;
  if((target<=level+.345&&body.grounded)||(body.swimming&&target<=.15)){
   body.y=target;
   if(!candidates.some(t=>solid(t)&&intersects(body,t.box)))return;
   body.y=level;
  }
  body[axis]=old;
  if(axis==='x')body.vx=0;else body.vz=0;
 }
 advance(body:Body,dt:number,flying=false){
  this.step(body,'x',dt);this.step(body,'z',dt);
  let base=this.floor(body.x,body.z);
  if(base>body.y+height+.18&&yard(body.x,body.z))base=sea-.66;
  body.vy=Math.max(-29,body.vy-(flying?0:21)*dt);
  let y=body.y+body.vy*dt;
  let floor=base;
  for(const t of this.local(body.x,body.z,radius)){
   if(!solid(t)||!contain(body,t.box))continue;
   if(t.box.max.y<=body.y+.005)floor=Math.max(floor,t.box.max.y);
   if(body.vy>0&&t.box.min.y>=body.y+height-.005&&y+height>t.box.min.y){body.vy=0;y=t.box.min.y-height}
  }
  body.grounded=y<=floor;
  if(body.grounded){body.vy=0;y=floor}
  if(y>54){body.vy=0;y=54}
  body.y=y;body.swimming=y<sea+.02;
 }
}
