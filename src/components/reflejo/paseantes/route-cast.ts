import {bodyAt,clamp,type Ground} from '../ground';
import type {Bypass} from './route-parking';
import type {Person} from './rig';
import {walks,type Stop} from './route-map';

export type Walker={
 person:Person; stops:Stop[]; to:number; dir:number; pace:number;
 wait:number; facing:number; partner?:Walker; quiet:number; stalled:number;
 bypass?:Bypass; retry:number; checking:boolean; alarm:number; seed:number;
};
export const heading=(x:number,z:number)=>Math.atan2(-x,-z);
export const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function random(w:Walker){
 w.seed=(Math.imul(w.seed,1664525)+1013904223)>>>0;
 return w.seed/4294967296;
}

export function conversation(a:Walker,b:Walker,seconds:number){
 const p=a.person.body,q=b.person.body;
 const yaw=heading(q.x-p.x,q.z-p.z);
 // Offset the shoulders slightly. Leave eye contact to the head turn.
 const open=.11+.13*random(a);
 a.facing=yaw-open;b.facing=yaw+Math.PI+open;
 a.wait=b.wait=seconds;
 a.partner=b;b.partner=a;
 a.quiet=b.quiet=seconds+18+random(b)*25;
}

function birth(id:number,stops:Stop[]):Walker{
 const person:Person={id,body:bodyAt(),scale:1,yaw:0,speed:0,distance:0,talk:0,look:0,stunned:false};
 const w:Walker={person,stops,to:1,dir:1,pace:1,wait:0,facing:0,quiet:0,stalled:0,retry:0,checking:false,alarm:0,seed:Math.imul(id+1,0x9e3779b9)};
 person.scale=.93+.16*random(w);
 w.pace=(1.03+.57*random(w))*person.scale;
 w.quiet=2+15*random(w);
 return w;
}

/** Start the same local cast on a reset. Retain the renderer's references
 * to each person and body, including after a ragdoll has changed the pose. */
export function populate(ground:Ground,cast:Walker[]){
 let id=0;
 for(const {count,stops} of walks){
  const distances=[0];
  for(let i=1;i<stops.length;i++){
   distances.push(distances[i-1]+Math.hypot(stops[i][0]-stops[i-1][0],stops[i][1]-stops[i-1][1]));
  }
  const length=distances.at(-1)!;
  const meet=stops.findIndex(s=>s[2]==='meet');
  for(let j=0;j<count;j++,id++){
   const fresh=birth(id,stops);
   const p=cast[id]?.person??fresh.person;
   const body=p.body;
   if(p!==fresh.person)Object.assign(p,fresh.person,{body:Object.assign(body,fresh.person.body)});
   const w=cast[id]=fresh;w.person=p;
   const pair=meet>=0&&j<2;
   let d=pair?distances[meet]+(j? .71:-.71):length*(j+.21+.58*random(w))/count;
   w.dir=pair?(j?1:-1):(random(w)<.5?-1:1);
   for(let attempt=0;attempt<16;attempt++){
    let i=1;while(distances[i]<d)i++;
    const [x,z]=stops[i-1],dx=stops[i][0]-x,dz=stops[i][1]-z;
    const t=(d-distances[i-1])/(distances[i]-distances[i-1]);
    body.x=x+t*dx;body.z=z+t*dz;
    w.to=w.dir>0?i:i-1;
    p.yaw=heading(dx*w.dir,dz*w.dir);
    const crossing=stops[i][2]==='kerb'&&stops[i-1][2]==='kerb';
    if(pair||!crossing&&Math.hypot(body.x,body.z-9)>2.6&&!cast.some((other,k)=>k<id&&
     Math.hypot(body.x-other.person.body.x,body.z-other.person.body.z)<1.9))break;
    d=(d+length*.381966)%length;
   }
   body.y=ground.footHeight(body.x,body.z,ground.floor(body.x,body.z));
   if(pair&&j===1){
    const a=cast[id-1];
    conversation(a,w,6+7*random(w));
    p.yaw=w.facing;a.person.yaw=a.facing;a.person.talk=.6;
   }
  }
 }
}

/** Find the closest leg on foot after landing. Do not snap a displaced
 * body back onto the centre line or charge the fall as distance walked. */
export function rejoin(w:Walker){
 const p=w.person,b=p.body;
 if(w.partner){w.partner.partner=undefined;w.partner.wait=.26;w.partner=undefined}
 w.bypass=undefined;w.retry=0;w.alarm=0;w.checking=false;w.wait=.38;w.quiet=10;w.stalled=0;w.facing=p.yaw;
 p.look=p.talk=p.speed=b.vx=b.vz=0;
 nearestLeg(w,false);
}

export function nearestLeg(w:Walker,sameWalk:boolean){
 const p=w.person,b=p.body;
 let best=Infinity;
 for(const {stops} of walks){
  if(sameWalk&&stops!==w.stops)continue;
  for(let i=1;i<stops.length;i++){
   const [x,z]=stops[i-1],dx=stops[i][0]-x,dz=stops[i][1]-z;
   const t=clamp(((b.x-x)*dx+(b.z-z)*dz)/(dx*dx+dz*dz),0,1);
   const d=(x+dx*t-b.x)**2+(z+dz*t-b.z)**2;
   if(d>=best)continue;
   best=d;
   w.stops=stops;
   w.dir=t<.07?1:t>.93?-1:Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz<0?1:-1;
   w.to=w.dir===1?i:i-1;
  }
 }
}
