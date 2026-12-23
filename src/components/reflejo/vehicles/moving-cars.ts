import {Vector3} from 'three';
import {pieceAt,type Piece} from '../ground';
import type {VehiclePose} from '../network/types';
import {dimensions} from './custom/catalog';
import type {Target} from './force-impact';
import {isPatrol} from './pursuit';

// Ambient cars are draw instances, not static Ground pieces. Reuse an
// oriented collision proxy per nearby slot for all the solver substeps.
type Proxy=Piece&{vx:number;vz:number;onImpact?:Target['onImpact']};
export function movingCars(){
 const pool:Proxy[]=[],active:Proxy[]=[],size=new Vector3();
 const launching=new Set<number>();
 function add(p:VehiclePose|Target,id:number,w:number,h:number,d:number){
  const index=active.length;
  const item=pool[index]??=Object.assign(pieceAt({
   x:0,y:0,z:0,w,h,d,fixed:true,automobile:'occasion',color:'#777777',surface:'steel'
  },id),{vx:0,vz:0});
  item.id=id;
  item.onImpact='onImpact' in p?p.onImpact:undefined;
  item.matrix.makeRotationY(p.yaw).scale(size.set(w,h,d)).setPosition(p.x,p.y+h*.5,p.z);
  item.inverse.copy(item.matrix).invert();
  item.vx=Math.sin(p.yaw)*(p.speed??0);
  item.vz=Math.cos(p.yaw)*(p.speed??0);
  active.push(item);
 }
 function update(car:VehiclePose,ambient:Iterable<Target>|undefined,rivals:readonly VehiclePose[]){
  active.length=0;
  if(ambient)for(const p of ambient){
   if(Math.abs(car.x-p.x)>15||Math.abs(car.z-p.z)>15||Math.abs(car.y-p.y)>1.4)continue;
   add(p,-100-p.id,p.w,p.h,p.d);
  }
  if(!rivals.length)launching.clear();
  for(const p of rivals){
   const dist=(car.x-p.x)**2+(car.z-p.z)**2;
   if(dist<.0001)launching.add(p.id);
   if(dist>36)launching.delete(p.id);
   if(launching.has(p.id)||dist>225||Math.abs(car.y-p.y)>1.4)continue;
   const [length,width,height]=dimensions[isPatrol(p.id)?3:p.id===-2||p.id===-90?1:0];
   add(p,p.id,width,height,length);
  }
 }
 return {update,active};
}
