import { rollover } from '../vehicles/rollover';
import { blockedSlide,maxSlideSpeed,slideDeceleration,slideRatio } from '../vehicles/collision-response';
import type { Ground } from '../ground';

const { abs, sin, cos, min, max, hypot, exp } = Math;
type Position = { x:number; y:number; z:number };
type RoutePoint = { x:number; z:number; yaw:number };

// Check the real chassis on all four separating axes. Ground also has a
// streamed footprint layer for buildings whose individual walls are unloaded.
export function overlapsCar(dx:number,dz:number,s:number,c:number,w:number,d:number,u:number,v:number,across:number,along:number){
  const dot=abs(c*u-s*v), cross=abs(s*u+c*v);
  return abs(dx*c-dz*s)<w+across*dot+along*cross &&
    abs(dx*s+dz*c)<d+across*cross+along*dot &&
    abs(dx*u+dz*v)<across+w*dot+d*cross &&
    abs(dz*u-dx*v)<along+w*cross+d*dot;
}

function clearSlide(ground: Ground, x:number, y:number, z:number, yaw:number, w:number, d:number, height:number,ownId?:number) {
  const s=sin(yaw), c=cos(yaw);
  const top=y+height;
  for (const o of ground.local(x,z,Math.hypot(w,d))) {
    if (o.dead || o.part.solid === false || o.id===ownId || o.part.carrier !== undefined ||
        o.box.max.y <= y+.19 || o.box.min.y >= top) continue;
    const h=o.hull, dx=x-h.centerX, dz=z-h.centerZ;
    if(overlapsCar(dx,dz,s,c,w,d,h.u,h.v,h.across,h.along))return false;
  }
  return !blockedSlide(ground,x,z,y,s,c,w,d);
}

// Keep impulses local to a single visible occupant of the pool. A late
// callback must never move its replacement or change the shared timetable.
export function recoil(bus: boolean, width:number, length:number, height:number,ownId?:number) {
  const w=width*.5, d=length*.5;
  const top = bus ? 7 : maxSlideSpeed, turn = bus ? 1.18 : 3.35;
  let pendingX=0, pendingZ=0,launched=false,carry=false;
  const r = {
    hold:0, flip:rollover(width,height),
    x:0, z:0, yaw:0, vx:0, vz:0, rate:0, brake:0, active:false,
    onImpact(vx:number, vz:number, yawRate:number) {
      if (!Number.isFinite(vx) || !Number.isFinite(vz) || !Number.isFinite(yawRate)) return;
      const force = Math.hypot(vx,vz) + abs(yawRate) * (bus ? 4 : 2);
      if (force < .01) return;
      if(!bus){
        // A hard collision stops the route. Retain the incoming vehicle's
        // velocity once, so a head-on impact first cancels its approach.
        if(hypot(vx,vz)>=9.5){
          if(!launched&&r.hold<=0)carry=true;
          launched=true;r.hold=7;
        }
        if(hypot(vx,vz)>4.1&&r.hold<=0)r.hold=7;
        pendingX+=vx;pendingZ+=vz;
      }
      const limit = carry?1:top / max(top, Math.hypot(r.vx + vx, r.vz + vz));
      r.vx = (r.vx + vx) * limit;
      r.vz = (r.vz + vz) * limit;
      r.rate = max(-turn, min(turn, r.rate + yawRate));
      r.brake = max(r.brake, min(.96, force / 9));
      r.active = true;
    },
    reset() {
      r.active=false;r.hold=0;r.flip.reset();
      launched=carry=false;
      pendingX=pendingZ=0;
      r.x=r.z=r.vx=r.vz=r.yaw=r.rate=r.brake=0;
    },
    pace(goal:number, previous:number, dt:number) {
      if(r.hold>0)return 0;
      return r.active ? min(goal,max(1-r.brake,previous-1.6*dt)) : goal;
    },
    speed(nominal:number, yaw:number) {
      return r.active ? nominal*cos(r.yaw)+r.vx*sin(yaw)+r.vz*cos(yaw) : nominal;
    },
    // Exact critically damped drift relative to the delayed route. Subdivide
    // the swept chassis including rotation, not just its centre of mass.
    advance(ground:Ground, from:Position, yaw:number, next:RoutePoint, dt:number,entrySpeed=0,
      occupied?:(x:number,z:number,yaw:number)=>boolean) {
      if (!r.active || dt<=0) return true;
      if(carry){
        carry=false;
        r.vx+=entrySpeed*sin(yaw);r.vz+=entrySpeed*cos(yaw);
        const ratio=top/max(top,hypot(r.vx,r.vz));
        r.vx*=ratio;r.vz*=ratio;
      }
      if(pendingX||pendingZ){
        if(!r.flip.active){
          r.flip.strike(pendingX*cos(yaw)-pendingZ*sin(yaw));
          if(r.flip.active)r.hold=7;
        }
        pendingX=pendingZ=0;
      }
      const sliding=launched&&r.hold>0;
      r.hold=max(0,r.hold-dt);
      r.flip.step(dt);
      // A traffic driver calls recovery as soon as the car settles.
      if(r.flip.stranded)r.flip.recover();
      const x=from.x-r.x, z=from.z-r.z, angle=yaw-r.yaw;
      const delta=next.yaw-angle, turn=Math.atan2(sin(delta),cos(delta));
      const travel=hypot(next.x-x,next.z-z)+abs(turn)*d;
      const speed=hypot(r.vx,r.vz);
      const k=launched&&!sliding?1.55:3.1, ax=r.vx+k*r.x, az=r.vz+k*r.z, spin=r.rate+k*r.yaw;
      const sweep=speed+abs(r.rate)*d+(sliding?0:k*hypot(r.x,r.z));
      const steps=Math.ceil(max(30*dt,(travel+dt*sweep)/.19));
      const maxOffset=bus?1:1.9, maxAngle=bus?.17:.47;
      let dx=0,dz=0,a=0,decay=1,clear=true;
      const safe=(px:number,pz:number,heading:number)=>!occupied?.(px,pz,heading)&&clearSlide(ground,px,from.y,pz,heading,w,d,height,ownId);
      for(let i=1;i<=steps;i++){
        const f=i/steps, h=dt*f;
        decay=exp(-k*h);
        if(sliding){
          const time=min(h,speed/slideDeceleration);
          const travelTime=time*(1+slideRatio(speed,time))*.5;
          dx=r.x+travelTime*r.vx;dz=r.z+travelTime*r.vz;
        }else{
          dx=(r.x+h*ax)*decay;
          dz=(r.z+h*az)*decay;
          const limit=launched?1:maxOffset/max(maxOffset,hypot(dx,dz));
          dx*=limit;dz*=limit;
        }
        a=max(-maxAngle,min(maxAngle,(r.yaw+h*spin)*decay));
        if(!safe(x+(next.x-x)*f+dx,z+(next.z-z)*f+dz,angle+turn*f+a)){
          clear=false;
          break;
        }
      }
      if(clear){
        r.x=dx; r.z=dz; r.yaw=a;
        if(sliding){
          const ratio=slideRatio(speed,dt);
          r.vx*=ratio;r.vz*=ratio;
        }else{
          r.vx=(r.vx-k*dt*ax)*decay; r.vz=(r.vz-k*dt*az)*decay;
        }
        r.rate=(r.rate-k*dt*spin)*decay;
      }else{
        // Delay the route on contact with a facade, then ease back towards
        // the lane from the last safe position instead of teleporting.
        r.vx=r.vz=r.rate=0;
        const retreat=exp(-k*min(dt,.065));
        if(!launched&&safe(x+r.x*retreat,z+r.z*retreat,angle+r.yaw*retreat)){
          r.x*=retreat; r.z*=retreat; r.yaw*=retreat;
        }
      }
      r.brake*=exp(-1.85*dt);
      if(!r.hold && !r.flip.active && r.brake<.002 && hypot(r.x,r.z,r.vx,r.vz,r.yaw,r.rate)<.005)r.reset();
      return clear;
    },
  };
  return r;
}
