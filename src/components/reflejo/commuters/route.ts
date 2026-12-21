import {departure} from '../metro';
import {lines,visitMs,firstStopMs} from '../metro-tags';
import {tunnelLevel} from '../geography';

const cycle=2*visitMs;
const smooth=(v:number)=>{const a=Math.max(0,Math.min(1,v));return a*a*(3-2*a)};
const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
export const passengerCount=lines.length*6*4;

// Opposite platforms each get one alighting and one boarding traveller.
// The person waiting stands clear until the first has left the doorway.
export function passenger(id:number,epochMs:number){
 const line=Math.floor(id/24),gate=Math.floor(id/4)%6,turn=id%4;
 const track=lines[line], side=turn<2?1:-1;
 const origin=firstStopMs+(turn%2)*visitMs-track.delay*1000;
 const t=(((epochMs-origin)%cycle+cycle)%cycle)*.001;
 const elapsed=t-visitMs*.001;
 const offset=(Math.floor(gate/2)-1)*17.82+(gate%2?5.35:-5.35);
 const stagger=(id*7%11)*.043;
 const enter=smooth((t-8.1-stagger)/2.89);
 const leave=smooth((elapsed-1.6-stagger)/2.88);
 const train=departure(epochMs,line);
 const carrier=enter===1&&!leave;
 const ride=enter-leave;
 const lane=2.82+.67*(1-gate%2);
 const sideStep=(gate%2?-1:1)*1.48;
 const queue=sideStep*(1-smooth((t-5.8)/1.92));
 const away=sideStep*smooth((elapsed-9.85)/2.5);
 const walk=Math.sin(Math.PI*smooth((elapsed-12.35)/107))*3.35;
 const x=elapsed<0?train.x+queue:away+walk*Math.sign(sideStep);
 const z=track.z+side*mix(lane+.8*smooth((elapsed-4.1)/1.45)*(1-smooth((elapsed-11)/2.6)),.47+.09*(gate%2),ride);
 const y=tunnelLevel+mix(.256,.608,smooth((2.44-Math.abs(z-track.z))/.45));
 const walkingYaw=-Math.sign(sideStep)*Math.PI*.5;
 const platformYaw=side===1?0:Math.PI;
 const rotate=(a:number,b:number,f:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
 const inside=rotate(platformYaw,-walkingYaw,smooth((t-5.3)/.6)*(1-smooth((t-7.5)/.56)));
 const exit=rotate(walkingYaw,platformYaw+Math.PI,smooth((elapsed-.04)/1.25));
 const walking=rotate(walkingYaw,-walkingYaw,smooth((elapsed-61)/2.7));
 const yaw=elapsed<0?rotate(inside,walkingYaw,smooth((t-10.67)/1.34)):
  rotate(rotate(exit,walking,smooth((elapsed-4.2)/1.2)),platformYaw,smooth((elapsed-118)/3));
 return {line,gate,x:x+offset,y,z,yaw,carrier,vehicleX:carrier?train.x:0};
}
