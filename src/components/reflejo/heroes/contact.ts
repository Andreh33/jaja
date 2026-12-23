import {Vector3} from 'three';
import type {paseantes} from '../paseantes';

type Walkers=Pick<ReturnType<typeof paseantes>,'trace'|'impact'>;
type Sweep=(from:Vector3,dir:Vector3,length:number,speed:number,pad:number)=>boolean;

export function projectileContact(walkers:Walkers,peer:Sweep){
 const point=new Vector3();
 return function hitPeople(from:Vector3,dir:Vector3,length:number,speed:number,pad:number,npcOnly=false){
   if(length<=0||speed<4)return false;
   const walker=walkers.trace(from,dir,length,pad);
   if(!npcOnly&&peer(from,dir,Math.min(length,walker),speed,pad))return true;
   if(!Number.isFinite(walker))return false;
   point.copy(from).addScaledVector(dir,Math.min(length,walker+pad*.65));
   return walkers.impact(point,pad+.32,Math.min(1.18,speed/20),dir)>0;
 };
}
