import {MathUtils,Quaternion,Vector3,type Bone,type PerspectiveCamera,type Scene} from 'three';
import type {figure} from '../figures';
import type {Body,Ground} from '../ground';
import type {VehiclePose} from '../network/types';
import {Pose,ease,turn} from '../paseantes/motionPose';
import type {VehicleSpec} from './assembly';
import {layout} from './custom/layout';
import {rideHeight} from './custom/catalog';
import {motorist} from './motorist';
import {modelIndex,trafficSeat} from './traffic-physics';

const {abs,cos,sin,PI,min,max,ceil}=Math;
const {lerp}=MathUtils;
const up=new Vector3(0,1,0);
const phase=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const toWorld=(v:Vector3,p:VehiclePose)=>v.applyAxisAngle(up,p.yaw).add(p);
type Approach={points:Vector3[];distance:number;landing:Vector3;retreat:Vector3};

/** Search in chassis coordinates only when E is pressed. Approach from
 * either side, walking around the bumper instead of through the cabin. */
export function approach(ground:Ground,body:Body,p:VehiclePose,spec:VehicleSpec):Approach|undefined{
 const start=new Vector3(body.x-p.x,body.y-p.y,body.z-p.z).applyAxisAngle(up,-p.yaw);
 const side=spec.width*.5+.42,end=spec.length*.5+.43;
 const world=new Vector3();
 function free(v:Vector3){
  toWorld(world.copy(v),p);
  world.y=ground.footHeight(world.x,world.z,p.y);
  v.y=world.y-p.y;
  return abs(v.y)<.56&&ground.safe(world,true);
 }
 const landing=new Vector3(side+.24,0,-.17);
 const stage=new Vector3(side+.06,0,-.71);
 const retreat=new Vector3(side+1.12,0,-1.23);
 if(!free(stage)||!free(landing))return;
 if(!free(retreat)||!free(new Vector3().lerpVectors(landing,retreat,.5))){
  retreat.set(side+.54,0,-.39);
  if(!free(retreat))retreat.copy(landing);
 }
 const routes=[[stage]];
 for(const z of [-end,end]){
  const corner=new Vector3(side,0,z);
  routes.push([corner,stage],[new Vector3(-side,0,z),corner,stage]);
 }
 let best:Approach|undefined;
 route:for(const route of routes){
  const points=[start];
  let distance=0;
  for(const next of route){
   const base=points[points.length-1];
   const count=max(1,ceil(base.distanceTo(next)/.25));
   for(let i=1;i<=count;i++){
    const node=new Vector3().lerpVectors(base,next,i/count);
    if(abs(node.x)<side-.18&&abs(node.z)<end-.18||!free(node))continue route;
    distance+=node.distanceTo(points[points.length-1]);
    if(best&&distance>=best.distance)continue route;
    points.push(node);
   }
  }
  best={points,distance,landing,retreat};
  if(route.length===1)break;
 }
 return best;
}

// Both actors share a metric IK pose. The NPC consumes absolute joint
// transforms, while the player's articulated suit uses parent-local bones.
function actor(){
 const pose=new Pose();
 const goal=new Vector3(),pole=new Vector3(),step=new Vector3();
 function place(hip:Vector3,yaw:number,lean:number,glance:number){
  pose.point[0].copy(hip);
  pose.absolute(0,0,yaw,0);
  pose.local(1,-lean,0,0);
  pose.local(2,lean*.59,glance,0);
 }
 function limbs(foot:Vector3,yaw:number,seated:number,walk:number,stride:number,arm:(side:number,hand:Vector3)=>void){
  for(const side of [-1,1]){
   const leg=side<0?9:12,shoulder=side<0?3:6;
   const swing=side*walk;
   step.set(side*.113,.085+stride*max(0,sin(swing)),0);
   step.z=side*stride*cos(walk);
   goal.copy(step).applyAxisAngle(up,yaw).add(foot);
   goal.y+=seated*.09;
   pole.set(side*.12,.16,-1).applyAxisAngle(up,yaw);
   pose.reach(leg,goal,pole);
   pose.absolute(leg+2,-.37*seated,yaw,0);
   goal.set(side*.244,-.022,-.093-step.z).applyAxisAngle(up,yaw).add(pose.point[0]);
   arm(side,goal);
   pole.set(side*.53,-1,.19).applyAxisAngle(up,yaw);
   pose.reach(shoulder,goal,pole);
   pose.local(shoulder+2,0,0,0);
  }
 }
 return {pose,place,limbs};
}

export function takeover(scene:Scene,ground:Ground,p:VehiclePose,index:number,path:Approach){
 const type=modelIndex(index),l=layout(type);
 const seated=trafficSeat(index);
 const eye=new Vector3(seated.x,seated.y+rideHeight(p.tuning),seated.z);
 const seat=eye.clone().add(new Vector3(0,-.687,-.056));
 const pedals=new Vector3(eye.x,0,eye.z+.476);
 const handleZ=l.doorA+.158,handleY=l.beltline(handleZ)-.139;
 const hinge=new Vector3(...l.wall(l.doorB,l.belt,1));
 const closed=new Vector3(...l.wall(handleZ,handleY,1,.028)).sub(hinge);
 const occupant=motorist(scene,p,type);
 const driver=actor(),hero=actor();
 const {points,distance,landing,retreat}=path;
 const approachTime=distance/4.55;
 const hip=new Vector3(),foot=new Vector3(),walk=new Vector3(),handle=new Vector3(),point=new Vector3();
 const position=new Vector3(),focus=new Vector3(),ray=new Vector3(),entry=new Vector3();
 const localRotation=new Quaternion(),inverse=new Quaternion().setFromAxisAngle(up,-PI);
 let t=-approachTime,door=0;
 function sample(){
  const advance=phase(t,-approachTime-.001,0);
  let along=distance*advance,k=0;
  while(k<points.length-2){
   const span=points[k].distanceTo(points[k+1]);
   if(along<span)break;
   along-=span;k++;
  }
  const a=points[k],b=points[k+1];
  walk.lerpVectors(a,b,min(1,along/max(.0001,a.distanceTo(b))));
  const before=points[max(0,k-2)],after=points[min(points.length-1,k+3)];
  const direction=Math.atan2(before.x-after.x,before.z-after.z);
  const open=phase(t,.065,.54),close=phase(t,1.93,2.41);
  door=open*(1-close);
  handle.copy(closed).applyAxisAngle(up,-door*1.047).add(hinge);

  // The driver lets go, swivels, plants the outside foot and pushes up
  // through the opening, then backs away with raised hands.
  const swivel=phase(t,.3,.86),out=phase(t,.49,1.14),rise=phase(t,.84,1.23);
  const retreating=phase(t,1.08,1.93);
  const angle=PI+swivel*PI*.47+retreating*PI*1.17;
  hip.copy(seat).lerp(landing,out).lerp(retreat,retreating);
  hip.y=lerp(seat.y,lerp(landing.y,retreat.y,retreating)+.9,rise);
  driver.place(hip,angle,.51*swivel*(1-rise),-.32*phase(t,.08,.42)*(1-retreating));
  foot.copy(pedals).lerp(landing,phase(t,.38,.98)).lerp(retreat,retreating);
  driver.limbs(foot,angle,1-out,retreating*PI*2,.16*sin(retreating*PI),(s,hand)=>{
   hand.lerp(point.set(eye.x-.16*s,eye.y-.295,eye.z+.342),1-phase(t,.22,.61));
   if(s<0)hand.lerp(handle,swivel*(1-phase(t,.82,1.18)));
   point.set(.35*s,.43,-.29).applyAxisAngle(up,angle).add(hip);
   hand.lerp(point,phase(t,.97,1.45)*(1-phase(t,1.65,2.22)));
  });
  occupant.pose(driver.pose);

  // Reach for the actual rotating handle. Make space for the other
  // driver before ducking under the roof and swinging the legs inside.
  const pull=phase(t,-.21,.06)*(1-phase(t,.2,.44));
  const makeRoom=phase(t,.25,.71)*(1-phase(t,1.13,1.49));
  const approachDoor=phase(t,1.14,1.53),sit=phase(t,1.42,1.99),feet=phase(t,1.53,2.06);
  const facing=direction+turn(PI*.5-direction)*phase(t,-.31,.04)+sit*PI*.5;
  const stride=sin(advance*PI)*.207;
  foot.copy(walk);
  foot.z-=.253*makeRoom;
  foot.lerp(point.set(landing.x-.227,landing.y,-.224),approachDoor);
  hip.copy(foot).lerp(seat,sit);
  hip.x-=.113*pull;
  hip.y=lerp(foot.y+.9-.151*pull-.034*abs(sin(distance*advance*9))*stride/.207,seat.y,phase(t,1.25,1.65));
  hero.place(hip,facing,.58*pull+.47*approachDoor*(1-sit),-.24*makeRoom);
  foot.lerp(pedals,feet);
  hero.limbs(foot,facing,feet,distance*advance*4.8,stride,(s,hand)=>{
   if(s<0){
    hand.lerp(handle,phase(t,-.21,.074)*(1-phase(t,.225,.47)));
    hand.lerp(driver.pose.point[3],phase(t,.51,.79)*(1-phase(t,1.09,1.29)));
    hand.lerp(handle,approachDoor*(1-phase(t,1.57,1.87)));
   }
   hand.lerp(point.set(eye.x-.16*s,eye.y-.291,eye.z+.346),phase(t,1.49,1.93));
  });
 }
 sample();
 function player(model:ReturnType<typeof figure>){
  const blend=1-phase(t,1.75,2.03);
  if(!blend)return;
  const {root,frame:{hips,chest,head,arms,legs}}=model;
  const {point:points,rotation}=hero.pose;
  const pelvis=points[0];
  root.position.lerp(toWorld(point.set(pelvis.x,0,pelvis.z),p),blend);
  hips.position.lerp(point.set(0,pelvis.y+.02,0),blend);
  hips.quaternion.slerp(localRotation.copy(inverse).multiply(rotation[0]),blend);
  function apply(b:Bone,j:number,parent:number){
   b.quaternion.slerp(localRotation.copy(rotation[parent]).invert().multiply(rotation[j]),blend);
  }
  apply(chest,1,0);apply(head,2,1);
  for(let i=0;i<2;i++){
   const arm=3+i*3,leg=9+i*3;
   apply(arms[i].arm,arm,1);apply(arms[i].elbow,arm+1,arm);apply(arms[i].hand,arm+2,arm+1);
   apply(legs[i].thigh,leg,0);apply(legs[i].calf,leg+1,leg);apply(legs[i].shoe,leg+2,leg+1);
  }
 }
 function camera(camera:PerspectiveCamera,right:Vector3){
  const framing=phase(t,-.36,1.48),inside=phase(t,1.74,2.42);
  // Follow from above during a longer approach, then track the open
  // doorway from behind the hinge before crossing into the driver's eye.
  const widen=1-phase(t,-.88,0);
  focus.set(1.13,1.08,-.29).lerp(point.set(walk.x*.52,1,walk.z*.5),widen);
  toWorld(focus,p);
  position.set(4.55-1.04*framing,2.13-.61*framing+3.46*widen,-1.09+.39*framing+.42*phase(t,1.56,1.98));
  toWorld(position,p);
  ray.subVectors(position,focus);
  const reach=ray.length();
  const wall=ground.ray(focus,ray.normalize(),reach+.18,'camera',o=>o.id!==p.id&&o.part.carrier!==p.id);
  position.copy(focus).addScaledVector(ray,max(.25,min(reach,wall.length-.18)));
  entry.copy(eye);
  toWorld(entry,p);
  camera.position.copy(position).lerp(entry,inside);
  entry.add(point.set(0,-.58,2.92).applyAxisAngle(up,p.yaw));
  camera.lookAt(focus.lerp(entry,inside));
  camera.fov=lerp(52+min(32,max(0,1.25-camera.aspect)*48),74,inside);
  camera.near=.031;
  right.set(1,0,0).applyQuaternion(camera.quaternion);
  return inside<.61;
 }
 return {
  get door(){return door},
  player,camera,
  tick(dt:number){t+=dt;sample();return t>=2.45},
  dispose:occupant.dispose
 };
}
