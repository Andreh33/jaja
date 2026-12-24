import type {CubeTexture,Scene} from 'three';
import type {Ground} from '../ground';
import type {VehiclePose} from '../network/types';
import {assembly} from '../pistas-formas';
import {field,sector,towns,valleyReady,type Valley} from '../vega/data';
import {sample,scheduledRoutes,type Trip} from '../vega/rush-routes';
import {clearance} from '../vega/rush';
import type {Target} from './force-impact';
import {customCar} from './custom/model';
import {decodeStyle} from './custom/catalog';
import {beacon} from './motorsport';

const {abs,atan2,cos,floor,hypot,max,min,sin,sqrt}=Math;
type Position={x:number;z:number};
const distance=(p:Position,q:Position)=>hypot(p.x-q.x,p.z-q.z);
export const intervalMs=20_000;

// Surveyed endpoints in valley centimetres, with the shoulder explicitly
// chosen on the side without a junction, building, tree pit or bus stop.
function bay(street:string,x:number,z:number,u:number,v:number,side:number,width=570){
 const length=hypot(u-x,v-z);
 const sx=(u-x)/length,sz=(v-z)/length;
 const offset=side*(width*.005+1.52);
 return {street,axis:[x,z,u,v],width,
  x:(x+u)*.005+sz*offset,z:(z+v)*.005-sx*offset,
  yaw:atan2(-side*sx,-side*sz)};
}
export const checkpointSites=[
 [
  bay('Avenida de la Paz',271506,-80881,270046,-78283,1),
  bay('Avenida de Europa',356228,-44947,357573,-40983,1),
  bay('Avenida de la Puebla',309127,30353,308529,33057,-1),
  bay('Puerta del Sol',383950,-119697,386378,-119428,-1),
  bay('Camino del Carazo',285122,-12594,282738,-9803,1),
 ],
 [
  bay('Avenida Carmen Amigo',278923,120925,274930,121284,1),
  bay('Avenida del Roble',318891,60475,319168,63600,1),
  bay('Calle Calzada Romana',335261,119723,338549,119448,1),
  bay('Calle Francisco Pizarro',303917,58966,303772,55960,1),
  bay('Carretera Puebla a Lobón',286860,124761,287372,127763,1),
  bay('Avenida de la Encina',324835,48625,328273,48335,-1),
 ]
];
type Site=typeof checkpointSites[number][number];
type Nearby={distance:number;street:string;town:string;seconds:number;onRoad:boolean};
const mod=(n:number,d:number)=>((n%d)+d)%d;
export function checkpointAt(town:0|1,epochMs:number){
 const rows=checkpointSites[town];
 return rows[mod(floor(epochMs/intervalMs)+town*3,rows.length)];
}
export function checkpointClock(){
 let slot=NaN;
 const suppressed=[false,false];
 function reset(){slot=NaN}
 function tick(ms:number,player:Position,enabled:boolean){
  if(!enabled||!Number.isFinite(ms)){reset();return}
  const index=floor(ms/intervalMs);
  if(index!==slot){
   slot=index;
   // If a vehicle is already in this bay, skip that post for the whole
   // slot, even if it then drives away and looks back.
   suppressed[0]=distance(player,checkpointAt(0,ms))<19;
   suppressed[1]=distance(player,checkpointAt(1,ms))<19;
  }
  for(const town of [0,1] as const){
   if(suppressed[town])continue;
   const point=checkpointAt(town,ms);
   const d=distance(point,player);
   if(d<=155)return {point,town,d,slot,seconds:Math.ceil(((slot+1)*intervalMs-ms)/1000)};
  }
 }
 return {tick,reset};
}

// Anchors identify four separate, closed block circuits in the shared
// timetable. Sample halfway between trips, using the same speed limits
// and continuous corner tangents as ordinary traffic.
const origins=[[3028.37,-680.89],[3163.74,-65.70],[2568.98,1258.89],[3039.29,563.73]];
export function patrolRoutes(data:Valley){
 const network=scheduledRoutes(data);
 if(!network)return;
 const list:Trip[]=[];
 for(const [x,z] of origins){
  const row=network.get(sector(field(x),field(z)));
  const trip=row?.find(t=>hypot(t.track.line[0].x-x,t.track.line[0].z-z)<.1);
  if(!trip||!row)continue;
  const count=row.filter(t=>t.track===trip.track).length;
  list.push({...trip,bus:false,phase:trip.phase+.5*trip.track.period/count});
 }
 return list;
}
function unit(trip:Trip){
 const p={id:-3,x:0,y:0,z:0,yaw:0,speed:0,steer:0,arc:0,lights:1};
 return {trip,p,pace:1,lag:0,spin:0,s:0,c:1,d:2.21,w:.95,visible:false,view:undefined as ReturnType<typeof patrolModel>|undefined};
}
type Unit=ReturnType<typeof unit>;
function advance(u:Unit,ms:number,dt:number,player:Position,traffic?:()=>Iterable<Target>){
 const {p,trip}=u;
 if(dt<0||!u.visible){u.pace=1;u.lag=0}
 else if(dt>0){
  // Apply local braking as a delay, never by changing the sampled route.
  const a=player.x-p.x,b=player.z-p.z,forward=a*u.s+b*u.c;
  let gap=forward>=0&&abs(a*u.c-b*u.s)<2.06?forward-4.9:Infinity;
  if(traffic)for(const car of traffic()){
   if(abs(p.x-car.x)>21||abs(p.z-car.z)>21||abs(p.y-car.y)>1.35)continue;
   gap=min(gap,clearance(u,car.x,car.z,car.w*.5,car.d*.5,sin(car.yaw),cos(car.yaw)));
  }
  const pace=sqrt(8*max(0,gap-.68))/max(1,p.speed/max(.001,u.pace));
  u.pace=min(1+min(.13,u.lag*.31),pace,u.pace+dt*.54);
  u.lag=max(0,u.lag+(1-u.pace)*dt);
 }
 sample(trip,ms*.001-u.lag,p);
 p.speed*=u.pace;
 p.lights=u.pace<.88?3:1;
 u.s=sin(p.yaw);u.c=cos(p.yaw);
 const d=distance(p,player);
 u.visible=d<155&&(u.visible&&dt>=0||d>12);
 u.spin=(u.spin+p.speed*max(0,dt)/.365)%(Math.PI*2);
 return d;
}
function patrolModel(scene:Scene,mobile:boolean,probe?:CubeTexture,stationary=false){
 const car=customCar(3,mobile,probe,true),livery=beacon(car.root);
 car.root.name=stationary?'Vegas Bajas · Control de tráfico':'Vegas Bajas · Patrulla móvil';
 car.tune({...decodeStyle(undefined,3),paint:3,kit:0,spoiler:0,stripe:0});
 scene.add(car.root);
 const cones=stationary?markers(mobile):undefined;
 const camera=stationary?radarBox():undefined;
 if(camera){
  camera.position.set(.82,.94,-3.42);car.root.add(camera);
 }
 if(cones)car.root.add(cones);
 return {car,livery,camera,dispose(){
  camera?.geometry.dispose();camera?.material.dispose();
  cones?.geometry.dispose();cones?.material.dispose();
  livery.dispose();car.dispose();
 }};
}
// +X is the road-facing edge. Each reflective cone remains beyond the
// carriageway, including the square corners of its weighted rubber base.
export function radarBox(){
 const b=assembly();
 b.box(0,0,0,.37,.229,.276,0x293841);
 b.box(0,.122,0,.38,.032,.285,0xdaf44e);
 b.bar([0,0,.11],[0,0,.18],.081,0x0b161a,16);
 b.bar([0,0,.18],[0,0,.19],.06,0x4ea2be,16);
 b.box(0,0,-.141,.267,.138,.016,0x537a83);
 return b.mesh('Radar portátil',.31,.23);
}
function markers(mobile:boolean){
 const b=assembly(),n=mobile?8:13;
 for(let i=0;i<3;i++){
  const a=i*2*Math.PI/3;
  b.bar([.82+.31*cos(a),.02,-3.42+.31*sin(a)],[.82,.825,-3.42],.03,0x747e83,7,.035);
 }
 for(const z of [-4.3,-2.85,-1.45,0,1.45,2.85,4.3]){
  const x=abs(z)>4?.84:1.13;
  b.box(x,.018,z,.32,.036,.32,0x272c30);
  b.bar([x,.036,z],[x,.247,z],.145,0xe4490d,n,.097);
  b.bar([x,.247,z],[x,.35,z],.097,0xf0f0df,n,.069);
  b.bar([x,.35,z],[x,.526,z],.069,0xff5811,n,.025);
 }
 return b.mesh('Conos reflectantes',.66,.08);
}
function available(ground:Ground,b:Site,y:number){
 const s=sin(b.yaw),c=cos(b.yaw);
 for(const x of [-.95,0,.95,1.29])for(const z of [-4.3,-2.85,-2,-1,0,1,2,2.85,4.3]){
  const p={x:b.x+x*c+z*s,z:b.z-x*s+z*c,y};
  if(abs(ground.surfaceHeight(p.x,p.z,0)-y)>.045||!ground.safe(p,true))return false;
 }
 return true;
}
export function checkpoints(scene:Scene,ground:Ground,mobile:boolean,probe?:CubeTexture,traffic?:()=>Iterable<Target>){
 const clock=checkpointClock();
 let post:ReturnType<typeof patrolModel>|undefined;
 let held:ReturnType<typeof clock.tick>,stolen:number|undefined;
 let nearby:Nearby|undefined,seen:Site|undefined,allowed=false,last=NaN;
 let units:Unit[]|undefined;
 function reset(){
  clock.reset();held=undefined;nearby=undefined;seen=undefined;last=NaN;
  if(post)post.car.root.visible=false;
  for(const u of units??[]){u.visible=false;if(u.view)u.view.car.root.visible=false}
 }
 function update(ms:number,player:Position,enabled:boolean,hold=false){
  if(!enabled||!Number.isFinite(ms)){reset();return}
  const here=hold&&held?{...held,d:distance(held.point,player)}:clock.tick(ms,player,true);
  held=here;
  nearby=undefined;
  if(post)post.car.root.visible=false;
  if(here){
   const {point:p,d,town,seconds}=here;
   if(p!==seen){
    seen=p;
    const y=ground.surfaceHeight(p.x,p.z,0);
    allowed=available(ground,p,y);
    if(allowed){
     post??=patrolModel(scene,mobile,probe,true);
     post.car.root.position.set(p.x,y,p.z);post.car.root.rotation.y=p.yaw;
    }
   }
   if(allowed&&post){
    if(post.camera)post.camera.visible=stolen!==here.slot;
    post.car.root.visible=true;post.car.update(0,0,1,0,true,0,d);post.livery.pulse(ms*.001);
    const [x,z,u,v]=p.axis;
    const lateral=abs((player.x-x*.01)*(v-z)-(player.z-z*.01)*(u-x))/hypot(u-x,v-z);
    if(stolen!==here.slot)nearby={distance:Math.round(d),street:p.street,town:towns[town],seconds,onRoad:lateral<p.width*.005+1.6};
   }
  }else seen=undefined;
  if(!units){
   const data=valleyReady();
   if(data)units=patrolRoutes(data)?.map(unit);
   if(!units)return;
  }
  const dt=ms>=last&&ms-last<680?(ms-last)*.001:-1;
  last=ms;
  for(const u of units){
   const d=advance(u,ms,dt,player,traffic);
   if(!u.visible){if(u.view)u.view.car.root.visible=false;continue}
   const view=u.view??=patrolModel(scene,mobile,probe);
   const p=u.p;
   p.y=ground.surfaceHeight(p.x,p.z,0);
   view.car.root.visible=true;view.car.root.position.set(p.x,p.y,p.z);view.car.root.rotation.y=p.yaw;
   view.car.update(u.spin,p.steer,p.lights,0,true,0,d,p.speed);
   view.livery.pulse(ms*.001);
  }
 }
 function patrol(player:Position):VehiclePose|undefined{
  let nearest:Unit|undefined,best=120;
  for(const u of units??[]){
   if(!u.visible)continue;
   const d=distance(player,u.p);
   if(d<best){nearest=u;best=d}
  }
  if(!nearest)return;
  const {x,y,z,speed,steer,yaw,lights}=nearest.p;
  return {x,y,z,speed,steer,yaw,lights,id:-3};
 }
 function stealRadar(x:number,z:number){
  if(!post?.camera?.visible||!post.car.root.visible||!held||!nearby)return;
  const {point:p}=held,s=sin(p.yaw),c=cos(p.yaw);
  const a=p.x+.82*c-3.42*s,b=p.z-.82*s-3.42*c;
  const gap=hypot(a-x,b-z);
  if(gap>12)return;
  if(gap<.94){
   stolen=held.slot;nearby=undefined;post.camera.visible=false;
  }
  return {x:a,z:b,taken:stolen===held.slot};
 }
 return {update,patrol,stealRadar,near:()=>nearby,reset,dispose(){
  reset();post?.dispose();post=undefined;
  for(const u of units??[])u.view?.dispose();
  units=undefined;
 }};
}
