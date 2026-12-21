import {Matrix4,Quaternion,Vector3} from 'three';
import {clamp,type Ground,type Piece} from '../ground';
import {recipes} from '../figures/fracture';
const {min,max,sqrt,hypot}=Math;
const tilt=new Quaternion(),rotation=new Quaternion(),scale=new Vector3(),center=new Vector3();
const gravity=9.81;
export type Descent={
 start:number;drop:number;direction:Vector3;axis:Vector3;lean:number;energy:number;ground:number;span:number;
};
export function descent(piece:Piece,ground:Ground,point:Vector3,time:number,bias?:{x:number;z:number}):Descent{
 const {box,part}=piece;
 box.getCenter(center);
 const {x,z}=center;
 const dx=bias?.x??point.x-x,dz=bias?.z??point.z-z;
 const length=hypot(dx,dz);
 const direction=new Vector3(dx,0,dz).normalize();
 // Positive rotation takes world up towards the missing support.
 const axis=length>.001?new Vector3(direction.z,0,-direction.x):new Vector3(1,0,0);
 const base=ground.footHeight(x,z,box.min.y-.37);
 const h=max(.04,box.max.y-box.min.y);
 const width=box.max.x-box.min.x,depth=box.max.z-box.min.z;
 const span=max(.12,width*Math.abs(direction.x)+depth*Math.abs(direction.z));
 const drop=max(.04,box.min.y-base);
 const lean=length<.001?0:min(bias?.76:.47,Math.atan2(drop*.77,span*.5+h*.12));
 const mass=part.w*part.h*part.d*recipes[part.surface].mass;
 const energy=clamp(sqrt(mass*max(.35,drop))*.37,.12,2.4);
 const delay=min(.56,box.distanceToPoint(point)*.019+max(0,box.min.y-point.y)*.026);
 return {start:time+delay,drop,direction,axis,lean,energy,ground:base,span};
}
export function descend(piece:Piece,fall:Descent,time:number,out:Matrix4,contact:Vector3){
 const t=max(0,time-fall.start);
 const h=min(fall.drop,.5*gravity*t*t);
 const tiltAngle=fall.lean*h/fall.drop;
 const lowerEdge=fall.span*.5*Math.sin(tiltAngle);
 const landed=h+lowerEdge>=fall.drop;
 piece.matrix.decompose(center,rotation,scale);
 center.y-=min(h,fall.drop-lowerEdge);
 center.addScaledVector(fall.direction,.18*h);
 rotation.premultiply(tilt.setFromAxisAngle(fall.axis,tiltAngle));
 out.compose(center,rotation,scale);
 contact.copy(center).addScaledVector(fall.direction,min(fall.span*.37,2.6));
 contact.y=fall.ground+.036;
 return landed;
}
