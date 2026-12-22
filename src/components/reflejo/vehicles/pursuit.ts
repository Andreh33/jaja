import type { VehiclePose } from '../network/types';

type Anchor=Pick<VehiclePose,'x'|'y'|'z'>;
type Visible=(a:Anchor,b:Anchor)=>boolean;
const {sin,cos,hypot,atan2,abs,min,max}=Math;
const gap=(a:Anchor,b:Anchor)=>hypot(a.x-b.x,a.z-b.z);
const wrap=(a:number)=>atan2(sin(a),cos(a));

export function ignition(){
 let seconds=15,stalled=false,id:number|undefined;
 function clear(){seconds=15;stalled=false;id=undefined}
 function step(dt:number,current:number|undefined,licensed:boolean){
  if(current===undefined||licensed){clear();return false}
  if(current!==id){clear();id=current}
  if(stalled)return false;
  seconds=max(0,seconds-dt);
  if(seconds>1e-6)return false;
  stalled=true;seconds=0;
  return true;
 }
 function start(){
  if(!stalled)return false;
  stalled=false;seconds=15;return true;
 }
 return {step,start,clear,get stalled(){return stalled},get seconds(){return Math.ceil(seconds)}};
}

// Reuse the driver's actual route around corners, rather than steering a
// straight line through the buildings between a patrol and its target.
export function pursuit(car:VehiclePose,clear:Visible,unit?:VehiclePose){
 const patrol:VehiclePose={...car,id:-3,speed:0,steer:0,lights:1,damage:0};
 const behind=car.speed<0?-1:1;
 patrol.yaw=car.yaw+(behind<0?Math.PI:0);
 let deployed=!!unit&&gap(unit,car)<92&&clear(unit,car);
 if(deployed)Object.assign(patrol,unit,{id:-3,lights:1});
 for(const d of [38,30,22,15,10]){
  if(deployed)break;
  patrol.x=car.x-sin(patrol.yaw)*d;patrol.z=car.z-cos(patrol.yaw)*d;
  if(clear(patrol,car)){deployed=true;break}
 }
 const breadcrumbs:Anchor[]=[];
 const origin={x:car.x,y:car.y,z:car.z};
 const record=(p:Anchor)=>breadcrumbs.push({x:p.x,y:p.y,z:p.z});
 record(origin);
 let seconds=0,held=0,far=0,stuck=0,retry=6;
 function step(dt:number,target:Anchor,driving:boolean){
  seconds+=dt;
  const last=breadcrumbs.at(-1);
  if(!last||gap(last,target)>1.4)record(target);
  if(!deployed){
   if(gap(origin,target)>16){
    Object.assign(patrol,origin);
    deployed=true;
   }else if(seconds>=retry){
    retry=seconds+1;
    // If the road behind was blocked, dispatch from an open side street.
    for(let i=0;i<12;i++){
     const yaw=car.yaw+i*Math.PI/6;
     patrol.x=target.x-sin(yaw)*12;patrol.z=target.z-cos(yaw)*12;patrol.y=target.y;
     if(clear(patrol,target)){patrol.yaw=yaw;deployed=true;break}
    }
   }
   if(!deployed)return seconds>12?'lost':undefined;
  }
  const d=gap(patrol,target);
  far=d>100?far+dt:0;
  if(far>6||d>180||breadcrumbs.length>160)return 'lost';
  while(breadcrumbs.length>1&&gap(patrol,breadcrumbs[0])<2.1)breadcrumbs.shift();
  const sight=d<13&&clear(patrol,target);
  const aim=sight?target:breadcrumbs[0]??target;
  const turn=wrap(atan2(aim.x-patrol.x,aim.z-patrol.z)-patrol.yaw);
  const accel=driving?4.6:5;
  const speed=min(19.8,5.5+d*.33,abs(turn)>.85?3.5:22);
  patrol.speed=max(0,min(patrol.speed+accel*dt,max(patrol.speed-dt*14,speed)));
  patrol.yaw=wrap(patrol.yaw+Math.sign(turn)*min(abs(turn),dt*2.85));
  patrol.steer=-max(-1,min(1,turn));
  const move=min(patrol.speed*dt,max(0,d-(driving?3.85:2.55)));
  const next={x:patrol.x+sin(patrol.yaw)*move,z:patrol.z+cos(patrol.yaw)*move,y:patrol.y};
  if(clear(patrol,next)){Object.assign(patrol,next);stuck=0}
  else {patrol.speed=0;stuck+=dt}
  if(stuck>6||!sight&&d<3&&seconds>30)return 'lost';
  const near=driving?4.95:3.18;
  held=d<=near&&sight&&abs(target.y-patrol.y)<1.9?held+dt:0;
  if(held>=.5&&seconds>2)return 'caught';
 }
 return {patrol,id:car.id,step,get deployed(){return deployed},get arrest(){return min(1,held*2)}};
}
