import * as T from 'three';
import type {Ground} from './ground';
import type {instrument} from './sound';
import {cafe,casino,drinks,seats,service,top} from './terrazas-mesas';
import {recycle} from './pistas-formas';
import {salaLocal,salaWorld,salaYaw} from './vega/bazar-entrada';

type Point={x:number;y:number;z:number};
type Seat=Point&{yaw:number;pitch:number};
type Score={title:string;score:string;hint:string;meter?:number};
const club='Barra de la discoteca';
export function terrazas(scene:T.Scene,ground:Ground,mobile:boolean,sound?:Pick<ReturnType<typeof instrument>,'hit'>,barReady=()=>false){
 const root=new T.Group();root.name='Terrazas de las dos plazas';
 let tables:ReturnType<typeof cafe>|undefined,order:ReturnType<typeof service>|undefined;
 let seat:typeof seats[number]|undefined;
 let index=0,clock=0,press=-1,fill=1,lift=0,active=false,tone=0;
 const {abs,min,max}=Math;
 function nearest(b:Point){
  if(b.y<-.12||b.y>.44||b.x<2700||b.x>3510)return;
  if(barReady()){
   const {x,z}=salaLocal(b.x,b.z);
   if(x>=-3.11&&x< -1.95&&z>=-8.05&&z<=-3.68){
    const glass=salaWorld(-3.29,z);
    return {...salaWorld(-2.585,z),y:1.635,yaw:salaYaw+Math.PI/2,pitch:-.39,cx:glass.x,cz:glass.z,name:club};
   }
  }
  if(abs(b.z+675)>28&&abs(b.z-866)>8)return;
  let choice:typeof seat,best=1.79**2;
  for(const s of seats){
   const d=(s.x-b.x)**2+(s.z-b.z)**2;
   if(d<best){best=d;choice=s}
  }
  return choice;
 }
 function cue(body:Point){
  if(active)return seat?.name===club?'Dejar la copa':'Levantarse';
  const place=nearest(body);
  return place?.name===club?'Pedir una copa':place?'Sentarse en la terraza':undefined;
 }
 function start(body:Point){
  if(active)return;
  const s=nearest(body);
  if(!s||!ground.safe(body))return;
  seat=s;active=true;clock=lift=tone=index=0;fill=1;press=-1;
  if(!order){order=service(mobile);root.add(order.root)}
  order.root.position.set(s.cx,s.name===club?1.223:top,s.cz);order.root.rotation.y=s.yaw;order.root.visible=true;
  order.select(index);update(0,0,body,s.yaw,s.pitch);
  sound?.hit('wood',0,.227,.871);
  return {yaw:s.yaw,pitch:s.pitch};
 }
 function stop(){active=false;press=-1}
 function pulse(down:boolean){
  if(!active||!order)return;
  if(down){if(press<0)press=clock;return}
  if(press>=0&&clock-press<.251&&lift===0){
   index=fill>0?(index+1)%drinks.length:index;
   fill=1;order.select(index);
   sound?.hit('glass',.14,.28,1.1+index*.094);
  }
  press=-1;
 }
 function update(dt:number,_time:number,body:Point,yaw?:number,pitch?:number){
  const near=abs(body.x-casino.x)<76&&abs(body.z-casino.z)<76;
  if(near&&!tables){tables=cafe(mobile);root.add(tables)}
  if(tables)tables.visible=near;
  root.visible=near||!!seat;
  if(root.visible&&!root.parent)scene.add(root);
  if(!seat||!order)return;
  if(seat.name===club&&!barReady()){stop();lift=0}
  if((body.x-seat.x)**2+(body.z-seat.z)**2>5||body.y>.69){stop();lift=0}
  const step=T.MathUtils.clamp(dt,0,.16);
  clock+=step;
  const sipping=active&&press>=0&&clock-press>=.251&&fill>0;
  const was=lift;
  lift=sipping?min(1,lift+step/.425):max(0,lift-step/.479);
  if(was>0&&lift===0)sound?.hit('glass',.203,.198,.84);
  if(sipping&&lift===1&&step>0){
   fill=max(0,fill-step/3.5);
   if(clock>=tone){tone=clock+.61;sound?.hit('water',.041,.217,1.34+.31*fill)}
  }
  order.pose(clock,fill,T.MathUtils.smoothstep(lift,0,1),yaw===undefined?0:yaw-seat.yaw,pitch??seat.pitch);
  if(!active&&!lift){order.root.visible=false;seat=undefined}
 }
 function status():Score{
  const score=drinks[index].name+' · '+Math.ceil(250*fill)+' ml';
  const hint=fill===0?'Toca para rellenar':lift>0?'Suelta para dejar el vaso':'Toca para cambiar · Mantén para beber';
  return {title:seat?.name??'Terraza',score,hint,meter:fill};
 }
 return {cue,start,get active(){return active},get placement():Seat|undefined{return active?seat:undefined},
  pulse,update,status,stop,dispose(){stop();seat=undefined;recycle(root)}};
}
