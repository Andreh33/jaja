import {MathUtils,Vector3} from 'three';

// Coordinates in the attacking half of Santo Tomás (city/campus.ts).
// A half turn maps the same simulation to the western goal.
export const patio={x:-45.72,z:-64.416,goal:11.295,post:1.499,bar:2.029,floor:.064,
 board:11.146,hoop:10.73,height:3.11,rim:.236};
export const gravity=9.81;
const {abs,hypot,max,min}=Math;
const {clamp}=MathUtils;
export type Sport='futbol'|'baloncesto';
export type Bounce='ground'|'metal'|'net'|'board';
export type Flight=ReturnType<typeof flight>;

export function flight(sport:Sport,standalone=false){
 const hoop=sport==='baloncesto',r=hoop?.119:.11;
 const p=new Vector3(),v=new Vector3(),normal=new Vector3();
 let score=false,board=false,floor=false,rim=false;
 let goalY=0,goalZ=0,age=0,scoredAt=0,rest=0;
 const {goal,post,bar,height}=patio;
 function shoot(at:Vector3,speed:Vector3){
  p.copy(at);v.copy(speed);
  score=board=floor=rim=false;age=rest=scoredAt=0;
 }
 function bounce(x:number,y:number,z:number,radius:number,elasticity:number){
  const d2=x*x+y*y+z*z;
  if(d2>=radius*radius||d2<1e-12)return false;
  const d=Math.sqrt(d2);
  normal.set(x/d,y/d,z/d);
  p.addScaledVector(normal,radius-d);
  const speed=v.dot(normal);
  if(speed>=0)return false;
  v.addScaledVector(normal,-(1+elasticity)*speed);
  return speed<-.25;
 }
 // 240 Hz keeps the fastest kick under one ball radius per substep.
 // Test the actual tubular rim, the two stanchions and the crossbar.
 function step(dt:number,hit?:(what:Bounce,intensity:number)=>void){
  const x=p.x,y=p.y,z=p.z;
  age+=dt;
  p.addScaledVector(v,dt);p.y-=gravity*dt*dt*.5;v.y-=gravity*dt;
  if(p.y<patio.floor+r){
   p.y=patio.floor+r;
   const speed=-v.y;
   if(speed>.68)hit?.('ground',min(1,speed*.13));
   v.y=speed<.56?0:speed*(hoop?.733:.586);
   const friction=speed<.56?Math.exp(-2.51*dt):.811;
   v.x*=friction;v.z*=friction;floor=true;
  }
  if(p.x<8.9)return;
  const outward=p.z>=0?post:-post;
  const side=standalone?bounce(p.x-12.32,p.y-clamp(p.y,0,3.376),p.z,r+.08,.43):
   bounce(p.x-goal,p.y-clamp(p.y,.1,bar),p.z-outward,r+.04,.68);
  const top=!standalone&&bounce(p.x-goal,p.y-bar,p.z-clamp(p.z,-post,post),r+.046,.68);
  if(side||top){rim=true;hit?.('metal',.78)}
  const boardX=p.x-clamp(p.x,patio.board-.032,patio.board+.032);
  if(bounce(boardX,p.y-clamp(p.y,2.822,4.022),p.z-clamp(p.z,-.92,.92),r,.72)){
   board=true;hit?.('board',.76);
  }
  const dx=p.x-patio.hoop,d=hypot(dx,p.z);
  if(d>1e-8){
   const f=1-patio.rim/d;
   if(bounce(dx*f,p.y-height,p.z*f,r+.013,.63)){rim=true;hit?.('metal',.65)}
  }
  if(!score&&hoop&&!floor&&y>=height&&p.y<height){
   const u=(height-y)/(p.y-y);
   // Downward crossing only. The ball must fit through the metal ring.
   if(hypot(x+(p.x-x)*u-patio.hoop,z+(p.z-z)*u)<patio.rim-r-.012){
    score=true;scoredAt=age;
    v.x*=.36;v.z*=.36;v.y*=.81;hit?.('net',.54);
   }
  }
  if(!score&&!hoop&&x<goal+r&&p.x>=goal+r){
   const u=(goal+r-x)/(p.x-x);
   goalY=y+(p.y-y)*u;goalZ=z+(p.z-z)*u;
   if(abs(goalZ)<post-r-.039&&goalY<bar-r-.045){
    score=true;scoredAt=age;hit?.('net',.86);
   }
  }
  if(!standalone&&p.x>goal&&p.y<bar&&abs(p.z)<post){
   if(p.x>goal+.581-r&&v.x>0){
    p.x=goal+.581-r;v.x*=-.198;v.z*=.32;v.y*=.47;
   }
   if(abs(p.z)>post-r&&p.z*v.z>0)v.z*=-.42;
  }
 }
 function advance(dt:number,hit?:(what:Bounce,intensity:number)=>void){
  rest+=clamp(dt,0,.16);
  const tick=1/240;
  while(rest+1e-10>=tick){step(tick,hit);rest-=tick}
 }
 return {p,v,r,shoot,advance,get age(){return age},get scored(){return score},get rim(){return rim},
  get board(){return board},get y(){return goalY},get z(){return goalZ},
  get done(){return score?age-scoredAt>.81:age>3.64||abs(p.z)>(standalone?9.8:4.4)||p.x>12.48||p.x< -11.2||
   (floor&&age>1.18&&(hoop||v.x<.45))||p.y<-.3},
 };
}

// Calculate the initial velocity only. Once released, the ball cannot
// home in on the target. Elevation errors can put it on the board or bar.
export function launch(sport:Sport,origin:Vector3,yaw:number,pitch:number,power:number,velocity:Vector3){
 const hoop=sport==='baloncesto';
 const range=max(.5,(hoop?patio.hoop:patio.goal)-origin.x);
 const aim=origin.z+range*Math.tan(clamp(yaw,-1.23,1.23));
 const target=hoop?patio.height:1.036;
 const pitchError=1.61+range*Math.tan(clamp(pitch,-1,1))-target;
 const assist=(error:number,threshold:number)=>error* MathUtils.smoothstep(abs(error),threshold*.52,threshold*1.63);
 const side=hoop?assist(aim,.61):aim;
 const rise=hoop?assist(pitchError,.687):pitchError;
 const duration=hoop?Math.sqrt(2*(target-origin.y+1.417*range)/gravity):
  max(.236,range/(8.21+power*12.3));
 const travel=hoop?range+(power-.63)*min(3.43,range*.63):range;
 velocity.set(travel/duration,(target+rise-origin.y)/duration+.5*gravity*duration,(side-origin.z)/duration);
 velocity.clampLength(0,20);
 return duration;
}
