import {track,axle,roundabout} from './site';

const {sin,cos,hypot,min,max,PI}=Math;
export const tau=2*PI;
export const period=68;
export const cabinAt=(angle:number)=>({x:axle.r*sin(angle),y:axle.y-axle.r*cos(angle),z:axle.z});
export const horseAt=(angle:number,t:number)=>({
 x:roundabout.x+5.23*cos(angle),z:roundabout.z-5.23*sin(angle),y:.16+.12*cos(t*2.7),
});
export const wave=(t:number)=>.5-.5*cos(t*tau/1.53);
export const duckX=(t:number)=>1.87*sin(2.13*t);
export const pointsFor=(error:number)=>error<.06?100:error<.13?80:error<.21?65:error<.34?40:0;
export const prize=(score:number)=>score>=270?500:score>=190?250:score>=125?100:0;

type Kart={x:number;z:number;angle:number;vx:number;vz:number;lock:number};
export function bumperRun(){
 const racers:Kart[]=Array.from({length:6},()=>({x:0,z:0,angle:0,vx:0,vz:0,lock:0}));
 let clock=0,score=0,boost=0,delay=0;
 function reset(){
  for(const [i,p] of racers.entries()){
   const a=i*tau/racers.length;
   Object.assign(p,{x:-7.1*cos(a),z:4.1*sin(a),angle:a-Math.PI/2,vx:0,vz:0,lock:0});
  }
  clock=score=delay=boost=0;
 }
 reset();
 function step(dt:number,forward:number,side:number,playing:boolean,bump:(points:number)=>void){
  const before=racers[0].angle;
  clock+=dt;delay=max(0,delay-dt);boost=max(0,boost-dt);
  for(const [i,p] of racers.entries()){
   const driving=playing&&!i;
   p.lock=max(0,p.lock-dt);
   if(driving)p.angle-=side*dt*2.71;
   else{
    const rival=racers[(i+1+Math.floor(clock/6)%3)%racers.length];
    const x=rival.x+2.7*sin(clock*.89+i*1.98),z=rival.z+1.6*cos(clock+i*2.7);
    const target=Math.atan2(p.x-x,p.z-z),delta=target-p.angle;
    p.angle+=max(-2*dt,min(2*dt,Math.atan2(sin(delta),cos(delta))));
   }
   const turn=driving?forward*(boost>0?11.2:6.4):3.51+.65*cos(i+clock);
   const force=(p.lock>.36?.85:3.74)*dt;
   p.vx+=(-sin(p.angle)*turn-p.vx)*force;
   p.vz+=(-cos(p.angle)*turn-p.vz)*force;
   p.x+=dt*p.vx;p.z+=dt*p.vz;
  }
  for(const [i,p] of racers.entries())for(let j=i+1;j<racers.length;j++){
   const q=racers[j],dx=q.x-p.x,dz=q.z-p.z,r=hypot(dx,dz);
   if(r>=2.15)continue;
   const x=r<.001?1:dx/r,z=r<.001?0:dz/r;
   const shift=(2.15-r)/2;
   p.x-=x*shift;p.z-=z*shift;q.x+=x*shift;q.z+=z*shift;
   const speed=(p.vx-q.vx)*x+(p.vz-q.vz)*z;
   if(speed<=0)continue;
   const impulse=.91*speed;
   const earned=!i&&playing&&speed>2.7&&p.vx*x+p.vz*z>1.8&&!p.lock&&!q.lock;
   if(earned)score+=boost>0?50:30;
   if(!i&&playing&&speed>1.75&&!p.lock)bump(earned?boost>0?50:30:0);
   p.vx-=x*impulse;p.vz-=z*impulse;q.vx+=x*impulse;q.vz+=z*impulse;
   if(speed>1.75)p.lock=q.lock=.66;
  }
  const w=track.w*.5-1.23,d=track.d*.5-1.23;
  for(const p of racers){
   if(Math.abs(p.x)>w){p.x=Math.sign(p.x)*w;p.vx=-Math.sign(p.x)*Math.abs(p.vx)*.74}
   if(Math.abs(p.z)>d){p.z=Math.sign(p.z)*d;p.vz=-Math.sign(p.z)*Math.abs(p.vz)*.74}
  }
  return racers[0].angle-before;
 }
 return {racers,step,reset,get score(){return score},get delay(){return delay},
  turbo(){if(delay>0)return false;delay=4;boost=.71;return true}};
}
