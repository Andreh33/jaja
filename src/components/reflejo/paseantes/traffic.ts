import {Vector3} from 'three';
import type {Ground} from '../ground';
import type {Person} from './rig';

export type Car={
 id:number;x:number;y:number;z:number;yaw:number;vx:number;vz:number;
 width:number;length:number;active:boolean
};
type Launch=(person:Person,velocity:Vector3,point:Vector3,speed:number,vehicleId?:number)=>void;
export const launchSpeed=70/3.6;

// Sweep a rounded pedestrian's centre against the moving car in its own
// frame. Include the rear bumper when reversing and reject receding cars.
export function swept(car:Car,body:Person['body'],dt:number,margin:number){
 const dx=body.x-car.x,dz=body.z-car.z;
 if(body.y>car.y+.84||body.y<car.y-2.27||
    (dx+car.vx*dt)*car.vx+(dz+car.vz*dt)*car.vz<0)return false;
 const s=Math.sin(car.yaw),c=Math.cos(car.yaw);
 const width=car.width*.5+margin,length=car.length*.5+margin;
 const x=dx*c-dz*s,z=dx*s+dz*c;
 const ax=(car.vx*c-car.vz*s)*dt,az=(car.vx*s+car.vz*c)*dt;
 let lo=0,hi=1;
 if(Math.abs(ax)<1e-6){if(Math.abs(x)>width)return false}
 else{
  const a=(-width-x)/ax,b=(width-x)/ax;
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
 }
 if(Math.abs(az)<1e-6){if(Math.abs(z)>length)return false}
 else{
  const a=(-length-z)/az,b=(length-z)/az;
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
 }
 return lo<=hi;
}

// Local NPC hits get the game's common 1.2 horizontal multiplier before
// replication. Leave headroom for it under the 40 m/s network limit.
export function deflect(car:Car,body:Person['body'],speed:number,id:number,out:Vector3){
 const ux=car.vx/speed,uz=car.vz/speed;
 const across=(body.x-car.x)*uz-(body.z-car.z)*ux;
 const flank=Math.sign(across)||(id%2?1:-1);
 const fast=speed>launchSpeed;
 const ahead=fast?Math.min(24,2.4+speed*.79):.84+speed*.58;
 const side=flank*Math.min(fast?4.6:2.6,.59+speed*.135+Math.abs(across)*.74);
 const up=fast?Math.min(12.4,3.8+speed*.24):1.47+speed*.174;
 return out.set(ux*ahead+uz*side,up,uz*ahead-ux*side);
}

export function traffic(ground:Ground,warn?:(person:Person)=>void){
 const chassis=ground.pieces.filter(o=>o.part.automobile);
 const cars:Car[]=chassis.map(o=>{
  const model=o.part.automobile;
  return {id:o.id,x:o.part.x,y:o.part.y,z:o.part.z,yaw:o.part.ry??0,vx:0,vz:0,
   width:o.part.traffic!==undefined||model==='motorcycle'?o.part.w:model==='kuga'?1.854:model==='school'?1.799:1.794,
   length:o.part.traffic!==undefined||model==='motorcycle'?o.part.d:model==='kuga'?4.674:model==='school'?4.312:4.22,active:!o.dead};
 });
 const cooldown=new Map<Person,number>(),noticed=new Map<Person,number>();
 const point=new Vector3(),velocity=new Vector3();
 const probe=new Vector3(),gaze=new Vector3();

 // Read the live rigid transforms. Part is the immutable authoring pose.
 function sample(dt:number,ambient?:readonly Car[]){
  cars.length=chassis.length;
  for(let i=0;i<chassis.length;i++){
   const car=cars[i],piece=chassis[i],e=piece.matrix.elements;
   const dx=e[12]-car.x,dz=e[14]-car.z;
   const moved=dt>0&&car.active&&!piece.dead&&dx*dx+dz*dz<=(dt*54+.035)**2;
   car.vx=moved?dx/dt:0;car.vz=moved?dz/dt:0;
   car.x=e[12];car.y=e[13]-(piece.part.traffic!==undefined?piece.part.h*.5:0);car.z=e[14];car.yaw=Math.atan2(e[8],e[10]);
   car.active=!piece.dead;
  }
  if(ambient)for(const car of ambient)cars.push(car);
 }
 function dive(person:Person,car:Car,speed:number,time:number,launch:Launch){
  if(speed<5.5||person.stunned||(noticed.get(person)??-1)>time)return;
  const p=person.body,dx=p.x-car.x,dz=p.z-car.z;
  const ux=car.vx/speed,uz=car.vz/speed;
  const eta=(dx*ux+dz*uz-car.length*.5)/speed;
  if(eta<.28||eta>.87||Math.abs(dx*uz-dz*ux)>car.width*.5+.17)return;
  // The rig faces -Z. A walker facing away cannot anticipate the impact.
  const distance=Math.hypot(dx,dz);
  if(dx*Math.sin(person.yaw)+dz*Math.cos(person.yaw)<distance*.56)return;
  noticed.set(person,time+1.6);
  point.set(p.x,p.y+1.27,p.z);
  gaze.set(-dx/distance,0,-dz/distance);
  if(ground.ray(point,gaze,distance-car.length*.5,'aim',
   o=>(!o.part.automobile||o.id!==car.id)&&o.part.carrier!==car.id&&o.part.solid!==false).item)return;
  // Even someone too slow to dive can see the car and cry out.
  warn?.(person);
  // Decide once per encounter, independent of how many frames it lasts.
  if((person.id*17+Math.abs(car.id)*7+Math.floor(time*.5))%10>=6)return;
  const sign=Math.sign(dx*uz-dz*ux)||(person.id%2?1:-1);
  // A dive is a sideways, articulated fall, never a teleport past a fence.
  // Only commit if the first stride and the landing are both accessible.
  for(let i=1;i<=5;i++){
   probe.set(p.x+sign*uz*i*.34,p.y,p.z-sign*ux*i*.34);
   if(!ground.safe(probe)||Math.abs(ground.footHeight(probe.x,probe.z,p.y)-p.y)>.36)return;
  }
  const push=sign*(4.4+.28*(person.id%4));
  velocity.set(uz*push,3.4,-ux*push);
  point.set(p.x,p.y+1.32,p.z);
  launch(person,velocity,point,0);
 }
 function collide(dt:number,time:number,people:readonly Person[],launch:Launch,ownsCar?:(id:number)=>boolean){
  if(dt<=0||!people.length)return;
  for(const car of cars){
   const speed=Math.hypot(car.vx,car.vz);
   if(!car.active||speed<1.38||(ownsCar&&!ownsCar(car.id)))continue;
   const contact=(car.length*.5+1+speed*dt)**2;
   const range=speed<5.5?contact:Math.max(contact,(car.length*.5+speed*.87+1)**2);
   for(const person of people){
    const body=person.body,dx=body.x-car.x,dz=body.z-car.z;
    const square=dx*dx+dz*dz;
    if(square>range||body.y>car.y+.84||body.y<car.y-2.27)continue;
    if((cooldown.get(person)??-1)>time)continue;
    if(square>contact||!swept(car,body,dt,.34)){
     dive(person,car,speed,time,launch);
     continue;
    }
    deflect(car,body,speed,person.id,velocity);
    point.set(body.x-car.vx/speed*.15,body.y+.62,body.z-car.vz/speed*.15);
    cooldown.set(person,time+.74);
    // A dodge has no contact vehicle. Only a swept collision carries its ID.
    launch(person,velocity,point,speed,car.id);
   }
  }
 }
 function reset(){cooldown.clear();noticed.clear();sample(0)}
 reset();
 return {cars,sample,collide,reset,suppress(person:Person,time:number){cooldown.set(person,time+.74)}};
}
