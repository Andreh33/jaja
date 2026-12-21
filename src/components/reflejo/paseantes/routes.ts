import type * as T from 'three';
import {mouth,waterAt} from '../geography';
import {bodyAt,clamp,type Ground} from '../ground';
import type {Person} from './rig';
import type {Car} from './traffic';
import {angle,heading,populate,random,rejoin,type Walker} from './route-cast';
import {festival} from './party';
import {parking} from './route-parking';
import {steer,unsafeCrossing} from './route-steer';

function arrive(w:Walker){
 const {stops,to,person}=w;
 const [x,z,activity]=stops[to];
 const limit=to===0||to===stops.length-1;
 const end=limit&&stops[0]!==stops.at(-1);
 if(end)w.dir=-w.dir;
 if(limit&&!end)w.to=w.dir>0?1:stops.length-2;
 else w.to+=w.dir;
 const next=stops[w.to];
 w.checking=activity==='kerb'&&next[2]==='kerb';
 if(w.checking){
  w.wait=.92+.86*random(w);
  w.facing=heading(next[0]-x,next[1]-z);
 }else if(w.alarm<=0&&(end||typeof activity==='number'&&random(w)<.52)){
  w.wait=(end?2.3:1.6)+random(w)*3.63;
  w.facing=typeof activity==='number'?activity:person.yaw;
 }
}

export function routes(ground: Ground,traffic:readonly Car[]=[]){
 const cast:Walker[]=[],near:Walker[]=[],moving:Walker[]=[];
 const trial=bodyAt();
 const goal={yaw:0,pace:0,look:0};
 populate(ground,cast);
 const people=cast.map(w=>w.person);
 const event=festival(ground,cast,step);

 function step(w:Walker,x:number,z:number,dt:number){
  const p=w.person.body;
  if(waterAt(x,z)||mouth(x,z))return false;
  trial.x=x;trial.z=z;
  trial.y=ground.footHeight(x,z,p.y);
  if(trial.y>p.y+.284)return false;
  const drop=p.y-trial.y;
  if(drop>.284||!p.grounded){
   // A recovering person can stand on a bench, a car or a low wall.
   // Keep support until both feet have cleared the lip, then use gravity.
   if(drop>1.92&&p.grounded)return false;
   trial.y=p.y;trial.vy=p.vy;trial.grounded=p.grounded;
   ground.advance(trial,dt);
   if(trial.grounded)trial.y=ground.surfaceHeight(x,z,trial.y);
  }else{
   trial.grounded=true;trial.vy=0;
  }
  if(!ground.safe(trial,true))return false;
  for(const other of near){
   if(other===w)continue;
   const q=other.person.body,dx=x-q.x,dz=z-q.z;
   if(dx*dx+dz*dz<.47&&Math.abs(q.y-p.y)<1.55&&
    (p.x-q.x)**2+(p.z-q.z)**2>dx*dx+dz*dz)return false;
  }
  p.x=x;p.z=z;p.y=trial.y;p.vy=trial.vy;p.grounded=trial.grounded;
  return true;
 }

 function advance(w:Walker,dt:number,time:number,camera:T.PerspectiveCamera){
  const person=w.person,p=person.body;
  parking(w,ground,traffic,dt);
  const [x,z,activity]=w.stops[w.to];
  const distance=Math.hypot(x-p.x,z-p.z);
  const end=(w.to===0||w.to===w.stops.length-1)&&w.stops[0]!==w.stops.at(-1);
  w.quiet-=dt;w.alarm=Math.max(0,w.alarm-dt);
  if(w.partner&&(w.partner.person.stunned||w.partner.partner!==w)){
   w.wait=.34;w.partner=undefined;
  }
  if(w.wait>0){
   w.wait=Math.max(0,w.wait-dt);
   if(w.wait===0){
    w.partner=undefined;
    if(w.checking&&unsafeCrossing(w,traffic))w.wait=.79;
    else w.checking=false;
   }
  }else if(!w.bypass&&distance<(activity!==undefined||end ? .19 : .45))arrive(w);

  let talk=0;
  if(w.wait>0){
   goal.pace=0;goal.yaw=w.facing;
   if(w.partner){
    // Both sides hear the same rhythm. Alternate phrases with a short
    // quiet beat and a listener's small glances away between replies.
    const lead=Math.min(w.partner.person.id,person.id);
    const voice=Math.sin(time*1.68+lead*3.06)*(person.id===lead?1:-1);
    talk=clamp(voice*2.7-.24,0,1)*(.83+.17*Math.sin(time*7.9+lead));
    const other=w.partner.person.body;
    goal.look=angle(heading(other.x-p.x,other.z-p.z)-w.facing)+.08*Math.sin(time*1.73+person.id);
   }else if(w.checking)goal.look=.84*Math.sin(w.wait*4.62);
   else goal.look=.31*Math.sin(time*1.35+person.id);
  }else{
   steer(w,near,camera.position,traffic,goal);
   if(!w.bypass&&(end||activity==='kerb')&&distance<.74)goal.pace*=clamp(distance/.74,.28,1);
   if(w.alarm>0){
    // Concentrate the sharp glance at the beginning of a sprint.
    goal.pace*=1+clamp(w.alarm,0,1)*.92;
    goal.look+=Math.sin(w.alarm*5.2)*.24;
   }
   goal.look+=.15*Math.sin(.94*time+person.id*4.35)*Math.sin(.36*time);
  }

  // A passing stranger gets a glance inside a comfortable field of view.
  const dx=camera.position.x-p.x,dz=camera.position.z-p.z;
  const r2=dx*dx+dz*dz;
  if(r2<13&&Math.abs(camera.position.y-p.y-1)<1.43&&!w.checking&&!w.alarm){
   const glance=angle(heading(dx,dz)-person.yaw);
   const interest=w.partner ? .18 : .61+.28*Math.sin(time*1.9+person.id);
   goal.look+=glance*clamp((13-r2)*.123,0,1)*clamp((2-Math.abs(glance))*2,0,1)*interest;
  }
  const turn=angle(goal.yaw-person.yaw);
  const spin=dt*(w.alarm>0?6.94:w.wait>0?2.56:4.34);
  person.yaw+=clamp(turn*(1-Math.exp(-dt*10)),-spin,spin);
  const focus=clamp(goal.look+.44*turn,-.88,.88);
  person.look+=(focus-person.look)*(1-Math.exp(-dt*8));
  person.talk+=(talk-person.talk)*(1-Math.exp(-dt*9));
  const target=goal.pace*clamp(1.48-Math.abs(turn)*.87,0,1);
  const speed=person.speed+clamp(target-person.speed,-dt*4.45,dt*(w.alarm>0?5.4:2.58));
  const px=p.x,pz=p.z;
  if(speed>.001){
   const dx=-Math.sin(person.yaw)*speed*dt,dz=-Math.cos(person.yaw)*speed*dt;
   if(!step(w,px+dx,pz+dz,dt)&&!step(w,px+dx*.5-dz*.866,pz+dz*.5+dx*.866,dt)){
    step(w,px+dx*.5+dz*.866,pz+dz*.5-dx*.866,dt);
   }
  }
  if(!p.grounded&&p.x===px&&p.z===pz)step(w,px,pz,dt);
  p.vx=(p.x-px)/dt;p.vz=(p.z-pz)/dt;
  person.speed=Math.hypot(p.vx,p.vz);
  person.distance+=person.speed*dt;
  if(w.wait===0&&person.speed<.14)w.stalled+=dt;else w.stalled=0;
  if(w.stalled>1.62){
   w.bypass=undefined;
   w.to-=w.dir;w.dir=-w.dir;w.stalled=0;
  }
 }

 function startle(point:{x:number;y:number;z:number},radius:number){
  for(const w of cast){
   const p=w.person.body;
   if(w.person.stunned||w.alarm>1.3)continue;
   const dx=point.x-p.x,dz=point.z-p.z,dy=point.y-(p.y+1);
   const d=Math.hypot(dx,dy,dz);
   if(d>=radius)continue;
   // Break eye contact immediately. The listener also notices the interruption.
   if(w.partner){w.partner.partner=undefined;w.partner.wait=.42;w.partner=undefined}
   w.bypass=undefined;
   w.alarm=1.6+1.5*random(w)+1.2*(1-d/radius);
   w.quiet=8+random(w)*12;
   w.wait=.14+.25*random(w);
   w.facing=heading(dx,dz);
   w.checking=false;w.stalled=0;
   // Run away along the current public path instead of into walls or water.
   const [x,z]=w.stops[w.to],[a,b]=w.stops[w.to-w.dir];
   if(dx*(x-a)+dz*(z-b)>0){w.to-=w.dir;w.dir=-w.dir}
  }
 }
 function update(dt:number,time:number,camera:T.PerspectiveCamera,held?:(p:Person)=>boolean){
  if(!(dt>0))return;
  event.prepare(dt,time,camera);
  near.length=moving.length=0;
  for(const w of cast){
   const p=w.person.body;
   const d=(p.x-camera.position.x)**2+(p.z-camera.position.z)**2;
   // Include the neighbours just outside the active disc in collision queries.
   if(d<108*108||event.active(w.person.id))near.push(w);
   if((d<105*105||event.active(w.person.id))&&!w.person.stunned&&!held?.(w.person))moving.push(w);
  }
  const slices=Math.ceil(dt/.066);
  for(let i=0;i<slices;i++){
   for(const w of moving)if(!event.follow(w,dt/slices,time,near))advance(w,dt/slices,time,camera);
  }
 }
 return {
  people,update,startle,party:event.party,
  reset(){event.reset();populate(ground,cast)},
  resume(person:Person){rejoin(cast[person.id])}
 };
}
