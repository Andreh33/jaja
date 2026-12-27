import * as T from 'three';
import type {Ground} from '../ground';
import type {VehiclePose} from '../network/types';
import type {VehicleSpec} from './assembly';
import {bikeSize,bikeRadius,bikeSteering,bikeAxle,bikeEye,wheelbase} from './motorcycles';
import {roadMotorcycle,roadWheel} from './road';
import {trafficSpec,trafficSeat} from './traffic-physics';
import {customCar} from './custom/model';
import {beacon} from './motorsport';
import {decodeStyle,dimensions} from './custom/catalog';
import {vehiclePhysics} from './physics';
import {blockedSlide} from './collision-response';
import {overlapsCar} from '../traffic/recoil';
import {portales} from '../vega/oficinas';

export type Duty='correos'|'local'|'guardia';
export type DutyStart=Pick<VehiclePose,'x'|'z'|'yaw'>;
const labels={correos:'Correos · Reparto',local:'Policía Local',guardia:'Guardia Civil'};
const {sin,cos,hypot}=Math;
const dutyId=-91,fugitiveId=-90;

// Curbside starts from the actual Vega street axes. In particular, the
// Guardia Civil gate sits almost 14 m back from Calle Virgen de Barbaño.
const spaces:Record<keyof typeof portales,DutyStart>={
 correosMontijo:{x:3671.42,z:-617.09,yaw:-1.791},
 correosPuebla:{x:2606.10,z:1012.5,yaw:-1.674},
 guardiaCivil:{x:4262.24,z:-366.75,yaw:1.105},
 policiaMontijo:{x:3634.01,z:-726.33,yaw:-1.669},
 policiaPuebla:{x:2696.75,z:899.90,yaw:-.172},
};

export function dutyStart(kind:Duty,body:Pick<VehiclePose,'x'|'z'>):DutyStart{
 const {x,z}=body;
 const prefix=kind==='local'?'policia':kind;
 for(const [key,p] of Object.entries(portales)){
  if(!key.startsWith(prefix)||hypot(p.x-x,p.z-z)>9)continue;
  return spaces[key as keyof typeof portales];
 }
 return {x,z,yaw:0};
}

function courier(){
 const root=new T.Group(),fork=new T.Group();
 const alloy=new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.48,side:T.DoubleSide});
 const pivot=new T.Vector3(0,bikeRadius,bikeAxle);
 const rake=new T.Vector3(0,1,-.39).normalize();
 fork.position.copy(pivot);root.add(fork);
 const parts=['moto-frame','moto-fork','moto-stand'] as const;
 const sections=parts.map(section=>{
  const mesh=new T.Mesh(roadMotorcycle(section,'#ffd400'),alloy);
  mesh.scale.set(bikeSize.w,bikeSize.h,bikeSize.d);
  mesh.position.y=bikeSize.h*.5;
  mesh.castShadow=true;
  if(section==='moto-fork'){mesh.position.sub(pivot);fork.add(mesh)}
  else root.add(mesh);
  return mesh;
 });
 const wheel=roadWheel().scale(2*bikeRadius,2*bikeRadius,.162).rotateY(-Math.PI/2);
 const front=new T.Mesh(wheel,alloy),rear=front.clone();
 rear.position.set(0,bikeRadius,-bikeAxle);
 root.add(rear);fork.add(front);
 const yellow=new T.MeshStandardMaterial({color:0xffd400,roughness:.44});
 const navy=new T.MeshStandardMaterial({color:0x122952});
 const light=new T.MeshBasicMaterial({color:0xbf2115});
 const box=new T.BoxGeometry();
 function block(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material){
  const part=new T.Mesh(box,mat);
  part.position.set(x,y,z);part.scale.set(w,h,d);part.castShadow=true;
  root.add(part);
 }
 block(0,.907,-.702,.53,.056,.55,navy);
 block(0,1.112,-.702,.55,.374,.52,yellow);
 block(0,1.281,-.702,.57,.023,.54,navy);
 block(0,1.318,-.702,.57,.056,.54,yellow);
 block(0,.97,-.966,.39,.042,.016,light);
 block(0,1.252,-.975,.066,.074,.022,navy);
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=128;
 const context=canvas.getContext('2d')!;
 context.fillStyle='#ffd400';context.fillRect(0,0,512,128);
 context.fillStyle='#102f64';context.font='bold 92px Arial';context.textAlign='center';
 context.fillText('Correos',256,97,479);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const decal=new T.MeshBasicMaterial({map});
 const panel=new T.PlaneGeometry(.445,.111);
 for(const side of [0,1,-1]){
  const label=new T.Mesh(panel,decal);
  label.position.set(.276*side,1.119,side?-.702:-.963);
  label.rotation.y=side?side*Math.PI/2:Math.PI;
  root.add(label);
 }
 return {root,update(p:VehiclePose,spin:number,driven:boolean){
  front.rotation.x=rear.rotation.x=spin;
  fork.quaternion.setFromAxisAngle(rake,-p.steer*bikeSteering);
  sections[2].visible=!driven;
  light.color.setHex(p.lights&10?0xff5843:0x951c0b);
 },dispose(){
  root.removeFromParent();
  for(const item of sections)item.geometry.dispose();
  for(const resource of [alloy,wheel,yellow,navy,light,box,map,decal,panel])resource.dispose();
 }};
}

function patrol(local:boolean,mobile:boolean,probe?:T.CubeTexture){
 const unit=customCar(3,mobile,probe,!local),livery=beacon(unit.root,true,local);
 unit.tune({...decodeStyle(undefined,3),paint:3,kit:0,spoiler:0,stripe:0});
 return {root:unit.root,update(p:VehiclePose,spin:number,driven:boolean,door:number,inside:boolean,time:number,flat:boolean,suspension?:readonly number[],airborne=false){
  // The player avatar is already drawn at the wheel.
  unit.update(spin,p.steer,p.lights,p.damage??0,false,door,0,p.speed,inside,800+Math.abs(p.speed)*170,spin,suspension,flat,0,airborne);
  livery.door(1);livery.pulse(time,driven);
 },dispose(){livery.dispose();unit.dispose()}};
}

// Service vehicles are temporary, outside both the network fleet and the
// permanent save. The moving fixture still participates in local contacts.
export function dutyVehicle(ground:Ground,scene:T.Scene|undefined,kind:Duty,start:DutyStart,
 occupied:(x:number,z:number)=>boolean,mobile=false,probe?:T.CubeTexture){
 if(![start.x,start.z,start.yaw].every(Number.isFinite))return;
 const bike=kind==='correos';
 const car:VehiclePose={id:dutyId,x:start.x,y:0,z:start.z,yaw:start.yaw,speed:0,steer:0,lights:1};
 const spec:VehicleSpec=bike?{motorcycle:true,width:bikeSize.w,height:1.72,length:bikeSize.d,
  wheelbase,steering:bikeSteering,track:0,radius:bikeRadius,rest:{...car}}:trafficSpec(car,8);
 const inspect=vehiclePhysics(ground,spec);
 const s=sin(start.yaw),c=cos(start.yaw);
 let found=false;
 search:for(const along of [0,4,-4,8,-8,12,-12])for(const side of [0,2.4,-2.4,4.8,-4.8,7.2,-7.2]){
  const x=start.x+along*s+side*c,z=start.z+along*c-side*s,y=ground.surfaceHeight(x,z,0);
  if(!Number.isFinite(y)||ground.inWater(x,z,y)||occupied(x,z)||!inspect.free(x,z,start.yaw,y)||
     blockedSlide(ground,x,z,y,s,c,spec.width/2,spec.length/2))continue;
  Object.assign(car,{x,y,z});found=true;break search;
 }
 if(!found)return;
 const view=scene?(bike?courier():patrol(kind==='local',mobile,probe)):undefined;
 if(view&&scene){view.root.name=labels[kind];scene.add(view.root)}
 const model:'motorcycle'|'occasion'=bike?'motorcycle':'occasion';
 const entry={car,bus:false,spec,kind:model,timer:0,spin:0,driver:null,remote:false,left:true};
 const height=spec.height-.18;
 const part={automobile:model,x:car.x,y:car.y+.18+height/2,z:car.z,ry:car.yaw,w:spec.width,h:height,d:spec.length,
  color:'#ffffff',surface:'steel' as const,fixed:true};
 const remove=ground.fixtures([part]);
 const body=ground.local(car.x,car.z,.1).find(p=>p.part===part)!;
 body.id=dutyId;
 const matrix=new T.Matrix4(),size=new T.Vector3(spec.width,height,spec.length);
 let target:VehiclePose|undefined,hit:((id:number)=>void)|undefined;
 let hits=0,touching=false;
 const opponents:VehiclePose[]=[];
 function collide(rivals:readonly VehiclePose[]){
  if(!target)return rivals;
  const [length,width]=dimensions[1];
  if(touching&&!overlapsCar(car.x-target.x,car.z-target.z,sin(car.yaw),cos(car.yaw),spec.width/2+.24,
    spec.length/2+.24,cos(target.yaw),-sin(target.yaw),width/2,length/2))touching=false;
  opponents.length=0;opponents.push(...rivals,target);
  return opponents;
 }
 return {kind,entry,seat:bike?bikeEye:trafficSeat(8),label:labels[kind],collide,
  get hits(){return hits},
  pursue(pose?:VehiclePose,callback?:(id:number)=>void){
   target=!bike&&pose?.id===fugitiveId?pose:undefined;
   hit=callback;if(!target)touching=false;
  },
  score(id:number,speed:number){
   if(touching||!target||target.id!==id||(target.damage??0)>=1||speed<=2.1)return;
   touching=true;hits++;hit?.(id);
  },
  apply(p:VehiclePose,pitch:number,roll:number,driven:boolean,door:number,inside:boolean,time:number,flat:boolean,suspension?:readonly number[],airborne=false){
   matrix.makeRotationY(p.yaw).scale(size).setPosition(p.x,p.y+.18+height/2,p.z);
   ground.moveVehicle(body,matrix);
   if(!view)return;
   view.root.position.set(p.x,p.y,p.z);
   view.root.rotation.set(pitch,p.yaw,roll,'YXZ');
   view.update(p,entry.spin,driven,door,inside,time,flat,suspension,airborne);
  },
  dispose(){remove();view?.dispose()},
 };
}
