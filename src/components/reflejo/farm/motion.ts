import type { Body, Ground } from '../ground';
import { distance, orea, type Heading } from './land';

export const gaits = ['Paso','Trote','Galope'];
export const mountAction = [100,102] as const;
export type MountPosition = Heading & {y:number};
export function hoofCycle(speed:number) {
  // Left hind, left fore, right hind, right fore. Canter is right lead.
  return speed<2.55 ? {offset:[0,.25,.5,.75],support:.62,rate:1.04,lift:.134}
    : speed<5.55 ? {offset:[0,.5,.5,0],support:.41,rate:1.55,lift:.23}
    : {offset:[0,.19,.19,.39],support:.29,rate:1.99,lift:.31};
}
const {sin,cos,abs,min,max}=Math;
export function horseSpace(ground:Ground,at:MountPosition) {
  const {x,z,y,yaw}=at, s=sin(yaw), c=cos(yaw);
  const limits=ground.limits(x,z);
  if (x<limits.west+1.5||x>limits.east-1.5||z<limits.north+1.5||z>limits.south-1.5) return false;
  // Sample rump, centre, shoulder and muzzle. The central samples also
  // check the rider's head under a lintel even if the mount would fit.
  for (const dz of [-1.12,-.57,0,.57,.79]) {
    const px=x+s*dz,pz=z+c*dz,py=ground.footHeight(px,pz,y);
    if (!Number.isFinite(py)||abs(py-y)>.3||ground.inWater(px,pz,py)
      ||!ground.safe({x:px,y:py,z:pz,tall:abs(dz)<.66?2.68:2.18},true))return false;
  }
  return true;
}
export function sideSpace(ground:Ground,h:MountPosition,preferred=-1,occupied?:(x:number,z:number)=>boolean) {
  const s=sin(h.yaw),c=cos(h.yaw);
  for (const side of [preferred,-preferred]) {
    let spot:MountPosition|undefined;
    for (const radius of [.52,.89,1.21]) {
      const x=h.x+side*c*radius,z=h.z-side*s*radius;
      const y=ground.footHeight(x,z,h.y);
      if (abs(y-h.y)>.28||ground.inWater(x,z,y)||!ground.safe({x,y,z,tall:radius<.9?2.35:1.84},true)||occupied?.(x,z)) {
        spot=undefined;break;
      }
      spot={x,y,z,yaw:h.yaw};
    }
    if (spot) return {spot,side};
  }
}
export function reins(start:MountPosition,breed:number,trial:boolean) {
  let yaw=start.yaw,speed=0,braking=false,target=0,turn=0,travel=0,grade=0;
  let blocked=false;
  return {
    get yaw(){return yaw;},
    get speed(){return speed;},
    get air(){return gaits[target];},
    get turn(){return turn;},
    get distance(){return travel;},
    get grade(){return grade;},
    cycle(){target=(target+1)%3;return gaits[target];},
    brake(value:boolean){braking=value;},
    step(ground:Ground,b:Body,dt:number,forward:number,steer:number,sprint:boolean,occupied?:(x:number,z:number)=>boolean) {
      const rise=ground.extension?.relativeRise;
      const s=sin(yaw),c=cos(yaw);
      grade=rise?Math.atan2(rise(b.x-s,b.z-c)-rise(b.x+s,b.z+c),2):0;
      const pace=sprint?2:target;
      const peak=breed?[2.1,4.85,8.85][pace]:[1.69,4.17,7.3][pace];
      const requested=braking?0:peak*max(0,min(1,forward))*(1-min(.4,max(0,grade)*2));
      const stop=braking||forward<-.1?(breed?7.4:10.1):(breed?3.96:5.7);
      speed+=max(-dt*stop,min((breed?4.63:3.24)*dt,requested-speed));
      turn+=(steer-turn)*(1-Math.exp(-dt*9.5));
      const angle=-turn*dt*(breed?1.46:2.12)/(1+.079*speed);
      let nextYaw=yaw+angle;
      const n=Math.max(1,Math.ceil(speed*dt/.17));
      let moved=0,hit=false;
      for(let j=0;j<n;j++){
        const d=speed*dt/n,x=b.x-sin(nextYaw)*d,z=b.z-cos(nextYaw)*d;
        const y=ground.footHeight(x,z,b.y);
        if (trial&&distance({x,z},orea)>45 || abs(y-b.y)>.25 || !horseSpace(ground,{x,y,z,yaw:nextYaw}) ||
            occupied?.(x-.84*sin(nextYaw),z-.84*cos(nextYaw))) {
          hit=true;speed=0;
          // Even when stopped by a fence, allow a clear turn away from it.
          if(!horseSpace(ground,{x:b.x,y:b.y,z:b.z,yaw:nextYaw}))nextYaw=yaw;
          break;
        }
        b.x=x;b.y=y;b.z=z;
        moved+=d;
      }
      const delta=nextYaw-yaw;
      yaw=Math.atan2(sin(nextYaw),cos(nextYaw));
      travel+=moved;
      b.vx=-sin(yaw)*speed;b.vz=-cos(yaw)*speed;b.vy=0;
      const warn=hit&&!blocked;
      blocked=hit;
      return {delta,warn};
    },
  };
}
