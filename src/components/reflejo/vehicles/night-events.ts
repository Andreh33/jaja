import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, type Scene } from 'three';
import type { Ground } from '../ground';
import type { VehiclePose } from '../network/types';
import type { Target } from './force-impact';
import type { NightRoute, driftZones } from './night-routes';
import { racePace, type sprint } from './sprint';

const { abs, atan2, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math;
type Point = { x:number; z:number };
type Zone = (typeof driftZones)[number];
type Result = 'won' | 'lost' | undefined;
const distance = (a:Point,b:Point) => hypot(a.x-b.x,a.z-b.z);
const wrap = (a:number) => atan2(sin(a),cos(a));
const clamp = (x:number) => min(1,max(0,x));

// Measure the NPC itinerary once. Only the marked intersections belong to
// the player's course. No nearest-road snapping or corridor checks.
function course(route:NightRoute) {
 const {path}=route;
 let length=0;
 const line=path.map((point,i)=>{
  if(i)length+=distance(point,path[i-1]);
  const a=path[i<path.length-1?i:i-1],b=path[min(path.length-1,i+1)];
  return {...point,at:length,yaw:atan2(b.x-a.x,b.z-a.z),limit:26};
 });
 const gates=route.gates.map(i=>line[i]);
 // Work back from corners using the same braking distance on all frame rates.
 for(let i=line.length-2;i>0;i--){
  const a=line[i-1],b=line[i],c=line[i+1];
  const turn=abs(wrap(b.yaw-a.yaw));
  const radius=min(12,(c.at-a.at)/2)/max(.001,turn);
  b.limit=min(max(5.3,sqrt(8.7*radius)),sqrt(c.limit**2+14*(c.at-b.at)));
 }
 function sample(at:number){
  let lo=0,hi=line.length-1;
  while(hi-lo>1){
   const mid=(lo+hi)>>1;
   if(line[mid].at<=at)lo=mid;else hi=mid;
  }
  const a=line[lo],b=line[hi],t=(at-a.at)/max(.001,b.at-a.at);
  const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  // Ease the heading through the centreline knots, including ±pi seams.
  let yaw=a.yaw;
  if(lo>0)yaw+=wrap(line[lo-1].yaw-a.yaw)*.5*clamp(1-(at-a.at)/min(2,(b.at-a.at)/2));
  if(hi<line.length-1)yaw+=wrap(b.yaw-a.yaw)*.5*clamp(1-(b.at-at)/min(2,(b.at-a.at)/2));
  let room=1;
  for(const zone of route.singleFile??[])room=min(room,clamp(max(zone.from-at,at-zone.to)/26));
  return {x,z,yaw,room,limit:sqrt(b.limit**2+14*max(0,b.at-at))};
 }
 return {line,gates,length,sample};
}

// A short swept segment catches fast passes at low FPS. A relocation across
// town is not a continuous sweep through every intervening gate.
function crossed(a:Point,b:Point,gate:Point,r:number){
 const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
 const t=d2>.000001&&d2<12**2?clamp(((gate.x-a.x)*dx+(gate.z-a.z)*dz)/d2):1;
 return (a.x+t*dx-gate.x)**2+(a.z+t*dz-gate.z)**2<=r*r;
}

export function nightSprint(route:NightRoute,car:VehiclePose,wins:number,ambient?:()=>Iterable<Target>):ReturnType<typeof sprint>{
 const {line,gates,length,sample}=course(route);
 const first=line[0],id=car.id,grid={x:car.x,z:car.z},previous={...grid};
 // A busy starting bay can put the player five or ten metres behind the
 // line. Hold the countdown and stagger both cars relative to that bay.
 const startAt=min(0,(grid.x-first.x)*sin(first.yaw)+(grid.z-first.z)*cos(first.yaw));
 const passing=(grid.x-first.x)*cos(first.yaw)-(grid.z-first.z)*sin(first.yaw)<=0?1:-1;
 const rivals=[0,1].map(i=>({
  at:startAt-6-7*i,velocity:0,...racePace(wins,i,true),
  lane:passing,offset:passing*1.17,
  pose:{id:-1-i,x:0,y:car.y,z:0,yaw:first.yaw,speed:0,steer:0,lights:1} as VehiclePose,
 }));
 let index=0,remaining=3,elapsed=0,result:Result;
 type Rival=typeof rivals[number];

 function place(r:Rival,dt:number){
  const pos=sample(r.at),p=r.pose;
  const delta=r.lane*1.17*pos.room-r.offset;
  const allowance=min(2.8,r.velocity*.24)*dt;
  const shift=dt?max(-allowance,min(allowance,delta)):delta;
  r.offset+=shift;
  p.x=pos.x+cos(pos.yaw)*r.offset;
  p.z=pos.z-sin(pos.yaw)*r.offset;
  const yaw=pos.yaw+(dt?atan2(shift,max(.01,r.velocity*dt)):0);
  p.steer=dt?max(-1,min(1,-wrap(yaw-p.yaw)*4/max(.14,r.velocity*dt))):0;
  p.yaw=yaw;p.speed=r.velocity;
 }
 for(const r of rivals)place(r,0);

 function advance(r:Rival,other:Rival,dt:number,traffic:Iterable<Target>|undefined,player:VehiclePose){
  const p=r.pose,sampleAt=sample(r.at);
  const s=sin(sampleAt.yaw),c=cos(sampleAt.yaw);
  const limit=min(r.top,sampleAt.limit);
  let speed=limit,alternate=limit,clear=true;
  function see(q:VehiclePose|Target,width:number,depth:number){
   const dx=q.x-sampleAt.x,dz=q.z-sampleAt.z;
   if(abs(dx)>40||abs(dz)>40||abs(p.y-q.y)>1.65)return;
   const along=dx*s+dz*c,side=dx*c-dz*s;
   const dot=cos(q.yaw-sampleAt.yaw),cross=abs(sin(q.yaw-sampleAt.yaw));
   const half=1.01+.5*(width*abs(dot)+depth*cross);
   const gap=along-2.22-.5*(depth*abs(dot)+width*cross);
   const inOther=abs(side+r.lane*1.17*sampleAt.room)<half;
   if(inOther&&along>-9&&gap<11)clear=false;
   if(along<=0)return;
   const safe=sqrt(max(0,(max(0,(q.speed??0)*dot))**2+15*(gap-.85)));
   if(abs(side-r.offset)<half)speed=min(speed,safe);
   if(inOther)alternate=min(alternate,safe);
  }
  if(traffic)for(const t of traffic)see(t,t.w,t.d);
  see(player,2.02,4.9);
  see(other.pose,1.9,4.44);
  // Change lane only when there is space in front and behind. Narrow
  // roundabout approaches taper to one file before entering the island.
  if(clear&&sampleAt.room===1&&speed+2<alternate&&r.lane*r.offset>1.1)r.lane*=-1;
  if(other.at>r.at&&sample(r.at+18).room<1){
   const gap=other.at-r.at-6;
   speed=min(speed,max(0,other.velocity+gap*.64));
  }
  p.lights=speed<r.velocity-.14?3:1;
  r.velocity=max(0,min(r.velocity+r.launch*dt,max(r.velocity-10.2*dt,speed)));
  r.at=min(length,r.at+r.velocity*dt);
  place(r,dt);
 }
 const traffic:Target[]=[];
 function step(dt:number,player:VehiclePose):Result{
  if(result)return result;
  if(player.id!==id)return result='lost';
  if(!(dt>0)||!Number.isFinite(dt))return;
  if(remaining>0){
   if(distance(player,grid)>5)return result='lost';
   remaining=max(0,remaining-dt);
   if(remaining<1e-8)remaining=0;
   previous.x=player.x;previous.z=player.z;
   return;
  }
  elapsed+=dt;
  traffic.length=0;
  if(ambient&&rivals.some(r=>distance(r.pose,player)<155))for(const t of ambient())traffic.push(t);
  const steps=ceil(min(dt,1)*30);
  for(let n=0;n<steps;n++){
   advance(rivals[0],rivals[1],dt/steps,traffic,player);
   advance(rivals[1],rivals[0],dt/steps,traffic,player);
  }
  if(crossed(previous,player,gates[index],index===gates.length-1?3.4:4.7)){
   if(++index===gates.length)return result='won';
  }
  previous.x=player.x;previous.z=player.z;
  if(rivals.some(r=>r.at>=length-3.4)||elapsed>max(90,length/6+32))return result='lost';
 }
 function status(player:VehiclePose){
  const gate=gates[min(index,gates.length-1)],last=gates[index-1]??first;
  const gap=distance(player,gate);
  // Rank by the last mandatory gate and progress toward the next one.
  // Every legal shortcut gets the same credit as following the road.
  const at=last.at+(gate.at-last.at)*clamp(1-gap/max(.01,distance(gate,last)));
  return {countdown:ceil(remaining),gate:min(index+1,gates.length),count:gates.length,metres:Math.round(gap),
   rank:1+rivals.filter(r=>r.at>at+1).length,
   turn:wrap(player.yaw-atan2(gate.x-player.x,gate.z-player.z)),elapsed};
 }
 return {id,rivals,step,status,get atStart(){return remaining>0},
  get next(){return gates[min(index,gates.length-1)]},get final(){return index>=gates.length-1}};
}

export function driftRun(zone:Zone){
 const target=2500;
 let remaining=60,score=0,combo=1,pause=0,drifting=false,outside=false,grace=5,result:Result;
 let id:number|undefined,x=0,z=0,yaw=0,damage=0;
 function step(dt:number,car:VehiclePose,slip:number):Result{
  if(result)return result;
  if(!(dt>0)||!Number.isFinite(dt))return;
  if(id===undefined){id=car.id;x=car.x;z=car.z;yaw=car.yaw;damage=car.damage??0}
  if(car.id!==id)return result='lost';
  const h=min(dt,remaining);
  remaining=max(0,remaining-h);
  outside=distance(car,zone.start)>zone.radius;
  grace=outside?max(0,grace-h):5;
  const dx=car.x-x,dz=car.z-z,metres=hypot(dx,dz);
  const heading=yaw+.5*wrap(car.yaw-yaw);
  const sideways=abs(dx*cos(heading)-dz*sin(heading))/max(.001,metres);
  const hit=(car.damage??0)>damage+.001;
  x=car.x;z=car.z;yaw=car.yaw;damage=car.damage??0;
  // Wheel slip by itself includes stationary burnouts. Count actual
  // sideways travel with a plausible forward speed and no wall contact.
  drifting=!outside&&!hit&&slip>.19&&car.speed>=5.5&&sideways>.1&&
   metres>dt*2.7&&metres<=dt*(car.speed*1.45+1.5);
  if(drifting){
   pause=0;
   const travel=min(metres/dt,car.speed)*h;
   score+=travel*clamp(slip)*(10+17*sideways)*combo;
   combo=min(3,combo+travel*.018);
  }else{
   pause+=h;
   if(outside||hit||pause>2.2)combo=1;
  }
  if(score>=target)return result='won';
  if(grace<1e-8||remaining<1e-8)return result='lost';
 }
 function status(){
  return {name:zone.name,seconds:max(0,ceil(remaining-1e-8)),score:floor(score),target,combo:floor(combo*10)/10,
   drifting,outside,grace:max(0,ceil(grace-1e-8))};
 }
 return {step,status};
}

// One instanced draw for all painted dashes and reflectors. No solid
// parts are added to Ground, so traffic and the driver can cross the ring.
export function driftMarkers(scene:Scene,ground:Ground){
 const capacity=224;
 let active:Zone|undefined;
 let mesh:InstancedMesh<BoxGeometry,MeshBasicMaterial>|undefined;
 function show(zone:Zone|undefined){
  if(zone===active)return;
  active=zone;
  if(!zone){if(mesh)mesh.visible=false;return}
  if(!mesh){
   mesh=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial({toneMapped:false}),capacity*2);
   mesh.name='Tanda de derrape · perímetro';
   scene.add(mesh);
  }
  const {start,radius}=zone;
  const n=min(capacity,4*max(8,ceil(Math.PI*radius/10)));
  const mat=new Matrix4(),tint=new Color();
  mesh.position.set(start.x,0,start.z);
  let count=0;
  for(let i=0;i<n;i++){
   const yaw=2*Math.PI*i/n;
   const x=radius*sin(yaw),z=radius*cos(yaw),u=start.x+x,v=start.z+z;
   const y=ground.surfaceHeight(u,v,0);
   if(!ground.safe({x:u,y,z:v},true))continue;
   const box=(w:number,h:number,d:number,dy:number,color:number)=>{
    mat.makeScale(w,h,d);
    const c=cos(yaw),s=sin(yaw);
    mat.elements[0]=w*c;mat.elements[2]=-w*s;
    mat.elements[8]=d*s;mat.elements[10]=d*c;
    mat.setPosition(x,y+dy,z);
    mesh!.setMatrixAt(count,mat);
    mesh!.setColorAt(count++,tint.setHex(color));
   };
   box(min(2.9,radius*3.5/n),.023,.18,.014,0x6aeee6);
   if(i%4===0){
    box(.48,.11,.44,.055,0x12212a);
    box(.17,.79,.17,.48,0x184653);
    box(.19,.12,.19,.61,0xe1ffff);
    box(.19,.13,.19,.83,0x62fff0);
   }
  }
  mesh.count=count;mesh.visible=true;
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();
 }
 return {show,dispose(){
  if(!mesh)return;
  mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
  mesh=active=undefined;
 }};
}
