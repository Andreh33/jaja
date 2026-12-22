import { dimensions } from './custom/catalog';
import type { VehiclePose } from '../network/types';

type Anchor=Pick<VehiclePose,'x'|'y'|'z'>;
type Visible=(a:Anchor,b:Anchor)=>boolean;
const {sin,cos,hypot,atan2,abs,min,max}=Math;
const gap=(a:Anchor,b:Anchor)=>hypot(a.x-b.x,a.z-b.z);
const wrap=(a:number)=>atan2(sin(a),cos(a));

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

function footPatrol(patrol:VehiclePose,clear:Visible,street?:Street){
 let person:OfficerPose|undefined,returning=false,blocked=0,detour=1;
 const steps:Anchor[]=[];
 function free(p:Anchor){
  const dx=p.x-patrol.x,dz=p.z-patrol.z,s=sin(patrol.yaw),c=cos(patrol.yaw);
  if(abs(dx*s+dz*c)<unitLength*.5+.29&&abs(dx*c-dz*s)<unitWidth*.5+.29)return false;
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
   returning=false;blocked=0;steps.length=0;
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
    for(const side of [1,-1]){
     const door=local(target,yaw,side*(width*.5+.5),-.18);
     if(free(door)){destination=door;break}
    }
   }
   const last=steps.at(-1);
   if(!last||gap(last,destination)>.78)steps.push({...destination});
   const sight=clear(p,destination);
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
 return {get person(){return person},get returning(){return returning},leave,step};
}

// Reuse the driver's actual route around corners, rather than steering a
// straight line through the buildings between a patrol and its target.
export function pursuit(car:VehiclePose,clear:Visible,unit?:VehiclePose,street?:Street){
 const patrol:VehiclePose={x:car.x,y:car.y,z:car.z,yaw:car.yaw,id:-3,speed:0,steer:0,lights:1,damage:0};
 const foot=footPatrol(patrol,clear,street);
 const behind=car.speed<0?-1:1;
 patrol.yaw=car.yaw+(behind<0?Math.PI:0);
 let deployed=!!unit&&gap(unit,car)<92&&clear(unit,car);
 if(deployed)Object.assign(patrol,unit,{id:-3,lights:1});
 for(const d of [38,30,22,15,10]){
  if(deployed)break;
  patrol.x=car.x-sin(patrol.yaw)*d;patrol.z=car.z-cos(patrol.yaw)*d;
  if(clear(patrol,car)){deployed=true;break}
 }
 const breadcrumbs:Anchor[]=[];
 const origin={x:car.x,y:car.y,z:car.z};
 const record=(p:Anchor)=>breadcrumbs.push({x:p.x,y:p.y,z:p.z});
 record(origin);
 let seconds=0,far=0,stuck=0,retry=6,hit=0,untilHit=0,id=car.id;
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
  const last=breadcrumbs.at(-1);
  if(!last||gap(last,target)>1.4)record(target);
  if(!deployed){
   if(gap(origin,target)>16){
    Object.assign(patrol,origin);
    deployed=true;
   }else if(seconds>=retry){
    retry=seconds+1;
    // If the road behind was blocked, dispatch from an open side street.
    for(let i=0;i<12;i++){
     const yaw=car.yaw+i*Math.PI/6;
     patrol.x=target.x-sin(yaw)*12;patrol.z=target.z-cos(yaw)*12;patrol.y=target.y;
     if(clear(patrol,target)){patrol.yaw=yaw;deployed=true;break}
    }
   }
   if(!deployed)return seconds>12?'lost':undefined;
  }
  const d=gap(patrol,target);
  far=d>100?far+dt:0;
  if(far>6||d>180||breadcrumbs.length>160)return 'lost';
  while(breadcrumbs.length>1&&gap(patrol,breadcrumbs[0])<2.1)breadcrumbs.shift();
  const sight=d<13&&clear(patrol,target);
  const level=abs(target.y-patrol.y)<1.4;
  if(disabled&&sight&&level&&d<max(8,length*.5+4)){
   patrol.speed=0;patrol.steer=0;patrol.lights=3;
   if(foot.leave()){stuck=0;foot.step(dt,target,driving,true,width);return}
   // Both doors blocked. Seek a different stopping place.
   stuck+=dt;
   const reverse=local(patrol,patrol.yaw,0,-1.25*dt);
   if(clear(patrol,reverse))Object.assign(patrol,reverse);
   if(stuck>6)return 'lost';
   return;
  }
  const aim=sight?target:breadcrumbs[0]??target;
  const turn=wrap(atan2(aim.x-patrol.x,aim.z-patrol.z)-patrol.yaw);
  const speed=min(19.8,14+d*.28,abs(turn)>.85?3.5:22);
  patrol.yaw=wrap(patrol.yaw+Math.sign(turn)*min(abs(turn),dt*2.85));
  patrol.steer=-max(-1,min(1,turn));
  const contact=driving&&!disabled&&sight&&level;
  const space=contact?separation(patrol,target,length,width):d-3.1;
  // Drop back between impacts, then close the gap for a fresh strike.
  // Never force an immobile player's car forward by overlapping its body.
  const braking=contact&&untilHit>0;
  const margin=braking?min(2.6,untilHit*1.6):.016;
  const retreat=braking&&space<margin-.12&&abs(target.speed??0)<2;
  const cruise=min(patrol.speed+5.8*dt,max(patrol.speed-dt*14,speed));
  const move=retreat?-min(dt*1.7,margin-space):min(max(0,cruise)*dt,max(0,space-margin));
  const next=local(patrol,patrol.yaw,0,move);
  if(street)next.y=street.height(next);
  if(clear(patrol,next)){
   Object.assign(patrol,next);stuck=0;
   patrol.speed=dt>0?move/dt:0;
   patrol.lights=braking?3:1;
   if(contact&&!braking&&abs(turn)<1.12&&separation(patrol,target,length,width)<=.055){
    const remaining=1-(target.damage??0);
    hit=remaining<.100001?remaining:.1;untilHit=hitInterval;patrol.lights=3;
   }
  }else {patrol.speed=0;stuck+=dt}
  if(stuck>6||!sight&&d<3&&seconds>30)return 'lost';
 }
 function stop(){
  patrol.speed=0;patrol.steer=0;patrol.lights=1;
  if(foot.person){foot.person.speed=0;foot.person.arrest=0}
  breadcrumbs.length=0;far=stuck=seconds=hit=untilHit=0;
 }
 return {patrol,step,stop,get id(){return id},get deployed(){return deployed},get hit(){return hit},
  get officer(){return foot.person},get returning(){return foot.returning},get arrest(){return foot.person?.arrest??0}};
}
