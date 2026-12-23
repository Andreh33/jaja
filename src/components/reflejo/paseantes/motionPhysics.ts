import {Vector3} from 'three';
import {planarContact,type Contact} from '../contact';
import {supportTop} from '../city/pavement';
import {underside} from '../city/ray';
import {waterAt} from '../geography';
import {sea,type Ground,type Piece} from '../ground';
import {rest} from './rig';
import {bound,type Pose} from './motionPose';
import type {WallHit} from './crossings';
import {flightTime,type CrowdContact} from './chain';

const {min,max,sqrt,sin,cos}=Math;
const radii=[
 .117,.142,.118,.098,.067,.053,.098,.067,.053,
 .106,.082,.075,.106,.082,.075,.05,.05,.082,.062,.062,.134,
];
// Inverse effective masses. Hips and sternum carry most of the impulse.
const weights=[
 .16,.23,.265,.47,.86,1,.47,.86,1,.42,.55,.81,.42,.55,.81,1,1,.51,1.22,1.22,.19
];
const neutral=rest.map(([x,y,z])=>new Vector3(x,y,z));
neutral[2].add(new Vector3(0,.116,-.014));
for(const i of [11,14])neutral.push(neutral[i].clone().add(new Vector3(0,-.035,-.143)));
neutral.push(new Vector3(0,1.48,0));
for(const i of [5,8])neutral.push(neutral[i].clone().add(new Vector3(0,-.103,0)));
neutral.push(new Vector3(0,1.284,-.055));
const rods:{a:number;b:number;min:number;max:number;stiffness:number}[]=[];
function link(a:number,b:number,lo=neutral[a].distanceTo(neutral[b]),hi=lo,stiffness=1){
 rods.push({a,b,min:lo,max:hi,stiffness});
}
// A triangulated ribcage, pelvis and flexible lumbar connection. Auxiliary
// contacts at the palms, balls of the feet, neck and sternum have no mesh.
link(0,1);link(1,17);link(3,6);link(9,12);link(0,17,.552,.602);
link(1,20);link(17,20);link(0,20,.347,.411);
link(17,2);link(1,2,.459,.535);
for(let i=0;i<2;i++){
 const arm=3+i*3,leg=9+i*3;
 link(0,leg);link(1,leg);link(0,arm,.468,.553);link(1,arm);link(17,arm);link(20,arm);
 link(arm,leg,.453,.534);link(arm,21-leg,.517,.607);
 link(arm,2,.211,.317);
 link(arm,arm+1);link(arm+1,arm+2);link(arm+2,18+i);
 link(arm,arm+2,.128,.547);link(arm+1,18+i,.279,.355);
 link(leg,leg+1);link(leg+1,leg+2);link(leg+2,15+i);
 link(leg,leg+2,.258,.818);link(leg+1,15+i,.393,.507);
 // Self collision. Allow crossing arms but never swallow a wrist or knee.
 link(arm+1,20,.191,2);link(arm+2,20,.173,2);link(18+i,2,.173,2);
 link(arm+2,0,.148,2);link(18+i,0,.178,2);
 link(leg+1,1,.217,2);link(leg+1,2,.236,2);
}
link(10,13,.157,2);link(11,14,.123,2);link(15,16,.101,2);

class Mass {
 readonly p=new Vector3();
 readonly prev=new Vector3();
 readonly v=new Vector3();
 readonly n=new Vector3();
 floor=0;
 submerged=false;
 constructor(readonly index:number){}
}

const spin=new Vector3(),centre=new Vector3(),arm=new Vector3(),lever=new Vector3(),velocity=new Vector3();
const contact:Contact={x:0,z:0,depth:0};
const separation=new Vector3();
const up=new Vector3(0,1,0);
const timestep=1/120;
const strikingJoints=[0,20,2,10,13,11,14];

export class Particles {
 private readonly mass=radii.map((_,i)=>new Mass(i));
 private readonly nearby:Piece[]=[];
 private wall?:WallHit;
 private crowd?:CrowdContact;
 private collision?:{point:Vector3;piece:Piece;closing:number};
 private scale=1;
 private remainder=0;
 readonly point=this.mass.map(m=>m.p);
 readonly speed=this.mass[0].v;
 age=0;
 quiet=0;
 impact=0;
 swimming=false;
 grounded=false;
 low=0;
 constructor(private ground:Ground){}

 throw(pose:Pose,incoming:Vector3,point:Vector3,id:number,again:boolean,wall?:WallHit,crowd?:CrowdContact){
  this.wall=wall;
  this.crowd=crowd;
  this.collision=undefined;
  this.scale=pose.scale;
  this.age=this.quiet=this.remainder=this.impact=0;
  this.swimming=this.grounded=false;
  const p=this.point;
  if(!again){
   for(let i=0;i<15;i++)p[i].copy(pose.point[i]);
   p[17].copy(p[2]);
   p[2].add(arm.set(0,.116,-.014).multiplyScalar(this.scale).applyQuaternion(pose.rotation[2]));
   for(let i=0;i<2;i++){
    const foot=11+i*3,palm=5+i*3;
    p[15+i].set(0,-.035,-.143).multiplyScalar(this.scale).applyQuaternion(pose.rotation[foot]).add(p[foot]);
    p[18+i].set(0,-.103,0).multiplyScalar(this.scale).applyQuaternion(pose.rotation[palm]).add(p[palm]);
   }
   p[20].set(0,.216,-.055).multiplyScalar(this.scale).applyQuaternion(pose.rotation[1]).add(p[1]);
  }
  centre.lerpVectors(p[0],p[20],.31);
  arm.subVectors(point,centre).clampLength(0,.849);
  spin.crossVectors(arm,incoming).multiplyScalar(1.11);
  // An off-centre hit below the waist sweeps the feet away first.
  const twist=sin(id*2.39+point.y),side=cos(id*1.74+incoming.y);
  const tumble=(arm.y<-.12?-1:1)*(.294+.123*side);
  spin.y+=twist*2.12;
  spin.x+=tumble*incoming.z;spin.z-=tumble*incoming.x;
  spin.clampLength(0,8.07);
  const flail=min(1,incoming.length()*.107);
  for(const node of this.mass){
   lever.subVectors(node.p,centre);
   node.v.multiplyScalar(again?.48:0).add(incoming).add(velocity.crossVectors(spin,lever));
   const along=bound(lever.dot(arm)*.423,-.17,.23);
   node.v.addScaledVector(incoming,along);
   const i=node.index;
   // Let the hands trail the shoulders. One knee folds first instead of
   // accelerating every distal joint as part of the same rigid object.
   if(i===5||i===8||i===18||i===19){
    const s=i===5||i===18?-1:1;
    node.v.addScaledVector(incoming,-.197*flail);
    node.v.y+=flail*(1.68+1.57*s*side);
    node.v.x+=flail*(s*1.563+twist);
    node.v.z+=flail*(s*twist*2.513);
   }else if(i===11||i===14||i===15||i===16){
    const s=i===11||i===15?-1:1;
    node.v.addScaledVector(incoming,flail*(.152*s*twist-.08));
    node.v.y+=flail*(.68+1.36*s*side);
    node.v.z+=s*flail*1.047;
   }
   node.v.clampLength(0,34);
  }
  this.low=p[0].y-.9*this.scale;
 }

 repel(dx:number,dz:number){
  for(const node of this.mass){
   node.v.x+=dx;node.v.z+=dz;
   node.v.clampLength(0,34);
  }
  this.quiet=0;
 }

 // Keep the collision neighbourhood small even on a shop frontage. Store
 // references, since Ground.local shares scratch space with floor queries.
 private gather(){
  const o=this.point[0],margin=1.62*this.scale+.242;
  this.nearby.length=0;
  for(const piece of this.ground.local(o.x,o.z,margin)){
   if(piece.dead||piece.part.solid===false)continue;
   const {min:a,max:b}=piece.box;
   if(a.y>o.y+margin||b.y<o.y-margin||a.x>o.x+margin||b.x<o.x-margin||a.z>o.z+margin||b.z<o.z-margin)continue;
   this.nearby.push(piece);
  }
 }

 private constrain(){
  for(let i=0;i<rods.length;i++){
   const rod=rods[i],a=rod.a,b=rod.b;
   const pa=this.point[a],pb=this.point[b];
   const delta=separation.subVectors(pb,pa);
   const length=delta.lengthSq();
   const low=rod.min*this.scale,high=rod.max*this.scale;
   if((length>=low*low&&length<=high*high)||length<1e-14)continue;
   const target=length<low*low?low:high;
   const k=(1-target/sqrt(length))*rod.stiffness/(weights[a]+weights[b]);
   pa.addScaledVector(delta,k*weights[a]);
   pb.addScaledVector(delta,-k*weights[b]);
  }
 }

 private collide(node:Mass){
  const pos=node.p,r=radii[node.index]*this.scale;
  let floor=node.floor;
  for(let j=0;j<this.nearby.length;j++){
   const o=this.nearby[j],box=o.box;
   if(box.min.y>pos.y+r||box.max.y<pos.y-r||box.max.y<=floor)continue;
   if(!planarContact(pos,o,r,contact))continue;
   const bottom=underside(o,pos,r);
   if(pos.y+r<=bottom)continue;
   const top=supportTop(o,pos.x,pos.z);
   if(pos.y-r>=top)continue;
   if(node.prev.y>=top-.007&&pos.y>bottom){
    floor=max(floor,top);
   }else if(node.prev.y<=bottom+.004&&pos.y<top){
    pos.y=bottom-r;
    node.n.set(0,-1,0);
   }else{
    // Measure the normal speed before the constraint removes momentum.
    // Only the pelvis, sternum or torso can carry enough energy to break
    // masonry. A hand brushing a wall should not open a hole.
    if(this.wall&&!this.collision&&(node.index===0||node.index===1||node.index===20)){
     const closing=-node.v.x*contact.x-node.v.z*contact.z;
     if(closing>7){
      this.collision={point:new Vector3(pos.x-r*contact.x,pos.y,pos.z-r*contact.z),piece:o,closing};
     }
    }
    pos.x+=contact.x*contact.depth;
    pos.z+=contact.z*contact.depth;
    node.n.set(contact.x,0,contact.z);
   }
  }
  if(pos.y<floor+r){
   pos.y=floor+r;
   node.n.copy(up);
  }
  const bounds=this.ground.limits(pos.x,pos.z);
  const x=bound(pos.x,bounds.west+r,bounds.east-r);
  const z=bound(pos.z,bounds.north+r,bounds.south-r);
  if(x!==pos.x)node.n.set(Math.sign(x-pos.x),0,0);
  if(z!==pos.z)node.n.set(0,0,Math.sign(z-pos.z));
  pos.x=x;pos.z=z;
 }

 private integrate(dt:number){
  for(const node of this.mass){
   const p=node.p;
   node.prev.copy(p);
   node.n.set(0,0,0);
   node.v.y-=20.8*dt;
   p.addScaledVector(node.v,dt);
   const base=this.ground.floor(p.x,p.z,p.y);
   // Surface paving is a height field; destructible objects are resolved
   // separately against their live hulls, including low walls and soffits.
   node.floor=base===0?this.ground.surfaceHeight(p.x,p.z,0):base;
   const water=base<sea&&waterAt(p.x,p.z);
   if(water)node.floor=sea-.146;
   node.submerged=water&&p.y<sea+.069;
  }
  for(let i=0;i<5;i++){
   this.constrain();
   if(i===1||i===4)for(const node of this.mass)this.collide(node);
  }
  let contacts=0,energy=0;
  this.low=Infinity;
  for(const node of this.mass){
   const p=node.p,r=radii[node.index]*this.scale;
   this.low=min(this.low,p.y-r);
   const incoming=node.v.dot(node.n);
   node.v.subVectors(p,node.prev).multiplyScalar((node.submerged?.765:1-.24*dt)/dt);
   if(node.n.lengthSq()>.1){
    const support=node.n.y>.6;
    if(support)contacts++;
    const rebound=support?.178:.265;
    const target=incoming< -1.65?-incoming*rebound:0;
    const tangential=support?.811:.904;
    node.v.addScaledVector(node.n,-node.v.dot(node.n)).multiplyScalar(tangential).addScaledVector(node.n,target);
    if(incoming< -2.72)this.impact=max(this.impact,min(1,(-incoming-2.72)/9.6));
   }
   node.v.clampLength(0,34);
   energy+=node.v.lengthSq();
  }
  const p=this.point[0];
  this.swimming=waterAt(p.x,p.z)&&this.low<=sea+.042;
  this.grounded=contacts>=2;
  this.age+=dt;
  this.quiet=this.grounded&&energy<.29*this.mass.length?this.quiet+dt:0;
 }
 private strike(){
  if(!this.crowd)return;
  if(this.collision||this.age>flightTime||this.swimming){this.crowd=undefined;return}
  // Use trunk velocity for the momentum, even when a foot makes first
  // contact. A spinning limb cannot keep a chain going on its own.
  velocity.lerpVectors(this.mass[0].v,this.mass[20].v,.4);
  if(velocity.x**2+velocity.z**2<3.5**2)return;
  for(const i of strikingJoints){
   const node=this.mass[i];
   const impulse=this.crowd(node.prev,node.p,velocity,radii[i]*this.scale);
   if(!impulse)continue;
   this.repel(-impulse.x,-impulse.z);
   this.crowd=undefined;
   break;
  }
 }
 tick(dt:number){
  this.impact=0;
  this.remainder+=min(max(dt,0),.199);
  while(this.remainder+1e-10>=timestep){
   this.gather();
   // Split fast approaches close to obstacles. Even the smallest sphere
   // travels less than its own radius towards a thin pane in one pass.
   let passes=1;
   if(this.nearby.length){
    let rate=0;
    for(const node of this.mass)rate=max(rate,node.v.lengthSq()/radii[node.index]**2);
    passes=Math.ceil(1+max(0,sqrt(rate)*timestep/this.scale-1));
   }
   for(let i=0;i<passes;i++){
    this.integrate(timestep/passes);
    if(this.crowd)this.strike();
   }
   // A break can replace every hull in the current block. Never edit
   // Ground halfway through the contact and constraint passes above.
   if(this.wall&&this.collision){
    const {point,piece,closing}=this.collision;
    this.wall(point,piece,closing);
    this.wall=this.collision=undefined;
   }
   this.remainder-=timestep;
  }
  return (this.quiet>.447&&this.age>1.057)||(this.grounded&&this.age>3.61)||this.age>6.04;
 }
}
