import {subwayCar} from './metro-tags';
import {mobileDetail,selectDetail,type Detail} from './mobile-detail';
import type {Camera,InstancedBufferAttribute, InstancedMesh, PerspectiveCamera} from 'three';
import { Frustum,Matrix4,Vector3 } from 'three';
import {belowCity,portals} from './geography';
import type {Part} from './city';

// A physical ID is stable across every camera, quality level and room.
// Only the GPU slot can change, including the slots of its decorative parts.
export type Slot={batch:InstancedMesh;i:number};
type Batch={
 mesh:InstancedMesh;
 index:Slot[];
 casters:number;
 split:boolean;
 attributes:InstancedBufferAttribute[];
 dirty:Uint8Array;
 matrixVersion:number;
};
type Lot={
 x:number;z:number;y:number;
 radius:number;reach:number;
 slots:Slot[];
 bounds?:Volume;
 active:boolean;
 shadow:boolean;
};
type Volume={west:number;east:number;low:number;high:number;north:number;south:number};
type Orbit={x:number;y:number;z:number};
// The cached shadow map can lag a moving eye by a few frames. Cull against
// its actual snapped light basis, independently for every scene camera.
type Footprint={anchor:Vector3;right:Vector3;up:Vector3;half:number;fine:boolean};
export const mobileSun=new WeakMap<Camera,Footprint>();
const tile=9.6;
const far=252;
// Mark a few adjacent instances together. A swap can affect a colour and a
// shadow slot at opposite ends of a batch of tens of thousands of pieces.
const pageShift=4,pageSize=1<<pageShift;
function range(part:Part,physical:boolean,compact:boolean){
 if(part.carrier!==undefined||part.motion||part.crane)return 0;
 const {w,h,d}=part,extent=Math.max(w,h,d);
 if(part.text||part.brand||part.showroom||part.screen||part.entrance)return far;
 // Long, narrow kerb courses have a continuous stone slab underneath.
 // Honour their authored near-detail budget before testing overall length.
 if(compact&&!physical&&part.detail==='near'&&w+h+d-extent<.59)return extent>.59?46:32;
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

function exchange(zone:Batch,slot:Slot,to:number){
 const {index,attributes}=zone;
 const from=slot.i;
 if(from===to)return;
 zone.dirty[from>>pageShift]=zone.dirty[to>>pageShift]=1;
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
function inView(lot:Lot,eye:Orbit,look:Orbit,cone:number,scale:number,clip?:Frustum,casts=false){
 const dx=lot.x-eye.x,dz=lot.z-eye.z,dy=lot.y-eye.y;
 const diameter=lot.radius+(lot.active?3:0);
 const max=lot.reach*(lot.reach>=far?1:scale)+diameter;
 const d2=dx*dx+dy*dy+dz*dz;
 if(d2>max*max)return false;
 if(lot.bounds&&!throughWell(lot.bounds,eye,lot.active?2.12:1.482))return false;
 // Keep short throw shadows, shop window reflections and surroundings when turning.
 if(clip){
  if(d2<(diameter+(casts?26:11))**2||casts&&lot.reach===far)return true;
  // Pad both sides of the actual phone viewport, including portrait mode.
  // Leave room for the 5 degree look threshold before the next test.
  const pad=lot.radius+(lot.active?2:1)+.127*Math.sqrt(d2);
  for(let i=0;i<4;i++){
   const plane=clip.planes[i],n=plane.normal;
   if(n.x*lot.x+n.y*lot.y+n.z*lot.z+plane.constant< -pad)return false;
  }
  return true;
 }
 if(d2<(diameter+39)**2)return true;
 const projection=look.x*dx+look.y*dy+look.z*dz;
 return projection+diameter+(lot.active?7:0)>=cone*Math.sqrt(d2);
}

// Conservative cylinder in the orthographic light basis. Include high
// rooflines on the sunny side of buildings, even outside the camera view.
function projects(lot:Lot,light:Footprint,eye:Orbit){
 const {anchor,right,up}=light;
 const x=lot.x-anchor.x,y=lot.y-anchor.y,z=lot.z-anchor.z;
 const border=light.half+lot.radius+(lot.shadow?3:1.35);
 if(Math.abs(x*right.x+z*right.z)>border||Math.abs(x*up.x+y*up.y+z*up.z)>border)return false;
 if(lot.reach>=95)return true;
 const reach=(lot.reach<48?15:27)+lot.radius+(lot.shadow?3:0);
 return (lot.x-eye.x)**2+(lot.y-eye.y)**2+(lot.z-eye.z)**2<=reach*reach;
}

export function sightLines(compact:boolean){
 const clip=compact?new Frustum():undefined;
 const view=new Matrix4();
 const cells=new Map<string,Lot>();
 const batches=new Map<InstancedMesh,Batch>();
 const details:Detail[]=[];
 const lastEye=new Vector3(Infinity,0,0),lastLook=new Vector3(),forward=new Vector3();
 const touched=new Set<Batch>();
 const pending:Batch[]=[];
 const spans:number[]=[];
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity,outside=false;
 function extend(lot:Lot){
  const radius=lot.radius+lot.reach+3;
  west=Math.min(west,lot.x-radius);east=Math.max(east,lot.x+radius);
  north=Math.min(north,lot.z-radius);south=Math.max(south,lot.z+radius);
 }
 function upload(zone:Batch){
  const {mesh,dirty,attributes}=zone;
  const count=mesh.count,pages=Math.ceil(count/pageSize);
  // Merge nearby runs to bound the number of WebGL commands as well as
  // the byte count. Both passes use the same physical instance layout.
  spans.length=0;
  const gap=Math.max(16,Math.ceil(pages/16));
  for(let i=0;i<pages;i++)if(dirty[i]){
   if(!spans.length||i-spans[spans.length-1]>gap)spans.push(i,i+1);
   else spans[spans.length-1]=i+1;
  }
  dirty.fill(0);
  if(!spans.length)return;
  for(const attr of attributes){
   const size=attr.itemSize;
   // A previous draw may have been culled. Also honour matrix writes from
   // destruction, repairs and animation made independently of the swaps.
   if(attr.updateRanges.length||attr===mesh.instanceMatrix&&attr.version!==zone.matrixVersion){
    attr.clearUpdateRanges();
    attr.addUpdateRange(0,count*size);
   }else for(let i=0;i<spans.length;i+=2){
    const start=spans[i]*pageSize;
    attr.addUpdateRange(start*size,(Math.min(count,spans[i+1]*pageSize)-start)*size);
   }
   attr.needsUpdate=true;
  }
  zone.matrixVersion=mesh.instanceMatrix.version;
  pending.push(zone);
 }
 const lastAnchor=new Vector3(Infinity,0,0);
 const lastUp=new Vector3(),up=new Vector3();
 let fine=true;
 let previousAspect=0,previousAngle=0,previousZoom=0,previousPixels=0;
 function add(slot:Slot,p:Part,physical:boolean){
  const mesh=slot.batch;
  let zone=batches.get(mesh);
  if(!zone){
   const attrs=[mesh.instanceMatrix];
   if(mesh.instanceColor)attrs.push(mesh.instanceColor);
   for(const field of Object.values(mesh.geometry.attributes)){
    if('isInstancedBufferAttribute' in field)attrs.push(field as InstancedBufferAttribute);
   }
   const split=compact&&mesh.castShadow;
   zone={mesh,index:[],attributes:attrs,casters:0,split,
    dirty:new Uint8Array(Math.ceil(mesh.instanceMatrix.count/pageSize)),matrixVersion:mesh.instanceMatrix.version};
   if(split){
    // Visible instances are packed as [casters, colour only, hidden].
    // Restrict only the depth draw. The same addresses serve both passes.
    touched.add(zone);
    const group=zone;
    let visible=0;
    mesh.onBeforeShadow=()=>{visible=mesh.count;mesh.count=group.casters};
    mesh.onAfterShadow=()=>{mesh.count=visible};
   }
   batches.set(mesh,zone);
   if(compact&&!subwayCar.has(p)){
    const level=mobileDetail(mesh,p);
    if(level)details.push(level);
   }
  }
  zone.index.push(slot);
  const reach=range(p,physical,compact);
  if(!reach){
   // A moving part may leave its original cell. Keep it permanently in
   // the inner prefix, before filling that prefix with nearby static lots.
   if(zone.split)exchange(zone,slot,zone.casters++);
   return;
  }
  // Both platforms stay underground. A train can cross the entire platform,
  // so its seats and windows must not be culled at their authored position.
  const rail=subwayCar.get(p);
  if(rail){
   const key='rail/'+rail.line;
   let lot=cells.get(key);
   if(!lot){
    lot={x:0,y:-9,z:p.z,radius:136,reach:far,slots:[],active:true,shadow:!compact,
     bounds:{west:-136,east:136,low:-11,high:-7,north:p.z-3,south:p.z+3}};
    cells.set(key,lot);
    extend(lot);
   }
   lot.slots.push(slot);
   return;
  }
  const x=Math.floor(p.x/tile),z=Math.floor(p.z/tile),y=Math.floor(p.y/tile);
  const sub=p.y<-.5&&belowCity(p.x,p.z);
  const key=x+'/'+z+'/'+y+'/'+reach+(sub?'t':'');
  let lot=cells.get(key);
  if(!lot){
   lot={x:(x+.5)*tile,y:(y+.5)*tile,z:(z+.5)*tile,reach,radius:0,active:true,shadow:!compact,slots:[]};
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
  const r=.51*Math.hypot(p.w,p.h,p.d);
  const x0=p.x-lot.x,y0=p.y-lot.y,z0=p.z-lot.z;
  const distance=Math.hypot(x0,y0,z0);
  if(!compact)lot.radius=Math.max(lot.radius,distance+r);
  else if(!lot.radius||r>=distance+lot.radius){
   lot.x=p.x;lot.y=p.y;lot.z=p.z;lot.radius=r;
  }else if(distance+r>lot.radius){
   // Grow a sphere about the actual cluster within the tile.
   // Isolated finials and lanterns no longer inherit a whole block radius.
   const radius=(distance+r+lot.radius)*.5;
   const shift=(radius-lot.radius)/distance;
   lot.x+=x0*shift;lot.y+=y0*shift;lot.z+=z0*shift;lot.radius=radius;
  }
  lot.slots.push(slot);
  extend(lot);
 }
 function prepare(camera:PerspectiveCamera,pixels=1080){
  // Three consumes ranges on upload. If the batch skipped its draw, an
  // independent matrix edit this frame must not inherit stale ranges.
  for(const zone of pending){
   const attr=zone.mesh.instanceMatrix;
   if(attr.updateRanges.length){
    attr.clearUpdateRanges();
    zone.matrixVersion=-1;
   }
  }
  pending.length=0;
  const eye=camera.position,light=compact?mobileSun.get(camera):undefined;
  // Once beyond the full reach of the quay, a drive through the valley
  // cannot reveal any of its static lots. Moving parts keep their slots.
  const distant=eye.x<west||eye.x>east||eye.z<north||eye.z>south;
  if(distant&&outside){
   if(details.length)selectDetail(details,camera,pixels);
   return;
  }
  const sunStable=!light||light.anchor.distanceToSquared(lastAnchor)<1&&fine===light.fine;
  camera.getWorldDirection(forward);
  if(compact)up.setFromMatrixColumn(camera.matrixWorld,1);
  const sameLens=camera.zoom===previousZoom&&camera.aspect===previousAspect&&camera.fov===previousAngle&&pixels===previousPixels;
  const sameAim=forward.dot(lastLook)>.9961&&(!compact||up.dot(lastUp)>.9961);
  const movement=belowCity(eye.x,eye.z)&&eye.y<5 ? .0144 : .68;
  if(distant===outside&&sunStable&&sameLens&&sameAim&&lastEye.distanceToSquared(eye)<movement)return;
  outside=distant;
  if(compact)lastUp.copy(up);
  if(light)lastAnchor.copy(light.anchor);
  fine=light?.fine??true;
  previousZoom=camera.zoom;
  previousPixels=pixels;
  lastEye.copy(eye);
  lastLook.copy(forward);
  previousAspect=camera.aspect;previousAngle=camera.fov;
  const diagonal=Math.atan(Math.tan(Math.PI*camera.fov/360)*Math.sqrt(1+camera.aspect**2)/camera.zoom);
  const cone=Math.cos(diagonal+.287);
  clip?.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const scale=compact?(fine ? .667 : .552):1;
  for(const lot of cells.values()){
   const casts=light?projects(lot,light,eye):true;
   const next=inView(lot,eye,forward,cone,scale,clip,casts&&!!light);
   const shadow=casts&&next;
   if(lot.active===next&&lot.shadow===shadow)continue;
   for(const slot of lot.slots){
    const zone=batches.get(slot.batch)!;
    const mesh=zone.mesh;
    if(!zone.split&&lot.active===next)continue;
    // Remove from the inner prefix first. On insertion the order reverses.
    if(zone.split&&lot.shadow&&!shadow){
     if(!next&&zone.casters===mesh.count)zone.casters--;
     else exchange(zone,slot,--zone.casters);
    }
    if(lot.active!==next){
     // Hidden suffixes need no upload until exposed. The old CPU slot
     // might already be in the right place, yet still be stale on GPU.
     if(next)zone.dirty[mesh.count>>pageShift]=1;
     exchange(zone,slot,next?mesh.count++:--mesh.count);
    }
    if(zone.split&&!lot.shadow&&shadow)exchange(zone,slot,zone.casters++);
    touched.add(zone);
   }
   lot.active=next;lot.shadow=shadow;
  }
  for(const zone of touched){
   zone.mesh.visible=zone.mesh.count>0;
   if(zone.split)zone.mesh.castShadow=zone.casters>0;
   upload(zone);
  }
  touched.clear();
  if(details.length)selectDetail(details,camera,pixels);
 }
 return {add,prepare};
}
