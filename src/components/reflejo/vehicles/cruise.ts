import {Euler,Vector3,MathUtils} from 'three';
import type {PerspectiveCamera} from 'three';
import {clamp,dist,type Body,type Ground} from '../ground';
import type {VehiclePose,RoomClient} from '../network/types';
import type {instrument} from '../sound';
import type {structures} from '../materials';
import type {figure} from '../figures';
import {board} from '../figures/pilot';
import {motorpool} from './motorpool';
import {dutyVehicle,dutyStart,type Duty,type DutyStart} from './duty';
import {bikeLean} from './motorcycles';
import {vehiclePhysics} from './physics';
import {tankSize,consume} from './fuel';
import {isPatrol} from './pursuit';
import {speedCushions} from './speed-cushions';
import {services} from '../transit/signs';
import {models,decodeStyle,encodeStyle,rideHeight,type Tuning} from './custom/catalog';
import type {Parking} from '../checkpoint';
import {compactCar} from '../network/fleet';
import {modelIndex,trafficSpec,trafficSeat} from './traffic-physics';
import {breakdown} from './damage';
import {approach,takeover} from './takeover';
import type {Target} from './force-impact';
import type {VehicleSpec} from './assembly';

type Model=NonNullable<Ground['pieces'][number]['part']['automobile']>;
const names={school:'Ágora · Golf',kuga:'Autos RS · Kuga',occasion:'Autos RS · Audi Q2',motorcycle:'Moto · 650'};
const {abs,min,max,cos,sin,PI}=Math;
const wrap=(v:number)=>Math.atan2(sin(v),cos(v));
const ease=(t:number)=>{const a=clamp(t,0,1);return a*a*(3-2*a)};
export type Dashboard={fuel?:number;name:string;speed:number;gear:string;rpm:number;lights:boolean;brake:boolean;exterior:boolean;damage:number;broken:boolean;repair:number;repairBlocked:boolean;nitro:number;tyres:number;drift:number;burning:boolean;stalled:boolean};
export const motorSpeed=(v:number,gas:number)=>{
 const speed=abs(v);
 const ratio=v<-.1?0:speed<7?0:speed<13?1:speed<20?2:speed<28?3:4;
 const rpm=clamp(815+speed*[643,372,253,184,141][ratio]+abs(gas)*425,810,6950);
 return {rpm,gear:v<-.1?'R':speed<.1?'N':String(ratio+1)};
};
export type Ride={
 impact?(id:number,vx:number,vz:number,yawRate:number):void;
 cockpit?(id?:number,rpm?:number):void;
 returnToRoute?(id:number):void;
 motion(id:number):VehiclePose|undefined;
 pose(pose:VehiclePose,pitch:number,roll:number,spin:number,driven:boolean,door:number,rearSpin?:number,suspension?:readonly number[],flat?:boolean):void;
 reset():void;
};
type Host={
 mobile?:boolean;
 ride?:Ride;scene?:import('three').Scene;
 ambient?:{ambient():Iterable<Target>;withdrawAmbient(id:number):Omit<VehiclePose,'id'>|undefined};
 workshop?:Pick<ReturnType<typeof import('../workshop').workshop>,'crash'>;
 ground:Ground;blocks:ReturnType<typeof structures>;body:Body;sound:Pick<ReturnType<typeof instrument>,'emit'|'hit'|'motor'> & {voices?:Pick<ReturnType<typeof instrument>['voices'],'signal'>};
 notify:(label:string)=>void;room:()=>RoomClient|null;
 active:()=>boolean;changed:(yaw:number,pitch:number)=>void;
};
type Vehicle={car:VehiclePose;index?:number;bus:boolean;spec:VehicleSpec;kind:Model;timer:number;spin:number;driver:string|null;remote:boolean;left:boolean};
type Driver=Vehicle&{physics:ReturnType<typeof vehiclePhysics>};
type Candidate=Vehicle&{ambientId?:number};
type Position=Pick<VehiclePose,'x'|'z'>;
export function cruise({ground,blocks,body,sound,notify,room,active,changed,scene,workshop,ride,ambient,mobile}:Host){
 let duty:ReturnType<typeof dutyVehicle>,dutyTime=0;
 const effects=scene?breakdown(scene,blocks):undefined;
 const cushions=scene?speedCushions(scene):undefined;
 const wear=new Map<number,number>();
 let racing=false,pursuing=false,rivals:readonly VehiclePose[]=[];
 let repair=0,duration=0;
 const pool=motorpool(ground,blocks);
 const lot=new Map<number,Vehicle>();
 const impounded=new Set<number>();
 const stolenCars=new Set<number>();
 const tanks=new Map<number,number>();
 let last:Vehicle|undefined;
 const level=(p:VehiclePose)=>tanks.get(p.id)??tankSize;
 let carHits=0,pedestrianHits=0;
 const recentHits=new Map<number,number>();
 for(const id of pool.ids){
  const kind=ground.pieces[id].part.automobile!;
  const spec=pool.rig.spec(id);
  lot.set(id,{car:{...spec.rest},bus:false,spec,kind,timer:0,spin:0,driver:null,remote:false,left:true});
 }
 if(ride)for(const {part,id} of ground.pieces){
  const index=part.traffic;
  if(index===undefined)continue;
  const initial=ride.motion(id)??{id,x:part.x,y:part.y-part.h*.5-(index<5?.269:.17),z:part.z,yaw:part.ry??0,speed:0,steer:0,lights:0};
  const spec=trafficSpec(initial,index);
  lot.set(id,{car:{...spec.rest},index,bus:index<5,spec,kind:'occasion',timer:0,spin:0,driver:null,remote:false,left:true});
 }
 function apply(e:Vehicle,pitch:number,roll:number,driven:boolean,open:number){
  const local=e===mine&&driven?mine.physics:undefined;
  const rear=local?.rearSpin??e.spin;
  const lift=(local??pushed.get(e))?.lift??0;
  const pose=lift?{...e.car,y:e.car.y+lift}:e.car;
  const flat=(wear.get(e.car.id)??0)>=1;
  if(duty&&e===duty.entry)duty.apply(pose,pitch,roll,driven,open,driven&&!exterior,dutyTime,flat);
  else if(e.index===undefined)pool.apply(pose,pitch,roll,e.spin,driven,open,rear,local?.suspension,flat);
  else ride?.pose(pose,pitch,roll,e.spin,driven,open,rear,local?.suspension,flat);
 }
 let mine:Driver|undefined,request=0,waiting=false,exterior=false;
 const pushed=new Map<Vehicle,ReturnType<typeof vehiclePhysics>>();
 function transferImpact(id:number,vx:number,vz:number,yawRate:number){
  const e=lot.get(id);
  if(!e||e===mine||e.remote||e.driver||impounded.has(id)||ground.pieces[id].dead)return;
  if(ride?.motion(id)){ride.impact?.(id,vx,vz,yawRate);return}
  // Parked vehicles in a room are owned by the server, not the colliding peer.
  if(room())return;
  const physics=pushed.get(e)??vehiclePhysics(ground,e.spec);
  physics.impulse(e.car,vx,vz,yawRate,true);
  e.car.damage=min(1,(e.car.damage??0)+max(0,Math.hypot(vx,vz)-1.5)*.021);
  pushed.set(e,physics);
 }
 function settleCars(dt:number){
  for(const [e,physics] of pushed){
   if(e===mine||e.remote||e.driver||ground.pieces[e.car.id].dead||room()){pushed.delete(e);continue}
   physics.traffic(e.car,e.car.x>350?ambient?.ambient():undefined,rivals);
   physics.step(e.car,dt,0,0,true);
   e.spin=physics.spin;
   if(!physics.sliding&&abs(e.car.speed)<.02){
    e.car.speed=0;e.car.lights&=1;pushed.delete(e);
   }
   apply(e,physics.pitch,physics.roll,false,0);
  }
 }
 let transfer:ReturnType<typeof takeover>|undefined;
 let special=false,lastModel=0;
 const model=(e?:Vehicle)=>e?.index===undefined?-1:modelIndex(e.index);
 const owned=new Map<number,number>();
 let brake=false,accelerator=0,gas=0,slip=0,horn=0,impact=0;
 let pan=0,tilt=0,settle=0,chase=0;
 const vec=new Vector3(),target=new Vector3(),seatPoint=new Vector3(),offset=new Vector3(),start=new Vector3(),rotate=new Euler();
 const driverSeat=(car:VehiclePose,point:Vector3)=>{
  const index=lot.get(car.id)?.index;
  const s=duty?.entry.car.id===car.id?duty.seat:index===undefined?pool.rig.seat(car.id):trafficSeat(index);
  const local=mine?.car.id===car.id?mine.physics:null;
  const lean=local?.roll??(lot.get(car.id)?.spec.motorcycle?bikeLean(car.speed,car.steer):0);
  rotate.set(local?.pitch??0,car.yaw,lean,'YXZ');
  const suspension=index!==undefined&&index>=5?rideHeight(car.tuning):0;
  return point.set(s.x,s.y+suspension,s.z).applyEuler(rotate).add(vec.set(car.x,car.y+(local?.lift??0),car.z));
 };
 function onFoot(car:VehiclePose,side:number,z:number){
  const c=cos(car.yaw),s=sin(car.yaw);
  const x=car.x+c*side+s*z,depth=car.z-s*side+c*z;
  const y=ground.footHeight(x,depth,car.y);
  const point={x,y,z:depth};
  return abs(y-car.y)<.64&&ground.safe(point,true)?point:undefined;
 }
 function autonomous(e:Vehicle){
  return !e.bus&&!e.driver&&!e.remote&&e.index!==undefined&&!impounded.has(e.car.id)&&!!ride?.motion(e.car.id);
 }
 function donor(){
  let spare:Vehicle|undefined;
  for(const entry of lot.values()){
   if(!autonomous(entry)||ground.pieces[entry.car.id].dead||dist(body,entry.car)<170)continue;
   if(model(entry)===1)return entry;
   if(!spare||model(entry)===3)spare=entry;
  }
  return spare;
 }
 function find(facing?:number):Candidate|undefined{
  if(mine||body.swimming||!body.grounded||ground.mounting(body))return;
  if(duty){
   const entry=duty.entry,p=entry.car;
   if(dist(body,p)<3.7&&abs(body.y-p.y)<1.07){
    const from=vec.set(body.x,body.y+1.1,body.z);
    offset.set(p.x-body.x,p.y+.88-from.y,p.z-body.z);
    const length=offset.length();
    if(!ground.ray(from,offset.normalize(),length,'aim',o=>o.id!==p.id&&o.part.solid!==false).item)return entry;
   }
  }
  let found:Candidate|undefined,best=3.68;
  for(const entry of lot.values()){
   const p=entry.car;
   if(impounded.has(p.id))continue;
   const autonomous=entry.index===undefined?undefined:ride?.motion(p.id);
   if(autonomous)Object.assign(p,autonomous);
   if(ground.pieces[p.id].dead||abs(body.y-p.y)>1.04||!autonomous&&abs(p.speed)>1)continue;
   const dx=body.x-p.x,dz=body.z-p.z;
   const along=entry.bus?clamp(dx*sin(p.yaw)+dz*cos(p.yaw),-2.12,3.98):0;
   const x=p.x+along*sin(p.yaw),z=p.z+along*cos(p.yaw);
   const d=Math.hypot(body.x-x,body.z-z);
   if(d>best)continue;
   // At shop entrances the same action opens the storefront. A passing
   // vehicle behind the player must never intercept that action.
   if(facing!==undefined&&entry.index!==undefined&&((body.x-x)*sin(facing)+(body.z-z)*cos(facing))<d*.36)continue;
   const from=vec.set(body.x,body.y+1.1,body.z);
   offset.set(x-body.x,p.y+.88-from.y,z-body.z);
   const length=offset.length();
   if(ground.ray(from,offset.normalize(),length,'aim',o=>o.id!==p.id&&o.part.carrier!==p.id&&o.part.solid!==false).item)continue;
   found=entry;best=d;
  }
  if(ambient&&scene&&ride&&body.x>350&&!room()){
   for(const t of ambient.ambient()){
    if(t.bus||abs(body.y-t.y)>1.04)continue;
    const dx=body.x-t.x,dz=body.z-t.z;
    const d=Math.hypot(dx,dz);
    if(d>best||facing!==undefined&&dx*sin(facing)+dz*cos(facing)<d*.36)continue;
    const from=vec.set(body.x,body.y+1.1,body.z);
    offset.set(-dx,t.y+.88-from.y,-dz);
    const length=offset.length();
    if(ground.ray(from,offset.normalize(),length,'aim',o=>o.part.solid!==false).item)continue;
    const slot=donor();
    if(!slot)break;
    found={...slot,ambientId:t.id,car:{...slot.car,x:t.x,y:t.y,z:t.z,yaw:t.yaw}};
    best=d;
   }
  }
  return found;
 }
 function prompt(facing?:number){
  const entry=find(facing);
  if(!entry||entry.driver)return;
  return autonomous(entry)?'Robar coche':'Conducir';
 }
 function place(){
  if(!mine)return;
  const p=mine.car;
  driverSeat(p,seatPoint);
  body.x=seatPoint.x;body.y=p.y;body.z=seatPoint.z;
  body.vx=body.vy=body.vz=0;body.grounded=true;body.swimming=false;
 }
 function mount(entry:Vehicle,path?:ReturnType<typeof approach>){
  pushed.delete(entry);
  const p=entry.car;
  if(path)stolenCars.add(p.id);
  if(!entry.bus&&!entry.spec.motorcycle&&entry!==duty?.entry)last=entry;
  repair=0;
  if(model(entry)>=0){
   lastModel=model(entry);
   owned.delete(lastModel);owned.set(lastModel,p.id);
  }
  entry.left=!entry.bus&&!entry.spec.motorcycle&&!!onFoot(p,1.67,-.29);
  entry.remote=false;entry.timer=path?0:.94;
  mine=Object.assign(entry,{physics:vehiclePhysics(ground,entry.spec,special&&entry.kind==='kuga',workshop?.crash)});
  mine.physics.setWear(wear.get(p.id)??0);
  mine.physics.setRacing(racing);
  mine.physics.velocities(id=>ride?.motion(id)??lot.get(id)?.car,transferImpact);
  if(entry.index!==undefined){
   p.speed=0;
   apply(entry,0,0,true,0);
  }
  exterior=entry===duty?.entry;pan=0;tilt=-.127;settle=chase=0;
  start.set(body.x,body.y+1.57,body.z);
  offset.set(1.48,1.48,-.35).applyAxisAngle(up,p.yaw).add(vec.set(p.x,p.y,p.z));
  if(!entry.left||start.distanceTo(offset)>1.58)start.copy(driverSeat(p,seatPoint));
  if(entry===duty?.entry){
   entry.timer=0;tilt=-.19;apply(entry,0,0,true,0);
   if(entry.spec.motorcycle)sound.hit('light',0,.38);
   else sound.emit('door',undefined,.43);
  }else if(entry.spec.motorcycle){
   exterior=true;entry.timer=.29;tilt=-.19;
   apply(entry,0,0,true,0);
   sound.hit('light',0,.38);
  }else if(path&&scene&&entry.index!==undefined){
   transfer=takeover(scene,ground,p,entry.index,path);
  }else sound.emit('door',undefined,.43);
  place();changed(wrap(p.yaw+PI),tilt);
 }
 const up=new Vector3(0,1,0);
 function startDuty(kind:Duty,start: DutyStart=dutyStart(kind,body)){
  if(mine||duty||waiting||transfer||racing||pursuing||body.swimming)return false;
  const traffic=Array.from(ambient?.ambient()??[]);
  const peers=room()?.sample(performance.now())??[];
  duty=dutyVehicle(ground,scene,kind,start,(x,z)=>
   traffic.some(p=>Math.hypot(x-p.x,z-p.z)<(p.bus?8:4.7))||
   peers.some(p=>p.online&&Math.hypot(x-p.pose.x,z-p.pose.z)<4.8),mobile,blocks.probe);
  if(!duty)return false;
  special=false;dutyTime=0;release();mount(duty.entry);
  return true;
 }
 function endDuty(){
  if(!duty)return;
  if(mine===duty.entry)exit(true);
  wear.delete(duty.entry.car.id);
  duty.dispose();duty=undefined;
 }
 async function reserve(entry:Vehicle,power=false,path?:ReturnType<typeof approach>){
  special=power;
  const session=room(),id=++request;
  if(!session){mount(entry,path);return}
  waiting=true;
  const result=await session.takeVehicle({...entry.car,speed:0}).catch(()=>null);
  if(id===request)waiting=false;
  if(!result||result.id!==entry.car.id||result.driver!==session.playerId||session.driving!==result.id){
   if(id===request)notify('Este coche ya está ocupado');return;
  }
  if(id!==request||session!==room()||!active()||impounded.has(result.id)||ground.pieces[result.id].dead||!power&&dist(body,result)>(entry.bus?8.5:entry.index===undefined?4.4:6)){
   session.park(result);return;
  }
  // The room may have moved the car, or another driver may have parked
  // it while this claim was pending. Never act out ejecting a human.
  if(path){
   if(!autonomous(entry))path=undefined;
   else{
    path=approach(ground,body,result,entry.spec);
    if(!path){session.park(result);notify('Puerta del conductor bloqueada');return}
   }
  }
  Object.assign(entry.car,result);mount(entry,path);
 }
 function enter(facing?:number){
  if(waiting||transfer)return true;
  const entry=find(facing);
  if(!entry)return false;
  if(entry===duty?.entry){special=false;mount(entry);return true}
  if(entry.driver){notify('Este coche ya está ocupado');return true}
  if(!scene||!autonomous(entry)){void reserve(entry);return true}
  const path=approach(ground,body,entry.car,entry.spec);
  if(!path){notify('Puerta del conductor bloqueada');return true}
  if(entry.ambientId!==undefined){
   const current=lot.get(entry.car.id),p=entry.car;
   if(!current||room()||!vehiclePhysics(ground,entry.spec).free(p.x,p.z,p.yaw,p.y)){
    notify('No hay espacio para detener el coche');return true;
   }
   const source=ambient?.withdrawAmbient(entry.ambientId);
   if(!source)return false;
   Object.assign(current.car,source);
   void reserve(current,false,path);
  }else void reserve(entry,false,path);
  return true;
 }
 function release(){
  brake=false;accelerator=0;gas=slip=0;horn=0;
  if(waiting){request++;waiting=false}
 }
 function exit(forced=false,officer?:Position){
  if((transfer||mine?.physics.rolling)&&!forced)return;
  transfer?.dispose();transfer=undefined;
  release();
  if(!mine)return;
  const old=mine,p=old.car;
  repair=0;
  const side=old.spec.motorcycle?.99:1.72;
  const step=old.bus?undefined:onFoot(p,side,-.29);
  let landing=old.bus?onFoot(p,-2.047,3.85)??onFoot(p,-2.047,-.56)??onFoot(p,2.047,3.85)??onFoot(p,0,-5.61):
   step??onFoot(p,-side,-.29)??onFoot(p,0,old.spec.motorcycle?-1.84:-3.04);
  if(officer&&(!landing||dist(landing,officer)<.85)){
   const door=old.bus?2.047:side;
   for(const z of [-1.52,1.12,-.29]){
    const point=onFoot(p,door,z)??onFoot(p,-door,z);
    if(point&&dist(point,officer)>=.85){landing=point;break}
   }
  }
  old.left=!!step&&!old.spec.motorcycle;old.timer=forced||old.spec.motorcycle?0:.91;
  p.speed=0;p.lights&=1;old.driver=null;
  if(old!==duty?.entry)room()?.park(p);
  apply(old,0,0,false,0);
  ride?.cockpit?.();
  mine=undefined;sound.motor();
  if(!forced&&!old.spec.motorcycle)sound.emit('door',undefined,.41,1.14);
  ground.recover(body,landing??p);
  changed(wrap(p.yaw+PI),-.1);
 }
 function reset(){
  endDuty();
  pushed.clear();
  last=undefined;tanks.clear();
  stolenCars.clear();recentHits.clear();carHits=pedestrianHits=0;
  wear.clear();impounded.clear();rivals=[];racing=pursuing=false;cushions?.racing(false);
  exit(true);owned.clear();lastModel=0;special=false;pool.reset();ride?.reset();effects?.clear();
  for(const e of lot.values()){e.car={...e.spec.rest};e.timer=e.spin=0;e.remote=false;e.driver=null}
 }
 function step(dt:number,forward:number,steer:number,keyBrake:boolean){
  if(!mine)return;
  if(transfer){place();return}
  const {car:p,physics}=mine;
  gas=clamp(accelerator||forward,-1,1);
  if(mine.timer>.36){place();return}
  if(repair>0){
   gas=0;
   repair+=dt/duration;
   if(repair>=1){
    repair=0;p.damage=0;physics.setWear(0);wear.delete(p.id);
    sound.hit('restore');notify('Vehículo reparado');
   }
  }
  const reverse=special&&mine.kind==='school'?-1:1;
  const before=p.damage??0;
  const onDuty=mine===duty?.entry;
  const diesel=!onDuty&&!mine.bus&&!mine.spec.motorcycle;
  if(diesel&&level(p)<=0)gas=0;
  const rubber=physics.tyres,hot=physics.burning;
  physics.traffic(p,p.x>350?ambient?.ambient():undefined,onDuty&&duty?duty.collide(rivals):rivals);
  physics.step(p,dt,gas*reverse,clamp(steer,-1,1)*reverse,keyBrake||brake||repair>0,pursuing);
  if(diesel&&!physics.stalled&&before<1&&level(p)>0){
   const start=level(p);
   const fuel=max(0,start-consume(p.speed,gas,physics.burnout,physics.nitro>0,min(dt,.1)));
   if(fuel!==start)tanks.set(p.id,fuel);
   if(!fuel){physics.cutPower();notify('Sin gasóleo · Acércate a un surtidor');}
   else if(start>=6&&fuel<6)notify('Reserva · Quedan 6 litros de gasóleo');
  }
  for(const [id,left] of recentHits)if(left<=dt)recentHits.delete(id);else recentHits.set(id,left-dt);
  const struck=physics.target;
  if(struck?.part.automobile&&!isPatrol(struck.id)&&physics.impactSpeed>2.1){
   if(onDuty)duty?.score(struck.id,physics.impactSpeed);
   else{
    if(!recentHits.has(struck.id))carHits++;
    recentHits.set(struck.id,1.15);
   }
  }
  if(physics.tyres!==rubber)wear.set(p.id,physics.tyres);
  if(physics.tyres>=1&&rubber<1){
   const back=mine.spec.wheelbase*.5;
   effects?.hit(vec.set(p.x-sin(p.yaw)*back,p.y+.32,p.z-cos(p.yaw)*back),.78);
   sound.emit('impact',undefined,.81,1.44);notify('Neumáticos reventados · Detente para reparar');
  }else if(physics.burning&&!hot)notify('¡Neumáticos ardiendo! Suelta el freno de mano');
  if((p.damage??0)>before){
   effects?.hit(physics.strike,physics.impact);
   if(p.damage===1)notify(nearPatrol(p)?'Avería · Patrulla cerca':'Avería · Para y pulsa Reparar');
   else if(before<.62&&(p.damage??0)>=.62)notify('Motor dañado · Potencia reducida');
  }
  if(physics.impact>.02&&impact<=0){
   sound.emit('impact',undefined,min(.92,physics.impact+.14),.74);
   impact=.26;
  }
  mine.spin=physics.spin;
  slip=max(physics.drift,min(1,(keyBrake||brake?abs(p.speed)/7:0)+max(0,abs(p.steer*p.speed)-8)*.16));
  place();
 }
 function door(e:Vehicle){
  const t=.94-e.timer;
  return (!e.left&&!e.bus)||e.timer<=0?0:ease(t/.245)*ease(e.timer/.311);
 }
 function network(now:number,dt:number){
  const session=room();
  if(mine&&mine!==duty?.entry&&(ground.pieces[mine.car.id].dead||session&&session.driving!==mine.car.id)){
   exit(true);notify('Has salido del vehículo');
  }
  for(const next of session?.vehicles(now)??[]){
   const entry=lot.get(next.id);
   if(!entry||entry===mine)continue;
   if(next.driver===session?.playerId&&session?.driving===next.id){
    if(!waiting&&active()&&!mine&&!impounded.has(next.id)&&!ground.pieces[next.id].dead){
     Object.assign(entry.car,next);mount(entry);
    }else if(!waiting)session.park(next);
    continue;
   }
   const p=entry.car;
   if(next.driver!==entry.driver)entry.timer=.94;
   if(next.lights&4&&!(p.lights&4))sound.emit('horn',next,.5);
   entry.spin+=dt*next.speed/entry.spec.radius;
   if(entry.remote&&(next.damage??0)>(p.damage??0)+.03){
    const nose=entry.spec.length*.5*(next.speed<0?-1:1);
    effects?.hit(vec.set(next.x+sin(next.yaw)*nose,next.y+.6,next.z+cos(next.yaw)*nose),min(1,(next.damage!-(p.damage??0))*3));
   }
   entry.remote=true;entry.driver=next.driver;
   Object.assign(p,next);p.damage=next.damage??0;
  }
  for(const e of lot.values()){
   if(e===mine||!e.remote&&e.timer<=0)continue;
   e.timer=max(0,e.timer-dt);
   apply(e,0,e.spec.motorcycle?bikeLean(e.car.speed,e.car.steer):0,!!e.driver,door(e));
   if(!e.driver&&e.timer===0)e.remote=false;
  }
  for(const id of impounded){
   const e=lot.get(id)!;
   if(dist(body,e.car)<=180)continue;
   impounded.delete(id);
   // The server retains one authoritative pose per vehicle in a room.
   // Never respawn a local copy of a parked or newly occupied shared car.
   if(session)continue;
   e.spin=0;
   e.car={...e.spec.rest,damage:0,tuning:undefined};
   if(e.index!==undefined&&ride?.returnToRoute){
    tanks.delete(id);
    ride.returnToRoute(id);
   }
   else apply(e,0,0,false,0);
  }
 }
 const revs=(p:VehiclePose)=>!level(p)||mine?.physics.stalled||repair>0||p.damage===1?0:mine?.physics.burnout?5910:motorSpeed(p.speed,gas).rpm;
 function frame(dt:number,playing:boolean){
  if(duty&&playing)dutyTime+=dt;
  if(playing&&pushed.size)settleCars(dt);
  if(effects){
   if(mine&&playing&&!transfer)effects.tyres(mine.car,mine.spec,mine.physics.drift,mine.physics.burning,dt);
   effects.tick(dt);
   for(const e of lot.values()){
    const p=ride?.motion(e.car.id)??e.car;
    const piece=ground.pieces[p.id];
    if(e.index===undefined&&piece.handDamage!==undefined&&!e.remote&&e!==mine)apply(e,0,0,false,door(e));
    const damage=Math.max(p.damage??0,piece.handDamage??0);
    if(damage>.283&&!piece.dead&&dist(p,body)<69)effects.smoke(damage===p.damage?p:{...p,damage},e.bus,dt);
   }
  }
  if(!mine)return;
  const {car:p,physics,kind}=mine;
  if(playing&&!transfer&&physics.drift>.42)sound.voices?.signal('drift');
  horn=max(0,horn-dt);impact=max(0,impact-dt);
  if(!horn)p.lights&=~4;
  mine.timer=max(0,mine.timer-dt);
  if(mine!==duty?.entry)room()?.drive(p);
  if(transfer&&playing){
   const before=transfer.door;
   const done=transfer.tick(dt);
   if(!before&&transfer.door)sound.emit('door',undefined,.43);
   if(before&&!transfer.door)sound.emit('door',undefined,.57,1.14);
   if(done){transfer.dispose();transfer=undefined}
  }
  apply(mine,physics.pitch,physics.roll,true,transfer?.door??door(mine));
  if(playing&&!transfer&&p.damage!==1&&repair===0&&!physics.stalled)sound.motor({bus:mine.bus,exterior,rpm:revs(p),speed:p.speed,gas:physics.nitro>0?1:gas,slip,car:kind==='kuga'?1:kind==='occasion'?2:0});
  else sound.motor();
  if(settle>0)settle-=dt;
  else if(abs(p.speed)>1){
   pan=MathUtils.damp(pan,0,4.4,dt);tilt=MathUtils.damp(tilt,-.127,3.8,dt);
  }
  return {yaw:wrap(p.yaw+PI+pan),pitch:tilt};
 }
 function pilot(model:ReturnType<typeof figure>,dt:number,time:number,id?:string){
  const entry=id?[...lot.values()].find(e=>e.driver===id&&e!==mine):mine;
  if(!entry||entry!==duty?.entry&&ground.pieces[entry.car.id].dead)return false;
  const p=entry.car;
  driverSeat(p,model.root.position);
  if(entry.spec.motorcycle){
   model.root.rotation.set(-rotate.x,p.yaw+PI,-rotate.z,'YXZ');
   model.pilot(dt,p.steer,time,'motorcycle');
   return true;
  }
  model.root.rotation.set(-rotate.x,p.yaw+PI,-rotate.z,'YXZ');
  model.pilot(dt,p.steer,time,entry.kind);
  if(!id)transfer?.player(model);
  return true;
 }
 function cameraView(camera:PerspectiveCamera,here:Vector3,right:Vector3,dt:number,photo:boolean,angle:number){
  if(!mine)return false;
  const {car:p,physics}=mine;
  const around=photo||exterior||physics.rolling;
  const custom=model(mine)!==-1;
  const yaw=p.yaw+PI+pan+(photo?angle:0);
  camera.fov=around?65:74+min(5,abs(p.speed)*.23);
  camera.near=around?.055:.031;
  right.set(cos(yaw),0,-sin(yaw));
  driverSeat(p,here);
  if(transfer){
   const visible=transfer.camera(camera,right);
   ride?.cockpit?.(visible?undefined:p.id);
   return visible;
  }
  if(!around){
   if(custom)ride?.cockpit?.(p.id,revs(p));
   camera.rotation.set(tilt-(physics.pitch+physics.grade)*.74-(custom?.069:0),yaw,-(physics.roll+physics.crossGrade)*.54,'YXZ');
   board(camera,start,here,mine.timer);
   return false;
  }
  // Start the spring arm over the car. Ignore only parts of our own chassis.
  target.set(p.x,p.y+(mine.bus?2.36:1.29),p.z);
  const tiltOut=clamp(tilt-physics.grade,-.95,.49);
  const reach=(mine.bus?5.06:mine.spec.motorcycle?-1.94:0)+(photo?6.72:6.11+abs(p.speed)*.044);
  offset.set(sin(yaw)*cos(tiltOut),-sin(tiltOut)+.258,cos(yaw)*cos(tiltOut)).normalize();
  const wall=ground.ray(target,offset,reach+.18,'camera',o=>o.id!==p.id&&o.part.carrier!==p.id).length-.18;
  chase=chase===0?min(reach,wall):min(wall,MathUtils.damp(chase,reach,5.9,dt));
  if(chase<(mine.bus?5.43:mine.spec.motorcycle?1.39:2.34)){
   if(custom)ride?.cockpit?.(p.id,revs(p));
   camera.position.copy(here);camera.rotation.set(tilt-(custom?.069:0),yaw,0,'YXZ');
   camera.near=.031;return false;
  }
  if(custom)ride?.cockpit?.();
  camera.position.copy(target).addScaledVector(offset,chase);
  camera.position.y=max(camera.position.y,ground.floor(camera.position.x,camera.position.z,camera.position.y)+.41);
  if(!photo)target.addScaledVector(vec.set(-sin(yaw),0,-cos(yaw)),1.44);
  camera.lookAt(target);return true;
 }
 // Distribute handovers along the kerb where the shop meets Ronda del Valle.
 // Reject blocked positions using the same oriented collider as driving.
 function delivery(e:Vehicle,seat:number){
  const physics=vehiclePhysics(ground,e.spec);
  const yaw=-.764,s=sin(yaw),c=cos(yaw);
  const slots=[0,5.72,-5.72,11.44,-11.44,17.16,-17.16,22.88,-22.88,28.6,-28.6,34.32,-34.32];
  for(let i=0;i<slots.length;i++){
   const shift=slots[(i+seat)%slots.length];
   for(const side of [1.79,1.35]){
    const x=3046.92+s*shift-c*side,z=-702.12+c*shift+s*side;
    const y=ground.surfaceHeight(x,z,0);
    if(!physics.free(x,z,yaw,y))continue;
    if(room()?.sample(performance.now()).some(a=>a.online&&Math.hypot(a.pose.x-x,a.pose.z-z)<2.57))continue;
    Object.assign(e.car,{x,y,z,yaw,speed:0,steer:0});
    return true;
   }
  }
  return false;
 }
 function pickup(m:number,preferred?:number){
  if(!Number.isInteger(m)||!models[m])return;
  const id=preferred??owned.get(m);
  const e=id===undefined?undefined:lot.get(id);
  if(e&&model(e)===m&&!e.driver&&!e.remote&&!impounded.has(e.car.id)&&!ground.pieces[e.car.id].dead)return e;
  return Array.from(lot.values()).find(v=>model(v)===m&&autonomous(v)&&!ground.pieces[v.car.id].dead);
 }
 function tune(m:number,style:Tuning,expected:number|null,preferred?:number){
  if(!Number.isInteger(m)||!models[m]||transfer||waiting||expected!==(mine?.car.id??null))return false;
  const e=mine??(!room()?pickup(m,preferred):undefined);
  if(!e||model(e)!==m||ground.pieces[e.car.id].dead)return false;
  if(mine&&preferred!==undefined&&mine.car.id!==preferred)return false;
  if(!mine&&!delivery(e,0))return false;
  if(!mine&&e.car.id!==preferred)Object.assign(e.car,{damage:0,lights:0});
  e.car.tuning=encodeStyle(style);
  stolenCars.delete(e.car.id);
  if(!mine){special=false;mount(e)}
  e.car.speed=0;
  exterior=true;pan=-.65;chase=0;settle=1.5;
  apply(e,0,0,true,0);
  room()?.drive(e.car);
  return true;
 }
 // The car stays at the arrest site with its original damage and collider.
 // A player can already be on foot, so identify it by ID, never by model.
 function impound(id:number,officer?:Position){
  const e=lot.get(id);
  if(!e||impounded.has(id))return;
  pushed.delete(e);
  if(mine===e)exit(true,officer);
  impounded.add(id);
  stolenCars.delete(id);
  wear.delete(id);
  if(owned.get(model(e))===id)owned.delete(model(e));
  if(e.driver||e.remote)return;
  e.timer=0;e.car.speed=0;e.car.lights&=1;
  apply(e,0,0,false,0);
 }
 function damageFromPatrol(amount:number,patrol?:Position){
  if(!mine||transfer||!Number.isFinite(amount)||amount<=0)return;
  repair=0;
  const {car:p,spec}=mine;
  const before=p.damage??0;
  if(before>=1)return;
  p.damage=before+amount>=1-1e-12?1:before+amount;
  if(amount>=.015){
   const c=cos(p.yaw),s=sin(p.yaw);
   const dx=patrol?patrol.x-p.x:-s*spec.length,dz=patrol?patrol.z-p.z:-c*spec.length;
   const side=clamp(dx*c-dz*s,-spec.width*.5,spec.width*.5);
   const along=clamp(dx*s+dz*c,-spec.length*.5,spec.length*.5);
   const strength=clamp(amount*4,.25,.92);
   effects?.hit(vec.set(p.x+c*side+s*along,p.y+.65,p.z-s*side+c*along),strength);
   if(impact<=0){sound.emit('impact',undefined,strength,.74);impact=.26}
  }
  if(p.damage>=1){
   p.speed=0;release();sound.motor();
  }
 }
 function nearPatrol(p:VehiclePose){
  return pursuing&&rivals.some(unit=>isPatrol(unit.id)&&abs(unit.y-p.y)<1.9&&dist(p,unit)<=12);
 }
 function parking():Parking{
  return {...(tanks.size?{tanks:[...tanks]}:{}),...(stolenCars.size?{stolen:[...stolenCars]}:{}),recent:Array.from(owned.values()),...(impounded.size?{impounded:[...impounded]}:{}),active:mine===duty?.entry?null:mine?.car.id??null,special, outside:exterior,cars:Array.from(lot.values())
   .filter(e=>e.index===undefined||!ride?.motion(e.car.id)).map(e=>compactCar(e.car))};
 }
 function loadGarage(data:Parking){
  if(room())return;
  for(const [id,litres] of data.tanks??[])if(lot.has(id))tanks.set(id,litres);
  for(const id of data.stolen??[])if(lot.has(id))stolenCars.add(id);
  for(const p of data.cars){
   const e=lot.get(p.id);
   if(!e)continue;
   e.car={...compactCar(p),speed:0,lights:p.lights&1};
   if(data.impounded?.includes(p.id))impounded.add(p.id);
   else if(model(e)>=0)owned.set(model(e),e.car.id);
   apply(e,0,0,false,0);
  }
  for(const id of data.recent??[]){
   const number=model(lot.get(id));
   if(number<0||impounded.has(id))continue;
   lastModel=number;owned.delete(number);owned.set(number,id);
  }
  const active=data.active!==null?lot.get(data.active):undefined;
  if(active&&!impounded.has(active.car.id)&&!ground.pieces[active.car.id].dead){
   special=data.special;mount(active);active.timer=0;exterior=data.outside;
  }
 }
 return {
  tanks,
  startDuty,endDuty,
  get duty(){return duty&&mine===duty.entry?duty.kind:undefined},
  get dutyPosition(){return duty?.entry.car},
  dutyTarget(pose?:VehiclePose,hit?:(id:number)=>void){duty?.pursue(pose,hit)},
  get dutyHits(){return duty?.hits??0},
  lastCar(){return !mine&&last&&!last.driver&&!last.remote&&!impounded.has(last.car.id)&&!ride?.motion(last.car.id)&&!ground.pieces[last.car.id].dead?last:undefined},
  locate(id:number,m:number){
   const e=lot.get(id);
   if(!e||model(e)!==m||impounded.has(id)||ground.pieces[id].dead||autonomous(e)||(e.car.damage??0)>=1)return;
   return e.car;
  },
  get stolen(){return !!mine&&stolenCars.has(mine.car.id)},
  get carHits(){return carHits},
  get pedestrianHits(){return pedestrianHits},
  reportPedestrian(id:number){if(mine?.car.id===id&&mine!==duty?.entry&&!transfer)pedestrianHits++},
  *patrolTraffic():Generator<Target>{
   for(const e of lot.values()){
    const id=e.car.id;
    if(e===mine||ground.pieces[id].dead)continue;
    const p=ride?.motion(id)??e.car;
    yield {id,x:p.x,y:p.y,z:p.z,yaw:p.yaw,w:e.spec.width,h:e.spec.height,d:e.spec.length,
      bus:e.bus,speed:p.speed,onImpact:(x,z,yaw)=>transferImpact(id,x,z,yaw)};
   }
  },
  *trafficLights(){
   if(duty)yield {car:duty.entry.car,half:duty.entry.spec.length*.5};
   for(const e of lot.values()){
    const car=ride?.motion(e.car.id)??e.car;
    if(car.x>350&&!ground.pieces[car.id].dead)yield {car,half:e.spec.length*.5};
   }
  },
  get model(){return transfer?-1:model(mine)},
  get taking(){return !!transfer},
  get selected(){return mine?model(mine):lastModel},
  get speed(){return abs(mine?.car.speed??0)},
  style(m:number){return decodeStyle((mine??(!room()?pickup(m):undefined))?.car.tuning,m)},
  tune,impound,damageFromPatrol,parking,loadGarage,
  stage(start:{x:number;z:number;yaw:number}){
   if(!mine||mine===duty?.entry||mine.bus||mine.spec.motorcycle||transfer||repair>0||mine.physics.tyres>=1||!level(mine.car))return false;
   const yaw=wrap(start.yaw+PI),s=sin(yaw),c=cos(yaw);
   const car=mine.car;
   const inspect=vehiclePhysics(ground,mine.spec);
   const others=Array.from(ambient?.ambient()??[]);
   for(const shift of [0,-5,-10]){
    for(const lane of [-1.17,1.17]){
     const x=start.x+s*shift+c*lane,z=start.z+c*shift-s*lane;
     const y=ground.surfaceHeight(x,z,0);
     if(!inspect.free(x,z,yaw,y)||others.some(p=>Math.hypot(p.x-x,p.z-z)<(p.bus?8:4.7)))continue;
     if(room()?.sample(performance.now()).some(a=>a.online&&Math.hypot(a.pose.x-x,a.pose.z-z)<4.8))continue;
     Object.assign(car,{x,y,z,yaw,speed:0,steer:0,lights:1});
     release();mount(mine);
     mine.timer=0;exterior=true;pan=0;tilt=-.18;
     apply(mine,0,0,true,0);room()?.drive(car);
     return true;
    }
   }
   return false;
  },
  deliver(seat:number){
   if(transfer||!mine||model(mine)<0||!delivery(mine,seat))return false;
   mount(mine);mine.timer=0;exterior=true;pan=-.32;
   room()?.drive(mine.car);
   return true;
  },
  dispose(){endDuty();release();if(transfer)exit(true);effects?.dispose();cushions?.dispose()},
  get vehicle(){return mine?.car},
  get vehicleLength(){return mine?.spec.length},
  get vehicleWidth(){return mine?.spec.width},
  get carOnly(){return !!mine&&mine!==duty?.entry&&!mine.bus&&!mine.spec.motorcycle&&!transfer},
  get stalled(){return mine?.physics.stalled??false},
  triggerNitro(){return !!mine&&!!level(mine.car)&&!transfer&&mine.timer<=.36&&repair===0&&mine.physics.triggerNitro(mine.car)},
  setRacing(active:boolean){racing=active;mine?.physics.setRacing(active);cushions?.racing(active)},
  setStalled(active:boolean){mine?.physics.setStalled(active);if(active&&mine){mine.car.speed=0;release();sound.motor()}},
  opponents(poses:readonly VehiclePose[],pursuit=false){
   rivals=poses;pursuing=pursuit;
   if(repair&&mine&&nearPatrol(mine.car)){
    repair=0;notify('Reparación interrumpida · Patrulla cerca');
   }
  },
  get drivingId(){return mine?.car.id},
  get driving(){return !!mine},
  summon(kind:Model){
   if(transfer)return;
   const e=[...lot.values()].find(c=>c.kind===kind&&!impounded.has(c.car.id));
   if(!e||ground.pieces[e.car.id].dead){notify('Repara el coche antes de conducir');return}
   if(e.driver||waiting){notify('Este coche está ocupado');return}
   void reserve(e,true);
  },
  find,prompt,enter,exit,release,reset,network,step,frame,pilot,cameraView,
  look(x:number,y:number){if(transfer)return;pan=wrap(pan+x);tilt=clamp(tilt+y,-1.06,.78);settle=1.04},
  control(key:string,down:boolean){
   if(!mine||transfer)return;
   if(key==='leap'){brake=down;return}
   if(key==='gas'||key==='reverse'){accelerator=down?(key==='gas'?1:-1):0;return}
   if(!down)return;
   const p=mine.car;
   if(key==='lever'){exit();return}
   if(key==='repair'){
    if(repair>0)return;
    if(!p.damage&&!mine.physics.tyres){notify('Vehículo en buen estado');return}
    if(nearPatrol(p)){notify('Aléjate de la patrulla para reparar');return}
    if(abs(p.speed)>.29){notify('Detente para reparar');return}
    duration=1.1+2.25*max(p.damage??0,mine.physics.tyres);
    repair=.001;p.speed=0;
    sound.emit('alloy',undefined,.49,.82);notify('Reparando el vehículo');
    return;
   }
   if(key==='focus'){exterior=!exterior;pan=0;tilt=-.127;chase=0;return}
   if(key==='hello'||key==='pulse'){
    if(horn<=0){p.lights|=4;horn=.4;sound.emit('horn',undefined,.38);sound.voices?.signal('horn')}
   }
   if(key==='grab'){p.lights^=1;sound.hit('light',0,.38)}
  },
  panel():Dashboard|undefined{
   if(!mine)return;
   const p=mine.car;
   const damage=p.damage??0,broken=damage>=1;
   const gears=motorSpeed(p.speed,gas);
   const {nitro,tyres,drift,burning,stalled}=mine.physics;
   gears.rpm=revs(p);
   if(!gears.rpm)gears.gear='N';
   else if(mine.physics.burnout)gears.gear='1';
   const service=duty&&mine===duty.entry?duty.label:undefined;
   return {fuel:service||mine.bus||mine.spec.motorcycle?undefined:level(p),damage,broken,repair,repairBlocked:nearPatrol(p),nitro,tyres,drift,burning,stalled,name:service??(mine.bus?'Línea '+services[mine.index!][0]:mine.index!==undefined?models[model(mine)]:special?(mine.kind==='school'?'Ágora · Invertido':'Kuga · Turbo'):names[mine.kind]),speed:Math.round(abs(p.speed)*3.6),...gears,lights:!!(p.lights&1),brake:!!(p.lights&10),exterior};
  }
 }
}
