import type {Target} from './force-impact';
import type {VehiclePose} from '../network/types';

export function rivalAt(car:VehiclePose,traffic:Iterable<Target>){
 let rival:Target|undefined, radius=18;
 for(const npc of traffic){
  if(npc.bus||Math.abs(npc.y-car.y)>1.65||Math.cos(car.yaw-npc.yaw)<.58)continue;
  const dx=npc.x-car.x,dz=npc.z-car.z;
  const across=Math.abs(dx*Math.cos(car.yaw)-dz*Math.sin(car.yaw));
  const ahead=dx*Math.sin(car.yaw)+dz*Math.cos(car.yaw);
  const gap=Math.hypot(dx,dz);
  if(gap<radius&&across<6.2&&ahead>=-5.7){radius=gap;rival=npc}
 }
 return rival;
}

// Blink twice, then restore the headlights even when the player gets out.
export function highBeams(){
 let source:VehiclePose|undefined,initial=0,elapsed=0;
 function clear(){
  if(source)source.lights=(source.lights&~1)|initial;
  source=undefined;
 }
 function start(car:VehiclePose){
  clear();source=car;initial=car.lights&1;elapsed=0;
  car.lights^=1;
 }
 function tick(dt:number,car?:VehiclePose){
  if(!source)return;
  elapsed+=dt;
  if(source!==car||elapsed>=.54){clear();return}
  const lit=elapsed<.16||elapsed>=.31;
  car.lights=(car.lights&~1)|(lit?initial^1:initial);
 }
 return {start,tick,clear};
}
