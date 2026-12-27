import type {account} from './account';
import {depotSlot,atDepot} from './depot-site';
import {handover,offRoad,type CarService,type DeliveryPoint} from './recovery';
import {valleyReady} from '../vega/data';
import {passengerEyes,passengerName,passengerSeats} from './passengers';
import {Euler,Vector3,MathUtils} from 'three';
import type {PerspectiveCamera} from 'three';
import {clamp,dist,type Body,type Ground} from '../ground';
import type {VehiclePose,RoomClient} from '../network/types';
import type {instrument} from '../sound';
import type {structures} from '../materials';
import type {figure} from '../figures';
import {board} from '../figures/pilot';
import {winch} from './winch';
import {washing,inTunnel} from './wash';
import {motorpool} from './motorpool';
import {dutyVehicle,dutyStart,type Duty,type DutyStart} from './duty';
import {bikeLean} from './motorcycles';
import {vehiclePhysics} from './physics';
import {tankSize,consume} from './fuel';
import {isPatrol} from './pursuit';
import {speedCushions} from './speed-cushions';
import {services} from '../transit/signs';
import {models,decodeStyle,encodeStyle,rideHeight,type Tuning} from './custom/catalog';
import {dent} from './panels';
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
 dressing?(get:(id:number)=>number,wet:()=>boolean):void;
 impact?(id:number,vx:number,vz:number,yawRate:number):void;
 cockpit?(id?:number,rpm?:number):void;
 returnToRoute?(id:number):void;
 motion(id:number):VehiclePose|undefined;
 pose(pose:VehiclePose,pitch:number,roll:number,spin:number,driven:boolean,door:number,rearSpin?:number,suspension?:readonly number[],flat?:boolean,panels?:number,airborne?:boolean):void;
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
 const panels=new Map<number,number>();
 function scar(e:Vehicle,point:Position,amount:number){
  if(e.index===undefined||e.bus||e===duty?.entry)return;
  const id=e.car.id,code=dent(panels.get(id)??0,e.car,e.spec,point,amount);
  if(code)panels.set(id,code);
 }
 let racing=false,pursuing=false,rivals:readonly VehiclePose[]=[];
 let repair=0,duration=0;
 const pool=motorpool(ground,blocks);
 const lot=new Map<number,Vehicle>();
 const impounded=new Set<number>();
 const stolenCars=new Set<number>();
 const tanks=new Map<number,number>();
 const dust=new Map<number,number>();
 let wallet:ReturnType<typeof account>|undefined,wet=()=>false;
 let surfaceAt=0,unpaved=false;
 function configureGarage(account:ReturnType<typeof import('./account').account>,raining:()=>boolean){
  wallet=account;wet=raining;
  ride?.dressing?.(id=>dust.get(id)??wallet?.title(id)?.mud??0,wet);
 }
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
  const source=local??pushed.get(e);
  const lift=source?source.lift+source.heave:e.remote?e.car.lift??0:0;
  if(!e.car.damage)panels.delete(e.car.id);
  const pose=lift?{...e.car,y:e.car.y+lift}:e.car;
  const flat=(wear.get(e.car.id)??0)>=1;
  if(duty&&e===duty.entry)duty.apply(pose,pitch,roll,driven,open,driven&&!exterior,dutyTime,flat,local?.suspension,local?.airborne);
  else if(e.index===undefined)pool.apply(pose,pitch,roll,e.spin,driven,open,rear,local?.suspension,flat);
  else ride?.pose(pose,pitch,roll,e.spin,driven,open,rear,source?.suspension,flat,panels.get(e.car.id),source?.airborne??e.car.climb!==undefined);
 }
 // A passenger never owns a physics controller or a steering lease.
 const riders=new Map<string,{entry:Vehicle;seat:number}>();
 let hiddenKeys:number|undefined,guestInBoot=false;
 let aboard:{entry:Vehicle;seat:number;owner:string;session:RoomClient}|undefined;
 let mine:Driver|undefined,request=0,waiting=false,exterior=false;
 const pushed=new Map<Vehicle,ReturnType<typeof vehiclePhysics>>();
 const wash=washing(scene,mobile),cable=winch<Vehicle>(ground,scene);
 function towable(e:Vehicle){
  return !room()&&!e.driver&&!e.remote&&!e.bus&&!e.spec.motorcycle&&!impounded.has(e.car.id)&&
   !ground.pieces[e.car.id].dead&&!autonomous(e)&&e!==duty?.entry;
 }
 function pull(e:Vehicle,x:number,z:number,yaw:number){
  if(e===mine){mine.physics.impulse(e.car,x,z,yaw);return}
  const physics=pushed.get(e)??vehiclePhysics(ground,e.spec);
  physics.impulse(e.car,x,z,yaw,true);pushed.set(e,physics);
 }
 function offroad(action:'crawl'|'winch'){
  if(!mine?.spec.handling?.awd||transfer)return;
  const {physics,car}=mine;
  if(action==='winch'&&cable.mode){cable.reset();notify('Cable recogido');return}
  if(racing||physics.stalled||physics.rolling||physics.tyres>=1||!level(car)||(car.damage??0)>=1){
   notify('Rescate no disponible');return;
  }
  if(Math.abs(car.speed)>.5||physics.nitro>0){notify('Detén el 4×4');return}
  if(action==='crawl'){
   if(physics.toggleLowRange(car)){
    cable.reset();
    notify(physics.lowRange?'Reductora · Máximo 21 km/h':'Transmisión normal');
   }
   return;
  }
  const link=cable.connect(mine,lot.values(),towable);
  if(!link){notify(room()?'Apunta a un soporte sólido con el morro':'Acerca la trasera a un coche parado o apunta el morro a un soporte');return}
  if(!physics.lowRange)physics.toggleLowRange(car);
  sound.hit('steel',0,.52);
  notify(link==='tow'?'Remolque enganchado · Acelera despacio':'Cabrestante activo · Pulsa de nuevo para soltar');
 }
 const collisions=new Map<number,number>();
 function contact(from:string,e:Extract<import('../network/district-events').DistrictEvent,{kind:'contact'}>){
  const session=room(),other=lot.get(e.car);
  if(!session||!mine||mine.car.id!==e.other||!other||other.driver!==from||
   Math.abs(session.serverTime()-e.at)>1000||Math.abs(other.car.y-mine.car.y)>2.8||
   Math.hypot(mine.car.x-other.car.x,mine.car.z-other.car.z)>12||
   (collisions.get(e.car)??0)>performance.now())return;
  // Only the owner integrates momentum. A local sweep may have already
  // resolved this very contact before the invitation arrived.
  collisions.set(e.car,performance.now()+330);
  const before=mine.car.damage??0;
  if(mine.physics.received(e.car,mine.car,e.x,e.z,e.spin))scar(mine,other.car,(mine.car.damage??0)-before);
 }
 function transferImpact(id:number,vx:number,vz:number,yawRate:number){
  const e=lot.get(id);
  if(!e||e===mine||impounded.has(id)||ground.pieces[id].dead)return;
  if(e.remote||e.driver){
   const session=room();
   if(session&&mine&&e.driver&&(collisions.get(id)??0)<=performance.now()){
    collisions.set(id,performance.now()+330);
    session.play({kind:'contact',at:Math.round(session.serverTime()),car:mine.car.id,other:id,
      x:clamp(vx,-28,28),z:clamp(vz,-28,28),spin:clamp(yawRate,-6,6)});
   }
   return;
  }
  if(ride?.motion(id)){ride.impact?.(id,vx,vz,yawRate);return}
  // Parked vehicles in a room are owned by the server, not the colliding peer.
  if(room())return;
  const physics=pushed.get(e)??vehiclePhysics(ground,e.spec);
  physics.impulse(e.car,vx,vz,yawRate,true);
  const amount=max(0,Math.hypot(vx,vz)-1.5)*.021;
  e.car.damage=min(1,(e.car.damage??0)+amount);
  if(mine)scar(e,mine.car,amount);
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
 let service=false,brake=false,accelerator=0,gas=0,slip=0,horn=0,impact=0;
 let pan=0,tilt=0,settle=0,chase=0;
 const vec=new Vector3(),target=new Vector3(),seatPoint=new Vector3(),offset=new Vector3(),start=new Vector3(),rotate=new Euler();
 const driverSeat=(car:VehiclePose,point:Vector3,seat=0)=>{
  const index=lot.get(car.id)?.index;
  const s=duty?.entry.car.id===car.id?duty.seat:index===undefined?pool.rig.seat(car.id):trafficSeat(index);
  const local=mine?.car.id===car.id?mine.physics:null;
  const lean=local?.roll??car.roll??(lot.get(car.id)?.spec.motorcycle?bikeLean(car.speed,car.steer):0);
  rotate.set(local?.pitch??car.pitch??0,car.yaw,lean,'YXZ');
  const suspension=index!==undefined&&index>=5?rideHeight(car.tuning):0;
  const eye=seat?passengerEyes(model(lot.get(car.id)),seat,s.x,s.z):s;
  return point.set(eye.x,s.y+suspension,eye.z).applyEuler(rotate).add(vec.set(car.x,car.y+(local?local.lift+local.heave:car.lift??0),car.z));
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
  if(mine||aboard||body.swimming||!body.grounded||ground.mounting(body))return;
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
 function closed(entry:Vehicle){
  const session=room();
  if(session)return !!entry.car.lockedBy&&entry.car.lockedBy!==session.playerId;
  return !autonomous(entry)&&!!wallet?.title(entry.car.id)?.locked;
 }
 const places=(entry:Vehicle)=>entry.bus||entry.spec.motorcycle?0:passengerSeats(model(entry));
 function freeSeat(entry:Vehicle){
  const count=places(entry);
  if(!entry.driver||closed(entry)||!count||!room()?.board)return 0;
  let occupied=0;
  for(const seat of riders.values())if(seat.entry===entry)occupied|=1<<seat.seat;
  for(let i=1;i<=count;i++)if(!(occupied&(1<<i)))return i;
  return 0;
 }
 function followCar(){
  if(!aboard)return;
  const {entry,seat}=aboard;
  driverSeat(entry.car,seatPoint,seat);
  body.x=seatPoint.x;body.y=entry.car.y;body.z=seatPoint.z;
  body.vx=body.vy=body.vz=0;body.grounded=true;body.swimming=false;
 }
 function trunkFree(entry:Vehicle){
  if(!entry.driver||closed(entry)||!places(entry)||!room()?.board)return false;
  for(const seat of riders.values())if(seat.entry===entry&&seat.seat===5)return false;
  return true;
 }
 async function boardCar(entry:Vehicle,trunk=false){
  const session=room(),owner=entry.driver;
  if(!session?.board||!owner||!(trunk?trunkFree(entry):freeSeat(entry))){notify(closed(entry)?'El coche está cerrado':'No quedan plazas libres');return}
  const id=++request;
  waiting=true;
  const seat=await session.board({car:entry.car.id,driver:owner,places:places(entry),...(trunk?{trunk:true as const}:{})}).catch(()=>0);
  if(id===request)waiting=false;
  if(!seat){if(id===request)notify('Pide al conductor que pare y abra el coche');return}
  if(id!==request||session!==room()||!active()||mine||aboard||owner!==entry.driver||
    ground.pieces[entry.car.id].dead||dist(body,entry.car)>6||(trunk?seat!==5:seat>places(entry))){
    if(!waiting&&!aboard&&session===room())void session.board(null);
    return;
  }
  aboard={entry,seat,owner,session};
  followCar();chase=pan=0;tilt=-.081;exterior=trunk;
  changed(wrap(entry.car.yaw+PI),tilt);
  sound.emit('door',undefined,.4);
  notify(passengerName(seat)+' · Puedes mirar alrededor');
 }
 function leaveCar(forced:boolean){
  if(!aboard)return;
  const {entry,seat,session}=aboard;
  const p=entry.car;
  if(!forced&&abs(p.speed)>2){notify('Espera a que pare el coche');return}
  const side=seat===3?1.77:-1.77;
  const z=seat===4?-1.92:seat===1?.37:-1.01;
  const safe=(seat===5?onFoot(p,0,-3.22):undefined)??onFoot(p,side,z)??onFoot(p,-side,z)??onFoot(p,0,-3.18)??onFoot(p,0,3.18);
  if(!forced&&!safe){notify('No hay espacio junto al coche');return}
  aboard=undefined;
  riders.delete(session.playerId);
  void session.board?.(null);
  sound.motor();ride?.cockpit?.();
  ground.recover(body,safe??p);
  changed(wrap(p.yaw+PI),-.1);
  if(!forced)sound.emit('door',undefined,.41,1.14);
 }
 function prompt(facing?:number){
  const entry=find(facing);
  if(!entry)return;
  if(entry.driver){
   const seat=freeSeat(entry);
   return seat===1?'Subir de copiloto':seat?'Subir detrás':undefined;
  }
  if(closed(entry))return room()?'Coche cerrado':'Abrir con llaves';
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
  cable.reset();wash.stop();surfaceAt=0;
  pushed.delete(entry);
  const p=entry.car;
  if(p.climb!==undefined)p.y=ground.surfaceHeight(p.x,p.z,ground.floor(p.x,p.z,p.y));
  delete p.climb;delete p.pitch;delete p.roll;delete p.lift;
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
  if(mine||aboard||duty||waiting||transfer||racing||pursuing||body.swimming)return false;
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
  const result=await session.takeVehicle({...entry.car,speed:0},places(entry)).catch(()=>null);
  if(id===request)waiting=false;
  if(!result||result.id!==entry.car.id||result.driver!==session.playerId||session.driving!==result.id){
   if(id===request)notify(closed(entry)?'Coche cerrado · Pide las llaves a su propietario':'Este coche ya está ocupado');return;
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
  Object.assign(entry.car,result,{plate:result.plate,lockedBy:result.lockedBy});mount(entry,path);
 }
 function enter(facing?:number){
  if(waiting||transfer)return true;
  const entry=find(facing);
  if(!entry)return false;
  if(entry.car.id===hiddenKeys){notify('Busca las llaves doradas antes de arrancar');return true}
  if(closed(entry)&&!room()){
   wallet?.setLock(entry.car.id,false);sound.hit('bell');notify('Abierto · Llaves de tu coche');return true;
  }
  if(entry===duty?.entry){special=false;mount(entry);return true}
  if(entry.driver){void boardCar(entry);return true}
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
  service=brake=false;accelerator=0;gas=slip=0;horn=0;
  if(waiting){request++;waiting=false}
 }
 function exit(forced=false,officer?:Position){
  if(aboard){leaveCar(forced);return}
  if((transfer||mine?.physics.rolling&&!mine.physics.stranded||mine?.physics.airborne)&&!forced)return;
  transfer?.dispose();transfer=undefined;
  release();
  if(!mine)return;
  cable.reset();wash.stop();
  const old=mine,p=old.car;
  if(dust.has(p.id))wallet?.mud(p.id,dust.get(p.id)!,true);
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
  if(old.physics.airborne)p.y=ground.footHeight(p.x,p.z,0);
  delete p.climb;delete p.pitch;delete p.roll;delete p.lift;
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
  collisions.clear();riders.clear();hiddenKeys=undefined;guestInBoot=false;
  endDuty();
  pushed.clear();
  last=undefined;tanks.clear();dust.clear();surfaceAt=0;
  stolenCars.clear();recentHits.clear();carHits=pedestrianHits=0;
  wear.clear();panels.clear();impounded.clear();rivals=[];racing=pursuing=false;cushions?.racing(false);
  exit(true);owned.clear();lastModel=0;special=false;pool.reset();ride?.reset();effects?.clear();
  for(const e of lot.values()){e.car={...e.spec.rest};e.timer=e.spin=0;e.remote=false;e.driver=null}
 }
 function step(dt:number,forward:number,steer:number,keyBrake:boolean){
  if(!mine)return;
  if(transfer||mine.car.id===hiddenKeys){place();return}
  const {car:p,physics}=mine;
  gas=clamp(accelerator||forward,-1,1);
  if(mine.timer>.36){place();return}
  if(repair>0){
   gas=0;
   repair+=dt/duration;
   if(repair>=1){
    repair=0;p.damage=0;physics.setWear(0);wear.delete(p.id);panels.delete(p.id);
    sound.hit('restore');notify('Vehículo reparado');
   }
  }
  const reverse=special&&mine.kind==='school'?-1:1;
  const before=p.damage??0;
  const onDuty=mine===duty?.entry;
  const diesel=!onDuty&&!mine.bus&&!mine.spec.motorcycle;
  if(diesel&&level(p)<=0)gas=0;
  if(diesel&&mine.index!==undefined){
   surfaceAt-=dt;
   if(surfaceAt<=0){
    unpaved=offRoad(valleyReady(),ground,p.x,p.z,p.y);
    surfaceAt=.14;
   }
   const rainy=wet(),inside=inTunnel(p);
   if(!inside)wash.stop();
   physics.surface(unpaved,rainy,dt);
   if(inside){
    const result=wash.step(p,dt,dust.get(p.id)??wallet?.title(p.id)?.mud??0);
    if(result){
     dust.set(p.id,result.mud);wallet?.mud(p.id,result.mud,!result.mud);
     if(!result.mud){sound.hit('bell',0,.42);notify('Lavado terminado')}
     else if(result.start){sound.hit('water',0,.64);notify('Lavado en curso · Mantén menos de 10 km/h')}
    }
   }else if(unpaved&&abs(p.speed)>.2){
    const value=min(1,(dust.get(p.id)??wallet?.title(p.id)?.mud??0)+abs(p.speed)*min(dt,.1)*(rainy?.005:.0012));
    dust.set(p.id,value);
    wallet?.mud(p.id,value,false);
   }
  }
  if(cable.mode){
   if(racing||!level(p)||before>=1||physics.stalled||repair||physics.rolling)cable.reset();
   else {
    const message=cable.step(mine,dt,towable,pull);
    if(message)notify(message);
   }
  }
  const rubber=physics.tyres,hot=physics.burning;
  physics.traffic(p,p.x>350?ambient?.ambient():undefined,onDuty&&duty?duty.collide(rivals):rivals);
  const overturned=physics.stranded;
  if(service)gas=0;
  physics.step(p,dt,service?-Math.sign(p.speed):gas*reverse,clamp(steer,-1,1)*reverse,keyBrake||brake||repair>0,pursuing);
  if(!overturned&&physics.stranded){notify('Vuelco · puedes bajar o pulsar Reparar para enderezar');sound.emit('impact',p,.69,.78)}
  if(physics.landing>0){
   if(physics.landing>3.1)effects?.landing(p,mine.spec,physics.landing,unpaved);
   sound.emit('impact',p,min(.81,.18+physics.landing*.064),.73);
   if(physics.range>2.5)notify('Salto · '+physics.range.toFixed(1).replace('.',',')+' m');
  }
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
   if(physics.target&&physics.impact>.02){
    scar(mine,physics.strike,p.damage!-before);
    effects?.hit(physics.strike,physics.impact);
   }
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
  riders.clear();
  for(const next of session?.vehicles(now)??[]){
   const entry=lot.get(next.id);
   if(!entry)continue;
   if(next.driver)for(const {id,seat} of next.passengers??[]){
    if(id!==next.driver&&seat>=1&&(seat<=places(entry)||seat===5&&places(entry)>0))riders.set(id,{entry,seat});
   }
   if(entry===mine)continue;
   if(next.driver===session?.playerId&&session?.driving===next.id){
    if(!waiting&&active()&&!mine&&!aboard&&!impounded.has(next.id)&&!ground.pieces[next.id].dead){
     Object.assign(entry.car,next,{plate:next.plate,lockedBy:next.lockedBy});mount(entry);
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
   const settle=!next.driver&&(p.climb!==undefined||next.climb!==undefined||next.y>.4&&next.x>350&&
     Math.abs(next.y-ground.footHeight(next.x,next.z,next.y))>.36);
   p.climb=next.climb;p.roll=next.roll;p.lift=next.lift;p.pitch=next.pitch;
   Object.assign(p,next);p.damage=next.damage??0;p.plate=next.plate;p.lockedBy=next.lockedBy;
   if(settle){
    p.y=ground.surfaceHeight(p.x,p.z,ground.floor(p.x,p.z,p.y));
    delete p.climb;delete p.pitch;delete p.roll;delete p.lift;
   }
  }
  for(const e of lot.values()){
   if(e===mine||!e.remote&&e.timer<=0)continue;
   e.timer=max(0,e.timer-dt);
   apply(e,e.car.pitch??0,e.car.roll??(e.spec.motorcycle?bikeLean(e.car.speed,e.car.steer):0),!!e.driver,door(e));
   if(!e.driver&&e.timer===0)e.remote=false;
  }
  let loaded=false;
  if(mine)for(const r of riders.values())if(r.entry===mine&&r.seat===5)loaded=true;
  if(loaded!==guestInBoot&&mine)notify(loaded?'Un amigo ha subido al maletero':'Tu amigo ha salido del maletero');
  guestInBoot=loaded;
  if(aboard){
   const {entry,owner,seat}=aboard;
   const granted=session&&riders.get(session.playerId);
   if(granted?.entry!==entry||granted.seat!==seat||entry.driver!==owner||ground.pieces[entry.car.id].dead){
    leaveCar(true);notify('Fin del viaje compartido');
   }else followCar();
  }
  for(const id of impounded){
   const e=lot.get(id)!;
   if(dist(body,e.car)<=180||!session&&wallet?.title(id)?.depot)continue;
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
   if(mine&&playing&&!transfer&&!mine.physics.airborne)effects.tyres(mine.car,mine.spec,mine.physics.drift,mine.physics.burning,dt);
   if(mine&&playing&&exterior&&!transfer&&!mine.physics.airborne&&!mine.bus&&mine.car.id!==hiddenKeys&&mine.car.damage!==1&&repair===0&&!mine.physics.stalled)
     effects.exhaust(mine.car,mine.spec,gas,dt);
   effects.tick(dt);
   for(const e of lot.values()){
    const p=ride?.motion(e.car.id)??e.car;
    const piece=ground.pieces[p.id];
    if(e.index===undefined&&piece.handDamage!==undefined&&!e.remote&&e!==mine)apply(e,0,0,false,door(e));
    const damage=Math.max(p.damage??0,piece.handDamage??0);
    if(damage>.283&&!piece.dead&&dist(p,body)<69)effects.smoke(damage===p.damage?p:{...p,damage},e.bus,dt);
   }
  }
  if(aboard){
   const p=aboard.entry.car;
   if(playing&&(p.damage??0)<1)sound.motor({exterior,rpm:motorSpeed(p.speed,0).rpm,speed:p.speed,gas:min(1,abs(p.speed)/20),slip:0,car:2});
   else sound.motor();
   return {yaw:wrap(p.yaw+PI+pan),pitch:tilt};
  }
  if(!mine)return;
  const {car:p,physics,kind}=mine;
  if(playing&&!transfer&&physics.drift>.42)sound.voices?.signal('drift');
  horn=max(0,horn-dt);impact=max(0,impact-dt);
  if(!horn)p.lights&=~4;
  mine.timer=max(0,mine.timer-dt);
  if(mine!==duty?.entry&&room()){
   room()?.drive({...p,pitch:physics.pitch,roll:wrap(physics.roll),lift:physics.lift,climb:physics.climb});
  }
  if(transfer&&playing){
   const before=transfer.door;
   const done=transfer.tick(dt);
   if(!before&&transfer.door)sound.emit('door',undefined,.43);
   if(before&&!transfer.door)sound.emit('door',undefined,.57,1.14);
   if(done){transfer.dispose();transfer=undefined}
  }
  apply(mine,physics.pitch,physics.roll,true,transfer?.door??door(mine));
  if(playing&&!transfer&&p.id!==hiddenKeys&&p.damage!==1&&repair===0&&!physics.stalled)sound.motor({bus:mine.bus,exterior,rpm:revs(p),speed:p.speed,gas:physics.nitro>0?1:gas,slip:physics.airborne?0:slip*min(1.37,1+abs(physics.roll)*3.2),car:kind==='kuga'?1:kind==='occasion'?2:0});
  else sound.motor();
  if(settle>0)settle-=dt;
  else if(abs(p.speed)>1){
   pan=MathUtils.damp(pan,0,4.4,dt);tilt=MathUtils.damp(tilt,-.127,3.8,dt);
  }
  return {yaw:wrap(p.yaw+PI+pan),pitch:tilt};
 }
 function pilot(model:ReturnType<typeof figure>,dt:number,time:number,id?:string){
  const rider=id?riders.get(id):aboard;
  const entry=rider?.entry??(id?[...lot.values()].find(e=>e.driver===id&&e!==mine):mine);
  if(!entry||entry!==duty?.entry&&ground.pieces[entry.car.id].dead)return false;
  const p=entry.car;
  // A closed boot is opaque. Keep the rig off the back seat and inside the car.
  if(rider?.seat===5){
   model.root.position.set(p.x,p.y+.54,p.z);
   model.root.visible=false;
   return true;
  }
  driverSeat(p,model.root.position,rider?.seat);
  if(rider){
   model.root.rotation.set(-rotate.x,p.yaw+PI,-rotate.z,'YXZ');
   model.pilot(dt,p.steer,time,entry.kind,true);
   return true;
  }
  if(entry.spec.motorcycle){
   model.root.rotation.set(-rotate.x,p.yaw+PI,-rotate.z,'YXZ');
   model.pilot(dt,p.steer,time,'motorcycle');
   return true;
  }
  model.root.rotation.set(-rotate.x,p.yaw+PI,-rotate.z,'YXZ');
  model.pilot(dt,p.steer,time,entry.kind,false,1,entry===mine?mine.physics.inertia:undefined,entry.index!==undefined&&entry.index>=5||entry===duty?.entry);
  if(!id)transfer?.player(model);
  return true;
 }
 function cameraView(camera:PerspectiveCamera,here:Vector3,right:Vector3,dt:number,photo:boolean,angle:number){
  const mounted=mine??aboard?.entry;
  if(!mounted)return false;
  const p=mounted.car;
  const physics=mine?.physics??{rolling:(p.lift??0)>.6,grade:0,pitch:p.pitch??0,roll:p.roll??0,crossGrade:0};
  const trunk=aboard?.seat===5;
  const around=photo||exterior||physics.rolling||trunk;
  const custom=model(mounted)!==-1;
  const yaw=p.yaw+PI+pan+(photo?angle:0);
  camera.fov=around?65:74+min(5,abs(p.speed)*.23);
  camera.near=around?.055:.031;
  right.set(cos(yaw),0,-sin(yaw));
  driverSeat(p,here,aboard?.seat);
  if(transfer){
   const visible=transfer.camera(camera,right);
   ride?.cockpit?.(visible?undefined:p.id);
   return visible;
  }
  if(!around){
   if(custom)ride?.cockpit?.(p.id,revs(p));
   camera.rotation.set(tilt-(physics.pitch+physics.grade)*.74-(custom?.069:0),yaw,-(physics.roll+physics.crossGrade)*.54,'YXZ');
   if(aboard)camera.position.copy(here);else board(camera,start,here,mounted.timer);
   return false;
  }
  // Start the spring arm over the car. Ignore only parts of our own chassis.
  target.set(p.x,p.y+(mounted.bus?2.36:1.29),p.z);
  const tiltOut=clamp(tilt-physics.grade,-.95,.49);
  const reach=(mounted.bus?5.06:mounted.spec.motorcycle?-1.94:0)+(photo?6.72:6.11+abs(p.speed)*.044);
  offset.set(sin(yaw)*cos(tiltOut),-sin(tiltOut)+.258,cos(yaw)*cos(tiltOut)).normalize();
  const wall=ground.ray(target,offset,reach+.18,'camera',o=>o.id!==p.id&&o.part.carrier!==p.id).length-.18;
  chase=chase===0?min(reach,wall):min(wall,MathUtils.damp(chase,reach,5.9,dt));
  if(trunk&&chase<2.6){
   camera.position.copy(target).addScaledVector(offset,Math.max(0,chase));
   camera.position.y+=1.2;camera.lookAt(target);return false;
  }
  if(chase<(mounted.bus?5.43:mounted.spec.motorcycle?1.39:2.34)){
   if(custom)ride?.cockpit?.(p.id,revs(p));
   camera.position.copy(here);camera.rotation.set(tilt-(custom?.069:0),yaw,0,'YXZ');
   camera.near=.031;return false;
  }
  if(custom)ride?.cockpit?.();
  camera.position.copy(target).addScaledVector(offset,chase);
  camera.position.y=max(camera.position.y,ground.floor(camera.position.x,camera.position.z,camera.position.y)+.41);
  if(!photo)target.addScaledVector(vec.set(-sin(yaw),0,-cos(yaw)),1.44);
  camera.lookAt(target);return !trunk;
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
 async function collect(id:number){
  const entry=lot.get(id),title=wallet?.title(id),session=room();
  if(!wallet||!title?.depot||!entry||model(entry)!==title.model||!atDepot(body))return 'Acércate a la ventanilla con un vehículo registrado';
  if(waiting||transfer||mine||aboard||pursuing||racing||entry.driver)return 'Espera a que termine la maniobra';
  function free(){
   const {x,z}=depotSlot;
   const y=ground.surfaceHeight(x,z,ground.floor(x,z,0));
   return handover(ground,body,entry!.spec,ambient?.ambient()??[],{...depotSlot,y});
  }
  const pos=free();if(!pos)return 'Deja libre la plaza P1 del depósito';
  const car:VehiclePose={...pos,id,lights:0,steer:0,speed:0,plate:title.plate,tuning:title.style,damage:0};
  if(session){
   const key=++request;
   waiting=true;
   const granted=await session.takeVehicle(car,places(entry)).catch(()=>null);
   if(key===request)waiting=false;
   if(!granted||granted.id!==id||granted.driver!==session.playerId||session.driving!==id)return 'El vehículo está reservado';
   if(session!==room()||key!==request||!active()||!atDepot(body)||!wallet.title(id)?.depot||!free()){
    session.park(granted);return 'Recogida cancelada';
   }
   if(granted.lockedBy&&granted.lockedBy!==session.playerId){session.park(granted);return 'Este coche tiene otro titular en la sala'}
   if(title.locked)car.lockedBy=session.playerId;
   session.drive(car);session.park(car);
  }
  pushed.delete(entry);impounded.delete(id);stolenCars.delete(id);wear.delete(id);
  ground.pieces[id].handDamage=0;ground.set(id,false);
  entry.remote=false;entry.car=car;entry.timer=entry.spin=0;
  if(level(car)<2)tanks.set(id,2);
  apply(entry,0,0,false,0);last=entry;lastModel=title.model;
  owned.set(title.model,id);wallet.recover(id);
  return 'Recogido · plaza P1 a la derecha';
 }
 function manageCar(id:number,action:CarService,value='',slot?:DeliveryPoint):string|undefined {
  const title=wallet?.title(id),e=lot.get(id),session=room();
  if(!wallet||!title||!e||model(e)!==title.model)return 'Ese coche no está registrado a tu nombre';
  if(waiting||transfer||pursuing||racing)return 'Espera a que termine la maniobra o la persecución';
  if(action==='deliver'){
   if(session)return 'La grúa está disponible en partida individual';
   if(mine||aboard||e.driver||e.remote)return 'Baja del vehículo antes de llamar a la grúa';
   const destination=handover(ground,body,e.spec,ambient?.ambient()??[],slot);
   if(!destination)return slot?'Deja libre la plaza y su acceso':'Busca espacio libre a pie de calle';
   const recovering=ground.pieces[id].dead||(e.car.damage??0)>=1||title.depot;
   pushed.delete(e);impounded.delete(id);stolenCars.delete(id);
   e.car={...destination,id,damage:recovering?0:e.car.damage??0,plate:title.plate,tuning:title.style,lights:0,speed:0,steer:0};
   if(recovering){wear.delete(id);ground.pieces[id].handDamage=0;ground.set(id,false)}
   if(level(e.car)<2)tanks.set(id,2);
   e.timer=0;e.spin=0;
   apply(e,0,0,false,0);
   last=e;lastModel=title.model;
   owned.delete(title.model);owned.set(title.model,id);
   wallet.recover(id);
   return;
  }
  if(session&&mine!==e)return 'En sala, hazlo al volante de tu coche';
  if(action==='lock'){
   const lock=session?e.car.lockedBy!==session.playerId:!title.locked;
   wallet.setLock(id,lock);
   if(session)e.car.lockedBy=lock?session.playerId:undefined;
  }else if(action==='plate'){
   if(!wallet.setPlate(id,value))return 'Usa de 1 a 8 letras o números, sin repetir matrícula';
   e.car.plate=title.plate;
  }else if(action==='wash'){
   dust.delete(id);wallet.mud(id,0,true);
  }else return 'Servicio no disponible';
  if(!autonomous(e)&&!ground.pieces[id].dead)apply(e,0,0,e===mine,door(e));
  session?.drive(e.car);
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
  if(preferred!==undefined&&wallet?.title(preferred)?.depot)return false;
  const e=mine??(!room()?pickup(m,preferred):undefined);
  if(!e||model(e)!==m||ground.pieces[e.car.id].dead)return false;
  if(mine&&preferred!==undefined&&mine.car.id!==preferred)return false;
  if(!mine&&!delivery(e,0))return false;
  if(!mine&&e.car.id!==preferred)Object.assign(e.car,{damage:0,lights:0});
  e.car.tuning=encodeStyle(style);
  e.car.plate=wallet?.title(e.car.id)?.plate;
  if(room()&&wallet?.title(e.car.id)?.locked)e.car.lockedBy=room()?.playerId;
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
   vec.set(p.x+c*side+s*along,p.y+.65,p.z-s*side+c*along);
   scar(mine,vec,amount);
   mine.physics.bump(side/spec.width,along/spec.length,amount);
   effects?.hit(vec,strength);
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
  const records:[number,number][]=[];
  for(const [id,code] of panels)if(lot.get(id)?.car.damage&&!ride?.motion(id))records.push([id,code]);
  return {...(records.length?{panels:records}:{}),...(tanks.size?{tanks:[...tanks]}:{}),...(stolenCars.size?{stolen:[...stolenCars]}:{}),recent:Array.from(owned.values()),...(impounded.size?{impounded:[...impounded]}:{}),active:mine===duty?.entry?null:mine?.car.id??null,special, outside:exterior,cars:Array.from(lot.values())
   .filter(e=>e.index===undefined||!ride?.motion(e.car.id)).map(e=>{
    const v=compactCar(e.car);
    if(mine===e&&mine.physics.airborne)v.y=ground.surfaceHeight(v.x,v.z,ground.floor(v.x,v.z,0));
    return v;
   })};
 }
 function loadGarage(data:Parking){
  if(room())return;
  panels.clear();
  for(const [id,code] of data.panels??[])if(lot.has(id))panels.set(id,code);
  for(const [id,litres] of data.tanks??[])if(lot.has(id))tanks.set(id,litres);
  for(const id of data.stolen??[])if(lot.has(id))stolenCars.add(id);
  for(const p of data.cars){
   const e=lot.get(p.id);
   if(!e)continue;
   e.car={...compactCar(p),speed:0,lights:p.lights&1};
   if(wallet?.title(p.id))e.car.plate=wallet.title(p.id)?.plate;
   if(data.impounded?.includes(p.id)||wallet?.title(p.id)?.depot)impounded.add(p.id);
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
  get speed(){return abs(mine?.car.speed??aboard?.entry.car.speed??0)},
  style(m:number){return decodeStyle((mine??(!room()?pickup(m):undefined))?.car.tuning,m)},
  configureGarage,manageCar,collect,tune,impound,damageFromPatrol,parking,loadGarage,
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
  dispose(){cable.dispose();wash.dispose();endDuty();release();if(transfer||aboard)exit(true);effects?.dispose();cushions?.dispose()},
  offroad,get allTerrain(){return mine?.spec.handling?.awd?{low:mine.physics.lowRange,mode:cable.mode}:undefined},
  get vehicle(){return mine?.car},
  get vehicleLength(){return mine?.spec.length},
  get vehicleWidth(){return mine?.spec.width},
  get carOnly(){return !!mine&&mine.car.id!==hiddenKeys&&mine!==duty?.entry&&!mine.bus&&!mine.spec.motorcycle&&!transfer},
  get frontOccupied(){
   if(mine)for(const r of riders.values())if(r.entry===mine&&r.seat===1)return true;
   return false;
  },
  get stalled(){return mine?.physics.stalled??false},
  triggerNitro(){return !!mine&&mine.car.id!==hiddenKeys&&!!level(mine.car)&&!transfer&&mine.timer<=.36&&repair===0&&mine.physics.triggerNitro(mine.car)},
  setRacing(active:boolean){if(active)cable.reset();racing=active;mine?.physics.setRacing(active);cushions?.racing(active)},
  setStalled(active:boolean){mine?.physics.setStalled(active);if(active&&mine){mine.car.speed=0;release();sound.motor()}},
  opponents(poses:readonly VehiclePose[],pursuit=false){
   rivals=poses;pursuing=pursuit;
   if(repair&&mine&&nearPatrol(mine.car)){
    repair=0;notify('Reparación interrumpida · Patrulla cerca');
   }
  },
  prankCar(){
   const entry=find();
   if(!entry||!entry.driver||!places(entry)||closed(entry))return;
   return {id:entry.car.id,owner:entry.driver,trunk:trunkFree(entry)};
  },
  boardTrunk(){
   const entry=find();
   if(!entry||!trunkFree(entry)||waiting||transfer)return false;
   void boardCar(entry,true);
   return true;
  },
  get inTrunk(){return aboard?.seat===5},
  hideKeys(id?:number){
   if(id===undefined){hiddenKeys=undefined;return true}
   if(!mine||mine.car.id!==id||mine.car.lockedBy||mine.bus||mine.spec.motorcycle||racing||pursuing||transfer||duty||abs(mine.car.speed)>.8)return false;
   hiddenKeys=id;mine.car.speed=0;release();sound.motor();return true;
  },
  get drivingId(){return mine?.car.id},
  get driving(){return !!mine||!!aboard},
  get passenger(){return aboard&&passengerName(aboard.seat)},
  summon(kind:Model){
   if(transfer||aboard)return;
   const e=[...lot.values()].find(c=>c.kind===kind&&!impounded.has(c.car.id));
   if(!e||ground.pieces[e.car.id].dead){notify('Repara el coche antes de conducir');return}
   if(e.driver||waiting){notify('Este coche está ocupado');return}
   void reserve(e,true);
  },
  find,prompt,enter,exit,release,reset,network,contact,step,frame,pilot,cameraView,
  look(x:number,y:number){if(transfer)return;pan=wrap(pan+x);tilt=clamp(tilt+y,-1.06,.78);settle=1.04},
  control(key:string,down:boolean){
   if(aboard){
    if(down&&key==='lever')leaveCar(false);
    if(down&&key==='focus'&&aboard.seat!==5){exterior=!exterior;pan=0;tilt=-.1;chase=0}
    return;
   }
   if(!mine||transfer)return;
   if(key==='serviceBrake'){service=down;return}
   if(key==='leap'){brake=down;return}
   if(key==='gas'||key==='reverse'){const sign=key==='gas'?1:-1;if(down)accelerator=sign;else if(accelerator===sign)accelerator=0;return}
   if(!down)return;
   const p=mine.car;
   if(key==='lever'){exit();return}
   if(key==='repair'){
    if(mine.physics.stranded){mine.physics.right();return}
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
   else if(mine.physics.lowRange)gears.gear=p.speed<0?'R':'4L';
   else if(mine.physics.burnout)gears.gear='1';
   const service=duty&&mine===duty.entry?duty.label:undefined;
   return {fuel:service||mine.bus||mine.spec.motorcycle?undefined:level(p),damage,broken,repair,repairBlocked:nearPatrol(p),nitro,tyres,drift,burning,stalled,name:service??(mine.bus?'Línea '+services[mine.index!][0]:mine.index!==undefined?models[model(mine)]:special?(mine.kind==='school'?'Ágora · Invertido':'Kuga · Turbo'):names[mine.kind]),speed:Math.round(abs(p.speed)*3.6),...gears,lights:!!(p.lights&1),brake:!!(p.lights&10),exterior};
  }
 }
}
