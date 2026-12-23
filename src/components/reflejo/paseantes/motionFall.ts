import {Quaternion,Vector3} from 'three';
import {bodyAt,type Ground} from '../ground';
import type {Person} from './rig';
import {Particles} from './motionPhysics';
import type {WallHit} from './crossings';
import type {CrowdContact} from './chain';
import {Pose,ease,lengths} from './motionPose';

const right=new Vector3(),up=new Vector3(),facing=new Vector3(),goal=new Vector3(),pole=new Vector3();
const axis=new Vector3(),to=new Vector3(),twist=new Quaternion();
const palm=-.103;
const tail=new Vector3(0,-.035,-.143);
const hand=new Vector3(0,palm,0);
const {abs,sin,cos,min,max,hypot}=Math;

// Project the contact edge against the true local up vector. A shoe
// resting on its side needs a different offset than one planted flat.
function clearance(q:Quaternion,shoe:boolean){
 const {x,y,z,w}=q;
 const a=2*(x*y+z*w),b=1-2*(x*x+z*z),c=2*(y*z-x*w);
 return shoe?.051*abs(a)+max(.085*b,-.036*b)+max(.192*c,-.075*c):
  .036*abs(a)+max(.169*b,-.018*b)+.026*abs(c);
}
function clearJoint(pose:Pose,index:number,level:number){
 const p=pose.point[index],base=pose.point[index-1];
 if(p.y>=level)return;
 const length=lengths[index]*pose.scale;
 goal.subVectors(p,base);
 goal.y=0;
 if(goal.lengthSq()<1e-8)goal.set(1,0,0);
 const rise=min(length,level-base.y);
 goal.setLength(Math.sqrt(max(0,length**2-rise**2))).add(base);
 goal.y=level;
 pose.aim(index-1,goal);
}
function transition(pose:Pose,a:Pose,b:Pose,t:number,floor:number){
 pose.blend(a,b,t);
 // When the heels swing from supine to kneeling the shortest angular
 // path can pass below the pavement. Flex each knee at the contact.
 for(let start=3;start<=12;start+=3){
  clearJoint(pose,start+1,floor+.073*pose.scale);
  pose.attach(start+2);
  clearJoint(pose,start+2,floor+clearance(pose.rotation[start+2],start>=9)*pose.scale);
 }
}

function follow(pose:Pose,index:number,offset:Vector3,end:Vector3,angle:number){
 const base=pose.rotation[index-1],q=pose.rotation[index];
 axis.copy(offset).normalize().applyQuaternion(base);
 to.subVectors(end,pose.point[index]);
 if(to.lengthSq()<.0001){q.copy(base);return}
 twist.setFromUnitVectors(axis,to.normalize()).multiply(base);
 q.copy(base).rotateTowards(twist,angle);
}

// Distances in the solver may have small residuals at simultaneous contacts.
// Map the particle frame back to a rigid skeleton before rendering it.
function articulate(pose:Pose,p:Vector3[],scale:number){
 pose.scale=scale;
 pose.point[0].copy(p[0]);
 right.subVectors(p[12],p[9]);up.subVectors(p[1],p[0]);
 pose.axes(0,right,up);
 pose.attach(1);
 right.subVectors(p[6],p[3]);up.subVectors(p[17],p[1]);
 pose.axes(1,right,up);
 pose.attach(2);
 up.subVectors(p[2],p[17]);
 pose.axes(2,right,up);
 pose.rotation[2].slerp(pose.rotation[1],.316);
 for(let i=0;i<2;i++){
  const leg=9+i*3,arm=3+i*3;
  pose.attach(leg);pose.aim(leg,p[leg+1]);pose.aim(leg+1,p[leg+2]);
  follow(pose,leg+2,tail,p[15+i],.87);
  pose.attach(arm);pose.aim(arm,p[arm+1]);pose.aim(arm+1,p[arm+2]);
  follow(pose,arm+2,hand,p[18+i],1.091);
 }
}

// A support hand, the opposite planted foot, then extension through the hips.
// Positions are authored in the local heading at the fall's actual endpoint.
function brace(pose:Pose,person:Person,x:number,y:number,z:number,progress:number){
 const {yaw,scale}=person;
 const a=sin(yaw),b=cos(yaw),side=person.id%2===0?1:-1;
 const push=ease((progress-.354)/.327);
 const high=ease((progress-.423)/.258);
 pose.scale=scale;
 pose.point[0].set(x+b*side*.043*scale*(1-push),y+(.331+.408*push)*scale,z-a*side*.043*scale*(1-push));
 pose.absolute(0,-.439+.357*push,yaw,.081*side*(1-push));
 pose.attach(1);pose.absolute(1,-1.099+.676*push,yaw+side*.117*(1-push),.063*side*(1-push));
 pose.attach(2);pose.absolute(2,-.609+.633*push,yaw,0);
 for(let i=0;i<2;i++){
  const s=i*2-1;
  const arm=3+i*3,leg=9+i*3;
  const back=s===side;
  const lateral=s*(.157-.049*push);
  const reach=back?-.029-.102*push:.276-.147*push;
  goal.set(x+(b*lateral-a*reach)*scale,y+(.085+(back?.079:0)*(1-push))*scale,z-(a*lateral+b*reach)*scale);
  pole.set(-a+.217*b*s,0,-b-.217*a*s);
  pose.reach(leg,goal,pole);
  pose.absolute(leg+2,back?-.419*(1-push):0,yaw-s*.14,0);
  const away=s*(.318-.083*high);
  const ahead=.428-.232*high;
  const lift=back?.116+.47*high:.258+.286*high;
  goal.set(x+(b*away-a*ahead)*scale,y+lift*scale,z-(a*away+b*ahead)*scale);
  pole.set(a+.528*b*s,-.524,b-.528*a*s);
  pose.reach(arm,goal,pole);
  pose.absolute(arm+2,back?1.32*(1-high):.51*(1-high),yaw-s*.286,0);
 }
}

export function falling(ground:Ground,person:Person){
 const particles=new Particles(ground);
 const fallen=new Pose(),braced=new Pose(),standing=new Pose();
 const destination=bodyAt(),launchPoint=bodyAt();
 let recovering=false,stood=false,elapsed=0,lastImpact=-1,from=0;
 function launch(pose:Pose,velocity:Vector3,point:Vector3,wall?:WallHit,contact?:CrowdContact){
  const again=person.stunned&&!recovering;
  if(!person.stunned)Object.assign(launchPoint,person.body);
  recovering=false;elapsed=0;lastImpact=-1;
  particles.throw(pose,velocity,point,person.id,again,wall,contact);
  person.stunned=true;
  person.speed=person.talk=person.look=0;
  person.body.grounded=false;
  person.body.vx=particles.speed.x;person.body.vy=particles.speed.y;person.body.vz=particles.speed.z;
 }
 function repel(dx:number,dz:number){
  if(recovering)return;
  particles.repel(dx,dz);
  person.body.vx=particles.speed.x;person.body.vz=particles.speed.z;
 }
 function settle(pose:Pose){
  const {body}=person;
  // A body may have landed on the edge of a vehicle or in the harbour.
  // Search for a nearby full standing volume before raising the head.
  ground.recover(destination,{x:body.x,y:body.swimming?0:body.y+.09,z:body.z});
  if(hypot(destination.x-body.x,destination.z-body.z)>7.64)ground.recover(destination,launchPoint);
  destination.y=ground.footHeight(destination.x,destination.z,destination.y);
  facing.set(0,0,-1).applyQuaternion(pose.rotation[1]);
  up.set(0,1,0).applyQuaternion(pose.rotation[1]);
  if(abs(up.y)<.886){
   const sign=facing.y>0?1:-1;
   person.yaw=Math.atan2(sign*up.x,sign*up.z);
  }
  fallen.blend(pose,pose,0);
  recovering=true;stood=false;from=body.y;
  elapsed=0;
 }
 function tick(pose:Pose,dt:number,stand:(standing:Pose)=>void){
  const {body}=person;
  if(dt<=0)return 0;
  if(!recovering){
   const rest=particles.tick(dt);
   const p=particles.point[0];
   articulate(pose,particles.point,person.scale);
   body.x=p.x;body.z=p.z;body.y=particles.low;
   // A resting skull and the hip are wider than the joint pivots.
   const scale=pose.scale;
   const skull=up.set(0,.122,0).multiplyScalar(scale).applyQuaternion(pose.rotation[2]).add(pose.point[2]);
   const support=min(skull.y-.118*scale,pose.point[0].y-.142*scale,
    pose.point[3].y-.075*scale,pose.point[6].y-.075*scale);
   const shift=min(.066*scale,body.y-support);
   if(shift>0)for(const pivot of pose.point)pivot.y+=shift;
   for(let start=3;start<=12;start+=3){
    const tip=pose.point[start+2];
    if(tip.y>body.y+.28)continue;
    const floor=ground.footHeight(tip.x,tip.z,tip.y-.13);
    if(floor<=tip.y+.036)clearJoint(pose,start+2,floor+clearance(pose.rotation[start+2],start>=9)*scale);
   }
   body.vx=particles.speed.x;body.vy=particles.speed.y;body.vz=particles.speed.z;
   body.grounded=particles.grounded;body.swimming=particles.swimming;
   if(rest)settle(pose);
   if(particles.impact>0&&particles.age-lastImpact>.151){
    lastImpact=particles.age;
    return particles.impact;
   }
   return 0;
  }
  elapsed+=dt;
  const progress=elapsed/(1.274+.054*(person.id%4));
  const lead=ease(progress/.354);
  const rise=ease((progress-.681)/.319);
  brace(braced,person,destination.x,destination.y,destination.z,progress);
  if(rise>0){
   if(!stood){
    stood=true;
    Object.assign(body,destination);
    stand(standing);
   }
   transition(pose,braced,standing,rise,destination.y);
  }else{
   body.y=from+(destination.y-from)*lead;
   transition(pose,fallen,braced,lead,body.y);
   body.x=pose.point[0].x;body.z=pose.point[0].z;
   body.grounded=true;body.vx=body.vy=body.vz=0;
  }
  if(progress>=1){
   Object.assign(body,destination);
   if(!ground.safe(body,true))ground.reconcile(body);
   person.stunned=false;
   recovering=false;
  }
  return 0;
 }
 return {launch,repel,tick};
}
