import * as T from 'three';
import type { Place } from '../city';
import type { Body, Ground } from '../ground';
import { prop } from './ally';
import { kit, gunIndex, type Gun, type WarAction } from './rules';

// Per-player pickups. Nobody can empty a shop before a teammate gets there.
export const armories:Record<string,Gun>={
 'precios-locos':1,'gonzalez-del-viejo':1,'zonasport':2,'quality-homes':2,
 '05-maquinaria':3,'panelex':3,
};
export function findWeapon(current:Gun,action:WarAction,owned:number):Gun{
 let wanted=gunIndex(current,action);
 if(action==='next'||action==='previous'){
  for(let n=0;n<3&&!(owned&(1<<wanted));n++)wanted=gunIndex(wanted,action);
 }
 return wanted;
}
export function armoryName(id:string|undefined){
 const n=id?armories[id]:undefined;
 return n!==undefined?kit[n].name:'';
}
export function lockers(scene:T.Scene,ground:Ground,places:Place[]){
 const ring=new T.TorusGeometry(.693,.023,6,40);
 const ink=new T.MeshBasicMaterial({color:'#ffdc73',toneMapped:false});
 const targets=places.flatMap(p=>{
  const id=p.project?armories[p.project]:undefined;
  if(!id)return [];
  const n=Math.sin(p.yaw),c=Math.cos(p.yaw);
  const x=p.x-n*3.35,z=p.z-c*3.35;
  const y=ground.floor(x,z,.1);
  const gun=prop(id);
  gun.flash.scale.setScalar(.00001);
  const root=new T.Group();
  root.position.set(x,y+.068,z);
  root.name=kit[id].name+' · '+p.name;
  const circle=new T.Mesh(ring,ink);
  circle.rotation.x=-Math.PI*.5;
  root.add(circle,gun.cast.root);
  gun.cast.root.scale.setScalar(1.34);
  root.visible=false;
  scene.add(root);
  return [{id,p,root,gun:gun.cast}];
 });
 let owned=1;
 function closest(body:Body,desired?:Gun){
  let nearest:typeof targets[number]|undefined,best=Infinity;
  for(const entry of targets){
   if((desired!==undefined&&entry.id!==desired)||(owned&(1<<entry.id)))continue;
   const o=entry.root.position;
   const d=Math.hypot(body.x-o.x,body.z-o.z,body.y-o.y);
   if(d<best){nearest=entry;best=d}
  }
  return nearest?{name:nearest.p.name,id:nearest.id,distance:best}:undefined;
 }
 function update(body:Body,t:number){
  for(const {root,gun,id} of targets){
   const o=root.position;
   const d=Math.hypot(body.x-o.x,body.z-o.z,body.y-o.y);
   root.visible=!(owned&(1<<id))&&d<56;
   if(!root.visible)continue;
   gun.root.rotation.set(.16,t*1.03+.76,.07);
   gun.root.position.y=1.1+.095*Math.sin(t*2.35);
   if(d<1.67){
    owned|=1<<id;
    for(const entry of targets)if(entry.id===id)entry.root.visible=false;
    return id;
   }
  }
 }
 return {get owned(){return owned},closest,update,dispose(){
  for(const {root,gun} of targets){root.removeFromParent();gun.dispose()}
  ring.dispose();ink.dispose();
 }};
}