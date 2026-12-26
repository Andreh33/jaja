import * as T from 'three';
import { articulatedDriver } from '../vehicles/motorist';
import { model } from '../paseantes/model';
import { Pose, ease } from '../paseantes/motionPose';
import type { Ground } from '../ground';
import type { Trip } from './rush-routes';
import { circularState, type BusCall } from './circular';
import { shoppingBags } from './shopping-bags';

const {sin,cos,PI}=Math;
const chair={x:-.834,z:2.814};
const mix=T.MathUtils.lerp;
type Frame=NonNullable<ReturnType<typeof circularState>>;

// Two neighbours share the front seat. Their skeletons are only animated
// nearby. The schedule, including the empty return, survives unloading.
export function passengerPhase(trip: Trip, state: Frame, shopping: boolean) {
  const calls=trip.track.calls;
  if (!calls || calls.length!==3) return;
  const from=calls[shopping?1:0],to=calls[shopping?2:1];
  const arrived=state.t-from.time, end=state.t-to.time;
  if (arrived< -18 || end>9.9) return;
  // Leave the seat vacant on the next circuit.
  if (shopping && Math.abs(state.lap)%2===1) return;
  return {from,to,arrived,end};
}

function rider(bus:T.Group,ground:Ground,shopping:boolean,mobile:boolean) {
  const colors=shopping ? [0xffffff,0x956049,0x283345,0xd4a17e,0x5c362a] :
    [0xffffff,0x33766f,0x3e403c,0xbd8964,0x7d7771];
  const actor=articulatedDriver(model(shopping?5:3,mobile?2:1),colors.map(c=>new T.Color(c)));
  actor.mesh.name=shopping?'Circular · Concepción Arenal a El Molino':'Circular · Centro de Salud';
  actor.mesh.castShadow=!mobile;
  bus.add(actor.mesh);
  const bags=shopping?shoppingBags(bus,1):undefined;
  const pose=new Pose(), rig=pose.point.map(()=>new T.Matrix4());
  const phase=(age:number,from:number,to:number)=>ease((age-from)/(to-from));
  function update(trip:Trip, state:Frame | undefined) {
    const visit=state && passengerPhase(trip,state,shopping);
    bags?.begin();
    actor.mesh.visible=!!visit;
    if(!visit||!state){bags?.end();return}
    const {from,to,arrived,end}=visit;
    // Keep a waiting or departing figure fixed on the pavement even while
    // the bus moves. The doors are on the local -X side.
    function kerb(stop:BusCall,u:number,v:number) {
      const dx=stop.x+u*cos(stop.yaw)+v*sin(stop.yaw);
      const dz=stop.z-u*sin(stop.yaw)+v*cos(stop.yaw);
      const foot=ground.footHeight(dx,dz,bus.position.y);
      const x=dx-bus.position.x,z=dz-bus.position.z,a=bus.rotation.y;
      return {x:x*cos(a)-z*sin(a),z:x*sin(a)+z*cos(a),y:foot-bus.position.y};
    }
    const board=phase(arrived,4.19,6.42), enter=phase(arrived,6.42,7.44);
    const sit=phase(arrived,7.37,8.67), rise=phase(end,.21,1.22);
    const seated=sit*(1-rise);
    const turn=phase(end,1.1,1.61), aisle=phase(end,1.23,4.01), exit=phase(end,4,6.17);
    let x=mix(mix(-.11,chair.x,sit),-.125,rise);
    let z=mix(4.028,chair.z,enter);
    z=mix(z,-1.11,aisle);
    let floor=.728;
    if(arrived<6.42){
      const curb=kerb(from,-2.61,4.028);
      x=mix(curb.x,x,board); z=mix(curb.z,z,board);
      floor=mix(curb.y,.728,phase(board,.42,.71));
    }else if(end>=4){
      const curb=kerb(to,-2.24-.83*phase(end,6.22,8.41),-1.11);
      x=mix(x,curb.x,exit);z=mix(z,curb.z,exit);
      floor=mix(.728,curb.y,phase(exit,.21,.56));
    }
    const yaw=-PI*.5*(1-phase(arrived,6.05,6.73))+PI*phase(arrived,7.18,7.89)
      + PI*turn+PI*.5*phase(end,3.8,4.41);
    const moving=Math.sin(PI*board)+Math.sin(PI*enter)+Math.sin(PI*aisle)+Math.sin(PI*exit);
    const stride=sin(state.t*8.67)*Math.min(1,moving*2.7);
    pose.point[0].set(x,mix(floor+.866+.043*Math.abs(stride),1.078,seated),z);
    pose.absolute(0,0,yaw,0);
    pose.local(1,-.069+.048*stride,.087*stride,0);
    pose.local(2,.079,.117*sin(state.t*.91),.018);
    for(const s of [-1,1]){
      const arm=s<0?3:6,leg=s<0?9:12;
      pose.local(arm,-s*.235*stride+.58*seated,0,s*.138);
      pose.local(arm+1,.143+.68*seated,0,0);
      pose.local(arm+2,-.12,0,0);
      pose.local(leg,1.52*seated+s*.42*stride,s*.063,0);
      pose.local(leg+1,-1.47*seated-.39*Math.max(0,s*stride),0,0);
      pose.local(leg+2,-.06,0,0);
    }
    actor.pose(pose);
    if(bags){
      pose.write(rig);
      bags.draw({id:5,yaw,speed:moving},rig,state.t,'jdc-gallery');
      bags.end();
    }
  }
  return {update,dispose(){actor.dispose();bags?.dispose()}};
}

export function circulantes(bus:T.Group,ground:Ground,mobile:boolean) {
  const waiting=rider(bus,ground,false,mobile);
  const shopper=rider(bus,ground,true,mobile);
  return {
    update(trip:Trip,seconds:number,visible:boolean) {
      const state=visible?circularState(trip,seconds):undefined;
      waiting.update(trip,state);
      shopper.update(trip,state);
    },
    dispose(){waiting.dispose();shopper.dispose()}
  };
}
