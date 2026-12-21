import {blastScale} from '../../force';
import * as T from 'three';
import {cloud} from './blastCloud';
import {fragments} from './blastFragments';
import {glints} from './blastGlints';

export function explosions(root:T.Group,mobile:boolean){
 const plumes=cloud(root,mobile);
 const sparks=glints(root,mobile);
 const chips=fragments(root,mobile);
 // A fixed light count avoids recompiling scene materials for each shot.
 // On touch devices the radiant core provides the flash on its own.
 const pulse=mobile?null:new T.PointLight('#ff9f4b',0,8,2);
 if(pulse){pulse.name='Guerra · Fulgor';root.add(pulse)}
 let serial=0,remaining=0,disposed=false;
 function blast(at:T.Vector3,power:number){
  if(disposed||!(power>0)||!Number.isFinite(at.x+at.y+at.z))return;
  const scale=Math.min(1.5,Math.max(.32,power))*blastScale;
  const yaw=(++serial*2.39996323)%6.28318531;
  plumes.emit(at,scale,yaw);
  sparks.emit(at,scale,yaw+.33);
  chips.emit(at,scale,yaw+.67);
  remaining=5.84;
  if(pulse){
   const flux=157*scale*scale;
   if(flux>=pulse.intensity){
    pulse.position.copy(at);pulse.position.y+=.63*scale;
    pulse.distance=9.6*scale;pulse.intensity=flux;
   }
  }
 }
 function update(dt:number,time:number,camera:T.PerspectiveCamera){
  if(disposed||remaining<=0)return;
  void time;
  const h=Math.max(0,dt);
  plumes.update(h,camera);
  sparks.update(h,camera);
  chips.update(h,camera);
  remaining-=h;
  if(pulse){
   pulse.intensity*=Math.exp(-h*12.39);
   if(pulse.intensity<.084)pulse.intensity=0;
  }
 }
 function dispose(){
  if(disposed)return;
  disposed=true;
  plumes.dispose();sparks.dispose();chips.dispose();
  if(pulse){root.remove(pulse);pulse.dispose()}
 }
 return {blast,update,dispose};
}
