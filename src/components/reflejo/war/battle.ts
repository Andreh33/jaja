import {aimedContact,shotEnd,sightline} from './grade';
import {lockers,findWeapon} from './lockers';
import {throwScale} from '../force';
import {squad,type CoOp} from './squad';
import type {SquadEvent} from './protocol';
import * as T from 'three';
import {clamp,type Ground,type Body} from '../ground';
import type {instrument} from '../sound';
import type {workshop} from '../workshop';
import {Score,duckDrop,kit,type WarAction,type Gun,type BattleFrame} from './rules';
import {grenadeView} from './grenade-view';
import {warning} from './grenade';
import {combatEye} from '../posture';
import {director,type Enemy} from './director';
import {ordnance} from './ordnance';
import {salvo} from './salvo';
import {arsenal} from './arsenal';
import {troops} from './troops';
const {min,max,sin,cos,hypot,atan2,random}=Math;
const target=new T.Vector3(),barrel=new T.Vector3(),ray=new T.Vector3();
const point=new T.Vector3(),direction=new T.Vector3();
type Arena={
 places?:import('../city').Place[];
 coop?:CoOp;scene:T.Scene;camera:T.PerspectiveCamera;mobile:boolean;ground:Ground;body:Body;
 sound:ReturnType<typeof instrument>;tools:ReturnType<typeof workshop>;
};
export function battle({places=[],coop,scene,camera,mobile,ground,body,sound,tools}:Arena){
 const stash=lockers(scene,ground,places);
 const hands=arsenal(camera,mobile);
 const models=troops(scene,mobile);
 const fx=salvo(scene,mobile);
 const danger=grenadeView(scene,sound,fx);
 const score=new Score();
 let heading=0,from=0,hurt=0;
 const round=director(ground,mobile,sound,fx,score,source=>{
  const delta=atan2(body.x-source.x,body.z-source.z);
  from=delta;hurt=1;sound.emit('impact',undefined,.21,.76);
 },at=>tools.detonate(at,2.1,.42));
 const units=round.enemies;
 const rounds=kit.map(o=>Number(o.mag));
 let gun:Gun=0,clock=0,load=0,aim=0,due=0,fire=0,recoil=0,swap=0,trigger=false,tap=false,scope=false;
 let fuse=0,stockTime=0,pin=false,mark=0,markTime=0,alert=0,bonus='',feed='',countdown=0;
 const projectiles=ordnance(scene,ground,fx,units,blast,p=>sound.emit('alloy',p,.17,1.52));
 const arms:Array<{gun:Gun;until:number}>=Array.from({length:5},()=>({gun:0,until:0}));
 const net=coop?squad(coop,score,round,{
  hit:hurtEnemy,
  struck(){hurt=1;sound.emit('impact',undefined,.17,.81)},
  supply(count){
   for(let j=0;j<count;j++){
    const reward=score.kill();
    if(reward==='strike'||reward==='barrage')notice('Misil listo · Marca el objetivo');
   }
   feed='Baja de equipo';countdown=1;
  },
  hostile(o){
   const y=o.y+1.32-(o.crouch??0)*duckDrop;
   point.set(o.x,y,o.z);
   target.set(o.x-Math.sin(o.yaw)*12,y+Math.sin(o.pitch)*12,o.z-Math.cos(o.yaw)*12);
   fx.trace(point,target,'enemy');sound.emit('rifle',point,.17,.95);
  },
  reply(event,n,pos){
   const friend=coop.peers().find(p=>p.seat===n)?.pose;
   if(event.gun>=3){
    const power=event.gun===3?1:event.gun===4?.68:1.52;
    fx.blast(pos,power);sound.emit(event.gun===5?'strike':'burst',pos,.82);
   }
   if(!friend||event.gun>3)return;
   const o=arms[n];o.gun=event.gun as Gun;o.until=clock+.095;
   barrel.set(friend.x-Math.sin(friend.yaw)*.57,friend.y+combatEye(friend.action)-.18,friend.z-Math.cos(friend.yaw)*.57);
   fx.trace(barrel,pos,event.gun===3?'rocket':'bullet');
   if(event.gun<3)fx.impact(pos,false);
   sound.emit(kit[o.gun].report,barrel,.37);
  },
 }):undefined;
 let lastHit=-1;
 function notice(text:string,duration=2){
  bonus=text;alert=duration;
 }
 function hurtEnemy(o:Enemy,amount:number,critical=false,source?:T.Vector3){
  if(o.fall||score.dead)return;
  o.life-=amount;o.hurt=1;
  markTime=.178;mark=critical?2:1;
  if(o.life>0){sound.hit('steel',0,.11,1.4);return}
  o.fall=.0001;o.shot=0;
  if(source){
   const f=clamp(7.5/hypot(o.x-source.x,o.z-source.z),.67,3)*throwScale;
   o.vx=(o.x-source.x)*f;o.vz=(o.z-source.z)*f;
  }else{o.vx=direction.x*2.7;o.vz=direction.z*2.7}
  mark=3;markTime=.32;
  const reward=score.kill();
  if(reward==='strike')notice('Misil listo · Marca el objetivo',3);
  if(reward==='barrage')notice('Salva doble · 10 s de munición libre',3);
  if(reward==='supply')notice('Suministros · Vida y granada');
  feed=critical?'Precisión':o.kind===2?'Blindado':source?'Explosión':'Baja';
  countdown=1.2;
  sound.hit('bell',0,.21,critical?1.86:1.26);
 }
 function impact(o:Enemy,amount:number,critical:boolean,hits:SquadEvent['hits'],source?:T.Vector3){
  if(net){
   const prev=hits.find(entry=>entry[0]===o.id);
   if(prev)prev[1]+=amount;else hits.push([o.id,amount]);
   if(!net.host){
    mark=critical?2:1;markTime=.21;lastHit=-1;
    return;
   }
  }
  hurtEnemy(o,amount,critical,source);
 }
 function blast(pos:T.Vector3,radius:number,power:number){
  const hits:SquadEvent['hits']=[];
  tools.detonate(pos,radius,power,undefined,power===1);
  sound.emit(power>1?'strike':'burst',pos,.89,power>1?.84:1);
  for(const o of units){
   if(o.fall)continue;
   const d=hypot(pos.x-o.x,pos.z-o.z,pos.y-o.y-.79);
   if(d<radius*1.52)impact(o,Math.ceil(220*power*(1-d/(radius*1.77))),false,hits,pos);
  }
  net?.send(power>1?5:power<1?4:3,pos,hits);
  if(pos.distanceTo(camera.position)<3.15){recoil=max(recoil,.64);hurt=max(hurt,.27)}
 }
 function reload(){
  if(load>0||rounds[gun]===kit[gun].mag||swap>.33||fuse>0)return;
  load=.0001;
  sound.emit('clip',undefined,.48,.84);
 }
 function swapGun(index:Gun){
  if(gun===index||fuse>0)return;
  gun=index;swap=1;fire=0;recoil=0;due=.31;load=0;tap=false;
  sound.emit('clip',undefined,.34,1.36);
 }
 function command(name:WarAction,down=true){
  if(score.dead)return;
  if(name==='trigger'){trigger=down;if(down)tap=true;return}
  if(name==='scope'){scope=down;return}
  if(!down)return;
  if(name==='toggleScope'){scope=!scope;return}
  if(name==='restore'){tools.restore(camera.position,direction);return}
  if(name==='skip'){round.skip();return}
  if(name==='magazine'){reload();return}
  if(name==='grenade'){
   if(!score.stock||stockTime>0||fuse>0){if(!score.stock)notice('Granadas agotadas');return}
   load=0;fuse=.001;pin=true;stockTime=1.25;score.stock--;sound.emit('clip',undefined,.52,1.43);return;
  }
  if(name==='missile'){
   if(!score.missiles){notice('Consigue cinco bajas para el misil');return}
   const impact=sightline(ground,camera.position,direction,112);
   point.copy(impact.point);
   if(!impact.item&&!impact.terrain){
    point.copy(camera.position).addScaledVector(direction,clamp(-camera.position.y/min(-.005,direction.y),12,48));
    point.y=ground.footHeight(point.x,point.z,body.y);
   }
   for(const enemy of units){
    if(enemy.fall)continue;
    if(aimedContact(ground,camera.position,direction,enemy,impact.length,.14)){point.set(enemy.x,enemy.y+.6,enemy.z);break}
   }
   projectiles.strike(point,score.overdrive>0);
   score.missiles--;sound.emit('rocket',undefined,.54,.73);notice('Objetivo fijado · Misiles en vuelo',1.8);
   return;
  }
  const wanted=findWeapon(gun,name,stash.owned);
  if(!(stash.owned&(1<<wanted))||wanted===gun&&stash.owned===1){
   const at=stash.closest(body,wanted===gun?undefined:wanted);
   if(at)notice(kit[at.id].name+' · '+at.name+' · '+Math.ceil(at.distance)+' m',2.2);
   return;
  }
  swapGun(wanted);
 }
 function shoot(){
  const spec=kit[gun];
  if(score.overdrive<=0)rounds[gun]--;
  fire=1;due=max(0,due+spec.delay);
  recoil=min(1,recoil+(gun===0?.37:1));
  sound.emit(spec.report,undefined,.62,.986+random()*.034);
  const eye=camera.position;
  hands.muzzle(barrel);
  if(gun===3){
   projectiles.rocket(eye,direction);return;
  }
  const moving=min(1,hypot(body.vx,body.vz)/6);
  const spread=spec.spread*(1+moving*.62)*(1-aim*(gun===1?.36:.85));
  const lead=score.overdrive>0?1.24:1;
  const hits:SquadEvent['hits']=[];
  let shattered=false;
  for(let i=0;i<spec.projectiles;i++){
   const angle=random()*6.283;
   const f=i===0&&spec.projectiles>1?0:Math.sqrt(random())*spread;
   ray.set(cos(angle)*f,sin(angle)*f,-1).normalize().applyQuaternion(camera.quaternion);
   const env=sightline(ground,eye,ray,spec.reach);
   let distance=env.length,unit:Enemy|undefined,head=false;
   for(const o of units){
    if(o.fall>0)continue;
    const contactPoint=aimedContact(ground,eye,ray,o,distance,mobile?.062:.016);
    if(contactPoint){distance=contactPoint.distance;head=contactPoint.head;unit=o}
   }
   if(unit)shotEnd(ground,target,eye,ray,distance);else target.copy(env.point);
   if(unit){
    impact(unit,Math.round(spec.damage*(head?2.45:1)*lead),head,hits);
    fx.impact(target,unit.kind===2);
   }else if(env.item||env.terrain){
    const material=env.item?.part.surface;
    if(i<3)fx.impact(env.point,material==='steel'||material==='gold');
    if(!shattered&&env.item&&(!env.item.part.fixed||env.item.part.group==='vega-casa')){
     if(gun!==0||material==='glass'||material==='wood'||lastHit!==env.item.id||env.item.part.group==='vega-casa'){
      tools.detonate(env.point,gun===2?.94:gun===1?.81:.27,gun===0?.22:.56,env.item);
      shattered=true;
     }
     lastHit=env.item.id;
    }
   }
   fx.trace(barrel,target,'bullet');
  }
  net?.send(gun,target,hits);
 }
 function update(dt:number,yaw:number,visible:boolean){
  heading=yaw;camera.getWorldDirection(direction);
  if(dt>0){
   clock+=dt;
   const advanced=net?.receive(dt);
   if(!net||net.host)score.step(dt);
   else score.overdrive=max(0,score.overdrive-dt);
   countdown-=dt;alert-=dt;markTime-=dt;stockTime=max(0,stockTime-dt);
   if(markTime<=0)mark=0;
   fire=max(0,fire-dt*9.3);
   recoil*=Math.exp(-dt*12.7);
   hurt=max(0,hurt-dt*2.31);
   swap=max(0,swap-dt*2.54);
   const spec=kit[gun];
   aim=T.MathUtils.damp(aim,scope&&load<=0&&swap<.1&&fuse===0?1:0,17,dt);
   if(!score.dead){
    const pickup=visible&&fuse<=0?stash.update(body,clock):undefined;
    if(pickup!==undefined){swapGun(pickup);notice(kit[pickup].name+' · '+kit.filter((_,i)=>stash.owned&(1<<i)).length+'/4 armas',2.3);sound.hit('bell')}
    if(advanced||((!net||net.host)&&round.update(dt,camera.position,direction,body,net?.peers()))){
     rounds.forEach((_,i)=>rounds[i]=kit[i].mag);load=0;
     notice('Zona despejada · Munición y vida',2.8);
    }
    if(fuse>0){
     fuse+=dt/.68;
     if(fuse>.43&&pin){pin=false;projectiles.grenade(camera.position,direction);sound.hit('swoop',0,.62)}
     if(fuse>=1)fuse=0;
    }
    if(load>0){
     const old=load;
     load+=dt/spec.load;
     if(old<.62&&load>=.62)sound.emit('clip',undefined,.57,1.11);
     if(load>=1){rounds[gun]=spec.mag;load=0;sound.emit('clip',undefined,.31,1.47)}
    }
    due=max(-dt,due-dt);
    if(!score.dead&&due<=0&&load<=0&&swap<=.22&&fuse<=0){
     if(rounds[gun]<=0&&score.overdrive<=0)reload();
     else if(trigger||tap){shoot();tap=false}
    }
    projectiles.update(dt);
   }
   net?.flush(dt);
   danger.update(score.dead&&round.lob&&round.lob.left>0?undefined:round.lob,camera.position,yaw,dt);
   fx.update(dt,clock,camera);
  }
  models.update(dt,clock,units);
  hands.update(dt,clock,{weapon:gun,aim,recoil,fire,load,throwing:fuse,speed:hypot(body.vx,body.vz),
   visible:visible&&!score.dead,swap});
 }
 function panel():BattleFrame{
  const c=cos(heading),s=sin(heading);
  const radar=units.filter(o=>!o.fall).map(o=>{
   const dx=o.x-body.x,dz=o.z-body.z;
   const scale=1/max(30,hypot(dx,dz));
   return {x:(dx*c-dz*s)*scale,z:(dx*s+dz*c)*scale,heavy:o.kind===2,flash:o.shot>.1};
  });
  const nearby=stash.closest(body);
  const pickup=nearby?(kit[nearby.id].name+' · '+nearby.name+' · '+Math.ceil(nearby.distance)+' m'):'';
  return {owned:stash.owned,pickup,shared:!!net,host:net?.host??true,waiting:!!net?.waiting,gun,round:score.round,incoming:round.pending,left:round.left,kills:score.kills,
   personalBest:score.personalBest,health:Math.ceil(score.health),bullets:rounds[gun],
   time:round.wait,load,aim,stock:score.stock,chain:score.chain,missiles:score.missiles,mark,
   feed:countdown>0?feed:'',bonus:alert>0?bonus:'',alert,hurt,from:heading-from,dead:score.dead,
   side:score.overdrive,last:clock,scope,grenadeTime:stockTime,radar,danger:warning(round.lob,camera.position,heading)};
 }
 return {
  update,panel,command,match:net?.match,
  ally(seat:number){const a=arms[seat];return {gun:a.gun,shot:clock<a.until}},
  get alignment(){return aim},
  get zoom(){return 1-aim*(1-kit[gun].zoom/70)},
  get dead(){return score.dead},
  get climb(){return recoil*(gun===0?.008:gun===1?.044:.025)},
  cancel(){trigger=tap=scope=false},
  move(){if(!net)round.relocate();projectiles.clear()},
  dispose(){stash.dispose();round.dispose();models.dispose();hands.dispose();danger.dispose();fx.dispose();projectiles.dispose()}
 };
}
