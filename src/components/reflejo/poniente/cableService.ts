import type {Body,Ground} from '../ground';
import {carFloor,driveGroup,lane,local,platform,run,site,stations,type Stop} from './cableLine';

const stepTime=.98,slideTime=.48,movingTime=12.8;
const lock=stepTime+slideTime,cycle=2*lock+movingTime;
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
function smooth(t:number){const x=clamp(t);return x*x*(3-2*x)}
// Integral of a trapezoidal speed profile. The central 72% of the journey
// runs at line speed and both docking approaches reach zero velocity.
function travel(t:number){
 const a=.14,u=clamp(t),edge=Math.min(u,1-u);
 const distance=(edge<a?edge*edge/(2*a):edge-a/2)/(1-a);
 return u>.5?1-distance:distance;
}

type Peers=readonly {pose:{x:number;y:number;z:number}}[];
type Trip={side:number;start:Stop;age:number;lateral:number;distance:number;level:number};

/** The haul loop is keyed by the positive lane. Its other end always moves
 * in opposition. Remote positions come from the normal room pose packets. */
export function dispatch(ground:Ground){
 const drive=Array.from({length:4},(_,i)=>ground.groups.get(driveGroup+i)??[]);
 const intact=()=>drive.every(group=>group.length>0&&group.every(piece=>!piece.dead));
 let trip:Trip|undefined;
 let progress=0,opening=1,aboard=false,watch=0,peer:number|undefined;
 function stopAt(body:Body):Stop|undefined{
  if(trip||opening<1||body.x>-145||!body.grounded||body.swimming||ground.mounting(body))return;
  const {distance,lateral}=local(body.x,body.z);
  const stop=distance>run*.5?1:0;
  const d=stop?run-distance:distance;
  const dockedLane=stop===progress?lane:-lane;
  const inside=Math.abs(lateral-dockedLane)<1.17&&Math.abs(d)<.83;
  if(!inside&&(Math.abs(lateral)>1.25||d< -2.37||d>2.21))return;
  if(Math.abs(body.y-stations[stop].y-platform)>.3||!intact())return;
  return stop;
 }
 function canJump(){return aboard&&progress>.072&&progress<.928}
 function cue(body:Body){
  if(canJump())return 'Saltar del teleférico';
  const stop=stopAt(body);
  return stop===undefined?'':stop?'Bajar al valle':'Subir a la cima';
 }
 function release(body:Body){
  if(!aboard)return;
  aboard=false;
  body.vx=body.vz=body.vy=0;
  body.grounded=false;body.swimming=false;
  if(!ground.safe(body,true))ground.reconcile(body);
 }
 function use(body:Body){
  if(canJump()&&trip){
   // Escape outboard. Release to normal gravity without crossing the
   // central tower or pushing an onlooker through a station screen.
   const point=site(trip.side*(lane+1.6),run*(trip.side>0?progress:1-progress));
   release(body);
   const target={...body,...point};
   if(ground.safe(target,true))Object.assign(body,point);
   body.vy=1.65;
   return true;
  }
  const start=stopAt(body);
  if(start===undefined)return false;
  trip={start,age:0,side:start===progress?1:-1,...local(body.x,body.z),level:body.y};
  aboard=true;
  body.vx=body.vy=body.vz=0;
  return true;
 }
 function leave(body:Body){
  release(body);
  trip=undefined;
  progress=Math.round(progress);
  opening=1;watch=0;peer=undefined;
 }
 function peers(people:Peers){
  peer=undefined;
  if(trip)return;
  for(const {pose} of people){
   if(pose.x> -145||pose.x< -198)continue;
   const {distance,lateral}=local(pose.x,pose.z);
   if(Math.abs(Math.abs(lateral)-lane)>.16||distance<.28||distance>run-.28)continue;
   const t=distance/run;
   if(Math.abs(pose.y-carFloor(t))>.21)continue;
   peer=lateral>0?t:1-t;
   break;
  }
 }
 function advance(dt:number,body:Body){
  if(!intact()){
   leave(body);
   return;
  }
  if(!trip){
   if(peer!==undefined){
    progress=peer;opening=0;watch=.28;
   }else if(opening<1){
    // If a remote passenger disconnects or jumps, finish the empty run
    // locally. Do not retain an orphaned carriage over the valley.
    watch=Math.max(0,watch-dt);
    if(watch===0){
     const delta=Math.round(progress)-progress;
     progress+=Math.sign(delta)*Math.min(Math.abs(delta),dt*.103);
     if(progress===0||progress===1)opening=Math.min(1,opening+dt/slideTime);
    }
   }
   return;
  }
  trip.age+=dt;
  const {age,start,side,lateral,distance,level}=trip;
  const u=travel((age-lock)/movingTime),t=start?1-u:u;
  const enter=smooth(age/stepTime),remain=smooth((cycle-age)/stepTime);
  progress=side>0?t:1-t;
  opening=1-smooth((Math.min(age,cycle-age)-stepTime)/slideTime);
  if(aboard){
   // Align with the open door before crossing the sill. A straight
   // diagonal from the cue boundary would clip the island handrail.
   const align=smooth(age/.48),across=smooth((age-.35)/.63);
   const fromCabin=Math.abs(lateral)>1.25;
   const x=fromCabin?side*lane*align*remain+lateral*(1-align):side*lane*across*remain+lateral*(1-align);
   const z=t*run*align+distance*(1-align);
   const p=site(x,z);
   body.x=p.x;body.z=p.z;body.y=level*(1-enter)+carFloor(t)*enter;
   body.grounded=true;body.swimming=false;
   body.vx=body.vy=body.vz=0;
  }
  if(age>=cycle){
   trip=undefined;
   if(aboard){
    aboard=false;
    ground.recover(body,{...site(0,run*t),y:carFloor(t)});
   }
  }
 }
 return {
  cue,use,leave,peers,advance,riding:()=>aboard,
  get enabled(){return intact()},
  get progress(){return progress},
  get opening(){return opening},
 };
}
