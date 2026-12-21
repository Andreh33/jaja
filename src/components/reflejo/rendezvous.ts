import {Vector3} from 'three';
import {bodyAt,dist,type Ground} from './ground';
import type {Player,Pose} from './network/types';

// Look for a free position inside the host's field of view. A narrow
// pavement, a stairwell or a broken floor can make the first spot unsafe.
export function rendezvous(ground:Ground,friend:Pose,seat:number,others:Player[]){
 const trial=bodyAt();
 const eye=new Vector3(friend.x,friend.y+1.48,friend.z),aim=new Vector3();
 const side=seat%2?1:-1;
 const first=side*(seat<=2?.31:.63);
 for(const d of [3.65,4.9,2.42,1.52,6.7]){
  for(const a of [first,-first,0,side*.88,-side*.88,side*1.6,-side*1.6,Math.PI]){
   const x=friend.x-Math.sin(friend.yaw+a)*d,z=friend.z-Math.cos(friend.yaw+a)*d;
   ground.recover(trial,{x,y:friend.y,z});
   if(Math.hypot(trial.x-x,trial.z-z)>1.05||trial.swimming||Math.abs(trial.y-friend.y)>1.31)continue;
   if(others.some(other=>other.online&&dist(other.pose,trial)<1.02))continue;
   aim.set(trial.x,trial.y+1.35,trial.z).sub(eye);
   const length=aim.length();
   if(length<1.12||ground.ray(eye,aim.normalize(),length-.24,'camera').length<length-.241)continue;
   return {x:trial.x,y:trial.y,z:trial.z,yaw:Math.atan2(trial.x-friend.x,trial.z-friend.z)};
  }
 }
}
export type Signal={id:string;seat:number;x:number;y:number;side:number;distance:number;colour:number};
const marker=new Vector3();
export function markers(players:Player[],camera:import('three').PerspectiveCamera){
 const signs:Signal[]=[];
 for(const p of players){
  if(!p.online)continue;
  const {x,y,z}=p.pose;
  marker.set(x,y+2.06,z).applyMatrix4(camera.matrixWorldInverse);
  const ahead=marker.z<-.16;
  const right=marker.x>=0?1:-1;
  marker.applyMatrix4(camera.projectionMatrix);
  const side=!ahead||Math.abs(marker.x)>.905?right:0;
  signs.push({id:p.id,seat:p.seat,x:side?50+side*45.4:50+marker.x*50,
   y:side?45:Math.min(73,Math.max(19,50-marker.y*50)),side,colour:p.avatar.color,
   distance:Math.round(Math.hypot(x-camera.position.x,y+1.58-camera.position.y,z-camera.position.z))});
 }
 return signs;
}