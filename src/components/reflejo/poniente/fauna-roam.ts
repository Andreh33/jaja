import type {Body,Ground} from '../ground';
import {planarContact} from '../contact';
import {westHeight,wild} from './terrain';
import {rigs,type Species} from './fauna-anatomy';

const {sin,cos,hypot,atan2,min,max,PI}=Math;
const dens:readonly [Species,number,number][]=[
 ['rabbit',-148,-24],['rabbit',-150,-21],['rabbit',-156,15],['rabbit',-158,13],
 ['rabbit',-183,54],['rabbit',-184,56],['rabbit',-153,111],['rabbit',-151,108],
 ['partridge',-165,-44],['partridge',-167,-42],['partridge',-164,-43],
 ['partridge',-148,72],['partridge',-149,70],['partridge',-146,70],
 ['partridge',-188,120],['partridge',-189,121],
 ['ibex',-205,-4],['ibex',-207,2],['ibex',-199,58],['ibex',-180,114]
];
const rest=(kind:Species)=>kind==='ibex'?7:kind==='rabbit'?4.5:3.3;
const point={x:0,z:0};

export class Animal{
 readonly phase:number;
 readonly size:number;
 readonly reach:number;
 readonly range:number;
 x=0;y=0;z=0;yaw=0;
 alert=0;effort=0;lift=0;gait=0;escape=false;
 private seed:number;
 private homeX=0;private homeZ=0;
 private targetYaw=0;private total=0;private progress=0;
 private retry=0;private timer=0;private pace=0;private cycles=0;
 constructor(readonly kind:Species,index:number){
  this.seed=Math.imul(index+1,0x4593365)>>>0;
  this.phase=this.random()*2*PI;
  this.size=.86+this.random()*.24;
  this.reach=rigs[kind].reach*this.size;
  this.range=kind==='ibex'?57:32;
  this.targetYaw=this.yaw=this.random()*2*PI;
  this.timer=1+this.random()*rest(kind);
 }
 private random(){
  this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
  return this.seed/4294967296;
 }
 private clear(x:number,z:number,ground:Ground){
  const r=this.reach;
  if((x< -182&&z> -65&&z< -14)||(x< -169&&z>132)||!wild(x,z,r))return false;
  const y=westHeight(x,z),d=max(.26,r*.79);
  const rise=hypot(westHeight(x+d,z)-westHeight(x-d,z),westHeight(x,z+d)-westHeight(x,z-d));
  if(rise>d*(this.kind==='ibex'?1.06:.93))return false;
  point.x=x;point.z=z;
  for(const piece of ground.local(x,z,r)){
   if(piece.dead||piece.part.solid===false&&piece.part.foliage!=='jara')continue;
   if(piece.box.max.y<y||piece.box.min.y>y+2*r)continue;
   if(planarContact(point,piece,r))return false;
  }
  return true;
 }
 private free(x:number,z:number,others:Animal[]){
  for(const o of others){
   if(o===this)continue;
   const limit=o.reach+this.reach+.19;
   if((x-o.x)**2+(z-o.z)**2<limit*limit)return false;
  }
  return true;
 }
 settle(x:number,z:number,ground:Ground,others:Animal[]){
  // Deterministic spiral, so a change of planting never buries a den.
  for(let i=0;i<230;i++){
   const a=i*2.399963,span=Math.sqrt(i)*.78;
   const px=x+cos(a)*span,pz=z+sin(a)*span;
   if(!this.clear(px,pz,ground)||!this.free(px,pz,others))continue;
   this.homeX=this.x=px;this.homeZ=this.z=pz;this.y=westHeight(px,pz);
   return true;
  }
  return false;
 }
 private plan(ground:Ground,others:Animal[],body:Body,flee:boolean){
  const rabbit=this.kind==='rabbit',goat=this.kind==='ibex';
  const homeward=hypot(this.x-this.homeX,this.z-this.homeZ)>6;
  const direction=flee?atan2(this.x-body.x,this.z-body.z):
   homeward?atan2(this.homeX-this.x,this.homeZ-this.z):this.yaw;
  const target=flee?(goat?5.8:rabbit?3.9:5.1):(.65+this.random()*(goat?2.54:1.55));
  const bias=this.random()*1.14-.57;
  const side=this.random()<.5?1:-1;
  let best=0;
  for(let j=0;j<10;j++){
   const yaw=direction+bias+side*(j%2?-1:1)*Math.ceil(j/2)*(flee?.345:.583);
   const dx=sin(yaw),dz=cos(yaw);
   const spacing=goat?.32:.21;
   let d=0;
   while(d<target){
    const next=d+spacing,px=this.x+dx*next,pz=this.z+dz*next;
    if((px-this.homeX)**2+(pz-this.homeZ)**2>144||!this.clear(px,pz,ground)||!this.free(px,pz,others))break;
    d=next;
   }
   if(d>best){best=d;this.targetYaw=yaw;}
   if(best>=target)break;
  }
  if(best<.4){this.retry=this.timer=.46;return;}
  this.progress=0;this.total=best;this.escape=flee;
  this.cycles=Math.ceil(best/(goat?(flee?1.18:.64):rabbit?(flee?1.12:.47):.203));
  this.pace=rabbit?best/(this.cycles*(flee?.295:.395)):goat?(flee?3.42:.73):flee?5.37:.46;
 }
 step(dt:number,body:Body,ground:Ground,others:Animal[],night:number,wet:number){
  const dist=hypot(this.x-body.x,this.z-body.z,this.y-body.y);
  const goat=this.kind==='ibex',rabbit=this.kind==='rabbit';
  const flee=dist<(goat?6.2:rabbit?3.35:4.63);
  const lookout=dist<(goat?13:7);
  this.alert+=((lookout?1:0)-this.alert)*min(1,dt*(lookout?8:1.5));
  if(!this.total){
   this.timer-=dt;this.retry-=dt;
   if(this.timer<=0||flee&&this.alert>.72&&this.retry<=0){
    this.plan(ground,others,body,flee);
   }
   if(!this.total)return;
  }
  // An animal feeding on the verge can break stride if surprised.
  if(flee&&!this.escape&&this.lift<.017){
   this.total=this.effort=this.lift=0;
   this.plan(ground,others,body,true);
   if(!this.total)return;
  }
  const arc=atan2(sin(this.targetYaw-this.yaw),cos(this.targetYaw-this.yaw));
  const turn=dt*(goat?5:12)*(this.escape?1.6:1);
  this.yaw+=max(-turn,min(turn,arc));
  if(Math.abs(arc)>turn)return;
  const stride=min(this.total-this.progress,this.pace*dt);
  const px=this.x+sin(this.yaw)*stride,pz=this.z+cos(this.yaw)*stride;
  if(this.free(px,pz,others)&&this.clear(px,pz,ground)){
   this.x=px;this.z=pz;this.y=westHeight(px,pz);
   this.progress+=stride;
  }else this.progress=this.total;
  const t=this.progress/this.total;
  this.gait=t*this.cycles*PI*2;
  this.effort=min(1,t*9,(1-t)*9);
  const leap=this.gait/(2*PI)%1;
  this.lift=rabbit?(this.escape?.146:.06)*4*leap*(1-leap):
   !goat&&this.escape?min(.87,this.total*.23)*4*t*(1-t):0;
  if(t>=1){
   this.total=0;this.escape=false;this.lift=this.effort=0;
   this.timer=(.91+this.random()*rest(this.kind))*(1+.71*wet+night*(rabbit?-.29:.64));
  }
 }
}

export function colonies(ground:Ground){
 const animals:Animal[]=[];
 for(const [index,[kind,x,z]] of dens.entries()){
  const animal=new Animal(kind,index);
  if(animal.settle(x,z,ground,animals))animals.push(animal);
 }
 return animals;
}
