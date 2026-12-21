import {mouth,waterAt} from '../geography';
import {bodyAt,type Ground} from '../ground';
import type {Car} from './traffic';
import {nearestLeg,type Walker} from './route-cast';

type Corner={x:number;z:number};
export type Bypass={car:Car;x:number;z:number;yaw:number;entry?:Corner;exit:Corner};

function clear(ground:Ground,from:Corner,to:Corner,height:number){
 const body=bodyAt();
 const dx=to.x-from.x,dz=to.z-from.z,n=Math.ceil(Math.hypot(dx,dz)/.38);
 for(let i=1;i<=n;i++){
  const x=from.x+dx*i/n,z=from.z+dz*i/n;
  if(waterAt(x,z)||mouth(x,z))return false;
  body.x=x;body.z=z;
  body.y=ground.footHeight(x,z,height);
  if(Math.abs(body.y-height)>.26||!ground.safe(body,true))return false;
  height=body.y;
 }
 return true;
}

/** A parked car can block a waypoint as well as a segment. Project its
 * footprint onto the street axes, then try the short and long way around.
 * Keep the chosen side until past the rear corner, even while turning. */
export function parking(w:Walker,ground:Ground,cars:readonly Car[],dt:number){
 const p=w.person.body,b=w.bypass;
 if(b){
  const c=b.car;
  if(!c.active||(b.x-c.x)**2+(b.z-c.z)**2>.36||Math.abs(c.yaw-b.yaw)>.2){
   w.bypass=undefined;
  }else if(b.entry){
   if((p.x-b.entry.x)**2+(p.z-b.entry.z)**2<.12)b.entry=undefined;
  }else if((p.x-b.exit.x)**2+(p.z-b.exit.z)**2<.14){
   w.bypass=undefined;
   nearestLeg(w,true);
  }
  return;
 }
 w.retry-=dt;
 if(w.retry>0||w.wait>0)return;
 w.retry=.23;
 for(const car of cars){
  if(!car.active||Math.abs(car.y-p.y)>2||car.vx*car.vx+car.vz*car.vz>2)continue;
  const rx=car.x-p.x,rz=car.z-p.z;
  if(rx*rx+rz*rz>49)continue;
  const [x,z]=w.stops[w.to],[ax,az]=w.stops[w.to-w.dir];
  const leg=Math.hypot(x-ax,z-az),u=(x-ax)/leg,v=(z-az)/leg;
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const a=Math.abs(u*s+v*c),l=Math.abs(u*c-v*s);
  const along=(a*car.length+l*car.width)*.5;
  const half=(l*car.length+a*car.width)*.5;
  const ahead=rx*u+rz*v,lateral=rz*u-rx*v;
  if(ahead<0||ahead>along+3||Math.abs(lateral)>half+.44)continue;
  const sign=lateral>0?-1:1;
  for(let i=0;i<2;i++){
   const shift=sign*(i?-1:1)*(half+.86);
   const cx=car.x-v*shift,cz=car.z+u*shift;
   const entry={x:cx-u*(along+.86),z:cz-v*(along+.86)};
   const exit={x:cx+u*(along+.86),z:cz+v*(along+.86)};
   if(!clear(ground,p,entry,p.y)||!clear(ground,entry,exit,p.y))continue;
   w.bypass={car,x:car.x,z:car.z,yaw:car.yaw,entry,exit};
   return;
  }
 }
}
