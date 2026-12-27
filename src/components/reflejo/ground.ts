import { Box3, Euler, Matrix4, Quaternion, Ray, Vector3 } from 'three';
import {underside,archContact} from './city/ray';
import {footMaterial,type Floor} from './footfall';
import {footprint,planarContact,refineRay,type Hull,type Contact} from './contact';
import {pavement,rampOffset,supportTop,limitSlope} from './city/pavement';
import type { Part, Place } from './city';

import {road} from './poniente/routes';
import {westHeight,westRay} from './poniente/terrain';
import {bounds,canal,quay,waterAt,bay,basin,underground,bedrock} from './geography';
export {bounds,canal};
export const desk = {x:4, z:5};
export const sea = -1.02;
export const WALK_SPEED=2.28, RUN_SPEED=6.68, SWIM_SPEED=2.83;
export const radius = .32, height = 1.63;
export const yard=quay;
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
const railX=2.08;
const railHalf=.048;
// Inverse of the two drawbridge hinge transforms. In the raised position
// the handrail projects over the pavement behind the pivot, not over the
// swimmer underneath the far end of the leaf.
function railing(pos:Pick<Body,'x'|'y'|'z'>,opening:number,r:number,tall:number,out?:Contact){
 const side=Math.sign(pos.x)||1;
 const dx=Math.abs(pos.x)-railX;
 if(Math.abs(dx)>=r+railHalf||pos.z<canal.near-1.6||pos.z>canal.far+1.6)return false;
 const a=opening*liftAngle,c=Math.cos(a),s=Math.sin(a);
 const sign=pos.z<canal.center?1:-1;
 const run=sign*(pos.z-bank(pos.z));
 // Clip the projected rail to the head and feet of this particular visitor.
 // Swimmers below the deck have clearance under the rail. The forward
 // envelope follows the swimmer's shoulders rather than their standing head.
 const low=pos.y-.009,high=pos.y+(pos.y<sea+.02&&tall===height?1.121:tall);
 const lower=low>1.04*c?(low-1.04*c)/Math.max(s,1e-8):0;
 const upper=Math.min(halfLength,(high+.21*c)/Math.max(s,1e-8));
 if(lower>upper||high<-.21*c-.01)return false;
 const start=lower*c-1.04*s;
 const end=upper*c+.21*s;
 const dz=sign*(run-clamp(run,start,end));
 const x=side*(dx-clamp(dx,-railHalf,railHalf));
 const sq=x*x+dz*dz;
 if(sq>=r*r)return false;
 if(!out)return true;
 const gap=Math.sqrt(sq);
 out.x=gap?x/gap:side*(dx<0?-1:1);
 out.z=gap?dz/gap:0;
 out.depth=r-gap;
 return true;
}
const outer={west:350,east:18550,north:-15800,south:16000};
const valleyBounds={...outer,west:-12350};
const northern={...valleyBounds,south:-1000},southern={...valleyBounds,north:1000};
const farWest={...valleyBounds,east:-500};
const rural=(x:number,z:number)=>Math.abs(z)>999||x< -499;
const connected={...outer,west:bounds.west};
const crossing={...connected,north:80,south:94};
const exit={...bounds,east:outer.east};
const cell=6;
const unit = new Box3(new Vector3(-.5,-.5,-.5),new Vector3(.5,.5,.5));
const half=unit.clone();half.min.y=0;
const cellIndex = (i:number,j:number)=>i*8192+j;
const bin=(v:number)=> Math.floor(v/cell);
const v=new Vector3(),p=new Vector3();
const probe=new Ray();
const hit:Contact={x:0,z:0,depth:0};
export type Piece={
 handDamage?:number;
 id:number;part:Part;box:Box3;hull:Hull;matrix:Matrix4;inverse:Matrix4;dead:boolean;seen:number;
};
export type Body = {x:number;y:number;z:number;vx:number;vy:number;vz:number;grounded:boolean;swimming:boolean;tall?:number};
type BodyPosition = Pick<Body,'x'|'y'|'z'|'tall'>;
export const bodyAt=(x=0,z=9,y=0):Body=>({x,y,z,vx:0,vy:0,vz:0,grounded:true,swimming:y<sea+.02&&waterAt(x,z)});
export function pieceAt(part:Part,id:number):Piece{
 const {x,y,z,w,h,d,rx=0,ry=0,rz=0}=part;
 const matrix=new Matrix4().compose(new Vector3(x,y,z),new Quaternion().setFromEuler(new Euler(rx,ry,rz)),new Vector3(w,h,d));
 return {id,part,matrix,hull:footprint(part,matrix),inverse:matrix.clone().invert(),box:(part.shape==='dome'?half:unit).clone().applyMatrix4(matrix),dead:false,seen:0}
}
// A rotating part may cross cells on the opposite side of its axle.
// Use its actual circular sweep if it exceeds the normal 2 m tool margin.
export function motionBounds(piece:Piece){
 const box=piece.box.clone();
 const m=piece.part.motion;
 if(!m)return box;
 if(m.axis!=='y')return box.expandByScalar(2);
 const [x,,z]=m.pivot;
 const r=Math.hypot(Math.max(Math.abs(x-box.min.x),Math.abs(x-box.max.x)),
  Math.max(Math.abs(z-box.min.z),Math.abs(z-box.max.z)));
 box.min.x=x-r;box.max.x=x+r;box.min.z=z-r;box.max.z=z+r;
 if(piece.part.lift){box.min.y-=2;box.max.y+=2}
 return box.expandByScalar(.0001);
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
export function intersects(body:BodyPosition,box:Box3){
 return contain(body,box)&&body.y+(body.tall??height)>box.min.y+.005 && body.y<box.max.y-.005;
}
export function touching(body:BodyPosition,piece:Piece){
 return body.y+(body.tall??height)>underside(piece,body,radius)+.005&&body.y<supportTop(piece,body.x,body.z)-.005&&planarContact(body,piece,radius);
}
export class Ground {
 readonly pieces:Piece[]=[];
 readonly broken=new Set<number>();
 readonly groups=new Map<string,Piece[]>();
 // Streamed colliders use separate damage IDs and stay out of the district light atlas.
 extension?:{canopy?(x:number,z:number):number;readonly canopyVersion?:number;relativeRise?(x:number,z:number):number;water?(x:number,z:number):number|undefined;paving?(x:number,z:number):number;ceiling?(x:number,z:number,y:number):number;roof(x:number,z:number,y:number):number;blocked(x:number,z:number,y:number):boolean;roofRay?(from:Vector3,dir:Vector3,limit:number):number};
 limits(x:number,z:number){
  if(!this.extension)return bounds;
  if(rural(x,z)){
   if(x>350||x< -500)return Math.abs(z)>1000?valleyBounds: x< -500?farWest:outer;
   return z<0?northern:southern;
  }
  if(x<202)return bounds;
  if(x>=350&&Math.abs(z-87)>7)return outer;
  if(x>222&&x<350)return crossing;
  if(Math.abs(z-87)<=7)return x>=350?connected:exit;
  return bounds;
 }
 fixtures(parts:Part[]){
  const entries:Piece[]=[];
  for(const part of parts){
   const piece=pieceAt(part,-1);
   entries.push(piece);
   const {min,max}=piece.box;
   for(let i=bin(min.x);i<=bin(max.x);i++)for(let j=bin(min.z);j<=bin(max.z);j++){
    const key=cellIndex(i,j);
    const list=this.grid.get(key);
    if(list)list.push(piece);else this.grid.set(key,[piece]);
   }
  }
  return ()=>{
   for(const piece of entries){
    const {min,max}=piece.box;
    for(let i=bin(min.x);i<=bin(max.x);i++)for(let j=bin(min.z);j<=bin(max.z);j++){
     const key=cellIndex(i,j),bucket=this.grid.get(key);
     if(!bucket)continue;
     const at=bucket.indexOf(piece);
     if(at>=0){bucket[at]=bucket[bucket.length-1];bucket.pop()}
     if(!bucket.length)this.grid.delete(key);
    }
   }
  }
 }
 private grid=new Map<number,Piece[]>();
 private seq=0;
 private scratch:Piece[]=[];
 opening=0;
 revision=0;
 // A bounded history for independent lighting, shelter and reflection bakes.
 // An expired reader rebuilds from authored geometry plus the current damage.
 private readonly edits=new Uint32Array(4096);
 since(revision:number,onChange:(id:number)=>void){
  if(revision<0||this.revision-revision>this.edits.length)return false;
  for(let i=revision;i<this.revision;i++)onChange(this.edits[i%this.edits.length]);
  return true;
 }
 private readonly climbing=new WeakMap<Body,{x:number;z:number;y:number;toX:number;toZ:number;toY:number;age:number}>();
 private readonly pavement:ReturnType<typeof pavement>;
 constructor(parts:Part[]){
 this.pavement=pavement(parts);
 for(const part of parts){
  const piece=pieceAt(part,this.pieces.length);
  const {min,max}=part.motion?motionBounds(piece):piece.box;
  this.pieces.push(piece);
  if(part.group){
   if(!this.groups.has(part.group))this.groups.set(part.group,[]);
   this.groups.get(part.group)!.push(piece);
  }
  for(let i=bin(min.x);i<=bin(max.x);i++)for(let j=bin(min.z);j<=bin(max.z);j++){
   const k=cellIndex(i,j);
   if(!this.grid.has(k))this.grid.set(k,[]);
   this.grid.get(k)!.push(piece);
  }
 }
 }
 // Parts keep their authored anchor. Move the runtime body and its repair
 // target together, without marking a movement as a destruction edit.
 moveVehicle(piece:Piece,world:Matrix4){
  const {box,matrix,inverse,hull,part}=piece;
  const ax=bin(box.min.x),az=bin(box.min.z),bx=bin(box.max.x),bz=bin(box.max.z);
  matrix.copy(world);
  inverse.copy(world).invert();
  footprint(part,matrix,hull);
  box.copy(unit).applyMatrix4(world);
  const x0=bin(box.min.x),z0=bin(box.min.z),x1=bin(box.max.x),z1=bin(box.max.z);
  if(ax===x0&&az===z0&&bx===x1&&bz===z1)return;
  // Only edit the strips crossed this frame. A remote snap can skip whole
  // streets, so never iterate the union rectangle between the two poses.
  for(let i=ax;i<=bx;i++)for(let j=az;j<=bz;j++){
   if(i>=x0&&i<=x1&&j>=z0&&j<=z1)continue;
   const key=cellIndex(i,j);
   const bucket=this.grid.get(key);
   if(!bucket)continue;
   const slot=bucket.indexOf(piece);
   if(slot>=0){bucket.copyWithin(slot,slot+1);bucket.pop()}
   if(!bucket.length)this.grid.delete(key);
  }
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
   if(i>=ax&&i<=bx&&j>=az&&j<=bz)continue;
   const key=cellIndex(i,j);
   const bucket=this.grid.get(key);
   if(bucket)bucket.push(piece);
   else this.grid.set(key,[piece]);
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
 // Traverse just the cells crossed by a long line of sight. A diagonal
 // through the city should not have to read every building inside a square.
 private lineCells(from:Vector3,to:Vector3){
  let x=bin(from.x),z=bin(from.z);
  const x1=bin(to.x),z1=bin(to.z);
  if(x===x1||z===z1||Math.abs(x1-x)+Math.abs(z1-z)<4)
   return this.area(Math.min(from.x,to.x),Math.min(from.z,to.z),Math.max(from.x,to.x),Math.max(from.z,to.z));
  const dx=to.x-from.x,dz=to.z-from.z;
  const sx=dx<0?-1:1,sz=dz<0?-1:1;
  let tx=((x+(sx>0?1:0))*cell-from.x)/dx;
  let tz=((z+(sz>0?1:0))*cell-from.z)/dz;
  const stepx=cell/Math.abs(dx),stepz=cell/Math.abs(dz);
  const a=this.scratch,n=++this.seq;
  a.length=0;
  const visit=(i:number,j:number)=>{
   const bucket=this.grid.get(cellIndex(i,j));
   if(bucket)for(const o of bucket)if(o.seen!==n){o.seen=n;a.push(o)}
  };
  visit(x,z);
  while(x!==x1||z!==z1){
   if(x!==x1&&z!==z1&&Math.abs(tx-tz)<1e-10)visit(x,z+sz);
   if(x!==x1&&(z===z1||tx<=tz)){x+=sx;tx+=stepx}
   else{z+=sz;tz+=stepz}
   visit(x,z);
  }
  return a;
 }
 local(x:number,z:number,r:number){return this.area(x-r,z-r,x+r,z+r)}
 private readonly pools=new Set<{x:number;z:number;halfX:number;halfZ:number;level:number}>();
 pool(x:number,z:number,halfX:number,halfZ:number,level:number){
  const area={x,z,halfX,halfZ,level};
  this.pools.add(area);
  return ()=>{this.pools.delete(area)};
 }
 private poolLevel(x:number,z:number){
  for(const p of this.pools)if(Math.abs(x-p.x)<p.halfX&&Math.abs(z-p.z)<p.halfZ)return p.level;
 }
 waterLevel(x:number,z:number){
  return (this.pools.size?this.poolLevel(x,z):undefined)??(waterAt(x,z)?sea:this.extension?.water?.(x,z));
 }
 inWater(x:number,z:number,y:number){
  if(y>.068)return this.pools.size>0&&y<(this.poolLevel(x,z)??-Infinity)+.02;
  const surface=this.waterLevel(x,z);
  return surface!==undefined&&y<surface+.02;
 }
 floor(x:number,z:number,y=0){
  if((x>350||rural(x,z))&&this.extension)return this.extension.roof(x,z,y);
  if(x < -135.2)return westHeight(x,z,y);
  if(underground(x,z,y))return bedrock;
  if(!waterAt(x,z))return 0;
  return deck(x,z,this.opening)??sea-.66;
 }
 private base(body:BodyPosition){
  const y=this.floor(body.x,body.z,body.y);
  // A swimmer below a bridge leaf stays in the water. A packet with a low
  // leaf height must never promote the swimmer to a pedestrian on its deck.
  if(yard(body.x,body.z)&&(body.y<sea+.02||y>body.y+(body.tall??height)+.18))return sea-.66;
  return y;
 }
 private paving(x:number,z:number,y:number){
  const base=x>350&&this.extension?.paving ? this.extension.paving(x,z) : this.pavement.at(x,z);
  return x < -135.2&&!rural(x,z)?Math.max(base,westHeight(x,z,y)):base;
 }
 surfaceHeight(x:number,z:number,bodyY:number){
  if(waterAt(x,z)||this.inWater(x,z,bodyY))return bodyY;
  const below=bodyY<0;
  if(below||bodyY>.001){
   for(const step of this.local(x,z,radius)){
    if(!step.part.tread||step.dead||Math.abs(step.box.max.y-bodyY)>.005)continue;
    if(!planarContact({x,z},step,radius))continue;
    return Math.max(below?bedrock:this.paving(x,z,bodyY),bodyY+rampOffset(step.part,x,z,radius));
   }
  }
  if(x < -135.2)return Math.max(bodyY,this.paving(x,z,bodyY));
  return below||bodyY>.181?bodyY:Math.max(bodyY,this.paving(x,z,bodyY));
 }
 // Peers receive interpolated heights between consecutive physical steps.
 // Find the actual front tread under the footprint instead of interpreting
 // a packet's intermediate y as a tiny jump or a floor to stand on.
 peerHeight(x:number,z:number,bodyY:number,grounded:boolean){
  if(!grounded||waterAt(x,z)||this.inWater(x,z,bodyY))return bodyY;
  const below=bodyY<0;
  let support:Piece|undefined,top=-Infinity;
  for(const step of this.local(x,z,radius)){
   if(!solid(step)||step.box.max.y<=top)continue;
   const level=supportTop(step,x,z);
   if(Math.abs(level-bodyY)>.435||level<=top)continue;
   if(planarContact({x,z},step,radius)){support=step;top=level}
  }
  if(support)return Math.max(below?bedrock:this.paving(x,z,bodyY),top+rampOffset(support.part,x,z,radius));
  if(x < -135.2)return Math.max(bodyY,this.paving(x,z,bodyY));
  return below||bodyY>.435?bodyY:this.paving(x,z,bodyY);
 }
 floorSound(x:number,z:number,level:number):Floor{
  if(this.inWater(x,z,level))return 'wading';
  if(yard(x,z)&&deck(x,z,this.opening)!==null)return 'wood';
  let best=-Infinity,material:Floor=x < -135.2?(road.near(x,z).distance<3.19?'asphalt':'earth'):'paving';
  for(const item of this.local(x,z,.075)){
   const top=supportTop(item,x,z);
   if(item.dead||top>level+.32||top<level-.295||top<=best)continue;
   if(item.part.solid===false&&(!item.part.fixed||top>.181))continue;
   if(!planarContact({x,z},item,.075))continue;
   best=top;
   material=footMaterial(item.part);
  }
  return material;
 }
 footHeight(x:number,z:number,bodyY:number){
  let base=this.floor(x,z,bodyY);
  if(base>bodyY+.347&&yard(x,z))base=sea-.66;
  let y=this.surfaceHeight(x,z,base);
  for(const o of this.local(x,z,.042)){
   if(!solid(o)||o.box.max.y<=y)continue;
   const level=supportTop(o,x,z);
   if(level>bodyY+.347||level<=y)continue;
   if(!planarContact({x,z},o,.042))continue;
   const top=o.part.tread&&o.part.rz?level+rampOffset(o.part,x,z):level;
   y=Math.max(top,y);
  }
  return y;
 }
 tide(body:Body,value:number,dt:number){
  const before=this.opening;
  const after=before+clamp(value-before,-dt*.62,dt*.62);
  const old=deck(body.x,body.z,before);
  this.opening=after;
  if(old!==null&&body.grounded&&!body.swimming&&Math.abs(body.y-old)<.09){
   const anchor=bank(body.z);
   const sign=body.z<canal.center?1:-1;
   let t=Math.abs(body.z-anchor)/Math.cos(before*liftAngle);
   const slipping=clamp((after-.26)*2.7,0,1);
   t-=slipping*dt*9.5;
   if(t<=0&&slipping>0){
    body.z=anchor-sign*.002;body.y=0;body.vz=-sign*2.35;return;
   }
   body.z=anchor+sign*t*Math.cos(after*liftAngle);
   body.y=t*Math.sin(after*liftAngle);
   if(slipping>.32)body.vz=0;
  }
  // Water displaced by the descending leaves flows outwards. Start while
  // there is still headroom and decay near the rail, even after a late join.
  const span=canal.width*.5+.31;
  if(body.y<sea+.02&&Math.abs(body.x)<span&&yard(body.x,body.z)&&!this.mounting(body)){
   const low=deck(body.x,body.z,after);
   if(after<before||(low!==null&&low<body.y+height+.32)){
    const sign=Math.sign(body.x||body.vx||1);
    const speed=clamp(2.94+1.55*(1-after),2.94,4.49);
    body.x=sign*Math.min(span,Math.abs(body.x)+dt*speed);
    if(body.vx*sign<0)body.vx=0;
   }
  }
 }
 set(id:number,dead:boolean){
  const item=this.pieces[id];
  if(!item||item.dead===dead||(item.part.fixed&&item.part.traffic===undefined))return;
  item.dead=dead;this.edits[this.revision%this.edits.length]=id;this.revision++;
  if(dead)this.broken.add(id);else this.broken.delete(id);
  return item;
 }
 ray(origin:Vector3,dir:Vector3,limit:number,mode:'aim'|'camera'|'repair'|'grab'='aim',filter?:(o:Piece)=>boolean,table=false){
  const mountain=!table&&!rural(origin.x,origin.z)&&Math.min(origin.x,origin.x+limit*dir.x)<-135.2?westRay(origin,dir,limit):Infinity;
  limit=Math.min(limit,mountain);
  const dest=v.copy(dir).multiplyScalar(limit).add(origin);
  const a=this.lineCells(origin,dest);
  const trace=new Ray(origin,dir);
  let length=limit, item:Piece|undefined;
  for(const o of a){
   if(mode==='repair'?!o.dead:o.dead)continue;
   if(mode==='camera'&&(!solid(o)||o.part.surface==='glass'))continue;
   if(mode==='grab'&&o.part.fixed)continue;
   if(filter&&!filter(o))continue;
   if(!trace.intersectsBox(o.box))continue;
   probe.copy(trace).applyMatrix4(o.inverse);
   if(!probe.intersectBox(o.part.shape==='dome'?half:unit,p))continue;
   if(!refineRay(probe,o.part.shape,p))continue;
   const d=p.applyMatrix4(o.matrix).distanceTo(origin);
   if(d<length){length=d; item=o}
  }
  if(mode!=='repair'&&mode!=='grab'&&!table&&origin.x>350&&this.extension?.roofRay){
   const roof=this.extension.roofRay(origin,dir,length);
   if(roof<length){length=roof;item=undefined}
  }
  if(mode==='camera'&&Math.abs(origin.z-canal.center)<limit+9&&Math.abs(origin.x)<limit+3){
   // Sample at short intervals to stop an orbit before it crosses a moving board.
   for(let d=.05;d<length;d+=.05){
    const sample=trace.at(d,p);
    const y=deck(sample.x,sample.z,this.opening);
    if((y!==null&&Math.abs(y-sample.y)<.17)||railing(sample,this.opening,.068,.068)){length=d;break}
   }
  }
  return {length,item,terrain:mountain===length||(!item&&length<limit&&origin.x>350),point:trace.at(length,new Vector3())};
 }
 // Collect whole fasteners with the panel they are attached to. A repair reverses that exact unit.
 cluster(at:Vector3,r:number,dead:boolean,center?:Piece){
  const ids=new Set<number>();
  const add=(o:Piece)=>{
   if((o.part.fixed&&(!dead||o.part.traffic===undefined))||o.dead!==dead||ids.has(o.id))return;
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
 // Streamed houses may have a ceiling that isn't backed by a solid
 // Part. Check the proposed head height before allowing a step or jump.
 private ceiling(body:BodyPosition,head:number){
  return body.x>350&&body.y>=0&&(head>=2||body.tall!==undefined)
   ? this.extension?.ceiling?.(body.x,body.z,body.y)??Infinity : Infinity;
 }
 safe(body:BodyPosition,groundOnly=false){
  if(body.x>350&&this.extension?.blocked(body.x,body.z,body.y))return false;
  const tall=body.tall??height;
  if(railing(body,this.opening,radius,tall))return false;
  if(body.y+tall>this.ceiling(body,body.y+tall)+.005)return false;
  if(groundOnly&&body.y<this.base(body)-.01)return false;
  return !this.local(body.x,body.z,radius).some(t=>solid(t)&&touching(body,t));
 }
 // A room stores millimetre positions. Clear small contacts locally before
 // trying a new spawn point, even when wedged between two different walls.
 reconcile(body:Body){
  const px=body.x,pz=body.z;
  if(this.safe(body,true))return;
  for(let pass=0;pass<5;pass++){
   let adjusted=false;
   for(const o of this.local(body.x,body.z,radius)){
    if(!solid(o)||!touching(body,o)||!planarContact(body,o,radius,hit))continue;
    if((o.part.shape==='spandrel'||o.part.roof)&&!archContact(o,body,radius,body.y+(body.tall??height)-.005,hit))continue;
    if(hit.depth>.003)break;
    body.x+=hit.x*(hit.depth+.00078);
    body.z+=hit.z*(hit.depth+.00078);
    adjusted=true;
   }
   if(!adjusted||Math.hypot(body.x-px,body.z-pz)>.004)break;
   if(this.safe(body,true))return;
  }
  body.x=px;body.z=pz;this.recover(body);
 }
 recover(body:Body,place?:Pick<Place,'x'|'z'|'y'>){
  this.climbing.delete(body);
  const x=place?.x??body.x,z=place?.z??body.z,y=place?(place.y??0):body.y;
  const bounds=this.limits(x,z);
  // A peer may repair an entire warehouse while we are still inside.
  // Search wider rings on the same street before falling back to spawn.
  const town=x>350&&y>=0&&!!this.extension;
  for(let i=0;i<(town?532:180);i++){
   const distance=i<180?Math.sqrt(i)*.56:7.5+(i-180)*.12;
   const px=clamp(x+Math.cos(i*2.4)*distance,bounds.west+radius,bounds.east-radius);
   const pz=clamp(z+Math.sin(i*2.4)*distance,bounds.north+radius,bounds.south-radius);
   const trial=bodyAt(px,pz,this.floor(px,pz,y));
   for(const t of this.local(px,pz,radius)){
    if(!solid(t)||!planarContact(trial,t,radius))continue;
    const top=supportTop(t,px,pz);
    if(top<y+.35)trial.y=Math.max(trial.y,top);
   }
   if(trial.y<=bedrock+.05||waterAt(px,pz)&&trial.y<sea)continue;
   if(y<-.3&&trial.y>y+.35)continue;
   if(this.safe(trial,true)){trial.swimming=this.inWater(px,pz,trial.y);Object.assign(body,trial);return}
  }
  Object.assign(body,bodyAt());
 }
 private step(body:Body,dt:number){
  const px=body.x,pz=body.z,level=body.y,tall=body.tall??height;
  if(!body.vx&&!body.vz)return;
  body.x=px+body.vx*dt;body.z=pz+body.vz*dt;
  const maxRise=body.grounded?.345:.001;
  // Resolve the whole horizontal vector. Removing the incoming normal
  // component keeps momentum along a wall, even at rotated shop entrances.
  for(let pass=0;pass<5;pass++){
   body.y=level;
   const bounds=this.limits(px,pz);
   const x=clamp(body.x,bounds.west+radius,bounds.east-radius);
   const z=clamp(body.z,bounds.north+radius,bounds.south-radius);
   if(x!==body.x){body.x=x;body.vx=0}
   if(z!==body.z){body.z=z;body.vz=0}
   // A closed leaf stops inward swimming at its outside edge. Anyone
   // already beneath it can still follow the outflow away from the beam.
   if(body.swimming&&yard(x,z)&&Math.abs(px)>=railX+railHalf+radius&&Math.abs(body.x)<railX+railHalf+radius){
    const roof=deck(Math.sign(px)*railX,z,this.opening);
    if(roof!==null&&roof<body.y+tall+.29){
     body.x=Math.sign(px)*(railX+railHalf+radius);
     body.vx=0;
     continue;
    }
   }
   // Begin a mantle at arm's length. The eye and the near plane must
   // remain on the water side until the swimmer can actually see over it.
   if(body.swimming&&level<sea+.02&&waterAt(px,pz)&&!this.mounting(body)){
    const gap=.395;
    const open=bay(px,pz);
    const border=open?basin:canal;
    const dx=Math.abs(x)>border.x-gap&&Math.abs(x)>Math.abs(px)?Math.sign(x):0;
    const dz=z<border.near+gap&&z<pz?-1:!open&&z>canal.far-gap&&z>pz?1:0;
    if(dx||dz){
     const edge=open?basin.near:bank(z);
     const toX=dx?dx*(border.x+gap):x;
     const toZ=dz?edge+gap*dz:z;
     const arrival=bodyAt(toX,toZ);
     const lip=bodyAt(dx?dx*border.x:x,dz?edge:z,.095);
     if(this.safe(arrival,true)&&this.safe(lip,true)){
      this.climbing.set(body,{x:px,z:pz,y:level,toX,toZ,toY:0,age:0});
      body.x=px;body.z=pz;body.y=level;
      body.vx=body.vz=0;
      return;
     }
     if(dx){body.x=px;body.vx=0}
     if(dz){body.z=pz;body.vz=0}
     continue;
    }
   }
   // Entering a higher gable from the side can put the feet below the
   // rendered pitch while the torso crosses the slab. Reject that substep
   // before gravity can take the walker into the neighbouring house.
   if(x>350&&level>1.55&&level+tall>this.ceiling(body,level+tall)+.005)break;
   const floor=this.base(body);
   if(this.opening>.44&&floor>level+.001&&yard(x,z)&&!body.swimming)break;
   let rise=floor,obstacle:Piece|undefined,deepest=0;
   let nx=0,nz=0;
   if(railing(body,this.opening,radius,tall,hit)){
    nx=hit.x;nz=hit.z;deepest=hit.depth;
   }
   const nearby=this.local(x,z,radius);
   for(const t of nearby){
    if(!solid(t)||t.box.min.y>=level+tall-.005||t.box.max.y<=level+.005)continue;
    if(!planarContact(body,t,radius,hit))continue;
    if((t.part.shape==='spandrel'||t.part.roof)&&!archContact(t,body,radius,level+tall-.005,hit))continue;
    const top=supportTop(t,x,z);
    if(top<=level+.005)continue;
    if(top<=level+maxRise||(body.swimming&&top<=.15)){
     if(top>rise){rise=top;obstacle=t}
    }else{
     limitSlope(t,x,z,level,hit);
     if(hit.depth>deepest){deepest=hit.depth;nx=hit.x;nz=hit.z}
    }
   }
   if(!deepest){
    if(rise<=level+.001)return;
    if(rise>level+maxRise&&!(body.swimming&&rise<=.15))break;
    body.y=rise;
    if(rise+tall<=this.ceiling(body,rise+tall)+.005&&!nearby.some(t=>solid(t)&&touching(body,t))){
     return;
    }
    // A low ceiling above a step must stop the ascent at the riser.
    body.y=level;
    if(!obstacle||!planarContact(body,obstacle,radius,hit))break;
    deepest=hit.depth;nx=hit.x;nz=hit.z;
   }
   body.x=x+nx*(deepest+.000002);
   body.z=z+nz*(deepest+.000002);
   const into=Math.min(0,body.vx*nx+body.vz*nz);
   body.vx-=nx*into;body.vz-=nz*into;
  }
  body.x=px;body.z=pz;body.y=level;body.vx=0;body.vz=0;
 }
 ascent(body:Body){const task=this.climbing.get(body);return task?clamp(task.age/.48,0,1):-1}
 mounting(body:Body){return this.climbing.has(body)}
 private climb(body:Body,dt:number){
  const task=this.climbing.get(body);
  if(!task)return false;
  task.age+=dt;
  const phase=clamp(task.age/.48,0,1);
  const reach=clamp((phase-.61)/.39,0,1);
  const smooth=reach*reach*(3-2*reach);
  const lift=clamp(phase/.68,0,1);
  body.vx=body.vz=body.vy=0;
  body.x=task.x+(task.toX-task.x)*smooth;
  body.z=task.z+(task.toZ-task.z)*smooth;
  body.y=task.y+(task.toY-task.y)*lift*lift*(3-2*lift)+Math.sin(Math.PI*phase)*.169;
  body.grounded=phase===1;
  body.swimming=this.inWater(body.x,body.z,body.y);
  if(phase===1){
   body.y=task.toY;
   this.climbing.delete(body);
   if(!this.safe(body,true))this.recover(body);
  }
  return true;
 }
 advance(body:Body,dt:number,flying=false){
  if(this.climb(body,dt))return;
  const slices=Math.max(1,Math.ceil(Math.hypot(body.vx,body.vz)*dt/.18));
  for(let i=0;i<slices;i++){
   this.step(body,dt/slices);
   if(this.climb(body,dt/slices))return;
  }
  const base=this.base(body);
  body.vy=Math.max(-29,body.vy-(flying?0:21)*dt);
  const tall=body.tall??height,overhead=deck(body.x,body.z,this.opening);
  if(overhead!==null&&body.y+tall<=overhead+.016&&body.vy>0){
   body.vy=Math.min(body.vy,Math.max(0,(overhead-.23-tall-body.y)/dt));
  }
  let y=body.y+body.vy*dt;
  if(body.vy>0){
   const cap=this.ceiling(body,y+tall);
   if(cap>=body.y+tall-.005&&y+tall>cap){body.vy=0;y=cap-tall}
  }
  let floor=base;
  // A leap over the handrail may land on it. Do not let a dropping
  // character pass down through it and appear on the other side.
  if(Math.abs(Math.abs(body.x)-railX)<railHalf+radius&&yard(body.x,body.z)){
   const t=this.opening*liftAngle;
   const run=Math.abs(body.z-bank(body.z));
   const along=(run+Math.sin(t))/Math.cos(t);
   const upper=along*Math.sin(t)+Math.cos(t)+.04;
   if(along<=halfLength+.002&&body.y>=upper-.005)floor=Math.max(floor,upper);
  }
  for(const t of this.local(body.x,body.z,radius)){
   if(!solid(t)||!planarContact(body,t,radius))continue;
   const top=supportTop(t,body.x,body.z);
   if(top<=body.y+.005)floor=Math.max(floor,top);
   if(body.vy>0){
    const ceiling=underside(t,body,radius);
    if(ceiling>=body.y+tall-.005&&y+tall>ceiling){body.vy=0;y=ceiling-tall}
   }
  }
  // Descending a kerb is still a grounded stride, not a short jump.
  const stepDown=body.grounded&&!flying&&body.vy<=0&&body.y-floor<=.345&&body.y>=floor;
  body.grounded=y<=floor||stepDown;
  if(body.grounded){body.vy=0;y=floor}
  if(y>54){body.vy=0;y=54}
  body.y=y;body.swimming=this.inWater(body.x,body.z,y);
 }
}
