import type {Camera,Scene} from 'three';
import type {Ground,Body} from '../ground';
import type {instrument} from '../sound';
import {fairFixtures,site,world,points,games,track,axle,type Game} from './site';
import {bumperRun,period,tau,duckX,cabinAt,horseAt,pointsFor,prize,wave} from './games';
import {ferrisSignal} from './signal';
import {storm} from './storm';

export {feriaPlace} from './site';
type Audio=Pick<ReturnType<typeof instrument>,'hit'|'emit'>;
type Point={x:number;y:number;z:number};
const {cos,sin,abs,hypot,min,max,round}=Math;
export function feria(scene:Scene,ground:Ground,mobile:boolean,sound:Audio,reward:(amount:number)=>void,notify:(message:string)=>void,session?:()=>import('../network/types').RoomClient|null){
 const lamps=ferrisSignal();
 const now=()=>Math.round(session?.()?.serverTime()??Date.now());
 function bell(reply:boolean,index:number){
  const e={kind:'bells' as const,at:now(),car:index,answer:reply};
  lamps.receive(e,e.at);session?.()?.play(e);
  notify(reply?'¡La feria te responde!':'¡Mira las luces de la noria!');
 }
 const sky=storm(scene,sound),run=bumperRun(),eye={x:0,y:0,z:0};
 let active:Game|undefined,player:Body|undefined,realign=0;
 let model:ReturnType<typeof import('./street').fairground>|undefined;
 let pending=false,disposed=false,inside=false,retry=0,unmount:(()=>void)|undefined;
 let night=0,voltage=1,angle=0,spin=0,clock=0,selected=0,turn=0;
 let gameTime=0,score=0,tries=0,power=0,lag=0,finished=false,ringAt=-1,epochTime:number|undefined;
 let message='',lesson='',beat=-1;
 function prepare(){
  if(pending||model||disposed||clock<retry)return;
  pending=true;
  void import('./street').then(({fairground})=>{
   if(disposed||!inside)return;
   model=fairground(mobile);
   unmount=ground.fixtures(fairFixtures());
   draw();
   lamps.mount(model.root);scene.add(model.root);
  }).catch(()=>{retry=clock+5}).finally(()=>{pending=false});
 }
 function release(){
  unmount?.();unmount=undefined;
  lamps.detach();model?.dispose();model=undefined;
 }
 function point(b:Point){
  if(abs(b.x-site.x)>39||abs(b.z-site.z)>26||b.y<-.31||b.y>1.3)return;
  return games.find(key=>hypot(b.x-site.x-points[key].x,b.z-site.z-points[key].z)<(key==='wheel'?3.75:2.75));
 }
 function cue(b:Point){
  if(active)return active==='wheel'||active==='cups'?'Bajar de la atracción':active==='cars'?'Salir de la pista':'Salir de la caseta';
  const g=point(b);if(g)return points[g].name;
 }
 function seat(b:Body){
  if(!active)return;
  let x=points[active].x,z=points[active].z,y=.049,height=1.56;
  if(active==='wheel'){
   const p=cabinAt(angle+selected);
   x=p.x+.27;y=p.y-1.47;z=p.z+.178;height=.862;
  }else if(active==='cups'){
   // The brass pole runs through the horse's shoulders. Sit behind it.
   const a=spin+selected,p=horseAt(a,clock+selected/2.7);
   x=p.x+.27*sin(a);z=p.z+.27*cos(a);y=p.y+.17;height=1.827;
  }else if(active==='cars'){
   const p=run.racers[0];x=track.x+p.x+.32*sin(p.angle);z=track.z+p.z+.32*cos(p.angle);y=.143;height=1.237;
  }
  b.x=site.x+x;b.y=y;b.z=site.z+z;
  b.vx=b.vy=b.vz=0;b.swimming=false;b.grounded=true;
  eye.x=b.x;eye.y=b.y+height;eye.z=b.z;
 }
 function reset(){
  gameTime=score=tries=power=lag=0;message='';lesson='';finished=false;
  if(active==='cars')run.reset();
 }
 function start(b:Body){
  const g=point(b);if(!g||active||disposed)return;
  if(!model){prepare();notify('Preparando la feria…');return}
  active=g;player=b;reset();realign=0;
  if(g==='wheel')selected=-round(angle*axle.count/tau)*tau/axle.count;
  if(g==='cups')selected=-round(spin*10/tau)*tau/10;
  seat(b);
  sound.hit('bell',0,.47,1.336);
  const yaw=g==='cups'?spin+selected:points[g].yaw;
  return {yaw,pitch:g==='wheel'?-.19:g==='cars'?-.13:g==='hammer'?.09:0};
 }
 function stop(){
  if(active&&player){
   const landing=world(active);
   // Try the boarding area first. If a car now occupies it, find a clear patch alongside it.
   let settled=false;
   for(let i=0;i<5&&!settled;i++)for(let j=0;j<(i?12:1);j++){
    const x=landing.x+.94*i*cos(j*tau/12),z=landing.z+.94*i*sin(j*tau/12);
    const y=ground.floor(x,z,0);
    if(!ground.safe({x,y,z}))continue;
    player.x=x;player.y=y;player.z=z;settled=true;break;
   }
   if(!settled)Object.assign(player,landing);
   player.vx=player.vy=player.vz=0;player.grounded=true;
  }
  active=player=undefined;
 }
 function finish(){
  if(finished)return;
  finished=true;
  score=active==='cars'?run.score:score;
  const amount=prize(score);
  if(amount){reward(amount);ringAt=.16;sound.hit('gold',.09,.42,1.38)}
  else sound.hit('wood',0,.29,.88);
  message=amount?'Premio · '+amount+' €':'Sigue probando';
  notify(message+' · '+score+' puntos');
 }
 function pulse(down:boolean){
  if(!active||!down||lag>0)return;
  if(finished){
   if(active==='cars')realign=points.cars.yaw-run.racers[0].angle;
   reset();lag=.26;return;
  }
  if(active==='cars'){
   if(run.turbo())sound.hit('air',0,.48,1.56);
   return;
  }
  if(active==='wheel'||active==='cups'){
   sound.hit('bell',0,.35,1+turn%3*.141);
   if(active==='wheel'&&eye.y>=27)bell(false,((round(selected*axle.count/tau)%16)+16)%16);
   else if(active==='cups'&&lamps.call&&!lamps.call.answer&&now()-lamps.call.at<9000)bell(true,lamps.call.car);
   turn++;lag=.5;return;
  }
  const hammer=active==='hammer';
  const error=hammer?1-wave(gameTime):abs(duckX(gameTime))/1.87;
  const result=pointsFor(error);
  tries++;score+=result;lag=.625;
  power=hammer?1-error:0;
  lesson=result?'+'+result+' puntos':'¡Por poco!';
  sound.hit(result>75?'bell':result?'brass':'wood',0,.4,1+result*.004);
  if(tries===3)finish();
 }
 function step(dt:number,b:Body,forward=0,side=0){
  if(!active)return 0;
  let delta=realign;realign=0;
  if(!finished){
   gameTime+=dt;
   if(active==='cars'){
    delta+=run.step(dt,forward,side,true,hits=>{
     sound.hit('rubber',0,.57,.72);if(hits)sound.hit('bell',0,.32,1.37);
    });
    if(gameTime>=32)finish();
   }else if(active==='cups')delta=dt*tau/19;
  }
  seat(b);return delta;
 }
 function status(){
  const title=active?points[active].name:'Feria';
  if(active==='wheel'){
   const h=Math.max(0,eye.y-1.57);
   return {title:'Noria de Montijo',score:Math.round(h)+' m de altura',hint:h>=26?'Toca la campana para encender la noria':'Toca la campana al llegar arriba'};
  }
  if(active==='cups')return {title:'Carrusel',score:'Vuelta '+(1+Math.floor(gameTime/19)),hint:'Toca la campana'};
  if(finished)return {title,score:message,hint:'Repetir · '+score+' puntos'};
  if(active==='cars')return {title,score:run.score+' pts · '+Math.ceil(32-gameTime)+' s',
   hint:run.delay>0?'Conduce y choca · Turbo en '+Math.ceil(run.delay)+' s':'Turbo · Conduce y choca para puntuar',meter:1-run.delay/4};
  const hammer=active==='hammer';
  return {title,score:score+' pts · '+tries+'/3',
   hint:lag>0?lesson:hammer?'Golpea con la barra llena':'Pulsa al pasar el pato por el centro',
   meter:hammer?wave(gameTime):.5+duckX(gameTime)/3.74};
 }
 function draw(){
  model?.update(clock,night,voltage,angle,spin,active==='duck'?gameTime:clock,
   active==='hammer'?(lag>0||finished?power:wave(gameTime)):0,run,active==='cars');
 }
 function update(dt:number,_time:number,b:Body){
  if(disposed)return;
  clock+=dt;
  const distance=hypot(b.x-site.x,b.z-site.z);
  inside=distance<(mobile?195:295)||!!active;
  if(inside&&lamps.call&&!lamps.call.answer&&now()-lamps.call.at>2300&&now()-lamps.call.at<4000&&!session?.()){
    bell(true,lamps.call.car);sound.hit('bell',.18,.43,1.58);
  }
  lamps.update(now(),inside);
  if(!inside){
   if(model){
    model.root.visible=false;
    if(distance>(mobile?265:385))release();
   }
   return;
  }
  if(!model){prepare();return}
  model.root.visible=true;
  if(dt>0){
   angle+=dt*tau/period;spin+=dt*tau/19;
   if(epochTime!==undefined&&!active){
    angle=(epochTime%period)*tau/period;spin=(epochTime%19)*tau/19;
   }
   if(active)seat(b);
   if(active!=='cars'&&distance<76)run.step(min(.05,dt),0,0,false,()=>{});
   lag=max(0,lag-dt);
   if(ringAt>=0){ringAt-=dt;if(ringAt<0)sound.hit('gold',-.17,.43,1.73)}
   // Original barrel-organ motif from the carousel, faded outside the boulevard.
   const d=hypot(b.x-site.x+20,b.z-site.z-3);
   const phrase=Math.floor(clock/.318);
   if(beat!==phrase&&d<44&&voltage>.31){
    beat=phrase;
    const pattern=[0,4,7,9,7,4,2,-99,5,9,12,11,7,5,4,-99,2,5,9,7,5,2,-1,-99,4,7,5,2,0,-99,-99,-99];
    const note=pattern[beat%pattern.length];
    if(note>-60)sound.hit('brass',-.14,.093*(1-d/44),2**((note-5)/12));
   }
  }
  draw();
 }
 function weather(dt:number,epoch:number,camera:Camera,rain:boolean,dusk:number,playing:boolean,elapsed=clock,wet=rain?1:0){
  night=dusk;
  epochTime=epoch*.001;
  voltage=sky.weather(dt,camera,rain,dusk,playing,elapsed,wet);
 }
 return {update,step,start,cue,pulse,stop,status,weather,receive:(e:Parameters<typeof lamps.receive>[0])=>lamps.receive(e,now()),get active(){return !!active},
  get placement(){return active?eye:undefined},
  get button(){return finished?'Otra vez':active==='cars'?'Turbo':active==='hammer'?'Golpe':active==='duck'?'Tiro':'Campana'},
  dispose(){disposed=true;stop();release();lamps.dispose();sky.dispose()}};
}
