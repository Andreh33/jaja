import * as T from 'three';
import type { VehiclePose } from '../network/types';
import type { Ground } from '../ground';
import {customCar} from './custom/model';
import {decodeStyle} from './custom/catalog';
import {openDoor,trafficOfficer} from './officer';
import {isPatrol,type OfficerPose} from './pursuit';
import type {sprint} from './sprint';

function sign(text:string,bg:string,ink:string){
 const el=document.createElement('canvas');
 el.width=512;el.height=96;
 const ctx=el.getContext('2d')!;
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,96);
 ctx.fillStyle=ink;ctx.font='bold 56px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(text,256,51,464);
 const texture=new T.CanvasTexture(el);
 texture.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map:texture});
}
export function beacon(root:T.Group,movingDoor=false,local=false){
 const board=sign(local?'POLICÍA LOCAL':'GUARDIA CIVIL',local?'#173785':'#09513b','#ffffff');
 const dark=new T.MeshStandardMaterial({color:0x142832});
 const green=new T.MeshStandardMaterial({color:local?0x163581:0x086647});
 const blue=[0,1].map(()=>new T.MeshBasicMaterial({color:0x329dff}));
 const box=new T.BoxGeometry();
 const labels:T.Mesh[]=[];
 const pivot=movingDoor?root.getObjectByName('Puerta')?.parent?.parent:undefined;
 // Follow the physical hinge independently of cabin LOD. The local stripe
 // must not bridge the open doorway while the officer steps through it.
 const decals=new T.Group();
 if(pivot){decals.position.copy(pivot.position);root.add(decals)}
 function block(x:number,y:number,z:number,w:number,h:number,l:number,mat:T.Material){
  const piece=new T.Mesh(box,mat);
  piece.scale.set(w,h,l);piece.position.set(x,y,z);root.add(piece);return piece;
 }
 block(0,1.67,-.12,1.2,.066,.27,dark);
 block(0,1.726,-.12,1.15,.062,.242,dark);
 block(0,1.777,-.12,1.155,.018,.245,dark);
 for(const side of [1,-1]){
  block(side*.371,1.735,-.12,.447,.072,.258,blue[side>0?0:1]);
  if(local){
   const stripe=block(side*.931,.788,-.125,.026,.26,2.52,green);
   const doorSign=block(side*.955,.8,-.125,1.34,.235,.02,board);
   doorSign.rotation.y=side*Math.PI/2;
   labels.push(doorSign);
   if(pivot&&side===1){
    block(.931,.788,-.918,.026,.26,.93,green);
    block(.931,.788,.967,.026,.26,.33,green);
    stripe.position.z=doorSign.position.z=.174;
    stripe.scale.z=1.242;doorSign.scale.x=1.114;
    for(const piece of [stripe,doorSign]){piece.position.sub(pivot.position);decals.add(piece)}
   }
  }
  block(side*.44,.65,2.19,.13,.06,.044,blue[side>0?0:1]);
 }
 if(local){
 const rear=block(0,.83,-2.208,1.11,.2,.018,board);
 rear.rotation.y=Math.PI;labels.push(rear);
 }
 return {
  board,
  door(side:number){
   if(pivot)decals.rotation.y=pivot.rotation.y;
   // Mirror the hinged shell on a blocked driver's side but keep type legible.
   if(side!==root.scale.x){
    root.scale.x=side;
    if(root.userData.trafficMirror)root.userData.trafficMirror.value=side;
    for(const label of labels)label.scale.x=Math.abs(label.scale.x)*side;
   }
  },
  pulse(t:number,lit=true){for(let i=0;i<2;i++)blue[i].color.setHex(!lit?0x142954:Math.floor(t*5)%2===i?0x77deff:0x0038bc)},
  dispose(){box.dispose();board.map?.dispose();for(const m of [board,green,dark,...blue])m.dispose()},
 };
}
function checkpoint(){
 const root=new T.Group();
 const mesh=new T.BoxGeometry(),hoop=new T.PlaneGeometry(6.6,1.13);
 const panel=sign('CONTROL','#10292e','#8ef6e6'),finish=sign('META','#ffca53','#10292e');
 const label=new T.Mesh(hoop,panel);label.position.y=4.2;root.add(label);
 const post=new T.MeshBasicMaterial({color:0x8ef6e6,transparent:true,opacity:.8,depthWrite:false});
 for(const side of [-1,1]){
  const rod=new T.Mesh(mesh,post);rod.scale.set(.095,4.7,.095);rod.position.set(3.21*side,2.35,0);root.add(rod);
  for(const z of [-1,1]){
   const chevron=new T.Mesh(mesh,post);
   chevron.scale.set(.115,.87,.115);chevron.position.set(2.94*side,1.5+z*.33,0);chevron.rotation.z=-side*z*.69;root.add(chevron);
  }
 }
 const stripe=new T.Mesh(mesh,post);
 stripe.scale.set(6.4,.02,.22);stripe.position.y=.056;root.add(stripe);
 return {root,update(race:ReturnType<typeof sprint>,ground:Ground){
  const p=race.next;
  label.material=race.final?finish:panel;
  post.color.setHex(race.final?0xffca53:0x8ef6e6);
  root.position.set(p.x,ground.surfaceHeight(p.x,p.z,0),p.z);
  root.rotation.y=p.yaw+Math.PI;
 },dispose(){mesh.dispose();hoop.dispose();post.dispose();for(const m of [panel,finish]){m.map?.dispose();m.dispose()}root.removeFromParent()}};
}

// One pooled slot per opponent or patrol, allocated only on first use.
export function motorsport(scene:T.Scene,ground:Ground,mobile:boolean,probe?:T.CubeTexture){
 function build(id:number){
  const officer=isPatrol(id);
  const model=officer?3:id===-1?0:1;
  const car=customCar(model,mobile,probe,officer);
  const style={...decodeStyle(undefined,model),paint:officer?3:id===-1?12:21,kit:officer?0:2,spoiler:officer?0:2,stripe:officer?0:1};
  car.tune(style);
  const livery=officer?beacon(car.root,true):undefined;
  scene.add(car.root);
  return {car,livery,spin:0,style,model,code:undefined as string|undefined,onFoot:false,agent:undefined as ReturnType<typeof trafficOfficer>|undefined};
 }
 const fleet=new Map<number,ReturnType<typeof build>>();
 let arch:ReturnType<typeof checkpoint>|undefined;
 function draw(vehicles:VehiclePose[],race:ReturnType<typeof sprint>|undefined,player:{x:number;z:number},dt:number,time:number,officer?:OfficerPose|ReadonlyMap<number,OfficerPose>){
  for(const slot of fleet.values()){slot.car.root.visible=false;slot.onFoot=false}
  for(const pose of vehicles){
   let slot=fleet.get(pose.id);
   if(!slot){slot=build(pose.id);fleet.set(pose.id,slot)}
   const {car}=slot;
   if(slot.code!==pose.tuning){
    slot.code=pose.tuning;
    car.tune(pose.tuning?decodeStyle(pose.tuning,slot.model):slot.style);
   }
   const d=Math.hypot(pose.x-player.x,pose.z-player.z);
   const out=officer&&'get' in officer?officer.get(pose.id):pose.id===-3?officer:undefined;
   if(out&&slot.livery&&Math.hypot(out.x-player.x,out.z-player.z)<=155){
    slot.agent??=trafficOfficer(scene,ground,slot.livery.board);
    slot.agent.update(out,pose,dt,time);
    slot.onFoot=true;
   }
   if(d>155)continue;
   car.root.visible=true;slot.spin+=dt*pose.speed/.335;
   car.root.position.set(pose.x,pose.y,pose.z);
   car.root.rotation.y=pose.yaw;
   car.update(slot.spin,pose.steer,pose.lights,0,!out,out?openDoor(out.exit):0,d,pose.speed);
   slot.livery?.door(out?.side??1);
   slot.livery?.pulse(time);
  }
  for(const slot of fleet.values())if(!slot.onFoot)slot.agent?.hide();
  if(race){
   if(!arch){arch=checkpoint();scene.add(arch.root)}
   arch.root.visible=true;arch.update(race,ground);
  }else if(arch)arch.root.visible=false;
 }
 return {draw,dispose(){
  for(const {car,livery,agent} of fleet.values()){agent?.dispose();livery?.dispose();car.dispose();car.root.removeFromParent()}
  fleet.clear();arch?.dispose();
 }};
}
