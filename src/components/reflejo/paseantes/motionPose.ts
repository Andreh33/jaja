import {Euler,Matrix4,Quaternion,Vector3} from 'three';
import {rest,type Rig} from './rig';

// The actor model is authored around each proximal joint, not in skin space.
// Rotations here are absolute. Reconstructing child positions from them
// keeps sleeves, hems and shoes together during a blend out of a fall.
const parent=[-1,0,1,1,3,4,1,6,7,0,9,10,0,12,13];
const offset=rest.map(([x,y,z],i)=>{
 const from=rest[parent[i]]??rest[0];
 return new Vector3(x-from[0],y-from[1],z-from[2]);
});
const axis=new Vector3(),tip=new Vector3(),target=new Vector3(),bend=new Vector3();
const xAxis=new Vector3(),yAxis=new Vector3(),zAxis=new Vector3();
const frame=new Matrix4(),angles=new Euler(0,0,0,'YXZ');
const size=new Vector3();

export const lengths=offset.map(v=>v.length());
export const bound=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(x,hi));
export function ease(x:number){
 const t=bound(x,0,1);
 return t*t*(3-2*t);
}
export const turn=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));

export class Pose {
 readonly point=rest.map(()=>new Vector3());
 readonly rotation=rest.map(()=>new Quaternion());
 scale=1;

 // Place the next pivot using the actual parent orientation.
 attach(i:number){
  const k=parent[i];
  return this.point[i].copy(offset[i]).multiplyScalar(this.scale)
   .applyQuaternion(this.rotation[k]).add(this.point[k]);
 }
 absolute(i:number,pitch:number,yaw:number,roll:number){
  return this.rotation[i].setFromEuler(angles.set(pitch,yaw,roll));
 }
 local(i:number,pitch:number,yaw:number,roll:number){
  this.attach(i);
  return this.absolute(i,pitch,yaw,roll).premultiply(this.rotation[parent[i]]);
 }
 axes(i:number,right:Vector3,up:Vector3){
  yAxis.copy(up).normalize();
  zAxis.crossVectors(right,yAxis).normalize();
  if(zAxis.lengthSq()<.5||yAxis.lengthSq()<.5)return;
  xAxis.crossVectors(yAxis,zAxis);
  this.rotation[i].setFromRotationMatrix(frame.makeBasis(xAxis,yAxis,zAxis));
 }
 // Carry the parent's twist down the chain. For a flexing elbow this
 // avoids spinning the cuff when the forearm crosses horizontal.
 aim(i:number,end:Vector3){
  const q=this.rotation[parent[i]];
  axis.set(0,1,0).applyQuaternion(q);
  tip.subVectors(this.point[i],end);
  if(tip.lengthSq()<1e-10)return;
  this.rotation[i].setFromUnitVectors(axis,tip.normalize()).multiply(q);
  this.attach(i+1);
 }
 // Closed-form two-link IK with an explicit pole for the knee or elbow.
 reach(i:number,destination:Vector3,pole:Vector3){
  const base=this.attach(i);
  const a=lengths[i+1]*this.scale,b=lengths[i+2]*this.scale;
  target.subVectors(destination,base);
  const distance=target.length();
  if(distance<1e-7)target.set(0,-1,0);
  else target.multiplyScalar(1/distance);
  const d=bound(distance,Math.abs(a-b)+.0001,a+b-.00012);
  const along=(a*a+d*d-b*b)/(2*d);
  const height=Math.sqrt(Math.max(0,a*a-along*along));
  bend.copy(pole).addScaledVector(target,-pole.dot(target));
  if(bend.lengthSq()<1e-7){
   bend.set(1,0,0);
   if(Math.abs(target.x)>.8)bend.set(0,0,1);
   bend.addScaledVector(target,-bend.dot(target));
  }
  bend.normalize().multiplyScalar(height).addScaledVector(target,along).add(base);
  target.multiplyScalar(d).add(base);
  this.aim(i,bend);
  this.aim(i+1,target);
 }
 blend(a:Pose,b:Pose,t:number){
  this.scale=a.scale+(b.scale-a.scale)*t;
  this.point[0].lerpVectors(a.point[0],b.point[0],t);
  for(let i=0;i<rest.length;i++){
   this.rotation[i].slerpQuaternions(a.rotation[i],b.rotation[i],t);
   if(i)this.attach(i);
  }
 }
 write(rig:Rig){
  size.setScalar(this.scale);
  for(let i=0;i<rest.length;i++)rig[i].compose(this.point[i],this.rotation[i],size);
 }
}
