import * as T from 'three';
import {assembly} from '../pistas-formas';
import {model} from '../paseantes/model';
import {rest} from '../paseantes/rig';
import type {Persona} from './sitios';

const {sin,cos,PI}=Math;
const boneParent=[-1,0,1,1,3,4,1,6,7,0,9,10,0,12,13];
const wardrobe={
 abuela:[5,0x96454d,0x633f57,0xe4b299,0xd7d1c5],
 pregunton:[6,0xcac0a6,0x46534f,0xcb8d66,0xe8e5ce],
 viajera:[1,0xc3622a,0x203959,0xad7352,0x3e201b],
 fiestero:[0,0x9560a8,0x373243,0xdba584,0x453222],
 pescadera:[3,0xe0f3ff,0x22656d,0xd69d7f,0x4c3230],
 carnicero:[2,0xf5ebd6,0x952834,0xd69d7f,0x74593b],
};
export function figura(n:Persona,mobile:boolean){
 const {role}=n,grandma=role==='abuela',seller=role==='carnicero'||role==='pescadera';
 const unsteady=role==='fiestero',rank=role==='viajera'||unsteady;
 const [style,coat,pants,skin,hair]=wardrobe[role];
 const colors=[0xffffff,grandma&&n.x>3000?0x347166:coat,pants,skin,hair].map(c=>new T.Color(c));
 // Bake shared citizen patterns into a skeletal actor. Preserve each pattern's
 // original blended elbow weights, eyelids and lip shape.
 const g=model(style,mobile||grandma?1:0);
 const {position,color,dye,joint,bend,expression}=g.attributes;
 const indices=new Uint16Array(joint.count*4),weights=new Float32Array(joint.count*4);
 const mouth=new Float32Array(joint.count*3),lid=new Float32Array(mouth.length);
 for(let i=0;i<position.count;i++){
  const j=joint.getX(i),[x,y,z]=rest[j],v=position.getY(i);
  const c=colors[dye.getX(i)],w=bend.getW(i);
  color.setXYZ(i,color.getX(i)*c.r,color.getY(i)*c.g,color.getZ(i)*c.b);
  position.setXYZ(i,position.getX(i)+x,v+y,position.getZ(i)+z);
  indices[i*4]=j;weights[i*4]=1-w;
  if(w>0){indices[i*4+1]=j+1;weights[i*4+1]=w}
  const blend=expression.getX(i);
  if(blend<0)mouth[i*3+1]=.0046*blend;
  else if(blend>0)lid[i*3+1]=(.1164-v)*blend;
 }
 g.morphAttributes.position=[new T.BufferAttribute(mouth,3),new T.BufferAttribute(lid,3)];
 g.morphTargetsRelative=true;
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 for(const k of ['dye','joint','bend','expression','finish','uv'])g.deleteAttribute(k);
 g.computeBoundingSphere();
 const mesh=new T.SkinnedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.718}));
 const bones=rest.map(()=>new T.Bone());
 for(const [i,b] of bones.entries()){
  const [x,y,z]=rest[i],p=boneParent[i],a=p<0?[0,0,0]:rest[p];
  b.position.set(x-a[0],y-a[1],z-a[2]);(p<0?mesh:bones[p]).add(b);
 }
 mesh.bind(new T.Skeleton(bones));
 const root=new T.Group();root.add(mesh);mesh.scale.setScalar(grandma?.946:1);
 const outfit=assembly();
 let attached=1;
 if(seller){
  const tone=role==='carnicero'?0x973b3c:0x146977;
  outfit.box(0,1.083,-.134,.326,.633,.032,tone);
  outfit.box(0,1.074,-.159,.322,.036,.021,0xf7eed4);
  outfit.box(0,1.269,-.157,.112,.053,.019,0xf7eed4);
  for(const s of [-1,1])outfit.bar([.124*s,1.33,-.141],[.071*s,1.48,-.069],.021,tone,6);
 }else if(grandma){
  for(let i=0;i<12;i++){
   const a=i/11*PI;
   outfit.put(new T.SphereGeometry(.012,6,4),.117*cos(a),1.46-.129*sin(a),-.069-.07*sin(a),0xf3edcf);
  }
  for(const s of [-1,1])outfit.bar([.054*s,1.421,-.104],[.176*s,1.394,-.055],.037,0x48435a,7,.066);
 }else if(role==='pregunton'){
  for(let i=0;i<6;i++)outfit.box(0,1.085+i*.056,-.132,.014,.014,.017,0x796244);
  for(const s of [-1,1])outfit.bar([.104*s,1.445,-.097],[.136*s,1,-.114],.021,0x795b43,6);
 }else if(unsteady){
  attached=8;
  outfit.bar([.217,.759,-.004],[.217,.911,-.004],.039,0xf9db9a,10,.056);
  outfit.bar([.217,.907,-.004],[.217,.931,-.004],.058,0xf7f1e4,10);
  outfit.bar([.217,.92,-.004],[.227,1.017,-.004],.007,0x437cb2);
 }else{
  attached=5;
  outfit.box(-.227,.675,-.007,.132,.271,.345,0xbc7653);
  outfit.box(-.227,.779,-.007,.138,.035,.347,0x9e5435);
  for(const s of [-1,1])outfit.bar([-.21,.79,.081*s],[-.2,.857,0],.014,0x944727);
 }
 const props=outfit.mesh('Detalles · '+role),a=rest[attached];props.position.set(-a[0],-a[1],-a[2]);bones[attached].add(props);
 const seed=(n.z*4.771+n.x*1.35)%6;
 function pose(time:number,looking:number,speaking:boolean,wave:number,walking:number,sitting=false){
  const t=time+seed,jitter=cos(t*3.54),sway=unsteady?.148*sin(t*2.35):.012*sin(t*1.85);
  const step=sin(t*9.615)*walking,arm=speaking?.413+.191*cos(t*5.478):0;
  const greeting=Math.max(wave,arm);
  const blink=Math.max(0,1-18*Math.abs((t+9)%4.4-2.2));
  mesh.morphTargetInfluences![0]=speaking?.5-.46*cos(23*t):0;
  mesh.morphTargetInfluences![1]=blink;
  mesh.position.y=sitting?-.418:.018*walking*sin(t*19.24);
  mesh.scale.setScalar(grandma?.946:sitting?.966:1);
  bones[1].rotation.set(grandma?-.148:unsteady?-.129+.057*jitter:-.036,sway,sway);
  bones[2].rotation.set((grandma?-.263:-.016)+(speaking?.064*jitter:.015*jitter),looking+sway*.5,.024*cos(t*1.95));
  bones[3].rotation.set(.086-.45*step,-.05,-.124-.542*greeting);
  bones[4].rotation.x=sitting?1.215:(seller?.823:grandma?1.082:.096)+greeting*1.897;
  bones[4].rotation.z=-.106+greeting*(.4+.298*sin(t*6.3));
  bones[6].rotation.set(.052+.45*step,0,.112);
  bones[7].rotation.x=sitting?1.226:(seller?.811:grandma?1.107:unsteady?.643:.138)+.21*arm;
  if(rank){
   bones[9].rotation.x=sitting?1.452:.538*step;bones[12].rotation.x=sitting?1.47:-.538*step;
   bones[10].rotation.x=sitting?-1.41:-.492*walking*Math.max(0,cos(t*9.615));
   bones[13].rotation.x=sitting?-1.41:-.492*walking*Math.max(0,-cos(t*9.615));
   props.visible=!sitting;
  }
 }
 return {root,pose,skeleton:mesh.skeleton};
}