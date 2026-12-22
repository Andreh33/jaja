import { dimensions } from './custom/catalog';
import type { VehiclePose } from '../network/types';
import type { Target as Traffic } from './force-impact';
import { resolveImpact } from './collision-response';

type Anchor=Pick<VehiclePose,'x'|'y'|'z'>;
type Visible=(a:Anchor,b:Anchor)=>boolean;
const {sin,cos,hypot,atan2,abs,min,max}=Math;
const gap=(a:Anchor,b:Anchor)=>hypot(a.x-b.x,a.z-b.z);
const wrap=(a:number)=>atan2(sin(a),cos(a));
export const patrolLimit=4;
export const isPatrol=(id:number)=>id<=-3&&id>-3-patrolLimit;

export function ignition(){
 let seconds=15,stalled=false,id:number|undefined;
 function clear(){seconds=15;stalled=false;id=undefined}
 function step(dt:number,current:number|undefined,licensed:boolean){
  if(current===undefined||licensed){clear();return false}
  if(current!==id){clear();id=current}
  if(stalled)return false;
  seconds=max(0,seconds-dt);
  if(seconds>1e-6)return false;
  stalled=true;seconds=0;
  return true;
 }
 function start(){
  if(!stalled)return false;
  stalled=false;seconds=15;return true;
 }
 return {step,start,clear,get stalled(){return stalled},get seconds(){return Math.ceil(seconds)}};
}

export type OfficerPose=Anchor&{yaw:number;speed:number;exit:number;side:number;arrest:number};
type Target=Anchor&Partial<Pick<VehiclePose,'damage'|'speed'|'yaw'|'id'>>;
type Street={height:(p:Anchor)=>number;walkable:(p:Anchor)=>boolean};
type Dispatch={id:number;traffic:Traffic[];units:VehiclePose[];crash:(speed:number)=>void};
const [unitLength,unitWidth]=dimensions[3];
const exitTime=1.15,holdTime=1.1,hitInterval=4.5;
const local=(p:Anchor,yaw:number,x:number,z:number)=>({
 x:p.x+cos(yaw)*x+sin(yaw)*z,y:p.y,z:p.z-sin(yaw)*x+cos(yaw)*z
});

// Minimum free space on the four separating axes of the two car bodies.
// A broadside, a motorcycle and a bus all have different bumper distances.
function separation(unit:VehiclePose,car:Target,length:number,width:number){
 const yaw=car.yaw??unit.yaw,dx=car.x-unit.x,dz=car.z-unit.z;
 const c=abs(cos(unit.yaw-yaw)),s=abs(sin(unit.yaw-yaw));
 const along=(a:number)=>abs(dx*sin(a)+dz*cos(a));
 const across=(a:number)=>abs(dx*cos(a)-dz*sin(a));
 return max(
  along(unit.yaw)-(unitLength+c*length+s*width)*.5,
  across(unit.yaw)-(unitWidth+c*width+s*length)*.5,
  along(yaw)-(length+c*unitLength+s*unitWidth)*.5,
  across(yaw)-(width+c*unitWidth+s*unitLength)*.5
 );
}

function footPatrol(patrol:VehiclePose,clear:Visible,street?:Street,team?:Dispatch){
 let person:OfficerPose|undefined,returning=false,blocked=0,detour=1,hidden=0;
 const steps:Anchor[]=[];
 function free(p:Anchor){
  for(const car of team?.units??[patrol]){
   const dx=p.x-car.x,dz=p.z-car.z,s=sin(car.yaw),c=cos(car.yaw);
   if(abs(dx*s+dz*c)<unitLength*.5+.29&&abs(dx*c-dz*s)<unitWidth*.5+.29)return false;
  }
  if(street){
   const h=street.height(p);
   if(abs(p.y-h)>.49)return false;
   p.y=h;
   if(!street.walkable(p))return false;
  }
  return true;
 }
 function outside(side:number){
  return local(patrol,patrol.yaw,1.5*side,-.2);
 }
 function leave(){
  for(const side of [1,-1]){
   const point=outside(side);
   if(!free(point)||!clear(patrol,point))continue;
   person={...patrol,yaw:patrol.yaw,speed:0,side,exit:0,arrest:0};
   returning=false;blocked=hidden=0;steps.length=0;
   return true;
  }
  return false;
 }
 function door(p:OfficerPose,dt:number){
  p.exit=min(1,max(0,p.exit+(returning?-1:1)*dt/exitTime));
  const v=p.exit*p.exit*(3-2*p.exit);
  const a=local(patrol,patrol.yaw,p.side*(.4+1.1*v),.06-.26*v);
  if(street)a.y=patrol.y+(street.height(a)-patrol.y)*v;
  Object.assign(p,a,{yaw:patrol.yaw,speed:0,arrest:0});
  if(returning&&p.exit===0)person=undefined;
 }
 function move(p:OfficerPose,goal:Anchor,dt:number,limit:number){
  const angle=atan2(goal.x-p.x,goal.z-p.z);
  const stride=min(max(0,gap(p,goal)-limit),min(5.85,p.speed+dt*13)*dt);
  p.speed=0;
  if(stride<.0001){p.yaw=angle;return}
  // Steer around the bumper, walls and kerbs. Preserve the chosen side
  // until the direct segment opens, to avoid oscillating against a corner.
  for(const offset of [0,.45,-.45,.9,-.9,1.37,-1.37,1.87,-1.87]){
   const yaw=angle+offset*detour;
   const next=local(p,yaw,0,stride);
   if(!free(next)||!clear(p,next))continue;
   if(offset<0)detour=-detour;
   Object.assign(p,next,{yaw,speed:stride/dt});
   return;
  }
 }
 function step(dt:number,target:Target,driving:boolean,canArrest:boolean,width:number){
  const p=person;
  if(!p)return;
  if(!canArrest){returning=true;p.arrest=0}
  if(p.exit<1){door(p,dt);return}
  if(returning){
   const origin=outside(p.side);
   if(gap(p,origin)<.15)door(p,dt);
   else move(p,origin,dt,0);
  }else{
   // At the wheel, the officer has to reach an actual side door.
   let destination:Anchor=target;
   if(driving){
    const yaw=target.yaw??patrol.yaw;
    for(const side of patrol.id%2?[1,-1]:[-1,1]){
     const door=local(target,yaw,side*(width*.5+.5),-.18);
     if(free(door)){destination=door;break}
    }
   }
   const sight=clear(p,destination);
   hidden=sight?0:hidden+dt;
   if(hidden>=4)return 'lost';
   const last=steps.at(-1);
   if(!last||gap(last,destination)>.78)steps.push({...destination});
   if(sight)steps.length=0;
   while(steps.length&&gap(steps[0],p)<.55)steps.shift();
   if(steps.length>160)return 'lost';
   const goal=steps[0]??destination;
   move(p,goal,dt,goal===destination?(driving?.12:.79):0);
   const reached=sight&&abs(target.y-p.y)<1.17&&gap(p,destination)<(driving?.71:1.28)
    &&(!driving||destination!==target&&gap(p,target)<width*.5+1.19);
   if(reached)p.yaw=atan2(target.x-p.x,target.z-p.z);
   p.arrest=reached?min(1,p.arrest+dt/holdTime):0;
   if(p.arrest>=1-1e-7)return 'caught';
  }
  blocked=p.speed===0&&p.exit===1&&!p.arrest?blocked+dt:0;
  if(blocked>7)return 'lost';
 }
 return {get person(){return person},get hidden(){return hidden},get returning(){return returning},leave,step};
}

// Reuse the driver's actual route around corners, rather than steering a
// straight line through the buildings between a patrol and its target.
export function pursuit(car:VehiclePose,clear:Visible,unit?:VehiclePose,street?:Street,team?:Dispatch){
 const patrol:VehiclePose={x:car.x,y:car.y,z:car.z,yaw:car.yaw,id:team?.id??-3,speed:0,steer:0,lights:1,damage:0};
 const foot=footPatrol(patrol,clear,street,team);
 const rank=-3-patrol.id;
 function vacant(){
  if(street){
   patrol.y=street.height(patrol);
   if(!street.walkable(patrol))return false;
  }
  if(!team)return true;
  return !team.units.some(v=>v!==patrol&&gap(v,patrol)<7)
   &&!team.traffic.some(v=>abs(v.y-patrol.y)<1.6&&gap(v,patrol)<10&&separation(patrol,v,v.d,v.w)<.5);
 }
 const behind=car.speed<0?-1:1;
 patrol.yaw=car.yaw+(behind<0?Math.PI:0);
 let deployed=!!unit&&gap(unit,car)<92&&clear(unit,car);
 if(deployed)Object.assign(patrol,unit,{id:patrol.id,lights:1});
 for(const d of [38+rank*7,30,22,15,10]){
  if(deployed)break;
  patrol.x=car.x-sin(patrol.yaw)*d;patrol.z=car.z-cos(patrol.yaw)*d;
  if(vacant()&&clear(patrol,car)){deployed=true;break}
 }
 const breadcrumbs:Anchor[]=[];
 const origin={x:car.x,y:car.y,z:car.z};
 const record=(p:Anchor)=>breadcrumbs.push({x:p.x,y:p.y,z:p.z});
 record(origin);
 let seconds=0,far=0,stuck=0,retry=6,hit=0,untilHit=0,id=car.id;
 let hidden=0,scan=0,seen=true,stunned=0,queued=false;
 // Traffic may cross a junction in front of the patrol. A collision stops
 // its advance and briefly disorients the driver. Use the same impulse
 // solver and contact lever as player vehicles, once per physical impact.
 function blocked(next:Anchor,speed:number){
  if(!team)return false;
  const pose={...patrol,...next};
  for(const p of team.units){
   if(p===patrol||abs(next.y-p.y)>1.5||gap(next,p)>10)continue;
   const separationNext=separation(pose,p,unitLength,unitWidth);
   if(separationNext<(speed<0?.12:3.05)&&separationNext<separation(patrol,p,unitLength,unitWidth)){queued=true;return true}
  }
  for(const t of team.traffic){
   if(abs(next.x-t.x)>10||abs(next.z-t.z)>10||abs(next.y-t.y)>1.5)continue;
   const after=separation(pose,t,t.d,t.w);
   if(after>.025||after>=separation(patrol,t,t.d,t.w))continue;
   const s=sin(patrol.yaw),c=cos(patrol.yaw),u=cos(t.yaw),v=-sin(t.yaw);
   const dx=patrol.x-t.x,dz=patrol.z-t.z;
   let nx=0,nz=0,widest=-Infinity;
   for(const [a,b] of [[s,c],[c,-s],[u,v],[-v,u]]){
    const projection=dx*a+dz*b;
    const width=unitLength*abs(s*a+c*b)+unitWidth*abs(c*a-s*b)+t.w*abs(u*a+v*b)+t.d*abs(u*b-v*a);
    const distance=abs(projection)-width*.5;
    if(distance>widest){widest=distance;nx=a*Math.sign(projection);nz=b*Math.sign(projection)}
   }
   const impulse=resolveImpact({x:patrol.x,z:patrol.z,w:unitWidth*.5,l:unitLength*.5,s,c},
    {centerX:t.x,centerZ:t.z,u,v,across:t.w*.5,along:t.d*.5,round:false},nx,nz,
    s*speed+v*(t.speed??0),c*speed-u*(t.speed??0),0);
   if(impulse&&impulse.closing>1.3){
    t.onImpact?.(impulse.otherX,impulse.otherZ,impulse.otherYaw);
    team.crash(impulse.closing);
    stunned=min(1.7,.45+impulse.closing*.052);
   }
   return true;
  }
  return false;
 }
 function step(dt:number,target:Target,driving:boolean,length=4.5,width=1.86){
  seconds+=dt;hit=0;untilHit=max(0,untilHit-dt);
  if(driving&&target.id!==undefined)id=target.id;
  const disabled=!driving||((target.damage??0)>=1&&abs(target.speed??0)<.6);
  if(foot.person){
   if(gap(target,foot.person)>110||gap(target,patrol)>160)return 'lost';
   const result=foot.step(dt,target,driving,disabled,width);
   if(!foot.person)breadcrumbs.length=0;
   return result;
  }
  if(!deployed){
   if(gap(origin,target)>16){
    Object.assign(patrol,origin);
    deployed=vacant();
   }else if(seconds>=retry){
    retry=seconds+1;
    // If the road behind was blocked, dispatch from an open side street.
    for(let i=0;i<12;i++){
     const yaw=car.yaw+i*Math.PI/6;
     patrol.x=target.x-sin(yaw)*12;patrol.z=target.z-cos(yaw)*12;patrol.y=target.y;
     patrol.yaw=yaw;
     if(vacant()&&clear(patrol,target)){deployed=true;break}
    }
   }
   if(!deployed)return seconds>12?'lost':undefined;
  }
  const d=gap(patrol,target);
  far=d>110?far+dt:0;
  // Sample long visibility rays at 5 Hz. Several successive blind turns
  // let the driver get away even when the straight-line gap is small.
  scan-=dt;
  if(scan<=0||d<13){seen=clear(patrol,target);scan=.2}
  hidden=seen?0:hidden+dt;
  const last=breadcrumbs.at(-1);
  if(seen&&(!last||gap(last,target)>1.4))record(target);
  if(hidden>=4||far>6||d>180||breadcrumbs.length>160)return 'lost';
  if(stunned>0){stunned=max(0,stunned-dt);return}
  while(breadcrumbs.length>1&&gap(patrol,breadcrumbs[0])<2.1)breadcrumbs.shift();
  const sight=d<13+rank*7&&seen;
  const level=abs(target.y-patrol.y)<1.4;
  if(disabled&&sight&&level&&d<max(8,length*.5+4)+rank*7){
   patrol.speed=0;patrol.steer=0;patrol.lights=3;
   if(foot.leave()){stuck=0;foot.step(dt,target,driving,true,width);return}
   // Both doors blocked. Seek a different stopping place.
   stuck+=dt;
   const reverse=local(patrol,patrol.yaw,0,-1.25*dt);
   if(clear(patrol,reverse)&&!blocked(reverse,-1.25))Object.assign(patrol,reverse);
   if(stuck>6)return 'lost';
   return;
  }
  const aim=sight?target:breadcrumbs[0]??target;
  const turn=wrap(atan2(aim.x-patrol.x,aim.z-patrol.z)-patrol.yaw);
  // Follow nearly at the suspect's pace on straights. The patrol has
  // inertia at corners and can overshoot when it enters one too fast.
  const pace=max(min(19.8,14+d*.28),min(52,abs(target.speed??0)*(.97-rank*.004)));
  const speed=min(pace,abs(turn)>.85?3.5:abs(turn)>.36?11:pace);
  const rate=min(2.85,24/max(1,patrol.speed));
  patrol.yaw=wrap(patrol.yaw+Math.sign(turn)*min(abs(turn),dt*rate));
  patrol.steer=-max(-1,min(1,turn));
  const contact=driving&&!disabled&&sight&&level;
  const space=contact?separation(patrol,target,length,width):seen?d-3.1:gap(patrol,aim)-.55;
  // Drop back between impacts, then close the gap for a fresh strike.
  // Never force an immobile player's car forward by overlapping its body.
  const braking=contact&&untilHit>0;
  const margin=braking?min(2.6,untilHit*1.6):.016;
  const retreat=braking&&space<margin-.12&&abs(target.speed??0)<2;
  const cruise=min(patrol.speed+7.6*dt,max(patrol.speed-dt*14,speed));
  const move=retreat?-min(dt*1.7,margin-space):min(max(0,cruise)*dt,max(0,space-margin));
  const next=local(patrol,patrol.yaw,0,move);
  if(street)next.y=street.height(next);
  queued=false;
  if(clear(patrol,next)&&!blocked(next,dt?move/dt:0)){
   Object.assign(patrol,next);stuck=0;
   patrol.speed=dt>0?move/dt:0;
   patrol.lights=braking?3:1;
   if(contact&&!braking&&abs(turn)<1.12&&separation(patrol,target,length,width)<=.055){
    const remaining=1-(target.damage??0);
    hit=remaining<.100001?remaining:.1;untilHit=hitInterval;patrol.lights=3;
   }
  }else {patrol.speed=0;patrol.lights=3;stuck=queued?0:stuck+dt}
  if(stuck>6||!sight&&d<3&&seconds>30)return 'lost';
 }
 function stop(){
  patrol.speed=0;patrol.steer=0;patrol.lights=1;
  if(foot.person){foot.person.speed=0;foot.person.arrest=0}
  breadcrumbs.length=0;far=stuck=seconds=hit=untilHit=hidden=scan=stunned=0;seen=true;
 }
 return {patrol,step,stop,get id(){return id},get deployed(){return deployed},get hit(){return hit},
  get hidden(){return foot.person?foot.hidden:hidden},get officer(){return foot.person},get returning(){return foot.returning},get arrest(){return foot.person?.arrest??0}};
}
