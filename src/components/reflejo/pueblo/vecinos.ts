import * as T from 'three';
import type {Ground} from '../ground';
import {assembly,recycle} from '../pistas-formas';
import {dimensions,rideHeight} from '../vehicles/custom/catalog';
import {frames} from '../vehicles/custom/chassis';
import {gap,type Persona,type XZ} from './sitios';
import type {Motor,taximetro} from './negocios';
import {gestures} from './gestos';
import type {TownMouth} from '../street-voices';
import {figura} from './figura';
import {apoyo} from './apoyo';
import {detour,follow,type Diversion,type Walk} from './desvio';

type Trip=ReturnType<typeof taximetro>['fare'];
type Player=ReturnType<typeof figura>&{last:number;step:ReturnType<typeof gestures>};
const {atan2,cos,sin,PI,min,max,abs}=Math;
const clamp=(v:number)=>min(1,max(0,v));
const wrap=(v:number)=>atan2(sin(v),cos(v));
function meter(){
 const root=new T.Group(),parts=assembly();
 root.name='Taxi · En servicio';
 parts.box(0,.01,0,.634,.064,.209,0x243139);
 parts.box(0,.104,0,.552,.175,.162,0xffdb53);
 for(let i=0;i<18;i++)for(const end of [-1,1]){
  const offset=(i-8.5)*.032;
  parts.box(offset,i%2?.025:.051,end*.104,.031,.026,.008,0xffdd59);
 }
 for(const s of [-1,1]){
  parts.box(.281*s,.108,0,.062,.141,.15,0x3e484f);
  parts.box(.279*s,.128,.077,.038,.071,.013,0xff9239);
 }
 root.add(parts.mesh('Taxímetro'));
 if(typeof document==='undefined')return {root};
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=72;
 const ctx=canvas.getContext('2d');if(!ctx)return {root};
 ctx.fillStyle='#ffdc6b';ctx.fillRect(0,0,256,72);
 ctx.font='900 65px Arial';ctx.fillStyle='#111f31';ctx.textAlign='center';ctx.fillText('TAXI',128,60,220);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(.475,.126),new T.MeshBasicMaterial({map}));
 const back=sign.clone();sign.position.set(0,.125,.082);back.position.set(0,.125,-.082);back.rotation.y=PI;
 root.add(sign,back);
 return {root,map};
}
function baggage(){
 const f=assembly();
 f.box(0,.336,0,.393,.553,.286,0x306771);
 for(const side of [-1,1]){
  f.bar([.076*side,.58,0],[.076*side,.925,0],.014,0xc0c8cc,6);
  f.box(.144*side,.048,0,.065,.09,.062,0x202838);
 }
 for(let i=-3;i<=3;i++)f.box(i*.052,.345,.148,.019,.426,.032,0x448290);
 f.box(0,.925,0,.193,.038,.038,0x252931);
 f.box(-.135,.495,.163,.061,.123,.018,0xf2ba49);
 return f.mesh('Maleta de cabina');
}
function icebox(n:Persona){
 const a=assembly();
 const wood=0xb68859,blue=0x143a54,zinc=0xd5d4cb;
 const sign=n.role==='pescadera'?1:-1;
 for(let j=0;j<3;j++){
  const h=.14+j*.246;
  for(let i=0;i<5;i++){
   a.box(.0,h-.107+i*.046,0,.8,.034,.399,wood);
  }
  for(const x of [-.35,.35])a.box(x,h,.2,.047,.245,.031,0x965d40);
 }
 for(let i=0;i<9;i++){
  const x=(i%3-1)*.243,z=Math.floor(i/3)*.153-.16;
  a.put(new T.SphereGeometry(.109,7,5).scale(1,.795,.716),x,.784,z,i%2?0xd29332:0xf0af42);
  a.put(new T.IcosahedronGeometry(.043,0).scale(1,.24,1.31),x+.027,.881,z,0x41733f);
 }
 a.bar([0,.021,-.11],[0,1.269,-.11],.024,zinc);
 a.box(0,1.217,-.119,.731,.38,.064,wood);
 a.box(0,1.217,-.075,.684,.336,.021,blue);
 const actor=a.mesh('Cajas y pizarra');
 actor.position.set(n.x-1.727*sign,n.y,n.z+.974);
 actor.rotation.y=.27*sign;
 if(typeof document==='undefined')return actor;
 const canvas=document.createElement('canvas');
 canvas.width=384;canvas.height=192;
 const c=canvas.getContext('2d');if(!c)return actor;
 c.fillStyle='#153646';c.fillRect(0,0,384,192);c.textAlign='center';
 c.fillStyle='#f7c381';c.font='italic 900 48px Georgia';c.fillText('Hoy se',192,69);
 c.fillStyle='#f9efce';c.font='900 62px Georgia';c.fillText('REGATEA',192,142,364);
 c.fillRect(46,156,292,3);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(.667,.328),new T.MeshBasicMaterial({map}));
 face.position.set(0,1.217,-.062);actor.add(face);
 return actor;
}

export function vecinos(scene:T.Scene,ground:Ground,mobile:boolean,nodes:Persona[],
 mouths:ReadonlyMap<Persona,TownMouth>=new Map(),familiarity:(n:Persona)=>number=()=>0){
 const root=new T.Group(),cast=new Map<Persona,Player>();
 const hosts=new Map<string,T.Object3D>();
 const taxi=meter();taxi.root.visible=false;root.add(taxi.root);
 root.name='Vegas Bajas · Cosas de pueblo';scene.add(root);
 let last:Trip;
 let left:{until:number;person:Persona;start:T.Vector3;angle:number;walk?:Walk;since:number}|undefined;
 const divert:Diversion=(car,point,broken)=>detour(ground,car,point,broken);
 let stamp=0;
 function visible(p:Persona){
  if(!p.host)return true;
  let host=hosts.get(p.host);
  if(!host?.parent){host=scene.getObjectByName(p.host);if(host)hosts.set(p.host,host)}
  if(!host)return false;
  for(let parent:T.Object3D|null=host;parent;parent=parent.parent){
   if(!parent.visible)return false;
   if(parent===scene)return true;
  }
  return false;
 }
 function sleep(){root.visible=false;last=left=undefined;taxi.root.visible=false}
 function update(clock:number,p:XZ,fare:Trip,driver:Motor,night:boolean){
  root.visible=true;
  const car=driver.vehicle;
  taxi.root.visible=!!(fare&&car&&!fare.amateur);
  const height=(dimensions[driver.selected]?.[2]??1.545)+rideHeight(car?.tuning);
  if(car&&taxi.root.visible){
   taxi.root.position.set(car.x,car.y+height-.02,car.z);
   taxi.root.rotation.y=car.yaw;
  }
  if(last&&!fare&&last.boarded&&car&&car.id===last.car&&last.walk){
   const walk=last.walk,p=walk.path[0];
   left={person:last.rank,until:clock+2.6+walk.length/1.26,start:new T.Vector3(p.x,p.y,p.z),
     angle:car.yaw,walk,since:clock};
  }else if(last&&!fare&&last.boarded&&car&&car.id===last.car&&gap(last.point,car)<11){
   const s=sin(car.yaw),c=cos(car.yaw);
   for(const side of [-1,1]){
    const x=car.x+c*side*1.53-s*.42,z=car.z-s*side*1.53-c*.42;
    const y=ground.footHeight(x,z,car.y);
    if(ground.safe({x,y,z})){
     left={person:last.rank,until:clock+6.6,start:new T.Vector3(x,y,z),angle:car.yaw+PI/2*side,since:clock};break;
    }
   }
  }
  last=fare;
  if(left&&clock>=left.until)left=undefined;
  const delayed=clock<stamp;
  if(!delayed)stamp=clock+.12;
  let built=0;
  for(const n of nodes){
   const rider=fare?.rank===n,alighting=left?.person===n?left:undefined;
   const d=gap(n,p);
   let a=cast.get(n);
   if(!rider&&!alighting){
    if(d>(mobile?46:68)){
     if(a)a.root.visible=false;
     continue;
    }
    if(d>22&&delayed)continue;
    if(!visible(n)){if(a)a.root.visible=false;continue}
   }
   if(!a){
    if(built>=1&&!rider)continue;
    a={...figura(n,mobile),last:0,step:gestures(n)};
    if(n.role==='pescadera'||n.role==='carnicero'){
     const crates=icebox(n);
     crates.position.set(n.x-crates.position.x,0,n.z-crates.position.z);
     crates.rotation.y+=PI;a.root.add(crates);
    }
    if(n.role==='viajera'){
     const bag=baggage();bag.position.x=.58;a.root.add(bag);
    }
    if(n.role!=='abuela')a.root.add(apoyo([0,-.038,.38,.35]));
    root.add(a.root);cast.set(n,a);built++;
   }
   const acting=a.root;
   acting.visible=true;
   if(n.role==='viajera')acting.children[1].visible=!rider&&(!alighting||!!alighting.walk);
   if(n.role!=='abuela')acting.children.at(-1)!.visible=!rider;
   let walking=0,sitting=false;
   acting.position.set(n.x,n.y,n.z);
   acting.rotation.y=n.yaw+PI;
   if(rider&&car&&fare){
    const s=sin(car.yaw),c=cos(car.yaw),side=(n.x-car.x)*c-(n.z-car.z)*s<0?-1:1;
    const t=clamp(fare.time/1.76);
    const enter=T.MathUtils.smoothstep(t,.76,1),walk=T.MathUtils.smoothstep(t,0,.76);
    const px=car.x+c*side*1.37-.49*s,pz=car.z-s*side*1.37-.49*c;
    sitting=fare.boarded||t>.94;
    if(sitting){
     // Match the exact cabin datum used by cruise.driverSeat. Only the
     // passenger side is occupied. Friends take precedence in shared cars.
     const frame=frames[driver.selected];
     const x=-(frame?.[2]??.396),y=(frame?.[3]??1.194)+rideHeight(car.tuning),z=frame?.[4]??-.09;
     acting.position.set(car.x+x*c+z*s,car.y+y-1.228,car.z+z*c-x*s);
     acting.rotation.y=car.yaw+PI;
    }else{
     acting.position.set(n.x+(px-n.x)*walk-c*side*.94*enter,n.y+(car.y-n.y)*walk+.078*enter,n.z+(pz-n.z)*walk+s*side*.94*enter);
     acting.rotation.y=atan2(n.x-px,n.z-pz);
     walking=1-enter;
    }
   }else if(alighting?.walk){
    const distance=1.26*(clock-alighting.since);
    const next=follow(alighting.walk,distance);
    const y=ground.footHeight(next.x,next.z,next.y);
    const free=abs(y-alighting.start.y)<.34 && ground.safe({x:next.x,y,z:next.z}) && !ground.inWater(next.x,next.z,y);
    // A passing car or new wall may occupy a once-clear stretch. Hold
    // on the last verified step until it clears, never jump across it.
    if(free){
     alighting.start.set(next.x,y,next.z);
     alighting.angle=next.angle;
    }else alighting.since+=max(0,clock-a.last);
    acting.position.copy(alighting.start);
    acting.rotation.y=alighting.angle+PI;
    walking=free&&distance<alighting.walk.length?1:0;
   }else if(alighting){
    const t=clamp((6.6-alighting.until+clock)/2.84);
    const {start,angle}=alighting;
    const x=start.x+sin(angle)*t*2.9,z=start.z+cos(angle)*t*2.9;
    const y=ground.footHeight(x,z,start.y);
    const free=ground.safe({x,y,z})&&!ground.inWater(x,z,y);
    acting.position.copy(start);
    if(free)acting.position.set(x,y,z);
    walking=free&&t<1?1:0;acting.rotation.y=angle+PI+.67*max(0,t-.65);
   }
   if(d<14||rider||alighting||clock-a.last>.08){
    const facing=wrap(atan2(p.x-n.x,p.z-n.z)-n.yaw);
    let partner:number|undefined;
    if(n.role==='abuela'||n.role==='pescadera'||n.role==='carnicero'){
     for(const [other,voice] of mouths){
      if(other===n||!voice.speaking||gap(n,other)>12||!visible(other))continue;
      partner=wrap(atan2(other.x-n.x,other.z-n.z)-n.yaw);
      break;
     }
    }
    const look=sitting?.2*abs(sin(clock*.71)):rider||alighting?0:facing;
    const state=a.step(clock,look,d,!!car,night,!rider&&!alighting,d<17&&familiarity(n)>0,mouths.get(n),partner);
    a.pose(clock,state,walking,sitting);
    a.last=clock;
   }

  }
 }
 return {update,visible,sleep,detour:divert,walking:(clock:number)=>(!!left&&clock<left.until)||!!last?.walk,
  dispose(){for(const actor of cast.values())actor.skeleton.dispose();root.traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.MeshBasicMaterial)o.material.map?.dispose()});recycle(root);hosts.clear();cast.clear()}};
}
