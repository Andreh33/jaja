import {Vector3} from 'three';
import type { Ground, Piece } from '../ground';
import { plots, world } from '../casa/plan';
import { halls,insideHall } from '../vega/council';
import { distance,reach, type Point } from './protocol';

export const pos=({x,y,z}:Point)=>({x,y,z});
export function townHall(p:Point){
  if(p.y< -2.5){
    const hall=insideHall(p.x,p.z,p.y);
    return hall&&halls.includes(hall)?hall.name:'';
  }
  if(reach(p,{x:6178.31,y:0,z:3035.54})<15)return 'Barbaño';
  if(Math.abs(p.x)<16&&p.z>=-120&&p.z<=-80)return 'Ayuntamiento Latech';
  return halls.find(h=>Math.hypot(h.x-p.x,h.z-p.z)<15)?.name??'';
}
function facade(o:Piece){
  return !o.part.automobile&&o.part.motion===undefined&&o.part.carrier===undefined&&o.part.solid!==false&&o.part.h>.69&&o.part.d+o.part.w>.74;
}
const axis=new Vector3();
function outward(o:Piece,hit:Vector3){
  const local=hit.clone().applyMatrix4(o.inverse);
  if(Math.abs(local.y)>Math.max(Math.abs(local.x),Math.abs(local.z))+.0001)return;
  if(Math.abs(local.x)>Math.abs(local.z))axis.set(Math.sign(local.x),0,0);
  else axis.set(0,0,Math.sign(local.z));
  const n=axis.transformDirection(o.matrix);
  return Math.atan2(n.x,n.z);
}
export function wall(ground:Ground,body:Point,dir:Vector3,bell=false){
  const start=new Vector3(body.x,body.y+1.49,body.z);
  if(bell){
    for(let i=0;i<plots.length;i++){
      const target=world(i,5.5,12);
      const end={x:target.x,y:1.28,z:target.z};
      if(distance(start,end)<3.05)return {start:pos(start),end,angle:target.yaw};
    }
  }
  const heading=dir.clone();
  if(bell){heading.y=0;heading.normalize()}
  const hit=ground.ray(start,heading,bell?3.5:26,'aim',o=>o.part.solid!==false);
  if(!hit.item||!facade(hit.item))return;
  const angle=outward(hit.item,hit.point);
  if(angle===undefined)return;
  const end=hit.point.addScaledVector(axis,.023);
  return {start:pos(start),end:pos(end),angle};
}

// Sample a swept trajectory up to first contact. The same compact endpoints
// and flight time reconstruct it on clients with different streamed tiles.
export function flight(ground:Ground,body:Point,dir:Vector3,power:number){
  const heading=dir.clone().setY(0).normalize();
  if(heading.lengthSq()<.5)return;
  const angle=Math.atan2(heading.x,heading.z);
  const start={x:body.x,y:body.y+1.49,z:body.z};
  const pitch=Math.max(.08,Math.min(.98,.48+Math.asin(Math.min(.99,Math.max(-.99,dir.y)))*.77));
  const speed=14+14*Math.min(1,Math.max(0,power));
  const horizontal=Math.cos(pitch)*speed,vertical=Math.sin(pitch)*speed;
  const previous=new Vector3().copy(start), point=previous.clone(),delta=new Vector3();
  for(let i=1;i<=120;i++){
    const t=i/30;
    point.copy(start).addScaledVector(heading,t*horizontal);
    point.y+=vertical*t-5.7*t*t;
    delta.subVectors(point,previous);
    const step=delta.length();
    const hit=ground.ray(previous,delta.normalize(),step+.48,'aim',o=>o.part.solid!==false);
    const floor=ground.floor(point.x,point.z,body.y);
    const solid=hit.length<step+.48;
    if(solid||point.y<=floor+.5||i===120||reach(start,point)>78){
      const offset=solid?Math.max(0,hit.length-.48):step;
      const duration=t-(step-offset)/step/30;
      if(duration<.05)return;
      const end=previous.addScaledVector(delta,offset);
      end.y=Math.max(floor+.5,end.y);
      return {angle,start,end:pos(end),duration};
    }
    previous.copy(point);
  }
}
export function hideSpot(ground:Ground,p:Point,id:number){
  for(let i=0;i<18;i++){
    const a=id*.75+i*2.4,r=5.1+(i%3)*1.44,x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a);
    const spot={x,z,y:ground.footHeight(x,z,p.y)};
    if(Math.abs(spot.y-p.y)>.54||!ground.safe(spot,true))continue;
    const eye=new Vector3(p.x,p.y+1.52,p.z);
    const dir=new Vector3(x,p.y+1.52,z).sub(eye).normalize();
    if(ground.ray(eye,dir,r,'camera',o=>!o.part.automobile).length<r-.3)continue;
    return spot;
  }
}