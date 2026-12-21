import type {InstancedBufferAttribute, InstancedMesh, PerspectiveCamera} from 'three';
import { Vector3 } from 'three';
import {belowCity,portals} from './geography';
import type {Part} from './city';

// A physical ID is stable across every camera, quality level and room.
// Only the GPU slot can change, including the slots of its decorative parts.
export type Slot={batch:InstancedMesh;i:number};
type Batch={
 mesh:InstancedMesh;
 index:Slot[];
 attributes:InstancedBufferAttribute[];
};
type Lot={
 x:number;z:number;y:number;
 radius:number;reach:number;
 slots:Slot[];
 bounds?:Volume;
 active:boolean;
};
type Volume={west:number;east:number;low:number;high:number;north:number;south:number};
type Orbit={x:number;y:number;z:number};
const tile=9.6;
const far=252;
function range(part:Part,physical:boolean){
 if(part.carrier!==undefined||part.motion||part.crane)return 0;
 const {w,h,d}=part,extent=Math.max(w,h,d);
 if(part.text||part.brand||part.showroom||part.screen||part.entrance)return far;
 if(part.detail==='far'||extent>=7)return far;
 if(part.foliage)return extent<.9?68:extent<2?126:175;
 if(part.detail==='near')return extent>.59?46:32;
 if(part.detail==='medium')return extent>1.3?92:69;
 if(physical&&part.solid!==false)return extent>1.19?far:extent>.53?119:82;
 if(extent>3.1)return far;
 if(extent>1.09)return 144;
 if(extent>.52)return 94;
 if(extent>.21)return 64;
 if(extent>.12)return 47;
 return 34;
}

function swap(zone:Batch,slot:Slot,active:boolean){
 const {mesh,index,attributes}=zone;
 const from=slot.i;
 const to=active?mesh.count++:--mesh.count;
 if(from===to)return;
 const replaced=index[to];
 index[to]=slot;index[from]=replaced;
 slot.i=to;replaced.i=from;
 for(let a=0;a<attributes.length;a++){
  const field=attributes[a],data=field.array;
  const width=field.itemSize,origin=width*from,target=width*to;
  for(let n=0;n<width;n++){
   const v=data[origin+n];
   data[origin+n]=data[target+n];
   data[target+n]=v;
  }
 }
}

// The ceiling slab is permanent. A sightline from the street to anything
// beneath it must pass through one of its four real stair wells. Project the
// eight corners to the slab without constructing a frustum per group.
export function throughWell(box:Volume,eye:Orbit,pad=1.38){
 if(eye.y<=.62||box.high>=-.5)return true;
 const h=eye.y+.32;
 const near=h/(eye.y-box.low),far=h/(eye.y-box.high);
 const west=eye.x+(box.west-eye.x)*(box.west<eye.x?far:near);
 const east=eye.x+(box.east-eye.x)*(box.east>eye.x?far:near);
 const north=eye.z+(box.north-eye.z)*(box.north<eye.z?far:near);
 const south=eye.z+(box.south-eye.z)*(box.south>eye.z?far:near);
 if(north> -85+pad||south< -91-pad)return false;
 for(const [a,,b] of portals)if(west<=b+pad&&east>=a-pad)return true;
 return false;
}

// Use metre-scale hysteresis in both directions. An orbit past the edge of a
// shop should not cause an entire row of bricks to blink on its boundary.
function inView(lot:Lot,eye:Orbit,look:Orbit,cone:number,scale:number){
 const dx=lot.x-eye.x,dz=lot.z-eye.z,dy=lot.y-eye.y;
 const diameter=lot.radius+(lot.active?3:0);
 const max=lot.reach*(lot.reach>=far?1:scale)+diameter;
 const d2=dx*dx+dy*dy+dz*dz;
 if(d2>max*max)return false;
 if(lot.bounds&&!throughWell(lot.bounds,eye,lot.active?2.12:1.482))return false;
 // Keep short throw shadows, shop window reflections and surroundings when turning.
 if(d2<(diameter+39)**2)return true;
 const projection=look.x*dx+look.y*dy+look.z*dz;
 return projection+diameter+(lot.active?7:0)>=cone*Math.sqrt(d2);
}

export function sightLines(compact:boolean){
 const cells=new Map<string,Lot>();
 const batches=new Map<InstancedMesh,Batch>();
 const lastEye=new Vector3(Infinity,0,0),lastLook=new Vector3(),forward=new Vector3();
 const touched=new Set<Batch>();
 const mobile=compact?.832:1;
 let previousAspect=0,previousAngle=0;
 function add(slot:Slot,p:Part,physical:boolean){
  const mesh=slot.batch;
  let zone=batches.get(mesh);
  if(!zone){
   const attrs=[mesh.instanceMatrix,mesh.instanceColor!];
   for(const field of Object.values(mesh.geometry.attributes)){
    if('isInstancedBufferAttribute' in field)attrs.push(field as InstancedBufferAttribute);
   }
   zone={mesh,index:[],attributes:attrs};
   batches.set(mesh,zone);
  }
  zone.index.push(slot);
  const reach=range(p,physical);
  if(!reach)return;
  const x=Math.floor(p.x/tile),z=Math.floor(p.z/tile),y=Math.floor(p.y/tile);
  const sub=p.y<-.5&&belowCity(p.x,p.z);
  const key=x+'/'+z+'/'+y+'/'+reach+(sub?'t':'');
  let lot=cells.get(key);
  if(!lot){
   lot={x:(x+.5)*tile,y:(y+.5)*tile,z:(z+.5)*tile,reach,radius:0,active:true,slots:[]};
   cells.set(key,lot);
  }
  if(sub){
   const b=lot.bounds??={west:Infinity,east:-Infinity,low:Infinity,high:-Infinity,north:Infinity,south:-Infinity};
   const e=mesh.instanceMatrix.array,first=slot.i*16;
   for(let k=0;k<3;k++){
    const extent=.501*(Math.abs(e[first+k])+Math.abs(e[first+k+4])+Math.abs(e[first+k+8]));
    const middle=e[first+12+k];
    if(k===0){b.west=Math.min(b.west,middle-extent);b.east=Math.max(b.east,middle+extent)}
    if(k===1){b.low=Math.min(b.low,middle-extent);b.high=Math.max(b.high,middle+extent)}
    if(k===2){b.north=Math.min(b.north,middle-extent);b.south=Math.max(b.south,middle+extent)}
   }
  }
  lot.radius=Math.max(lot.radius,Math.hypot(p.x-lot.x,p.y-lot.y,p.z-lot.z)+.51*Math.hypot(p.w,p.h,p.d));
  lot.slots.push(slot);
 }
 function prepare(camera:PerspectiveCamera){
  const eye=camera.position;
  camera.getWorldDirection(forward);
  if(lastEye.distanceToSquared(eye)<(belowCity(eye.x,eye.z)&&eye.y<5?.0144:.68)&&forward.dot(lastLook)>.9961&&camera.aspect===previousAspect&&camera.fov===previousAngle)return;
  lastEye.copy(eye);
  lastLook.copy(forward);
  previousAspect=camera.aspect;previousAngle=camera.fov;
  const diagonal=Math.atan(Math.tan(Math.PI*camera.fov/360)*Math.sqrt(1+camera.aspect**2)/camera.zoom);
  const cone=Math.cos(diagonal+.287);
  for(const lot of cells.values()){
   const next=inView(lot,eye,forward,cone,mobile);
   if(lot.active===next)continue;
   lot.active=next;
   for(const slot of lot.slots){
    const zone=batches.get(slot.batch)!;
    swap(zone,slot,next);
    touched.add(zone);
   }
  }
  for(const zone of touched){
   zone.mesh.visible=zone.mesh.count>0;
   for(const attribute of zone.attributes){
    attribute.clearUpdateRanges();
    if(zone.mesh.count)attribute.addUpdateRange(0,zone.mesh.count*attribute.itemSize);
    attribute.needsUpdate=true;
   }
  }
  touched.clear();
 }
 return {add,prepare};
}