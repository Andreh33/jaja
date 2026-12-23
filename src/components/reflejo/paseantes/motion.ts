import {Matrix4,type Vector3} from 'three';
import type {Ground} from '../ground';
import {rest,type Detail,type Person,type Rig} from './rig';
import {Pose} from './motionPose';
import {falling} from './motionFall';
import {gait} from './motionGait';
import type {WallHit} from './crossings';
import type {CrowdContact} from './chain';

export function motion(ground:Ground,person:Person){
 const rig:Rig=rest.map(()=>new Matrix4());
 const pose=new Pose();
 const walk=gait(ground,person);
 let fall:ReturnType<typeof falling>|undefined;
 let clock=0;
 function stand(target:Pose){
  walk.reset();
  walk.advance(target,0,clock,0);
 }
 const result={
  rig,step:0,thump:0,
  update(dt:number,time:number,detail:Detail){
   clock=time;
   result.step=result.thump=0;
   if(person.stunned&&fall)result.thump=fall.tick(pose,dt,stand);
   else result.step=walk.advance(pose,dt,time,detail);
   pose.write(rig);
  },
  launch(velocity:Vector3,point:Vector3,wall?:WallHit,contact?:CrowdContact){
   fall??=falling(ground,person);
   result.step=result.thump=0;
   fall.launch(pose,velocity,point,wall,contact);
  },
  repel(dx:number,dz:number){
   if(person.stunned)fall?.repel(dx,dz);
  },
  reset(){person.stunned=false;walk.reset();result.update(0,0,2)}
 };
 result.reset();
 return result;
}
