import {blastScale} from '../force';
import * as T from 'three';
import type {Ground} from '../ground';
import type {salvo} from './salvo';
import type {Enemy} from './director';
import {contact} from './rules';
type Kind='grenade'|'missile'|'rocket';
type Effects=ReturnType<typeof salvo>;
type Missile={mesh:T.Group;velocity:T.Vector3;kind:Kind;delay:number;age:number;target?:T.Vector3};
const at=new T.Vector3(),dir=new T.Vector3(),end=new T.Vector3();
export function ordnance(scene:T.Scene,g:Ground,fx:Effects,opponents:Enemy[],blast:(pos:T.Vector3,r:number,power:number)=>void,bounce:(at:T.Vector3)=>void){
 const resources=new Set<T.BufferGeometry|T.Material>();
 const paint=(color:string,roughness:number,metalness:number)=>{
  const mat=new T.MeshStandardMaterial({color,roughness,metalness});resources.add(mat);return mat;
 };
 const dark=paint('#243537',.42,.73),fuse=paint('#c1ac72',.38,.67),green=paint('#606136',.55,.18),ivory=paint('#a3987a',.52,.62);
 const flame=new T.MeshBasicMaterial({color:new T.Color(4,1.53,.174)});resources.add(flame);
 function piece(root:T.Group,geometry:T.BufferGeometry,material:T.Material,x=0,y=0,z=0){
  resources.add(geometry);
  const object=new T.Mesh(geometry,material);
  object.position.set(x,y,z);root.add(object);
  return object;
 }
 const bomb=new T.Group();
 piece(bomb,new T.SphereGeometry(.088,14,10),green).scale.y=1.18;
 for(let i=0;i<4;i++){
  const mesh=piece(bomb,new T.TorusGeometry(.088,.003,4,20),dark);
  mesh.rotation.y=i*.785;mesh.scale.y=1.18;
 }
 piece(bomb,new T.CylinderGeometry(.032,.046,.048,12),dark,0,.105);
 piece(bomb,new T.BoxGeometry(.061,.012,.12),fuse,0,.13,.025);
 piece(bomb,new T.BoxGeometry(.026,.092,.01),fuse,0,.086,.093).rotation.x=-.19;
 const shell=new T.Group();
 piece(shell,new T.CylinderGeometry(.104,.124,.83,14),ivory).rotation.x=Math.PI*.5;
 piece(shell,new T.ConeGeometry(.102,.33,14),dark,0,0,.57).rotation.x=Math.PI*.5;
 for(let i=0;i<4;i++){
  const pivot=new T.Group();pivot.rotation.z=i*Math.PI/2;shell.add(pivot);
  piece(pivot,new T.BoxGeometry(.021,.20,.215),dark,0,.158,-.315).rotation.x=-.28;
 }
 piece(shell,new T.ConeGeometry(.099,.62,12),flame,0,0,-.725).rotation.x=-Math.PI*.5;
 const list:Missile[]=[];
 function add(kind:Kind,origin:T.Vector3,velocity:T.Vector3,delay=0,target?:T.Vector3){
  const mesh=(kind==='grenade'?bomb:shell).clone();
  mesh.position.copy(origin);mesh.visible=!delay;
  if(kind!=='grenade')mesh.lookAt(end.copy(origin).add(velocity));
  if(kind==='missile')mesh.scale.setScalar(1.72);
  list.push({mesh,kind,delay,age:0,velocity,target});scene.add(mesh);
 }
 function strike(point:T.Vector3,enhanced:boolean){
  for(let i=0;i<(enhanced?5:3);i++){
   const yaw=(i-1)*Math.PI*2/(enhanced?4:2);
   const p=point.clone();
   if(i){p.x+=4.4*Math.cos(yaw);p.z+=4.4*Math.sin(yaw)}
   const origin=p.clone().add(new T.Vector3(-15,66,8));
   add('missile',origin,p.clone().sub(origin).normalize().multiplyScalar(74),.17+i*.245,p);
  }
 }
 function update(dt:number){
  for(let i=list.length-1;i>=0;i--){
   const o=list[i];
   if(o.delay>0){o.delay-=dt;continue}
   const grenade=o.kind==='grenade',air=o.kind==='missile';
   o.mesh.visible=true;
   const pos=o.mesh.position,v=o.velocity;
   const moves=Math.max(1,Math.ceil(dt/.025)),step=dt/moves;
   let detonate=false;
   for(let j=0;j<moves;j++){
    o.age+=step;
    at.copy(pos);
    if(grenade){
     v.y-=16.2*step;o.mesh.rotation.x+=step*6.8;o.mesh.rotation.z+=step*3.1;
    }
    const length=v.length()*step;
    if(length<.00001){if(o.age>1.64)detonate=true;continue}
    dir.copy(v).normalize();
    const hit=g.ray(at,dir,length+.064);
    const floor=g.floor(at.x,at.z,at.y)+.07;
    if(hit.item||hit.terrain||at.y+v.y*step<=floor){
     pos.copy(hit.point).addScaledVector(dir,-.072);
     if(pos.y<floor)pos.y=floor;
     if(!grenade){detonate=true;break}
     if(v.length()>3.4)bounce(pos);
     const box=hit.item?.box;
     if(box&&Math.abs(hit.point.y-box.min.y)>.078&&Math.abs(hit.point.y-box.max.y)>.078){
      if(Math.min(Math.abs(hit.point.x-box.min.x),Math.abs(hit.point.x-box.max.x))<.085)v.x*=-1;
      else v.z*=-1;
      v.multiplyScalar(.47);
     }else{
      v.y=-v.y*.38;v.x*=.73;v.z*=.73;
     }
    }else{
     pos.addScaledVector(v,step);
     if(!grenade){
      for(const enemy of opponents)if(!enemy.fall&&contact(at,dir,enemy,enemy.kind,length+.11,.12)){detonate=true;break}
     }
    }
    if(!grenade)fx.trace(at,pos,air?'missile':'rocket');
    if(o.target&&end.subVectors(o.target,pos).dot(v)<=0){pos.copy(o.target);detonate=true}
    if(detonate||o.age>(grenade?1.64:air?1.82:4.7)){detonate=true;break}
   }
   if(detonate){
    const power=air?1.52:grenade?.68:1;
    fx.blast(pos,power);
    blast(pos,(air?7.2:grenade?4.6:5.7)*blastScale,power);
    o.mesh.removeFromParent();list.splice(i,1);
   }
  }
 }
 function clear(){for(const o of list)o.mesh.removeFromParent();list.length=0}
 return {
  grenade(eye:T.Vector3,aim:T.Vector3){const v=aim.clone().multiplyScalar(16.7);v.y+=4.38;add('grenade',eye,v)},
  rocket(eye:T.Vector3,aim:T.Vector3){add('rocket',eye,aim.clone().multiplyScalar(42))},
  strike,update,clear,dispose(){clear();for(const r of resources)r.dispose();resources.clear()}
 };
}