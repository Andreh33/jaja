import {Vector3,MathUtils} from 'three';
import {bodyAt,dist,type Ground,type Body,clamp} from '../ground';
import type {Player} from '../network/types';
import {navigation} from '../navigation';
import {armour,unitLimit,waveSize,type Score} from './rules';
import type {UnitPose} from './troops';
import type {instrument} from '../sound';
import type {salvo} from './salvo';

export type Enemy=UnitPose&Body&{
 life:number;timer:number;stray:number;lost:number;age:number;
 target?:string;lastSeen?:Point;stuck?:number;rangeAge?:number;stepping?:number;
 seen:boolean;dn:number;dx:number;dz:number;check:number;step:number;
};
type Effects=ReturnType<typeof salvo>;
type Fx=ReturnType<typeof instrument>;
type Point={x:number;y:number;z:number};
const muzzle=new Vector3(),end=new Vector3(),to=new Vector3();
const {sin,cos,hypot,max,min,atan2,random}=Math;
const viable=(p:Point,g:Ground)=>g.safe(p,true)&&p.y>=g.floor(p.x,p.z,p.y)-.06;
const clear=(o:Ground['pieces'][number])=>o.part.solid!==false||o.part.surface==='glass';

export function director(ground:Ground,compact:boolean,sound:Fx,fx:Effects,score:Score,onHit:(v:Point)=>void){
 // Expand just one field per frame, even when friends split across town.
 type Sector={id:string;point:Point;eye:Vector3;dir:Vector3;nav:ReturnType<typeof navigation>;entries:Point[];load:number};
 const sectors:Sector[]=[];
 const roster=new Map<string,Sector>();
 function patrol(id:string,point:Point,yaw:number,eye?:Vector3,dir?:Vector3){
  let s=roster.get(id);
  if(!s){
   s={id,point,eye:new Vector3(),dir:new Vector3(),nav:navigation(ground),entries:[],load:0};
   roster.set(id,s);
  }
  s.point=point;s.load=0;
  if(eye&&dir){s.eye.copy(eye);s.dir.copy(dir)}
  else{s.eye.set(point.x,point.y+1.53,point.z);s.dir.set(-sin(yaw),0,-cos(yaw))}
  sectors.push(s);
 }
 function survey(dt:number,eye:Vector3,dir:Vector3,body:Body,peers:Player[]){
  sectors.length=0;
  patrol('home',body,0,eye,dir);
  for(const p of peers)if(p.online&&sectors.length<5)patrol(p.id||String(sectors.length),p.pose,p.pose.yaw||0);
  for(const [id,s] of roster)if(!sectors.includes(s)){s.nav.dispose();roster.delete(id)}
  const s=sectors[frame%sectors.length];
  s.nav.update(s.point,dt*sectors.length,compact?.64:1.15);
  for(const o of enemies){
   const assigned=o.target&&roster.get(o.target);
   if(assigned&&!o.fall)assigned.load++;
  }
 }
 const enemies:Enemy[]=[];
 let clock=0,frame=0,nextId=0;
 let waiting=3.45,pending=waveSize(1),launch=0;
 const visible=(from:Vector3,target:Vector3)=>{
  const ray=to.subVectors(target,from);
  const reach=ray.length();
  if(reach>48)return false;
  return reach<.42||ground.ray(from,ray.normalize(),reach-.22,'aim',clear).length>=reach-.24;
 };
 function candidate(eye:Vector3,dir:Vector3,base:Point,front:boolean){
  // When the player has jumped across town or the streets are still being
  // surveyed, use walkable arcs around the player. Reject rooftops and
  // the far bank of the canal instead of stacking actors at the origin.
  const phi=atan2(-dir.x,-dir.z),trial=bodyAt();
  for(let i=0;i<25;i++){
   const yaw=phi+(front?((i%2?1:-1)*(.18+.048*i)):i*2.399+nextId*1.413);
   const length=front?29+i%9:26+((nextId+i*3)%16);
   const x=base.x-sin(yaw)*length,z=base.z-cos(yaw)*length;
   trial.x=x;trial.z=z;trial.y=ground.footHeight(x,z,base.y);
   if(Math.abs(trial.y-base.y)>3.2||!viable(trial,ground))continue;
   if(front&&!visible(eye,end.set(x,trial.y+1.47,z)))continue;
   if(sectors.every(s=>dist(s.point,trial)>19)&&enemies.every(v=>dist(trial,v)>1.65))return {x,y:trial.y,z};
  }
 }
 let retry=0;
 function spawn(){
  // Give an unopposed teammate priority over proximity to the host.
  const sector=retry?sectors[retry%sectors.length]:sectors.reduce((a,b)=>a.load<=b.load?a:b);
  const {nav,eye,dir,point:body,entries}=sector;
  let p:Point|undefined;
  if(nav.ready){
   if(!entries.length){
    entries.push(...nav.spawns(12,eye,dir,score.round*601+nextId*47+Math.floor(clock),29));
   }
   while(entries.length){
    const point=entries.pop()!;
    if(dist(body,point)>56||!viable(point,ground)||!nav.hidden(point,eye,dir))continue;
    if(sectors.some(s=>dist(s.point,point)<21))continue;
    if(enemies.every(v=>dist(v,point)>2.35)){p=point;break}
   }
  }
  p??=candidate(eye,dir,body,enemies.length===0);
  p??=candidate(eye,dir,body,false);
  // A tiny roof may have no route to a street. Pick its farthest landing.
  if(!p&&nav.ready){
   p=nav.spawns(12,eye,dir,score.round*77+nextId)
    .filter(q=>sectors.every(s=>dist(q,s.point)>10)&&enemies.every(v=>dist(v,q)>1.92))
    .sort((a,b)=>dist(body,b)-dist(body,a))[0];
  }
  if(!p){retry++;return false}
  retry=0;
  const id=++nextId;
  const kind=score.round>=2&&id%7===0?2:id%3===0?1:0;
  const speed=kind===2?1.56:kind===1?3.96:2.55;
  enemies.push({...bodyAt(p.x,p.z,p.y),id,kind,life:armour(kind,score.round),yaw:atan2(p.x-body.x,p.z-body.z),
   target:sector.id,pitch:0,speed,shot:0,hurt:0,fall:0,timer:.91+random()*.72,age:0,lost:0,
   check:0,step:0,stray:id%2?1:-1,seen:false,dn:0,dx:0,dz:0});
  return true;
 }
 function fire(o:Enemy,eye:Vector3,distance:number){
  const heavy=o.kind===2;
  o.timer=(heavy?.63:o.kind===1?1.4:1.04)+random()*.82;
  muzzle.set(o.x-.41*sin(o.yaw),o.y+1.35,o.z-.41*cos(o.yaw));
  const rate=clamp(.65-distance*.016+score.round*.009,.14,.74);
  const lands=random()<rate;
  end.copy(eye);
  if(lands)end.y-=.34;else{
   const bias=(random()>.5?1:-1)*(.59+random()*1.04);
   end.x+=cos(o.yaw)*bias;end.z-=sin(o.yaw)*bias;end.y+=random()*1.52-.93;
  }
  const length=to.subVectors(end,muzzle).length();
  if(length<.025)return;
  const hit=ground.ray(muzzle,to.normalize(),length,'aim',clear);
  o.shot=1;fx.trace(muzzle,hit.point,'enemy');
  sound.emit('rifle',muzzle,.185,heavy?.78:1.17);
  if(hit.item||hit.terrain){fx.impact(hit.point,hit.item?.part.surface==='steel');return}
  if(lands&&score.hurt(heavy?3:2))onHit(o);
 }
 function move(o:Enemy,dt:number,{eye,point:body,nav}:Sector){
  const dx=body.x-o.x,dz=body.z-o.z,d=max(.01,hypot(dx,dz));
  o.age+=dt;o.timer-=dt;o.shot=max(0,o.shot-dt*5);
  o.hurt=max(0,o.hurt-dt*2.88);o.check-=dt;
  const angle=atan2(-dx,-dz);
  o.pitch=clamp(atan2(eye.y-o.y-1.6,d),-.64,.74);
  const range=o.kind===1?5.4:o.kind===2?12:9.1;
  if(o.check<=0){
   o.check=.13+random()*.11;
   muzzle.set(o.x,o.y+1.4,o.z);
   o.seen=visible(muzzle,eye);
   if(o.seen)o.lastSeen={x:body.x,y:body.y,z:body.z};
  }
  o.lost=o.seen?0:o.lost+dt;
  o.rangeAge=d>37?(o.rangeAge||0)+dt:0;
  if(o.seen&&o.age>.98&&o.timer<=0&&d<=37&&o.hurt<.65)fire(o,eye,d);
  if((frame+o.id)%4===0||o.age<=dt){
   // Investigate the last sighting before resuming the street search.
   const last=o.lastSeen;
   const investigate=!o.seen&&last&&o.lost<2.2&&dist(o,last)>1.24&&
    visible(muzzle.set(o.x,o.y+1.35,o.z),end.set(last.x,last.y+1.35,last.z));
   const heading=!investigate&&(!o.seen||d>37)&&nav.ready?nav.heading(o,o.id):null;
   const near=o.seen?clamp((d-range)*.43,-.69,1):1;
   const flank=o.kind===1?.79:o.kind===2?.18:.43;
   const s=o.seen?o.stray*flank*(.79+.21*sin(o.id+clock*.82)):0;
   if(investigate&&last){
    const norm=max(.1,dist(o,last));
    o.dx=(last.x-o.x)/norm;o.dz=(last.z-o.z)/norm;
   }else{
    o.dx=heading?heading.x:(dx*near-dz*s)/d;
    o.dz=heading?heading.z:(dz*near+dx*s)/d;
   }
   if(heading?.jump&&o.grounded){o.vy=6.9;o.grounded=false}
  }
  let x=o.dx,z=o.dz;
  if(o.stepping&&o.stepping>clock){x=-o.dz*o.stray;z=o.dx*o.stray}
  for(const other of enemies){
   if(other===o||other.fall>0||Math.abs(other.y-o.y)>1.31)continue;
   const ax=o.x-other.x,az=o.z-other.z,apart=ax*ax+az*az;
   if(apart>2.25)continue;
   const weight=1/max(.018,apart)-.444;
   x+=ax*weight;z+=az*weight;
  }
  if(d<1.6){x-=dx/d*1.9;z-=dz/d*1.9}
  if(o.grounded&&o.y>1.8&&o.seen&&d<=37)({x,z}=nav.guard(o,x,z));
  const look=o.seen?angle:atan2(-x,-z),turn=look-o.yaw;
  o.yaw+=atan2(sin(turn),cos(turn))*min(1,dt*10.2);
  const velocity=(o.kind===2?1.82:o.kind===1?4.28:2.83)*(1+min(.3,score.round*.018))*(1-o.hurt*.59)/max(1,hypot(x,z));
  const prevX=o.x,prevZ=o.z;
  o.vx=MathUtils.damp(o.vx,x*velocity,9,dt);
  o.vz=MathUtils.damp(o.vz,z*velocity,9,dt);
  ground.advance(o,dt);
  o.speed=hypot(o.x-prevX,o.z-prevZ)/max(dt,.0001);
  if(o.speed<.14&&o.grounded){
   o.stuck=(o.stuck||0)+dt;
   if(o.stuck>.42){o.stepping=clock+.57;o.stuck=0;o.stray=-o.stray}
  }else o.stuck=0;
  o.step+=o.speed*dt;
  if(o.step>.94){o.step=0;if(d<9&&o.grounded)sound.emit('vault',o,.079,1.43)}
  return d>67||o.swimming||o.lost>27||o.rangeAge>18||o.y< -20;
 }
 function seek(o:Enemy,dt:number){
  let s=o.target?roster.get(o.target):undefined;
  if(!s||dist(o,s.point)>61){
   if(s)s.load--;
   s=sectors.reduce((a,b)=>dist(a.point,o)+a.load*4<=dist(b.point,o)+b.load*4?a:b);
   s.load++;o.target=s.id;o.check=0;o.lost=0;o.lastSeen=undefined;
  }
  return move(o,dt,s);
 }
 function update(dt:number,eye:Vector3,dir:Vector3,body:Body,peers:Player[]=[]){
  if(score.dead)return;
  clock+=dt;frame++;
  survey(dt,eye,dir,body,peers);
  waiting=max(0,waiting-dt);launch-=dt;
  let alive=0;
  for(let i=enemies.length-1;i>=0;i--){
   const o=enemies[i];
   if(o.fall>0){
    o.fall=min(1,o.fall+dt/1.4);
    if(o.fall>=1)enemies.splice(i,1);
   }else if(seek(o,dt)){
    enemies.splice(i,1);pending++;
   }else alive++;
  }
  if(pending===0&&alive===0){
   score.clear();pending=waveSize(score.round);for(const s of sectors)s.entries.length=0;waiting=5.8;
   sound.hit('restore',0,.67);sound.hit('bell',0,.38,1.54);
   return true;
  }
  if(waiting<=0&&pending>0&&launch<=0&&alive<unitLimit(score.round,compact)&&enemies.length<(compact?22:32)){
   if(spawn()){pending--;launch=max(.14,.41-score.round*.024)}
   else launch=.35;
  }
 }
 return {
  enemies,update,get left(){return pending+enemies.reduce((n,o)=>n+Number(o.fall===0),0)},
  get wait(){return waiting},get pending(){return pending},
  receive(remaining:number,seconds:number,id:number){pending=remaining;waiting=seconds;nextId=max(nextId,id)},
  countdown(dt:number){waiting=max(0,waiting-dt)},
  skip(){waiting=0},relocate(){
   pending+=enemies.reduce((n,o)=>n+Number(o.fall===0),0);
   waiting=2.2;for(const s of sectors)s.entries.length=0;enemies.length=0;
  },dispose(){for(const s of roster.values())s.nav.dispose();roster.clear();sectors.length=enemies.length=0}
 };
}
