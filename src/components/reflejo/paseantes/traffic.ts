import {Vector3} from 'three';
import type {Ground} from '../ground';
import type {Person} from './rig';

export type Car={
 id:number;x:number;y:number;z:number;yaw:number;vx:number;vz:number;
 width:number;length:number;active:boolean
};
type Launch=(person:Person,velocity:Vector3,point:Vector3)=>void;

export function traffic(ground:Ground){
 const chassis=ground.pieces.filter(o=>o.part.automobile);
 const cars:Car[]=chassis.map(o=>{
  const model=o.part.automobile;
  return {id:o.id,x:o.part.x,y:o.part.y,z:o.part.z,yaw:o.part.ry??0,vx:0,vz:0,
   width:o.part.traffic!==undefined||model==='motorcycle'?o.part.w:model==='kuga'?1.854:model==='school'?1.799:1.794,
   length:o.part.traffic!==undefined||model==='motorcycle'?o.part.d:model==='kuga'?4.674:model==='school'?4.312:4.22,active:!o.dead};
 });
 const cooldown=new Map<Person,number>();
 const point=new Vector3(),velocity=new Vector3();

 // Read the live rigid transforms. Part is the immutable authoring pose.
 function sample(dt:number){
  for(let i=0;i<cars.length;i++){
   const car=cars[i],piece=chassis[i],e=piece.matrix.elements;
   const dx=e[12]-car.x,dz=e[14]-car.z;
   const moved=dt>0&&car.active&&!piece.dead&&dx*dx+dz*dz<=(dt*54+.035)**2;
   car.vx=moved?dx/dt:0;car.vz=moved?dz/dt:0;
   car.x=e[12];car.y=e[13]-(piece.part.traffic!==undefined?piece.part.h*.5:0);car.z=e[14];car.yaw=Math.atan2(e[8],e[10]);
   car.active=!piece.dead;
  }
 }
 function collide(dt:number,time:number,people:readonly Person[],launch:Launch,ownsCar?:(id:number)=>boolean){
  for(const car of cars){
   const speed=Math.hypot(car.vx,car.vz);
   if(!car.active||speed<1.38||(ownsCar&&!ownsCar(car.id)))continue;
   const s=Math.sin(car.yaw),c=Math.cos(car.yaw);
   const length=car.length*.5+.14,width=car.width*.5+.14;
   // Sweep the footprint from its previous position in the car's frame.
   const ax=(car.vx*c-car.vz*s)*dt,az=(car.vx*s+car.vz*c)*dt;
   for(const person of people){
    const body=person.body,dx=body.x-car.x,dz=body.z-car.z;
    if(dx*dx+dz*dz>(length+1+speed*dt)**2||body.y>car.y+.84||body.y<car.y-2.27)continue;
    if((cooldown.get(person)??-1)>time)continue;
    const x=dx*c-dz*s,z=dx*s+dz*c;
    let lo=0,hi=1;
    if(Math.abs(ax)<1e-6){if(Math.abs(x)>width)continue}
    else{
     const a=(-width-x)/ax,b=(width-x)/ax;
     lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(Math.abs(az)<1e-6){if(Math.abs(z)>length)continue}
    else{
     const a=(-length-z)/az,b=(length-z)/az;
     lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(lo>hi)continue;
    const flank=Math.sign(x||((person.id%2)*2-1));
    const forward=Math.min(18,1.8+speed*.79),deflect=flank*(1.55+Math.min(3,speed*.18));
    velocity.set(car.vx/speed*forward+c*deflect,Math.min(10.3,2.1+speed*.47),car.vz/speed*forward-s*deflect);
    point.set(body.x-car.vx/speed*.15,body.y+.62,body.z-car.vz/speed*.15);
    cooldown.set(person,time+.74);
    launch(person,velocity,point);
   }
  }
 }
 function reset(){cooldown.clear();sample(0)}
 reset();
 return {cars,sample,collide,reset,suppress(person:Person,time:number){cooldown.set(person,time+.74)}};
}
