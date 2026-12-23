import {clamp} from '../ground';
import type {Car} from './traffic';
import {conversation,heading,random,type Walker} from './route-cast';

type Steering={yaw:number;pace:number;look:number};
const crossing=(w:Walker)=>w.stops[w.to][2]==='kerb'&&w.stops[w.to-w.dir][2]==='kerb';

/** Look down the carriageway before leaving a kerb. A projected encounter
 * with a moving vehicle delays departure, even outside the close crowd. */
export function unsafeCrossing(w:Walker,cars:readonly Car[]){
 const p=w.person.body,[x,z]=w.stops[w.to];
 const dx=x-p.x,dz=z-p.z;
 const t=Math.hypot(dx,dz)/w.pace;
 for(const car of cars){
  if(!car.active||Math.abs(car.y-p.y)>2)continue;
  const rx=car.x-p.x,rz=car.z-p.z,ux=car.vx-dx/t,uz=car.vz-dz/t;
  const seconds=clamp(-(rx*ux+rz*uz)/Math.max(.001,ux*ux+uz*uz),0,Math.min(3.2,t));
  if((rx+ux*seconds)**2+(rz+uz*seconds)**2<(car.length*.5+.9)**2)return true;
 }
 return false;
}

/** Steer to a point a stride ahead on the current leg. Braking and passing
 * to the right use forward distance, so head-on walkers pick opposite sides. */
export function steer(w:Walker,others:Walker[],observer:{x:number;y:number;z:number},cars:readonly Car[],goal:Steering){
 const person=w.person,p=person.body;
 const [x,z]=w.stops[w.to],[ax,az]=w.stops[w.to-w.dir];
 const dx=x-ax,dz=z-az;
 const length=Math.hypot(dx,dz);
 const t=clamp(((p.x-ax)*dx+(p.z-az)*dz)/(length*length)+1.4/length,0,1);
 let fx=ax+t*dx-p.x,fz=az+t*dz-p.z;
 if(w.bypass){
  const corner=w.bypass.entry??w.bypass.exit;
  fx=corner.x-p.x;fz=corner.z-p.z;
 }
 const d=Math.hypot(fx,fz)||1;
 fx/=d;fz/=d;
 let side=0;
 const road=crossing(w);
 let speed=w.pace*(road?1.12:1);
 for(let i=0;i<=others.length;i++){
  const other=others[i],q=other?.person.body??observer;
  if(other===w||Math.abs(q.y-p.y)>2)continue;
  const rx=q.x-p.x,rz=q.z-p.z,r2=rx*rx+rz*rz;
  if(r2>6.25)continue;
  const ahead=rx*fx+rz*fz,across=rz*fx-rx*fz;
  if(ahead<-.15||Math.abs(across)>1.12)continue;
  if(other&&!w.bypass&&!other.bypass&&w.quiet<=0&&other.quiet<=0&&!other.wait&&!road&&!crossing(other)&&
   r2<4.2&&r2>1.3&&ahead>.85&&!other.person.stunned&&
   Math.abs(q.y-p.y)<.45&&!other.alarm&&!w.alarm&&random(w)<.32){
   conversation(w,other,4+random(w)*6);
   goal.yaw=w.facing;goal.pace=goal.look=0;
   return;
  }
  const toward=other?-q.vx*fx-q.vz*fz:.4;
  if(toward<-.6&&r2>1.7)continue;
  const turn=across>.14?-1:1;
  side+=turn*clamp((2.3-ahead)*.68,0,1.4)*clamp((1.12-Math.abs(across))*1.6,0,1);
  if(r2<1.6&&Math.abs(across)<.76)speed=Math.min(speed,clamp((r2-.42)*1.44,.36,1.38));
 }
 for(const car of cars){
  if(!car.active||Math.abs(car.y-p.y)>2)continue;
  const rx=car.x-p.x,rz=car.z-p.z;
  if(rx*rx+rz*rz>400)continue;
  if(car.vx*car.vx+car.vz*car.vz>5.5**2&&rx*Math.sin(person.yaw)+rz*Math.cos(person.yaw)>0)continue;
  const vx=car.vx-speed*fx,vz=car.vz-speed*fz;
  const eta=clamp(-(rx*vx+rz*vz)/Math.max(.001,vx*vx+vz*vz),0,1.14);
  const x=rx+eta*vx,z=rz+eta*vz;
  if(x*x+z*z>12)continue;
  const sin=Math.sin(car.yaw),cos=Math.cos(car.yaw);
  if(Math.abs(x*cos-z*sin)>car.width*.5+.64||Math.abs(x*sin+z*cos)>car.length*.5+.72)continue;
  const moving=car.vx*car.vx+car.vz*car.vz>2;
  if(!moving&&(w.bypass?.car===car||rx*fx+rz*fz<-.1))continue;
  side+=(z*fx-x*fz>0?-1:1)*(moving?2.45:1.55);
  speed=moving?2.13:Math.min(speed,.96);
 }
 goal.yaw=heading(fx-fz*side,fz+fx*side);
 goal.pace=speed;
 goal.look=0;
}
