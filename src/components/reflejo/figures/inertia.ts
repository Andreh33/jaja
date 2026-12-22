// Exact critically damped response to a constant target over dt. A brisk
// change of speed drives a short torso lean and a delayed wrist response.
function damped(rate:number){
 let value=0,velocity=0;
 return {
  reset(){value=velocity=0},
  approach(target:number,dt:number){
   const delta=value-target,k=velocity+delta*rate,decay=Math.exp(-rate*dt);
   value=target+(delta+dt*k)*decay;
   velocity=(velocity-rate*dt*k)*decay;
   return value;
  }
 };
}
const limit=(v:number)=>Math.max(-1,Math.min(1,v));
export function inertia(){
 const balance=damped(19),turn=damped(15),wrist=damped(12);
 let previous=0,yaw=0,ready=false;
 const result={pitch:0,bank:0,lag:0};
 return {
  reset(){ready=false;balance.reset();turn.reset();wrist.reset()},
  step(dt:number,speed:number,heading:number){
   if(!ready||dt>.2){previous=speed;yaw=heading;ready=true}
   const den=Math.max(.005,dt);
   const arc=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));
   const accel=limit((speed-previous)/den/13);
   const corner=limit(arc/den*Math.min(6,Math.abs(speed))*.095);
   previous=speed;yaw=heading;
   result.pitch=balance.approach(accel,dt);
   result.bank=turn.approach(corner,dt);
   result.lag=wrist.approach(result.pitch,dt);
   return result;
  }
 };
}
