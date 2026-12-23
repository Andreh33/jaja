import { CylinderGeometry, Mesh, MeshStandardMaterial, Vector3, type Scene } from 'three';
import type { Ground } from '../ground';
import type { VehiclePose } from '../network/types';
import type { VehicleSpec } from './assembly';

type Car = {car:VehiclePose;spec:VehicleSpec};
const {cos,sin,abs}=Math;
const up=new Vector3(0,1,0);

export function hitch(car:Car,side:number,out:Vector3){
  const {car:p,spec}=car;
  return out.set(p.x+side*sin(p.yaw)*spec.length*.5,p.y+.49,p.z+side*cos(p.yaw)*spec.length*.5);
}

export function winch<T extends Car>(ground:Ground,scene?:Scene) {
  const origin=new Vector3(),end=new Vector3(),dir=new Vector3(),anchor=new Vector3();
  let tow:T|undefined,side=1,remaining=0,post:number|undefined;
  let cable:Mesh<CylinderGeometry,MeshStandardMaterial>|undefined;
  function reset(){
    tow=undefined;post=undefined;remaining=0;
    if(cable)cable.visible=false;
  }
  function draw(){
    if(!scene)return;
    if(!cable){
      cable=new Mesh(new CylinderGeometry(.027,.027,1,7),new MeshStandardMaterial({color:0xe49938,metalness:.43}));
      cable.name='Cable de rescate';
      scene.add(cable);
    }
    cable.visible=true;
    cable.position.lerpVectors(origin,end,.5);
    cable.scale.y=origin.distanceTo(end);
    cable.quaternion.setFromUnitVectors(up,dir);
  }
  function connect(owner:T,cars:Iterable<T>,valid:(other:T)=>boolean){
    reset();
    hitch(owner,-1,origin);
    let distance=12;
    for(const car of cars){
      if(car===owner||!valid(car)||abs(car.car.speed)>.5)continue;
      for(const bumper of [-1,1]){
        hitch(car,bumper,end);
        dir.subVectors(end,origin);
        const length=dir.length();
        if(length<.35||length>=distance||abs(dir.y)>2)continue;
        dir.normalize();
        if(dir.x*sin(owner.car.yaw)+dir.z*cos(owner.car.yaw)>-.55)continue;
        if((dir.x*sin(car.car.yaw)+dir.z*cos(car.car.yaw))*bumper>-.18)continue;
        if(ground.ray(origin,dir,length,'camera',o=>o.id!==car.car.id&&o.id!==owner.car.id).length<length-.12)continue;
        distance=length;tow=car;side=bumper;
      }
    }
    if(tow){
      remaining=Math.min(distance,3);
      return 'tow';
    }
    // With no towable vehicle behind, hook a static solid in front.
    hitch(owner,1,origin);
    dir.set(sin(owner.car.yaw),.015,cos(owner.car.yaw)).normalize();
    const hit=ground.ray(origin,dir,18,'camera',o=>o.id!==owner.car.id);
    if(!hit.item||hit.length<2.1||hit.item.part.automobile||hit.item.part.motion||hit.item.part.traffic!==undefined)return;
    post=hit.item.id;anchor.copy(hit.point);remaining=.96;
    return 'pull';
  }
  function step(owner:T,dt:number,valid:(other:T)=>boolean,apply:(other:T,x:number,z:number,yaw:number)=>void){
    if(!remaining)return;
    hitch(owner,tow?-1:1,origin);
    if(tow)hitch(tow,side,end);else end.copy(anchor);
    dir.subVectors(end,origin);
    const length=dir.length();
    dir.normalize();
    if(length>19||length<.28||abs(dir.y)>.56||abs(owner.car.speed)>8||
       tow&&!valid(tow)||ground.ray(origin,dir,length,'camera',o=>o.id!==owner.car.id&&o.id!==tow?.car.id&&o.id!==post).length<length-.18||
       !tow&&(length<=remaining||ground.pieces[post!]?.dead)){
      reset();return 'Cable suelto';
    }
    draw();
    const stretch=length-remaining;
    if(stretch<=0)return;
    if(tow){
      const car=tow.car;
      // The unoccupied tyre model dissipates 12 m/s². Tension ramps up
      // gradually and never teleports the body across walls or traffic.
      const speed=-car.speed*(sin(car.yaw)*dir.x+cos(car.yaw)*dir.z);
      const impulse=Math.min(dt,.1)*Math.min(22,Math.max(0,12+stretch*7-speed*2));
      apply(tow,-dir.x*impulse,-dir.z*impulse,side*(sin(car.yaw)*dir.z-cos(car.yaw)*dir.x)*impulse*.29);
    }else if(owner.car.speed<2.7){
      apply(owner,dir.x*dt*5,dir.z*dt*5,0);
    }
  }
  return {connect,step,reset,get mode(){return tow?'tow':remaining?'pull':undefined},
    dispose(){reset();cable?.geometry.dispose();cable?.material.dispose();cable?.removeFromParent()}};
}
