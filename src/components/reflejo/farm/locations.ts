import type { Body, Ground } from '../ground';
import { oficinas } from '../vega/oficinas';
import type { PublicHorse } from './protocol';
import { at, distance, center, plots, orea, fruit, hardware, panels, stable, store, vegetable, poolSite, campSite, type Point } from './land';
import type { Visit } from './types';
import type { HorsePose } from './horse';

export function locate(body:Point,seat:number) {
  function here(here:Visit,plot?:number,index=0){return {here,plot,index};}
  if(distance(body,orea)<9.45)return here('orea');
  if(distance(body,oficinas.correosPuebla)<5.35)return here('office');
  if(distance(body,fruit)<6.5)return here('fruit');
  if(distance(body,hardware)<5)return here('hardware');
  if(distance(body,panels)<5)return here('panels');
  for(let plot=0;plot<plots.length;plot++) {
    const p=center(plot,seat),x=body.x-p.x,z=body.z-p.z;
    if(Math.abs(x)>46||z>33||z< -31)continue;
    if(x>23&&x<39&&z> -17&&z<.5) {
      let nearest=0;
      for(let i=1;i<4;i++)if(distance(body,vegetable(p,i))<distance(body,vegetable(p,nearest)))nearest=i;
      return here('beds',plot,nearest);
    }
    if(distance(body,store(p))<6.9)return here('shop',plot);
    if(distance(body,campSite(p))<5.6)return here('camp',plot);
    if(distance(body,poolSite(p))<7.9)return here('pool',plot);
    if(distance(body,at(p,8.5,-5.7))<3.3)return here('house',plot);
    if(x< -7&&z<15&&z> -21)return here('boxes',plot,x>=-23.5?1:0);
    if(z>19)return here('gate',plot);
    return here('estate',plot);
  }
}

// A fixed routine based on room time makes grazing and drinking independent
// of sector streaming. Both stalls open straight into the corral.
export function routine(p:Point,h:PublicHorse,time:number) {
  if(h.hitch)return {...h.hitch,speed:0,turn:0,graze:0,mounted:false};
  const origin=stable(p,h.stall);
  const t=(time*.001+14*h.stall)%70;
  const heading=t<34?Math.PI:t<37?Math.PI-(t-34)/3*Math.PI:t<62?0:(t-62)/8*Math.PI;
  const advance=t<7?0:t<17?t-7:t<52?10:62>t?62-t:0;
  let graze=0;
  if(t>18&&t<33)graze=.94+.05*Math.sin(t*2.7);
  if(t<6)graze=.52;
  return {x:origin.x,z:origin.z+advance,y:0,yaw:heading,graze,turn:0,mounted:false,speed:t>7&&t<17||t>52&&t<62?1:0};
}

export function approach(ground:Ground,body:Body,pose:HorsePose,dt:number,bond:number) {
  const d=distance(body,pose);
  const a=Math.atan2(pose.x-body.x,pose.z-body.z);
  const diff=Math.atan2(Math.sin(a-pose.yaw),Math.cos(a-pose.yaw));
  const yaw=pose.yaw+Math.max(-2.2*dt,Math.min(2.2*dt,diff));
  const speed=d>1.82&&Math.abs(diff)<1.07?1.15+bond*.009:0;
  const x=pose.x-Math.sin(yaw)*speed*dt,z=pose.z-Math.cos(yaw)*speed*dt;
  const y=ground.footHeight(x,z,pose.y);
  return {...pose,x,y,z,yaw,speed,graze:0};
}
