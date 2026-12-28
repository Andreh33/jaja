import {Vector3} from 'three';
import type {Ground} from '../ground';
import type {Detail,Person} from './rig';
import {bound,ease,lengths,turn,type Pose} from './motionPose';
import {gestures} from './motionGestures';

const {sin,cos,hypot,min,max,abs,exp,sqrt,PI}=Math;
const length=lengths[10]+lengths[11];
const pole=new Vector3();
const heel=.075,toe=.192,ankle=.085;
const dtBlend=(rate:number,dt:number)=>1-exp(-rate*dt);
const tolerance=.29;

class Foot {
 readonly sole=new Vector3();
 readonly start=new Vector3();
 readonly target=new Vector3();
 readonly joint=new Vector3();
 bearing=0;
 pitch=0;
 slope=0;
 lastHeight=0;
 lastPitch=0;
 lastBearing=0;
 wasPlanted=false;
 settleLift=0;
 starting=false;
 constructor(readonly side:number){}
}

// Never sample a lower storey or a shop counter as a potential foothold.
function surface(ground:Ground,x:number,z:number,y:number){
 const value=ground.footHeight(x,z,y);
 return abs(value-y)<tolerance?value:y;
}
function seat(ground:Ground,foot:Foot,base:number,scale:number,detail:Detail){
 const {x,z}=foot.sole;
 foot.slope=0;
 if(detail===2){foot.sole.y=base;return}
 const y=foot.sole.y=surface(ground,x,z,base);
 if(detail!==0)return;
 const s=sin(foot.bearing)*scale,c=cos(foot.bearing)*scale;
 const front=surface(ground,x-s*toe,z-c*toe,base);
 const back=surface(ground,x+s*heel,z+c*heel,base);
 foot.slope=bound(Math.atan2(front-back,(toe+heel)*scale),-.36,.36);
 const incline=sin(foot.slope)*scale;
 foot.sole.y=max(y,front-incline*toe,back+incline*heel);
}

// Transfer load from heel to ball while retaining the same contact patch.
// Local -Z points forward. The rear and front pivots sit on the outsole.
function anklePosition(f:Foot,scale:number,roll:number){
 const pitch=f.pitch=roll+f.slope;
 const contact=roll<0?-toe:heel;
 const z=(ankle*sin(pitch)+contact*(cos(f.slope)-cos(pitch)))*scale;
 const y=(ankle*cos(pitch)+contact*(sin(pitch)-sin(f.slope)))*scale;
 f.joint.set(f.sole.x+sin(f.bearing)*z,f.sole.y+y,f.sole.z+cos(f.bearing)*z);
}

import {inertia} from '../figures/inertia';

export function gait(ground:Ground,person:Person){
 const kinetics=inertia();
 const feet=[new Foot(-1),new Foot(1)];
 const seed=(.39+person.id*.381966)%1;
 let phase=seed,ready=false,pace=0,run=0,speed=0,quiet=0;
 let lastX=0,lastY=0,lastZ=0,lastDistance=0,lastYaw=0;
 let glance=0,elevation=0,talk=0,lastDetail:Detail=2,revision=-1,support=0;
 function reset(){ready=false;phase=seed;pace=run=speed=quiet=0}
 function advance(pose:Pose,dt:number,time:number,detail:Detail){
  const {body,scale,yaw,distance,id}=person;
  const {x,y,z}=body;
  const path=hypot(x-lastX,z-lastZ);
  const delta=distance-lastDistance;
  const rotor=turn(yaw-lastYaw);
  const snap=!ready||path>max(1.165,dt*6.71)||abs(y-lastY)>.584||delta<-.041||delta>1.631;
  const travel=snap?0:delta>0?delta:path;
  const actual=bound(person.speed,0,6.6);
  const moving=actual>.035||travel>.11*dt||(!snap&&abs(rotor)>.36*dt);
  const restart=moving&&quiet>0;
  const decel=!moving&&!quiet;
  const rate=snap?1:dtBlend(13,dt);
  speed+=(actual-speed)*rate;
  const walking=ease((speed-.017)/.71);
  const angular=snap?0:ease((abs(rotor)/max(.001,dt)-.211)/2.8);
  pace+=(max(walking,.433*angular)-pace)*rate;
  run+=(ease((speed-1.947)/1.82)-run)*rate;
  const tracking=snap?1:dtBlend(8.7,dt);
  glance+=(person.look-glance)*tracking;
  elevation+=((person.lookUp??0)-elevation)*tracking;
  talk+=((person.recording?person.voicing??0:Math.max(person.talk,person.voicing??0))-talk)*(snap?1:dtBlend(9.2,dt));
  quiet=moving?0:quiet+dt;
  const stride=scale*bound(.51+.624*sqrt(speed/scale)+.121*speed/scale,.52,2.526)*(1-.32*angular);
  const old=phase;
  if(!snap&&moving)phase=(phase+min(.486,max(travel/stride,.403*abs(rotor))))%1;
  if(restart)phase=support===1?.265:.765;
  const planted=.552-.231*run;
  const lead=min(.397*scale,stride*planted*.5)*pace*(1-.24*angular);
  const angle=phase*PI*2;
  const a=sin(yaw),b=cos(yaw);
  const lateral=(.119-.039*pace+.012*run)*scale;
  const rightWeight=sin(angle-.34);
  const balance=.014*cos(time*.73+id)+.011*sin(time*.36+id*3);
  const offset=(.025*pace*rightWeight+balance*(1-pace))*scale;
  const height=(.892-pace*(.024+.018*cos(2*angle))-.038*run+.002*sin(time*2.15+id))*scale;
  pose.scale=scale;
  pose.point[0].set(x+b*offset,y+height,z-a*offset);
  pose.absolute(0,-.013-.014*pace,yaw+.084*pace*cos(angle),.027*pace*sin(angle));
  let step=0;
  let ceiling=Infinity;
  // Keep the loaded foot on its contact patch until the swinging foot
  // has landed. A fixed left-first order can lift both feet on braking.
  if(decel)support=feet[0].wasPlanted&&!feet[1].wasPlanted?0:
    feet[1].wasPlanted&&!feet[0].wasPlanted?1:feet[0].sole.y<feet[1].sole.y?0:1;
  for(let i=0;i<2;i++){
   const f=feet[i],side=f.side;
   const shift=i===0?.5:0;
   const u=(phase+shift)%1;
   const strike=!snap&&!restart&&moving&&u<(old+shift)%1;
   const plantedNow=u<planted;
   if(restart)f.starting=!plantedNow;
   if(snap||strike)f.starting=false;
   const lift=f.starting?.765:planted;
   const swing=bound((u-lift)/(1-lift),0,1);
   const footYaw=yaw-side*(.134-.081*pace);
   const centreX=x+b*side*lateral,centreZ=z-a*side*lateral;
   const parked=.037*side*scale*(1-pace);
   if(snap||strike){
    const from=moving?lead-u*stride*pace:parked;
    f.sole.set(centreX-a*from,y,centreZ-b*from);
    f.bearing=footYaw;
    seat(ground,f,y,scale,detail);
    f.start.copy(f.sole);
    f.lastHeight=f.sole.y;
    f.lastPitch=0;
    f.pitch=f.slope;
    if(strike&&pace>.179)step=side;
   }
   let roll=0;
   if(!moving){
    f.target.set(centreX-a*parked,y,centreZ-b*parked);
    if(decel||snap){
     f.start.copy(f.sole);
     f.lastPitch=f.pitch;
     f.lastBearing=f.bearing;
     f.settleLift=ease(f.sole.distanceTo(f.target)/.21);
    }
    const settle=snap?1:ease((quiet-(i===support?.225:0))/.213);
    f.bearing=f.lastBearing+turn(footYaw-f.lastBearing)*settle;
    if(quiet<.542||snap||lastDetail!==detail||revision!==ground.revision||abs(y-lastY)>.013){
     f.sole.copy(f.start).lerp(f.target,settle);
     seat(ground,f,y,scale,detail);
     f.sole.y+=f.settleLift*.037*scale*4*settle*(1-settle);
     roll=(1-settle)*(f.lastPitch-f.slope);
    }
   }else if(plantedNow){
    // A heel only gets a new world anchor on touchdown. Re-evaluate the
    // support height after a live edit without translating the locked foot.
    if(revision!==ground.revision||detail!==lastDetail||abs(y-lastY)>.237){
     seat(ground,f,y,scale,detail);
    }
    const contact=u/planted;
    const load=1-ease(contact/.196);
    const push=ease((contact-.681)/.319);
    roll=(.149*load-.384*push)*pace;
   }else{
    if(f.wasPlanted||snap||restart){
     f.start.copy(f.sole);
     f.lastHeight=f.start.y;
     f.lastPitch=f.slope;
    }
    const glide=ease(swing);
    const reach=lead+(1-u)*stride*pace;
    f.target.set(centreX-a*reach,y,centreZ-b*reach);
    if(detail===0&&swing>.33)f.target.y=surface(ground,f.target.x,f.target.z,y);
    f.sole.copy(f.start).lerp(f.target,glide);
    f.bearing+=turn(footYaw-f.bearing)*glide;
    f.slope=f.lastPitch*(1-glide);
    const arc=4*swing*(1-swing);
    f.sole.y=max(f.sole.y,f.lastHeight+(y-f.lastHeight)*glide)+
     arc*(.086+.171*run)*scale*pace;
    roll=(-.384+.533*ease((swing-.108)/.819))*pace*(f.starting?ease(swing/.31):1);
   }
   f.wasPlanted=plantedNow&&moving;
   anklePosition(f,scale,roll);
   const hip=pose.attach(9+i*3);
   const horizontal=(f.joint.x-hip.x)**2+(f.joint.z-hip.z)**2;
   const allowed=sqrt(max(0,(length*scale-.001)**2-horizontal));
   ceiling=min(ceiling,f.joint.y+allowed+pose.point[0].y-hip.y);
  }
  // Solve the vertical pelvis excursion against the longer reach, never
  // stretching a shin to reach a distant kerb at the end of stance.
  pose.point[0].y=max(y+.722*scale,min(pose.point[0].y,ceiling));
  for(let i=0;i<2;i++){
   const f=feet[i],hip=9+i*3;
   pole.set(-a+.083*f.side*b,0,-b-.083*f.side*a);
   pose.reach(hip,f.joint,pole);
   pose.absolute(hip+2,f.pitch,f.bearing,0);
  }
  if(snap)kinetics.reset();
  const response=kinetics.step(dt,speed,yaw);
  gestures(pose,person,time,phase,pace,run,glance,talk,response.pitch,response.bank,elevation);
  lastX=x;lastY=y;lastZ=z;lastYaw=yaw;lastDistance=distance;
  lastDetail=detail;revision=ground.revision;ready=true;
  return step;
 }
 return {advance,reset};
}
