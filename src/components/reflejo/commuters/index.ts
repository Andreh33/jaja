import * as T from 'three';
import {bodyAt,type Ground} from '../ground';
import {motion} from '../paseantes/motion';
import {wardrobe} from '../paseantes/wardrobe';
import {contact} from '../paseantes/contact';
import type {Person} from '../paseantes/rig';
import {departure} from '../metro';
import {passenger,passengerCount} from './route';

export function commuters(scene:T.Scene,ground:Ground,mobile:boolean){
 const root=new T.Group();
 root.name='Metro · viajeros';root.visible=false;
 scene.add(root);
 const people:Person[]=Array.from({length:passengerCount},(_,id)=>({
  id,body:bodyAt(),scale:.926+(id*11%14)*.01,yaw:0,speed:0,distance:0,
  talk:0,look:0,stunned:false
 }));
 const wardrobeView=wardrobe(people,root,undefined,true);
 const shadows=contact(ground,root,people.length);
 const figures=people.map(o=>motion(ground,o));
 const stamp=new Float64Array(people.length).fill(-Infinity);
 const inside=new Uint8Array(people.length);
 const frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere();
 sphere.radius=1.38;
 const far=mobile?41:66;
 let disposed=false;
 function update(epochMs:number,camera:T.PerspectiveCamera){
  if(disposed||!Number.isFinite(epochMs))return;
  const eye=camera.position;
  root.visible=eye.y<-.42&&eye.z< -72&&eye.z> -184&&Math.abs(eye.x)<138;
  if(!root.visible)return;
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const seconds=epochMs*.001;
  shadows.begin(0,seconds);
  const away=[0,1].map(i=>departure(epochMs,i).stage===4);
  for(const person of people){
   const {id,body}=person;
   const at=passenger(id,epochMs);
   if(at.carrier&&away[at.line]){wardrobeView.show(id,-1);continue}
   sphere.center.set(at.x,at.y+.94,at.z);
   const range=sphere.center.distanceTo(eye);
   if(range>far||!frustum.intersectsSphere(sphere)){
    wardrobeView.show(id,-1);continue;
   }
   const level=range<(mobile?6.7:9.5)?0:range<(mobile?16:27)?1:2;
   const elapsed=(epochMs-stamp[id])*.001;
   const reset=elapsed<0||elapsed>.19||inside[id]!==Number(at.carrier);
   const dt=reset?0:elapsed;
   // Work in the carriage frame while riding. Planted feet must not be
   // dragged along the rails or run to keep up with the train's floor.
   const travelled=dt?Math.hypot(at.x-body.x,at.z-body.z):0;
   person.speed=at.carrier||!dt?0:Math.min(2.4,travelled/dt);
   if(!at.carrier)person.distance+=travelled;
   body.x=at.x-at.vehicleX;body.y=at.y;body.z=at.z;
   person.yaw=at.yaw;
   person.look=Math.sin(seconds*.79+id)*.31;
   person.talk=at.carrier?0:.15*Math.max(0,Math.sin(seconds*1.41+id));
   const actor=figures[id];
   if(reset)actor.reset();
   actor.update(dt,seconds,at.carrier?2:level);
   body.x=at.x;
   if(at.carrier)for(const m of actor.rig)m.elements[12]+=at.vehicleX;
   wardrobeView.show(id,level);
   wardrobeView.pose(person,actor.rig,seconds);
   shadows.draw(person,actor.rig,range);
   inside[id]=Number(at.carrier);stamp[id]=epochMs;
  }
  shadows.end();wardrobeView.update(0,0);
 }
 function dispose(){
  if(disposed)return;
  disposed=true;
  root.removeFromParent();wardrobeView.dispose();shadows.dispose();
 }
 return {update,dispose};
}
