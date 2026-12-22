import * as T from 'three';
import type {Ground} from '../ground';
import {Pose,ease,turn} from '../paseantes/motionPose';
import {motorist} from '../vehicles/motorist';
import {trafficSeat} from '../vehicles/traffic-physics';

const {PI,abs,sin,cos,min}=Math;
const phase=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const duration=5.3;
type Position={x:number;y:number;z:number};
const commuterSeat={x:.4,y:1.222,z:-.12};

// One reversible step out of the seat, a pair of open-handed gestures towards
// the player, then the same feet and hands follow their way back into the car.
function driver(scene:T.Scene,car:T.Group,seat:Position,variant:number,side:number,y:number){
 const actor=motorist(scene,{id:variant,x:0,y:0,z:0,yaw:0,speed:0,steer:0,lights:0},variant);
 actor.mesh.name='Conductor · Reclamación';
 car.add(actor.mesh);
 const pose=new Pose(),goal=new T.Vector3(),pole=new T.Vector3(),up=new T.Vector3(0,1,0);
 const hip=pose.point[0];
 function update(time:number,player:Position){
  const t=min(time,duration-time);
  const out=phase(t,.26,.88),stand=phase(t,.61,1.05),talk=phase(t,1.06,1.42);
  const z=seat.z-.16;
  const dx=player.x-car.position.x,dz=player.z-car.position.z;
  const s=sin(car.rotation.y),c=cos(car.rotation.y);
  const face=Math.atan2(side-dx*c+dz*s,z-dx*s-dz*c);
  const sideways=PI*1.5;
  const yaw=PI+.5*PI*phase(t,.14,.67)+turn(face-sideways)*phase(t,.73,1.12);
  const sway=talk*sin(time*6.4);
  hip.set(T.MathUtils.lerp(seat.x,side,out),T.MathUtils.lerp(seat.y-.687,.893+y,stand),seat.z-.16*out);
  pose.absolute(0,0,yaw,0);
  pose.local(1,-.38*phase(t,.14,.41)*(1-stand)-.1*talk,.082*sway,0);
  pose.local(2,.24*out*(1-stand)+.085*sway,-.19*talk*sin(time*9.5),0);
  for(const sign of [-1,1]){
   const leg=sign<0?9:12,arm=sign<0?3:6;
   const step=sign<0?phase(t,.18,.72):phase(t,.38,.96);
   goal.set(sign*.138,0,sign*.057).applyAxisAngle(up,yaw);
   goal.set(T.MathUtils.lerp(seat.x-sign*.12,side+goal.x,step),
    .085+step*y+.162*(1-step)+.18*sin(PI*step),
    T.MathUtils.lerp(seat.z+.38,z+goal.z,step));
   pole.set(sign*.12,.16,-1).applyAxisAngle(up,yaw);
   pose.reach(leg,goal,pole);pose.absolute(leg+2,-.25*(1-step),yaw,0);
   const wave=sin(time*6.4+sign*1.17);
   goal.set(sign*(.25+talk*(.17+.11*wave)),.32*(1-out)+talk*(.51+.13*wave),
    -.35+.24*out-talk*(.23-.08*wave)).applyAxisAngle(up,yaw).add(hip);
   pole.set(sign*.57,-1,.19).applyAxisAngle(up,yaw);
   pose.reach(arm,goal,pole);
   pose.local(arm+2,.28*talk,sign*1.16*talk,0);
  }
  actor.pose(pose);
  return phase(t,.035,.41)*(1-phase(t,.91,1.28));
 }
 return {update,side,z:seat.z-.16,dispose:()=>actor.dispose()};
}

export function complaints(scene:T.Scene,ground:Ground,mobile:boolean){
 const active=new Map<T.Group,ReturnType<typeof driver>>();
 const landing=new T.Vector3();
 function remove(car:T.Group){
  active.get(car)?.dispose();
  active.delete(car);
 }
 function update(car:T.Group,left:number,width:number,variant:number,player:Position,slot?:number){
  let actor=active.get(car);
  const p=car.position,distance=p.distanceTo(player);
  if(left<=0||left>duration||distance>32){
   if(actor)remove(car);
   return;
  }
  const time=duration-left;
  const x=actor?.side??width*.5+.7;
  const seat=slot===undefined||actor?commuterSeat:trafficSeat(slot);
  const z=actor?.z??seat.z-.16;
  landing.set(x,0,z).applyQuaternion(car.quaternion).add(p);
  if(!actor){
   if(active.size>=(mobile?1:2)||time>.69||distance>24)return;
   landing.y=ground.footHeight(landing.x,landing.z,p.y);
   if(abs(landing.y-p.y)>.47||!ground.safe(landing,true))return;
   actor=driver(scene,car,seat,variant,x,landing.y-p.y);
   active.set(car,actor);
  }
  return actor.update(time,player);
 }
 function clear(){for(const car of active.keys())remove(car)}
 return {update,remove,clear,out:(car:T.Group)=>active.has(car),dispose:clear};
}
