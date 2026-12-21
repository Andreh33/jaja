import {departure} from '../metro';
import {lines} from '../metro-tags';
import {tunnelLevel} from '../geography';

const cycle=68000,leg=17000;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const a=clamp(v);return a*a*(3-2*a)};
const wrap=(v:number)=>((v%cycle)+cycle)%cycle;
const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
export const passengerCount=lines.length*6*4;

// Each door has four travellers. One rides a single leg, alights first,
// then walks back along the platform to catch the next train of the cycle.
export function passenger(id:number,epochMs:number){
 const line=Math.floor(id/24),gate=Math.floor(id/4)%6,turn=id%4;
 const track=lines[line];
 const origin=turn*leg-track.delay*1000;
 const t=wrap(epochMs-origin)*.001;
 const start=departure(origin,line).x,finish=departure(origin+leg,line).x;
 const offset=(Math.floor(gate/2)-1)*17.82+(gate%2?5.35:-5.35);
 const sign=Math.sign(start-finish);
 const side=(turn<2?1:-1)*(gate%2?-1:1);
 const stagger=(id*7%11)*.035;
 const enter=smooth((t-4.1-stagger)/2.05);
 const leave=smooth((t-18.37-stagger)/2.04);
 const walk=smooth((t-20.95-stagger)/(42.6+(id%5)*.51));
 const train=departure(epochMs,line);
 const carrier=enter===1&&!leave;
 const ride=enter-leave;
 const lane=2.64+1.24*(1-gate%2);
 const queue=.83*sign;
 const stepBack=smooth((t-3.08)/1.23);
 const stepAway=smooth((t-19.92)/1.74);
 const x=t<17?mix(start-queue,start,stepBack)+(train.x-start):
  mix(finish+queue*stepAway,start-queue,walk);
 const z=track.z+side*mix(lane,.41+.17*(gate%2),ride);
 const y=tunnelLevel+mix(.256,.608,smooth((2.44-Math.abs(z-track.z))/.45));
 const walkingYaw=-sign*Math.PI*.5;
 const platformYaw=side===1?0:Math.PI;
 const rotate=(a:number,b:number,f:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;
 const waiting=rotate(walkingYaw,platformYaw,smooth((t-62.8)/2.9));
 const inside=rotate(platformYaw,walkingYaw,stepBack*(1-smooth((t-3.73)/.69)));
 const exit=rotate(walkingYaw,platformYaw+Math.PI,smooth((t-17.02)/1.29));
 const yaw=t<17?rotate(inside,walkingYaw,smooth((t-5.67)/1.34)):
  rotate(exit,waiting,smooth((t-19.9)/1.22));
 return {line,gate,x:x+offset,y,z,yaw,carrier,vehicleX:carrier?train.x:0};
}
