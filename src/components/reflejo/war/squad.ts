import {Vector3} from 'three';
import {bodyAt,clamp} from '../ground';
import type {Player} from '../network/types';
import type {Enemy,director} from './director';
import type {SquadState,SquadUnit,SquadLink,SquadEvent} from './protocol';
import type {Score} from './rules';
import {packLob,unpackLob} from './grenade';
import {onMap} from '../network/wire';
type Officer=ReturnType<typeof director>;
type SyncEffects={
 hit(unit:Enemy,damage:number,head:boolean,explosion?:Vector3):void;
 reply(event:SquadEvent,seat:number,pos:Vector3):void;
 hostile(unit:Enemy):void;
 struck():void;
 supply(gained:number):void;
};
type XYZ={x:number;y:number;z:number};
const {round,min,max,sin,cos,atan2,exp}=Math;
const hundred=(n:number)=>Math.round(n*100);
const angle=(n:number)=>atan2(sin(n),cos(n));
const to=new Vector3();

export function packUnit(o:Enemy):SquadUnit{
 const unit:SquadUnit=[o.id,hundred(o.x),hundred(o.y),hundred(o.z),hundred(angle(o.yaw)),hundred(o.pitch),
  hundred(clamp(o.speed,0,20)),max(0,round(o.life)),o.kind,hundred(o.shot),o.fall?max(1,hundred(o.fall)):0,hundred(o.hurt)];
 if(o.crouch)unit[12]=hundred(clamp(o.crouch,0,1));
 return unit;
}
export function unpackUnit(u:SquadUnit):Enemy{
 const [id,x,y,z,yaw,pitch,speed,life,kind,shot,fall,hurt]=u;
 return {...bodyAt(x*.01,z*.01,y*.01),id,yaw:yaw*.01,pitch:pitch*.01,speed:speed*.01,
  life,kind:kind as Enemy['kind'],shot:shot*.01,fall:fall*.01,hurt:hurt*.01,crouch:(u[12]??0)*.01,
  timer:.4+(id%7)*.14,stray:id%2?1:-1,lost:0,age:1,seen:false,dn:0,dx:0,dz:0,check:0,step:0};
}

export type CoOp={room:SquadLink;seat:number;initial?:SquadState;peers:()=>Player[]};
export function squad({room,seat,initial,peers}:CoOp,score:Score,officer:Officer,effects:SyncEffects){
 const match=initial?.match??(Math.floor(Math.random()*2147483645)+1);
 let last=initial?.tick??0,writeAt=0,passed=0;
 const ack=initial?[...initial.ack]:[0,0,0,0,0];
 const played=ack.slice();
 let seq=ack[seat]??0;
 for(const {seat:n,event} of room.squad().events){
  if(event.match!==match)continue;
  if(seat===n)seq=max(seq,event.seq);
 }
 const enemies=officer.enemies;
 const tracks=new Map<number,SquadUnit>();
 let host=room.squad().host===seat,previous=host;
 function incoming(state:SquadState,first=false){
  const next=state.round>score.round;
  if(!first&&state.health<score.health)effects.struck();
  if(next&&!first)score.clear();
  if(first){
   score.missiles=min(5,Math.floor(state.kills/5));
  }else if(state.kills>score.kills)effects.supply(state.kills-score.kills);
  score.kills=score.chain=state.kills;
  score.health=state.health;score.round=state.round;
  last=state.tick;passed=0;
  let highest=0;
  tracks.clear();
  for(const u of state.units){
   tracks.set(u[0],u);highest=max(highest,u[0]);
   let o=enemies.find(v=>v.id===u[0]);
   if(!o){o=unpackUnit(u);enemies.push(o)}
   if(u[9]>.01&&u[9]*.01>o.shot+.11)effects.hostile(o);
   if(u[10]&&!o.fall){o.vx=sin(o.yaw)*1.8;o.vz=cos(o.yaw)*1.8}
   o.life=u[7];o.shot=u[9]*.01;o.hurt=u[11]*.01;o.speed=u[6]*.01;
   o.fall=u[10]>0?max(o.fall,u[10]*.01):0;
  }
  for(let i=enemies.length-1;i>=0;i--)if(!tracks.has(enemies[i].id))enemies.splice(i,1);
  officer.receive(state.pending,state.wait*.001,max(highest,state.kills));
  officer.adopt(state.lob?unpackLob(state.lob):undefined);
  for(let i=0;i<5;i++)ack[i]=max(ack[i],state.ack[i]);
  seq=max(seq,ack[seat]);
  return next;
 }
 function interpolate(dt:number){
  passed+=dt;
  const weight=1-exp(-18*dt);
  for(const o of enemies){
   const u=tracks.get(o.id);
   if(!u)continue;
   const dx=u[1]*.01-o.x,dz=u[3]*.01-o.z;
   const amount=dx*dx+dz*dz>18?1:weight;
   o.x+=dx*amount;o.y+=(u[2]*.01-o.y)*amount;o.z+=dz*amount;
   o.yaw+=angle(u[4]*.01-o.yaw)*weight;o.pitch+=(u[5]*.01-o.pitch)*weight;
   o.crouch=(o.crouch??0)+((u[12]??0)*.01-(o.crouch??0))*weight;
   if(o.fall)o.fall=min(1,o.fall+dt/1.4);
   o.shot=max(0,o.shot-dt*5);o.hurt=max(0,o.hurt-dt*2.88);
  }
  officer.countdown(dt);
 }
 let previousLob=0;
 function push(){
  const state:SquadState={match,tick:++last,round:score.round,pending:officer.pending,
   wait:round(officer.wait*1000),kills:score.kills,health:Math.ceil(score.health),
   units:enemies.map(packUnit),ack:[...ack]};
  if(officer.lob)state.lob=packLob(officer.lob);
  previousLob=officer.lob?Math.sign(officer.lob.left):0;
  room.lead(state);
  writeAt=.142;
 }
 if(initial)incoming(initial,true);else if(host)push();
 function receive(dt:number){
  const packet=room.squad();
  previous=host;host=packet.host===seat;
  const state=packet.state;
  let advanced=false;
  if(state?.match===match){
   if(state.tick>last)advanced=incoming(state);
   if(host&&!previous){last=max(last,state.tick);writeAt=0}
  }
  if(!host)interpolate(dt);
  for(const {seat:n,event} of packet.events){
   if(event.match!==match)continue;
   to.set(event.x*.01,event.y*.01,event.z*.01);
   if(event.seq>played[n]){
    played[n]=event.seq;
    if(n!==seat)effects.reply(event,n,to);
   }
   if(!host||event.seq<=ack[n])continue;
   if(n!==seat)for(const [id,amount] of event.hits){
    const o=enemies.find(unit=>unit.id===id);
    if(o&&o.fall===0)effects.hit(o,amount,false,event.gun>=3?to:undefined);
   }
   ack[n]=event.seq;
   if(event.hits.length)writeAt=0;
  }
  return advanced;
 }
 function send(gun:number,pos:XYZ,hits:SquadEvent['hits']){
  // Rural impacts used to be clamped back into the original district.
  const field=onMap(hundred(pos.x)*.01,hundred(pos.z)*.01);
  const event:SquadEvent={match,seq:++seq,gun,x:hundred(field?pos.x:clamp(pos.x,-599,599)),y:hundred(clamp(pos.y,-179,179)),z:hundred(field?pos.z:clamp(pos.z,-599,599)),hits};
  if(host){ack[seat]=event.seq;if(hits.length)writeAt=0}
  room.assist(event);
 }
 let sentDead=false;
 return {
  match,receive,send,peers,
  get host(){return host},
  get waiting(){return !host&&passed>2.65},
  flush(dt:number){
   if(!host||sentDead)return;
   writeAt-=dt;
   if(writeAt<=0||score.dead||previousLob!==(officer.lob?Math.sign(officer.lob.left):0)){push();sentDead=score.dead}
  }
 };
}
