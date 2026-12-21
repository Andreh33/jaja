import {Euler,Vector3,MathUtils} from 'three';
import type {PerspectiveCamera} from 'three';
import {clamp,dist,type Body,type Ground} from '../ground';
import type {VehiclePose,RoomClient} from '../network/types';
import type {instrument} from '../sound';
import type {structures} from '../materials';
import type {figure} from '../figures';
import {motorpool} from './motorpool';
import {vehiclePhysics} from './physics';

type Model=NonNullable<Ground['pieces'][number]['part']['automobile']>;
const names={school:'Ágora · Golf',kuga:'Autos RS · Kuga',occasion:'Autos RS · Audi Q2'};
const {abs,min,max,cos,sin,PI}=Math;
const wrap=(v:number)=>Math.atan2(sin(v),cos(v));
const ease=(t:number)=>{const a=clamp(t,0,1);return a*a*(3-2*a)};
export type Dashboard={name:string;speed:number;gear:string;rpm:number;lights:boolean;brake:boolean;exterior:boolean};
export const motorSpeed=(v:number,gas:number)=>{
 const speed=abs(v);
 const ratio=v<-.1?0:speed<7?0:speed<13?1:speed<20?2:speed<28?3:4;
 const rpm=clamp(815+speed*[643,372,253,184,141][ratio]+abs(gas)*425,810,6950);
 return {rpm,gear:v<-.1?'R':speed<.1?'N':String(ratio+1)};
};
type Host={
 ground:Ground;blocks:ReturnType<typeof structures>;body:Body;sound:ReturnType<typeof instrument>;
 notify:(label:string)=>void;room:()=>RoomClient|null;
 active:()=>boolean;changed:(yaw:number,pitch:number)=>void;
};
type Vehicle={car:VehiclePose;kind:Model;timer:number;spin:number;driver:string|null;remote:boolean;left:boolean};
type Driver=Vehicle&{physics:ReturnType<typeof vehiclePhysics>};
export function cruise({ground,blocks,body,sound,notify,room,active,changed}:Host){
 const pool=motorpool(ground,blocks);
 const lot=new Map<number,Vehicle>();
 for(const id of pool.ids){
  const kind=ground.pieces[id].part.automobile!;
  lot.set(id,{car:{...pool.rig.spec(id).rest},kind,timer:0,spin:0,driver:null,remote:false,left:true});
 }
 let mine:Driver|undefined,request=0,waiting=false,exterior=false;
 let special=false;
 let brake=false,accelerator=0,gas=0,slip=0,horn=0,impact=0;
 let pan=0,tilt=0,settle=0,chase=0;
 const vec=new Vector3(),target=new Vector3(),seatPoint=new Vector3(),offset=new Vector3(),start=new Vector3(),rotate=new Euler();
 const driverSeat=(car:VehiclePose,point:Vector3)=>{
  const s=pool.rig.seat(car.id);
  const local=mine?.car.id===car.id?mine.physics:null;
  rotate.set(local?.pitch??0,car.yaw,local?.roll??0,'YXZ');
  return point.set(s.x,s.y,s.z).applyEuler(rotate).add(vec.set(car.x,car.y,car.z));
 };
 function onFoot(car:VehiclePose,side:number,z:number){
  const c=cos(car.yaw),s=sin(car.yaw);
  const x=car.x+c*side+s*z,depth=car.z-s*side+c*z;
  const y=ground.footHeight(x,depth,car.y);
  const point={x,y,z:depth};
  return abs(y-car.y)<.64&&ground.safe(point,true)?point:undefined;
 }
 function find(){
  if(mine||body.swimming||!body.grounded||ground.mounting(body))return;
  let found:Vehicle|undefined,best=3.68;
  for(const entry of lot.values()){
   const p=entry.car;
   if(ground.pieces[p.id].dead||abs(body.y-p.y)>1.04||abs(p.speed)>1)continue;
   const d=dist(body,p);
   if(d>best)continue;
   const from=vec.set(body.x,body.y+1.1,body.z);
   offset.set(p.x-body.x,p.y+.88-from.y,p.z-body.z);
   const length=offset.length();
   if(ground.ray(from,offset.normalize(),length,'aim',o=>o.id!==p.id&&o.part.carrier!==p.id&&o.part.solid!==false).item)continue;
   found=entry;best=d;
  }
  return found;
 }
 function place(){
  if(!mine)return;
  const p=mine.car;
  driverSeat(p,seatPoint);
  body.x=seatPoint.x;body.y=p.y;body.z=seatPoint.z;
  body.vx=body.vy=body.vz=0;body.grounded=true;body.swimming=false;
 }
 function mount(entry:Vehicle){
  const p=entry.car;
  entry.left=!!onFoot(p,1.67,-.29);
  entry.remote=false;entry.timer=.94;
  mine=Object.assign(entry,{physics:vehiclePhysics(ground,pool.rig.spec(p.id),special&&entry.kind==='kuga')});
  exterior=false;pan=0;tilt=-.127;settle=chase=0;
  start.set(body.x,body.y+1.57,body.z);
  offset.set(1.48,1.48,-.35).applyAxisAngle(up,p.yaw).add(vec.set(p.x,p.y,p.z));
  if(!entry.left||start.distanceTo(offset)>1.58)start.copy(driverSeat(p,seatPoint));
  sound.emit('door',undefined,.43);
  place();changed(wrap(p.yaw+PI),tilt);
 }
 const up=new Vector3(0,1,0);
 async function reserve(entry:Vehicle,power=false){
  special=power;
  const session=room(),id=++request;
  if(!session){mount(entry);return}
  waiting=true;
  const result=await session.takeVehicle(entry.car).catch(()=>null);
  if(id===request)waiting=false;
  if(!result){if(id===request)notify('Este coche ya está ocupado');return}
  if(id!==request||session!==room()||!active()||ground.pieces[result.id].dead||!power&&dist(body,result)>4.4){
   session.park(result);return;
  }
  Object.assign(entry.car,result);mount(entry);
 }
 function enter(){
  if(waiting)return true;
  const entry=find();
  if(!entry)return false;
  if(entry.driver){notify('Este coche ya está ocupado');return true}
  void reserve(entry);return true;
 }
 function release(){
  brake=false;accelerator=0;gas=slip=0;horn=0;
  if(waiting){request++;waiting=false}
 }
 function exit(forced=false){
  release();
  if(!mine)return;
  const old=mine,p=old.car;
  const step=onFoot(p,1.72,-.29),landing=step??onFoot(p,-1.72,-.29)??onFoot(p,0,-3.04);
  old.left=!!step;old.timer=forced?0:.91;
  p.speed=0;p.lights&=1;old.driver=null;
  room()?.park(p);
  pool.apply(p,0,0,old.spin,false,0);
  mine=undefined;sound.motor();
  if(!forced)sound.emit('door',undefined,.41,1.14);
  ground.recover(body,landing??p);
  changed(wrap(p.yaw+PI),-.1);
 }
 function reset(){
  exit(true);pool.reset();
  for(const [id,e] of lot){e.car={...pool.rig.spec(id).rest};e.timer=e.spin=0;e.remote=false;e.driver=null}
 }
 function step(dt:number,forward:number,steer:number,keyBrake:boolean){
  if(!mine)return;
  const {car:p,physics}=mine;
  gas=clamp(accelerator||forward,-1,1);
  if(mine.timer>.36){place();return}
  const reverse=special&&mine.kind==='school'?-1:1;
  physics.step(p,dt,gas*reverse,clamp(steer,-1,1)*reverse,keyBrake||brake);
  if(physics.impact>.02&&impact<=0){
   sound.emit('impact',undefined,min(.92,physics.impact+.14),.74);
   impact=.26;
  }
  mine.spin=physics.spin;
  slip=min(1,(keyBrake||brake?abs(p.speed)/7:0)+max(0,abs(p.steer*p.speed)-8)*.16);
  place();
 }
 function door(e:Vehicle){
  const t=.94-e.timer;
  return !e.left||e.timer<=0?0:ease(t/.245)*ease(e.timer/.311);
 }
 function network(now:number,dt:number){
  const session=room();
  if(mine&&(ground.pieces[mine.car.id].dead||session&&session.driving!==mine.car.id)){
   exit(true);notify('Has salido del vehículo');
  }
  for(const next of session?.vehicles(now)??[]){
   const entry=lot.get(next.id);
   if(!entry||entry===mine)continue;
   if(next.driver===session?.playerId&&session?.driving===next.id){
    if(!waiting&&active()&&!mine&&!ground.pieces[next.id].dead){
     Object.assign(entry.car,next);mount(entry);
    }else if(!waiting)session.park(next);
    continue;
   }
   const p=entry.car;
   if(next.driver!==entry.driver)entry.timer=.94;
   if(next.lights&4&&!(p.lights&4))sound.emit('horn',next,.5);
   entry.remote=true;entry.driver=next.driver;
   entry.spin+=dt*next.speed/pool.rig.spec(next.id).radius;
   Object.assign(p,next);
  }
  for(const e of lot.values()){
   if(e===mine||!e.remote&&e.timer<=0)continue;
   e.timer=max(0,e.timer-dt);
   pool.apply(e.car,0,0,e.spin,!!e.driver,door(e));
   if(!e.driver&&e.timer===0)e.remote=false;
  }
 }
 function frame(dt:number,playing:boolean){
  if(!mine)return;
  const {car:p,physics,kind}=mine;
  horn=max(0,horn-dt);impact=max(0,impact-dt);
  if(!horn)p.lights&=~4;
  mine.timer=max(0,mine.timer-dt);
  room()?.drive(p);
  pool.apply(p,physics.pitch,physics.roll,mine.spin,true,door(mine));
  if(playing)sound.motor({rpm:motorSpeed(p.speed,gas).rpm,speed:p.speed,gas,slip,car:kind==='kuga'?1:kind==='occasion'?2:0});
  else sound.motor();
  if(settle>0)settle-=dt;
  else if(abs(p.speed)>1){
   pan=MathUtils.damp(pan,0,4.4,dt);tilt=MathUtils.damp(tilt,-.127,3.8,dt);
  }
  return {yaw:wrap(p.yaw+PI+pan),pitch:tilt};
 }
 function pilot(model:ReturnType<typeof figure>,dt:number,time:number,id?:string){
  const entry=id?[...lot.values()].find(e=>e.driver===id&&e!==mine):mine;
  if(!entry||ground.pieces[entry.car.id].dead)return false;
  const p=entry.car;
  driverSeat(p,model.root.position);
  model.root.rotation.y=p.yaw+PI;
  model.pilot(dt,p.steer,time,entry.kind);
  return true;
 }
 function cameraView(camera:PerspectiveCamera,here:Vector3,right:Vector3,dt:number,photo:boolean,angle:number){
  if(!mine)return false;
  const {car:p,physics}=mine;
  const around=photo||exterior;
  const yaw=p.yaw+PI+pan+(photo?angle:0);
  camera.fov=around?65:74+min(5,abs(p.speed)*.23);
  camera.near=around?.055:.031;
  right.set(cos(yaw),0,-sin(yaw));
  driverSeat(p,here);
  if(!around){
   camera.position.copy(start).lerp(here,ease((.75-mine.timer)/.46));
   camera.rotation.set(tilt-physics.pitch*.74,yaw,-physics.roll*.54,'YXZ');
   return false;
  }
  // Start the spring arm over the car. Ignore only parts of our own chassis.
  target.set(p.x,p.y+1.29,p.z);
  const tiltOut=clamp(tilt,-.95,.49);
  const reach=photo?6.72:6.11+abs(p.speed)*.044;
  offset.set(sin(yaw)*cos(tiltOut),-sin(tiltOut)+.258,cos(yaw)*cos(tiltOut)).normalize();
  const wall=ground.ray(target,offset,reach+.18,'camera',o=>o.id!==p.id&&o.part.carrier!==p.id).length-.18;
  chase=chase===0?min(reach,wall):min(wall,MathUtils.damp(chase,reach,5.9,dt));
  if(chase<2.34){
   camera.position.copy(here);camera.rotation.set(tilt,yaw,0,'YXZ');
   camera.near=.031;return false;
  }
  camera.position.copy(target).addScaledVector(offset,chase);
  camera.position.y=max(camera.position.y,ground.floor(camera.position.x,camera.position.z,camera.position.y)+.41);
  if(!photo)target.addScaledVector(vec.set(-sin(yaw),0,-cos(yaw)),1.44);
  camera.lookAt(target);return true;
 }
 return {
  get drivingId(){return mine?.car.id},
  get driving(){return !!mine},
  summon(kind:Model){
   const e=[...lot.values()].find(c=>c.kind===kind);
   if(!e||ground.pieces[e.car.id].dead){notify('Repara el coche antes de conducir');return}
   if(e.driver||waiting){notify('Este coche está ocupado');return}
   void reserve(e,true);
  },
  find,enter,exit,release,reset,network,step,frame,pilot,cameraView,
  look(x:number,y:number){pan=wrap(pan+x);tilt=clamp(tilt+y,-1.06,.78);settle=1.04},
  control(key:string,down:boolean){
   if(!mine)return;
   if(key==='leap'){brake=down;return}
   if(key==='gas'||key==='reverse'){accelerator=down?(key==='gas'?1:-1):0;return}
   if(!down)return;
   const p=mine.car;
   if(key==='lever'){exit();return}
   if(key==='focus'){exterior=!exterior;pan=0;tilt=-.127;chase=0;return}
   if(key==='hello'||key==='pulse'){
    if(horn<=0){p.lights|=4;horn=.4;sound.emit('horn',undefined,.38)}
   }
   if(key==='grab'){p.lights^=1;sound.hit('light',0,.38)}
  },
  panel():Dashboard|undefined{
   if(!mine)return;
   const p=mine.car;
   return {name:special?(mine.kind==='school'?'Ágora · Invertido':'Kuga · Turbo'):names[mine.kind],speed:Math.round(abs(p.speed)*3.6),...motorSpeed(p.speed,gas),lights:!!(p.lights&1),brake:!!(p.lights&10),exterior};
  }
 }
}
