import {Vector3,MathUtils} from 'three';
import {bodyAt,dist,type Ground,type Body,clamp} from '../ground';
import type {Player} from '../network/types';
import {navigation} from '../navigation';
import {armour,unitLimit,waveSize,duckDrop,type Score} from './rules';
import {localSight} from './grade';
import {combatEye} from '../posture';
import {coverSearch,sheltered,type Cover} from './cover';
import {exposure,gesture,planLob,releaseIn,type Lob} from './grenade';
import {onMap} from '../network/wire';
import type {UnitPose} from './troops';
import type {instrument} from '../sound';
import type {salvo} from './salvo';

export type Enemy=UnitPose&Body&{
 life:number;timer:number;stray:number;lost:number;age:number;
 target?:string;lastSeen?:Point;stuck?:number;rangeAge?:number;stepping?:number;
 cover?:Cover;probeAt?:number;duckUntil?:number;grenadeAt?:number;
 seen:boolean;dn:number;dx:number;dz:number;check:number;step:number;
};
type Effects=ReturnType<typeof salvo>;
type Fx=ReturnType<typeof instrument>;
type Point={x:number;y:number;z:number};
const muzzle=new Vector3(),end=new Vector3(),to=new Vector3();
const {sin,cos,hypot,max,min,atan2,random}=Math;
const viable=(p:Point,g:Ground)=>{
 const limits=g.limits(p.x,p.z);
 return p.x>limits.west+.34&&p.x<limits.east-.34&&p.z>limits.north+.34&&p.z<limits.south-.34&&
  onMap(p.x,p.z)&&g.safe(p,true)&&p.y>=g.floor(p.x,p.z,p.y)-.06;
};
const clear=(o:Ground['pieces'][number])=>o.part.solid!==false||o.part.surface==='glass';

export function director(ground:Ground,compact:boolean,sound:Fx,fx:Effects,score:Score,onHit:(v:Point)=>void,
 detonate?:(at:Vector3)=>void){
 // Expand just one field per frame, even when friends split across town.
 type Sector={id:string;point:Point;eye:Vector3;dir:Vector3;nav:ReturnType<typeof navigation>;entries:Point[];load:number};
 const sectors:Sector[]=[];
 const roster=new Map<string,Sector>();
 function patrol(id:string,point:Point,yaw:number,eye?:Vector3,dir?:Vector3,action=0){
  let s=roster.get(id);
  if(!s){
   s={id,point,eye:new Vector3(),dir:new Vector3(),nav:navigation(ground),entries:[],load:0};
   roster.set(id,s);
  }
  s.point=point;s.load=0;
  if(eye&&dir){s.eye.copy(eye);s.dir.copy(dir)}
  else{s.eye.set(point.x,point.y+combatEye(action),point.z);s.dir.set(-sin(yaw),0,-cos(yaw))}
  sectors.push(s);
 }
 function survey(dt:number,eye:Vector3,dir:Vector3,body:Body,peers:Player[]){
  sectors.length=0;
  patrol('home',body,0,eye,dir);
  for(const p of peers)if(p.online&&sectors.length<5)patrol(p.id||String(sectors.length),p.pose,p.pose.yaw||0,undefined,undefined,p.pose.action);
  for(const [id,s] of roster)if(!sectors.includes(s)){s.nav.dispose();roster.delete(id)}
  const s=sectors[frame%sectors.length];
  s.nav.update(s.point,dt*sectors.length,compact?.64:1.15);
  for(const o of enemies){
   const assigned=o.target&&roster.get(o.target);
   if(assigned&&!o.fall)assigned.load++;
  }
 }
 const enemies:Enemy[]=[];
 const coverAt=coverSearch(ground);
 let lob:Lob|undefined,lobId=0,nextLob=4.2,nextCover=0;
 let clock=0,frame=0,nextId=0;
 let waiting=3.45,pending=waveSize(1),launch=0;
 const visible=(from:Vector3,target:Vector3)=>{
  const ray=to.subVectors(target,from);
  const reach=ray.length();
  if(reach>61)return false;
  if(reach<.42)return true;
  const hit=localSight(ground,from,target,.22,clear);
  return !hit.item&&!hit.terrain;
 };
 function candidate(eye:Vector3,dir:Vector3,base:Point,hidden:boolean,lower=false){
  // When the player has jumped across town or the streets are still being
  // surveyed, use walkable arcs around the player. Reject rooftops and
  // the far bank of the canal instead of stacking actors at the origin.
  const phi=atan2(-dir.x,-dir.z)+retry*1.83,trial=bodyAt();
  const elevated=base.x>350&&base.y>3.2;
  for(let i=0;i<(lower?32:25);i++){
   const yaw=phi+i*2.399+(nextId+1)*1.913;
   // An isolated roof may have no path to a comparable height for blocks.
   // Keep the reserve ring outside 35 m but within the existing firing range.
   const length=lower?35.2+((nextId+i*3)%17)*.09:43+((nextId+i*3)%13);
   const x=base.x-sin(yaw)*length,z=base.z-cos(yaw)*length;
   trial.x=x;trial.z=z;trial.y=ground.footHeight(x,z,base.y);
   if((!lower&&Math.abs(trial.y-base.y)>3.2)||!viable(trial,ground))continue;
   if(enemies.some(v=>dist(trial,v)<2.35)||sectors.some(s=>dist(s.point,trial)<35))continue;
   if(hidden&&sectors.some(s=>!s.nav.hidden(trial,s.eye,s.dir)))continue;
   if(elevated&&retry<2*sectors.length&&!visible(muzzle.set(x,trial.y+1.49,z),eye))continue;
   return {x,y:trial.y,z};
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
    entries.push(...nav.spawns(12,eye,dir,score.round*601+nextId*47+Math.floor(clock),43,true));
   }
   while(entries.length){
    const point=entries.pop()!;
    if(dist(body,point)>58||dist(body,point)<42||!viable(point,ground))continue;
    if(sectors.some(s=>dist(s.point,point)<35||!s.nav.hidden(point,s.eye,s.dir)))continue;
    if(enemies.every(v=>dist(v,point)>2.35)){p=point;break}
   }
  }
  const elevated=body.x>350&&body.y>3.2;
  p??=candidate(eye,dir,body,true);
  if(!p&&elevated)p=candidate(eye,dir,body,true,true);
  p??=candidate(eye,dir,body,false);
  if(!p&&elevated)p=candidate(eye,dir,body,false,true);
  // Only on a confined landing: prefer its farthest walkable exit.
  if(!p&&nav.ready){
   p=nav.spawns(12,eye,dir,score.round*77+nextId)
    .filter(q=>sectors.every(s=>dist(q,s.point)>21)&&enemies.every(v=>dist(v,q)>1.92))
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
  muzzle.set(o.x,o.y+1.35-(o.crouch??0)*duckDrop,o.z);
  const rate=clamp(.65-distance*.016+score.round*.009,.14,.74);
  const lands=random()<rate;
  end.copy(eye);
  if(lands)end.y-=.21;else{
   const bias=(random()>.5?1:-1)*(.59+random()*1.04);
   end.x+=cos(o.yaw)*bias;end.z-=sin(o.yaw)*bias;end.y+=random()*1.52-.93;
  }
  const length=to.subVectors(end,muzzle).length();
  if(length<.025)return;
  const hit=localSight(ground,muzzle,end,0,clear);
  o.shot=1;fx.trace(muzzle,hit.point,'enemy');
  sound.emit('rifle',muzzle,.185,heavy?.78:1.17);
  if(hit.item||hit.terrain){fx.impact(hit.point,hit.item?.part.surface==='steel');return}
  if(lands&&score.hurt(heavy?3:2))onHit(o);
 }
 function releaseCover(o:Enemy){
  o.cover=undefined;o.probeAt=clock+1.6+o.id%4*.51;o.check=0;
  o.stray=-o.stray;o.stepping=0;o.stuck=0;
 }
 function tactics(o:Enemy,dt:number,d:number,eye:Vector3){
  if(o.cover&&(d<4.2||o.cover.piece.dead||!o.grounded||o.cover.duration>7.5))releaseCover(o);
  if(!o.cover&&o.age>.98&&o.grounded&&o.seen&&d>6&&d<35&&
     clock>=(o.probeAt??0)&&clock>=nextCover&&o.kind!==1){
   // Bound the broad-phase across the entire squad, not per bot.
   nextCover=clock+(compact?.055:.031);
   o.probeAt=clock+1.16+o.id%5*.116;
   o.cover=coverAt(o,eye,o.stray,enemies);
   if(o.cover){o.stepping=0;o.stuck=0}
   else if(d<26&&(o.hurt>.3||!o.duckUntil||clock>o.duckUntil+2.35)){
    // Drop to one knee for a stable shot when there is no hard cover.
    o.duckUntil=clock+1.06+(o.id%4)*.22;
   }
  }
  const c=o.cover;
  if(!c)return;
  c.time+=dt;c.duration+=dt;
  if(c.phase==='run'){
   if(dist(o,c.hide)<.19){
    c.phase='hide';c.time=0;o.check=0;
   }else if(c.time>3.1){releaseCover(o);return}
  }
  if(c.phase==='hide'&&c.time>.96+.21*(o.id%3)){
   c.phase='peek';c.time=0;o.check=0;
   o.timer=min(o.timer,.24);
  }
  if(c.phase==='peek'&&(c.time>1.61||o.hurt>.69&&c.time>.32)){
   if(++c.volleys>=2||!o.seen&&c.time>1.59){releaseCover(o);return}
   c.phase='run';c.time=0;
  }
  return c.phase==='peek'?c.aim:c.hide;
 }
 function throwAt(o:Enemy,body:Point,d:number){
  if(lob||clock<nextLob||clock<(o.grenadeAt??0)||o.age<1.46||o.hurt>.23||
     o.kind===1||!o.grounded||d<8||d>28||(o.crouch??0)>.19||o.cover&&o.cover.phase!=='peek')return;
  const target=o.seen?body:o.lastSeen;
  if(!target||o.lost>1.66)return;
  o.grenadeAt=clock+2.77;
  nextLob=clock+.23;
  const id=lobId+1;
  const proposed=planLob(ground,id,o,target);
  if(!proposed)return;
  lob=proposed;lobId=id;
  o.grenadeAt=clock+17;o.timer=1.29;
  o.vx=o.vz=o.stepping=0;
  nextLob=clock+max(7.7,12-score.round*.37);
 }
 function countdownLob(dt:number,authority:boolean){
  if(!lob)return;
  const owner=enemies.find(o=>o.id===lob!.thrower);
  if(authority&&releaseIn(lob)>0&&(!owner||owner.fall>0)){
   if(owner)owner.throwing=0;
   lob=undefined;nextLob=clock+2;return;
  }
  const previous=lob.left;
  // Only an acknowledged detonation can damage the shared city. Stop at
  // the last sliver of the fuse if a peer is waiting for the host.
  if(authority||previous<=0)lob.left-=dt;
  else lob.left=max(.001,previous-dt);
  if(owner)owner.throwing=gesture(lob);
  if(authority&&previous>0&&lob.left<=0){
   const amount=exposure(ground,lob.end,sectors);
   if(score.hurt(amount,true))onHit(lob.end);
   detonate?.(lob.end);
  }
  if(lob.left<=-.82)lob=undefined;
 }
 function move(o:Enemy,dt:number,{eye,point:body,nav}:Sector){
  const dx=body.x-o.x,dz=body.z-o.z,d=max(.01,hypot(dx,dz));
  o.age+=dt;o.timer-=dt;o.shot=max(0,o.shot-dt*5);
  o.hurt=max(0,o.hurt-dt*2.88);o.check-=dt;
  const angle=atan2(-dx,-dz);
  const drop=(o.crouch??0)*duckDrop;
  o.pitch=clamp(atan2(eye.y-o.y-1.6+drop,d),-.64,.74);
  const range=o.kind===1?5.4:o.kind===2?12:9.1;
  if(o.check<=0){
   o.check=.13+random()*.11;
   if(o.cover&&!sheltered(ground,o.cover,eye))releaseCover(o);
   muzzle.set(o.x,o.y+1.49-drop,o.z);
   o.seen=visible(muzzle,eye);
   if(o.seen)o.lastSeen={x:body.x,y:body.y,z:body.z};
  }
  o.lost=o.seen?0:o.lost+dt;
  o.rangeAge=d>37?(o.rangeAge||0)+dt:0;
  const destination=tactics(o,dt,d,eye);
  throwAt(o,body,d);
  const throwing=lob?.thrower===o.id&&releaseIn(lob)>-.29;
  const hide=o.cover?.phase==='hide';
  const kneel=o.grounded&&!throwing&&(hide||!o.cover&&d>6&&o.seen&&(o.duckUntil??0)>clock);
  o.crouch=MathUtils.damp(o.crouch??0,kneel?1:0,11.3,dt);
  if(o.crouch<.002)o.crouch=0;
  if(o.seen&&!throwing&&(!o.cover||o.cover.phase==='peek'&&dist(o,o.cover.aim)<.25)&&
     o.age>.98&&o.timer<=0&&d<=37&&o.hurt<.65)fire(o,eye,d);
  if(throwing){o.dx=0;o.dz=0}
  else if(destination){
   const dx=destination.x-o.x,dz=destination.z-o.z;
   const norm=max(.64,hypot(dx,dz));
   o.dx=dx/norm;o.dz=dz/norm;
  }else if((frame+o.id)%4===0||o.age<=dt){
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
  if(!throwing&&o.stepping&&o.stepping>clock){x=-o.dz*o.stray;z=o.dx*o.stray}
  for(const other of enemies){
   if(throwing)break;
   if(other===o||other.fall>0||Math.abs(other.y-o.y)>1.31)continue;
   const ax=o.x-other.x,az=o.z-other.z,apart=ax*ax+az*az;
   if(apart>2.25)continue;
   const weight=max(0,1/max(.018,apart)-(destination?1.64:.444));
   x+=ax*weight;z+=az*weight;
  }
  if(d<1.6){x-=dx/d*1.9;z-=dz/d*1.9}
  if(o.grounded&&o.y>1.8&&o.seen&&d<=37)({x,z}=nav.guard(o,x,z));
  const look=o.seen||throwing||destination?angle:atan2(-x,-z),turn=look-o.yaw;
  o.yaw+=atan2(sin(turn),cos(turn))*min(1,dt*10.2);
  const velocity=(o.kind===2?1.82:o.kind===1?4.28:2.83)*(1+min(.3,score.round*.018))*(1-o.hurt*.59)*
   (1-o.crouch*.79)/max(1,hypot(x,z));
  const prevX=o.x,prevZ=o.z;
  o.vx=MathUtils.damp(o.vx,x*velocity,9,dt);
  o.vz=MathUtils.damp(o.vz,z*velocity,9,dt);
  ground.advance(o,dt);
  o.speed=hypot(o.x-prevX,o.z-prevZ)/max(dt,.0001);
  if(o.speed<.14&&o.grounded&&!throwing&&!destination&&!kneel){
   o.stuck=(o.stuck||0)+dt;
   if(o.stuck>.42){o.stepping=clock+.57;o.stuck=0;o.stray=-o.stray}
  }else o.stuck=0;
  o.step+=o.speed*dt;
  if(o.step>.94){o.step=0;if(d<9&&o.grounded)sound.emit('vault',o,.079,1.43)}
  return d>78||o.swimming||o.lost>31||o.rangeAge>25||o.y< -20;
 }
 function seek(o:Enemy,dt:number){
  let s=o.target?roster.get(o.target):undefined;
  if(!s||dist(o,s.point)>71){
   if(s)s.load--;
   s=sectors.reduce((a,b)=>dist(a.point,o)+a.load*4<=dist(b.point,o)+b.load*4?a:b);
   s.load++;o.target=s.id;o.check=0;o.lost=0;o.lastSeen=undefined;o.cover=undefined;
  }
  return move(o,dt,s);
 }
 function update(dt:number,eye:Vector3,dir:Vector3,body:Body,peers:Player[]=[]){
  if(score.dead)return;
  clock+=dt;frame++;
  survey(dt,eye,dir,body,peers);
  countdownLob(dt,true);
  if(score.dead)return;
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
  if(pending===0&&alive===0&&(!lob||lob.left<=0)){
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
  get lob(){return lob},
  adopt(incoming?:Lob){
   if(lob&&incoming?.id!==lob.id){
    const owner=enemies.find(o=>o.id===lob!.thrower);
    if(owner)owner.throwing=0;
   }
   if(lob&&incoming?.id===lob.id)incoming.left=min(incoming.left,lob.left);
   lob=incoming;
   if(!lob)return;
   lobId=max(lobId,lob.id);
   nextLob=clock+7.7;
  },
  countdown(dt:number){waiting=max(0,waiting-dt);countdownLob(dt,false)},
  skip(){waiting=0},relocate(){
   pending+=enemies.reduce((n,o)=>n+Number(o.fall===0),0);
   waiting=2.2;lob=undefined;for(const s of sectors)s.entries.length=0;enemies.length=0;
  },dispose(){for(const s of roster.values())s.nav.dispose();roster.clear();sectors.length=enemies.length=0}
 };
}
