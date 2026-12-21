/** The tramway uses metres along the valley axis. Positive lateral offsets face town.
 * Parameter t always increases uphill, even on the return trip. */
export const stations = [
 {x:-152,z:-54,y:0,id:'teleferico',name:'Teleférico del Valle'},
 {x:-192,z:35,y:32,id:'teleferico-cima',name:'Teleférico de la Cima'},
] as const;
export type Stop = 0 | 1;
const dx=stations[1].x-stations[0].x,dz=stations[1].z-stations[0].z;
export const run=Math.hypot(dx,dz), yaw=Math.atan2(dx,dz);
const c=dz/run,s=dx/run;
export const lane=2.4, hanger=4.05, platform=.225;
export const supports=[.37,.77] as const;
export const saddleRadius=.015, bullwheelOffset=3.223;
export const driveGroup='poniente-traccion';
export function site(lateral:number,distance:number) {
 return {x:stations[0].x+c*lateral+s*distance,z:stations[0].z-s*lateral+c*distance};
}
export function local(x:number,z:number){
 const u=x-stations[0].x,v=z-stations[0].z;
 return {lateral:c*u-s*v,distance:s*u+c*v};
}

const joints=[0,...supports,1];
const top=[platform,22.95,36.75,stations[1].y+platform];
const sag=[1.12,1.05,.57];
function span(index:number,t:number){
 const u=(t-joints[index])/(joints[index+1]-joints[index]);
 return top[index]+u*(top[index+1]-top[index])-4*sag[index]*u*(1-u);
}
/** Piecewise parabolic suspension. A quadratic saddle on each trestle
 * rounds the grade break, so the carriage does not kick at the rollers. */
export function carFloor(t:number){
 const radius=saddleRadius;
 for(let i=0;i<supports.length;i++){
  const delta=t-supports[i];
  if(delta<=-radius)return span(i,t);
  if(delta<radius){
   const u=(delta/radius+1)*.5;
   return span(i,t)*(1-u)+span(i+1,t)*u
    -(span(i,supports[i]+radius)-span(i+1,supports[i]+radius))*u*(1-u);
  }
 }
 return span(2,t);
}
