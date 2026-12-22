import * as T from 'three';
import type { VehiclePose } from '../network/types';
import type { Ground } from '../ground';
import {customCar} from './custom/model';
import {decodeStyle} from './custom/catalog';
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
export function beacon(root:T.Group){
 const board=sign('GUARDIA CIVIL','#09513b','#ffffff');
 const dark=new T.MeshStandardMaterial({color:0x142832});
 const green=new T.MeshStandardMaterial({color:0x086647});
 const blue=[0,1].map(()=>new T.MeshBasicMaterial({color:0x329dff}));
 const box=new T.BoxGeometry();
 function block(x:number,y:number,z:number,w:number,h:number,l:number,mat:T.Material){
  const piece=new T.Mesh(box,mat);
  piece.scale.set(w,h,l);piece.position.set(x,y,z);root.add(piece);return piece;
 }
 block(0,1.67,-.12,1.2,.085,.27,dark);
 for(const side of [1,-1]){
  block(side*.37,1.748,-.12,.42,.094,.24,blue[side>0?0:1]);
  block(side*.931,.788,-.125,.026,.26,2.52,green);
  block(side*.955,.8,-.125,1.34,.235,.02,board).rotation.y=side*Math.PI/2;
  block(side*.44,.65,2.19,.13,.06,.044,blue[side>0?0:1]);
 }
 block(0,.83,-2.208,1.11,.2,.018,board).rotation.y=Math.PI;
 return {
  pulse(t:number){for(let i=0;i<2;i++)blue[i].color.setHex(Math.floor(t*5)%2===i?0x77deff:0x0038bc)},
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

// Keep only the three possible opponents, and only allocate on first use.
export function motorsport(scene:T.Scene,ground:Ground,mobile:boolean,probe?:T.CubeTexture){
 function build(id:number){
  const officer=id===-3;
  const model=officer?3:id===-1?0:1;
  const car=customCar(model,mobile,probe);
  const style={...decodeStyle(undefined,model),paint:officer?3:id===-1?12:21,kit:officer?0:2,spoiler:officer?0:2,stripe:officer?0:1};
  car.tune(style);
  const livery=officer?beacon(car.root):undefined;
  scene.add(car.root);
  return {car,livery,spin:0,style,model,code:undefined as string|undefined};
 }
 const fleet=new Map<number,ReturnType<typeof build>>();
 let arch:ReturnType<typeof checkpoint>|undefined;
 function draw(vehicles:VehiclePose[],race:ReturnType<typeof sprint>|undefined,player:{x:number;z:number},dt:number,time:number){
  for(const slot of fleet.values())slot.car.root.visible=false;
  for(const pose of vehicles){
   let slot=fleet.get(pose.id);
   if(!slot){slot=build(pose.id);fleet.set(pose.id,slot)}
   const {car}=slot;
   if(slot.code!==pose.tuning){
    slot.code=pose.tuning;
    car.tune(pose.tuning?decodeStyle(pose.tuning,slot.model):slot.style);
   }
   const d=Math.hypot(pose.x-player.x,pose.z-player.z);
   if(d>155)continue;
   car.root.visible=true;slot.spin+=dt*pose.speed/.335;
   car.root.position.set(pose.x,pose.y,pose.z);
   car.root.rotation.y=pose.yaw;
   car.update(slot.spin,pose.steer,pose.lights,0,true,0,d,pose.speed);
   slot.livery?.pulse(time);
  }
  if(race){
   if(!arch){arch=checkpoint();scene.add(arch.root)}
   arch.root.visible=true;arch.update(race,ground);
  }else if(arch)arch.root.visible=false;
 }
 return {draw,dispose(){
  for(const {car,livery} of fleet.values()){livery?.dispose();car.dispose();car.root.removeFromParent()}
  fleet.clear();arch?.dispose();
 }};
}
