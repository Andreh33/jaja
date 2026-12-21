import {Vector3,MathUtils} from 'three';
import {bodyAt,dist,type Ground,type Body,clamp} from '../ground';
import {navigation} from '../navigation';
import {armour,unitLimit,waveSize,type Score} from './rules';
import type {UnitPose} from './troops';
import type {instrument} from '../sound';
import type {salvo} from './salvo';

export type Enemy=UnitPose&Body&{
 life:number;timer:number;stray:number;lost:number;age:number;
 seen:boolean;dn:number;dx:number;dz:number;check:number;step:number;
};
type Effects=ReturnType<typeof salvo>;
type Fx=ReturnType<typeof instrument>;
type Point={x:number;y:number;z:number};
const otherEye=new Vector3(),muzzle=new Vector3(),end=new Vector3(),to=new Vector3();
const {sin,cos,hypot,max,min,atan2,random}=Math;
const viable=(p:Point,g:Ground)=>g.safe(p,true)&&p.y>=g.floor(p.x,p.z,p.y)-.06;
const clear=(o:Ground['pieces'][number])=>o.part.solid!==false||o.part.surface==='glass';

export function director(ground:Ground,compact:boolean,sound:Fx,fx:Effects,score:Score,onHit:(v:Point)=>void){
 const nav=navigation(ground);
 const enemies:Enemy[]=[];
 let clock=0,frame=0,nextId=0;
 let waiting=3.45,pending=waveSize(1),launch=0,cursor=0;
 let entries:Point[]=[];
 const visible=(from:Vector3,target:Vector3)=>{
  const ray=to.subVectors(target,from);
  const reach=ray.length();
  if(reach>48)return false;
  return reach<.42||!ground.ray(from,ray.normalize(),reach-.22,'aim',clear).item;
 };
 function candidate(eye:Vector3,dir:Vector3,base:Body,front:boolean){
  // When the player has jumped across town or the streets are still being
  // surveyed, use short walkable arcs near the player. Reject rooftops and
  // the far bank of the canal instead of stacking actors at the origin.
  const phi=atan2(-dir.x,-dir.z),trial=bodyAt();
  for(let i=0;i<15;i++){
   const yaw=phi+(front?((i%2?1:-1)*(.18+.048*i)):i*2.399+nextId*1.413);
   const length=front?10+i%6:14+((nextId+i*3)%17);
   const x=base.x-sin(yaw)*length,z=base.z-cos(yaw)*length;
   trial.x=x;trial.z=z;trial.y=ground.footHeight(x,z,base.y);
   if(Math.abs(trial.y-base.y)>3.2||!viable(trial,ground))continue;
   if(front&&!visible(eye,end.set(x,trial.y+1.47,z)))continue;
   if(enemies.every(v=>dist(trial,v)>1.65))return {x,y:trial.y,z};
  }
 }
 function spawn(eye:Vector3,dir:Vector3,body:Body){
  const front=nextId===0||enemies.length===0;
  let p=front?candidate(eye,dir,body,true):undefined;
  if(!p&&nav.ready){
   if(cursor>=entries.length){
    entries=nav.spawns(12,eye,dir,score.round*601+nextId*47+Math.floor(clock));cursor=0;
   }
   for(;cursor<entries.length;){
    const point=entries[cursor++];
    if(dist(body,point)<9||dist(body,point)>56||!viable(point,ground)||!nav.hidden(point,eye,dir))continue;
    if(enemies.every(v=>dist(v,point)>1.26)){p=point;break}
   }
  }
  p??=candidate(eye,dir,body,false);
  if(!p)return false;
  const id=++nextId;
  const kind=score.round>=2&&id%7===0?2:id%3===0?1:0;
  const speed=kind===2?1.56:kind===1?3.96:2.55;
  enemies.push({...bodyAt(p.x,p.z,p.y),id,kind,life:armour(kind,score.round),yaw:atan2(p.x-body.x,p.z-body.z),
   pitch:0,speed,shot:0,hurt:0,fall:0,timer:.91+random()*.72,age:0,lost:0,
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
 function move(o:Enemy,dt:number,eye:Vector3,body:Point){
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
  }
  o.lost=o.seen?0:o.lost+dt;
  if(o.seen&&o.age>.98&&o.timer<=0&&d<34&&o.hurt<.65)fire(o,eye,d);
  if((frame+o.id)%4===0||o.age<=dt){
   const heading=!o.seen&&nav.ready?nav.heading(o,o.id):null;
   const near=o.seen?clamp((d-range)*.43,-.69,1):1;
   const s=o.seen&&d<range+4?o.stray*(.24+.19*sin(o.id+clock*.82)):0;
   o.dx=heading?heading.x:(dx*near-dz*s)/d;
   o.dz=heading?heading.z:(dz*near+dx*s)/d;
   if(heading?.jump&&o.grounded){o.vy=6.9;o.grounded=false}
  }
  let x=o.dx,z=o.dz;
  for(const other of enemies){
   if(other===o||other.fall>0||Math.abs(other.y-o.y)>1.31)continue;
   const ax=o.x-other.x,az=o.z-other.z,apart=ax*ax+az*az;
   if(apart>2.25)continue;
   const weight=1/max(.018,apart)-.444;
   x+=ax*weight;z+=az*weight;
  }
  if(d<1.6){x-=dx/d*1.9;z-=dz/d*1.9}
  if(o.grounded&&o.y>1.8&&o.seen)({x,z}=nav.guard(o,x,z));
  const look=o.seen?angle:atan2(-x,-z),turn=look-o.yaw;
  o.yaw+=atan2(sin(turn),cos(turn))*min(1,dt*10.2);
  const velocity=(o.kind===2?1.82:o.kind===1?4.28:2.83)*(1+min(.3,score.round*.018))*(1-o.hurt*.59)/max(1,hypot(x,z));
  const prevX=o.x,prevZ=o.z;
  o.vx=MathUtils.damp(o.vx,x*velocity,9,dt);
  o.vz=MathUtils.damp(o.vz,z*velocity,9,dt);
  ground.advance(o,dt);
  o.speed=hypot(o.x-prevX,o.z-prevZ)/max(dt,.0001);
  o.step+=o.speed*dt;
  if(o.step>.94){o.step=0;if(d<9&&o.grounded)sound.emit('vault',o,.079,1.43)}
  return d>67||o.swimming||o.lost>14||o.y< -20;
 }
 function seek(o:Enemy,dt:number,eye:Vector3,body:Body,peers:import('../network/types').Player[]){
  let point:Point=body,range=dist(o,body)+Math.abs(body.y-o.y);
  for(const {pose,online} of peers){
   if(!online)continue;
   const d=dist(o,pose)+Math.abs(pose.y-o.y);
   if(d<range&&d<26){point=pose;range=d}
  }
  return move(o,dt,point===body?eye:otherEye.set(point.x,point.y+1.54,point.z),point);
 }
 function update(dt:number,eye:Vector3,dir:Vector3,body:Body,peers:import('../network/types').Player[]=[]){
  if(score.dead)return;
  clock+=dt;frame++;
  nav.update(body,dt,compact?.64:1.15);
  waiting=max(0,waiting-dt);launch-=dt;
  let alive=0;
  for(let i=enemies.length-1;i>=0;i--){
   const o=enemies[i];
   if(o.fall>0){
    o.fall=min(1,o.fall+dt/1.4);
    if(o.fall>=1)enemies.splice(i,1);
   }else if(seek(o,dt,eye,body,peers)){
    enemies.splice(i,1);pending++;
   }else alive++;
  }
  if(pending===0&&alive===0){
   score.clear();pending=waveSize(score.round);entries=[];waiting=5.8;
   sound.hit('restore',0,.67);sound.hit('bell',0,.38,1.54);
   return true;
  }
  if(waiting<=0&&pending>0&&launch<=0&&alive<unitLimit(score.round,compact)&&enemies.length<(compact?22:32)){
   if(spawn(eye,dir,body)){pending--;launch=max(.14,.41-score.round*.024)}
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
   waiting=2.2;entries=[];enemies.length=0;
  },dispose(){nav.dispose();enemies.length=0}
 };
}
