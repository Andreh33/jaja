import * as T from 'three';
import {assembly} from '../pistas-formas';
import {model} from '../paseantes/model';
import {rest} from '../paseantes/rig';
import type {Gesture} from './gestos';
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
export function figura(n:Persona,mobile:boolean,worker?:'mason'|'foreman'){
 const {role}=n,grandma=role==='abuela',seller=role==='carnicero'||role==='pescadera';
 const unsteady=role==='fiestero',rank=role==='viajera'||unsteady;
 const [style,coat,pants,skin,hair]=worker==='mason'?[0,0xff6922,0x24364e,0xb97852,0x302525]:
  worker==='foreman'?[1,0xdae02f,0x29374d,0xda9467,0x573322]:wardrobe[role];
 const seed=(n.z*4.771+n.x*1.35)%6;
 const width=1+.06*sin(seed*2.7)+(role==='carnicero'?.04:0);
 const height=(grandma?.937:1)+.038*cos(seed*1.7);
 const jacket=worker?coat:grandma?[0x96454d,0x325d6e,0x805449,0x347166,0x573f59][Math.floor(Math.abs(seed)*2)%5]:
  n.x>3000&&role==='pregunton'?0x6a8072:coat;
 const colors=[0xffffff,jacket,pants,skin,hair].map(c=>new T.Color(c));
 colors[3].multiplyScalar(1+.126*cos(seed));colors[4].multiplyScalar(.92+.15*sin(seed));
 // Bake shared citizen patterns into a skeletal actor. Preserve each pattern's
 // original blended elbow weights, eyelids and lip shape.
 const g=model(style,mobile?1:0,worker?'work':role==='pregunton'?'braces':undefined);
 const {position,color,dye,joint,bend,expression}=g.attributes;
 const indices=new Uint16Array(joint.count*4),weights=new Float32Array(joint.count*4);
 const mouth=new Float32Array(joint.count*3),lid=new Float32Array(mouth.length),eyes=new Float32Array(mouth.length);
 for(let i=0;i<position.count;i++){
  const j=joint.getX(i),[x,y,z]=rest[j],v=position.getY(i);
  const c=colors[dye.getX(i)],w=bend.getW(i);
  color.setXYZ(i,color.getX(i)*c.r,color.getY(i)*c.g,color.getZ(i)*c.b);
  position.setXYZ(i,position.getX(i)+x,v+y,position.getZ(i)+z);
  indices[i*4]=j;weights[i*4]=1-w;
  if(w>0){indices[i*4+1]=j+1;weights[i*4+1]=w}
  const blend=expression.getX(i);
  if(blend<0){
   mouth[i*3+1]=.0082*blend;
   mouth[i*3+2]=-.0014*blend;
  }
  else if(blend>0){
   lid[i*3+1]=.1164-v;
   if(blend>.94&&blend<.98)eyes[i*3]=-.0036;
  }
 }
 g.morphAttributes.position=[new T.BufferAttribute(mouth,3),new T.BufferAttribute(lid,3),new T.BufferAttribute(eyes,3)];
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
 const root=new T.Group();root.add(mesh);mesh.scale.set(width,height,.98+.04*sin(seed));
 const outfit=assembly();
 let attached=1;
 if(worker){
  attached=2;
  const hat=worker==='mason'?0xffbc18:0xf0f0ec;
  outfit.put(new T.SphereGeometry(1,14,7,0,PI*2,0,PI*.54),0,1.661,.004,hat,.112,.105,.132);
  outfit.put(new T.CylinderGeometry(.123,.125,.01,18),0,1.658,-.022,hat,1,1,1.31);
  outfit.box(0,1.765,0,.026,.008,.078,hat);
  for(const s of [-1,1])outfit.bar([s*.105,1.663,-.03],[s*.105,1.688,-.03],.009,0x384043);
 }else if(seller){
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
  const pin=n.x%2>.9?.092:-.092;
  outfit.put(new T.SphereGeometry(.015,8,6),pin,1.353,-.111,0xd7ae6b);
  for(let i=0;i<5;i++){
   const a=2*PI*i/5;
   outfit.put(new T.SphereGeometry(.009,7,5),pin+.016*sin(a),1.353+.016*cos(a),-.111,0xe5ddd7);
  }
 }else if(role==='pregunton'){
  attached=2;
  for(const s of [-1,1]){
   outfit.put(new T.TorusGeometry(.026,.002,4,14),s*.034,1.595,-.094,0x6b5136,1,.77,1);
   outfit.bar([s*.059,1.6,-.094],[s*.082,1.594,.009],.0024,0x73563c,4);
  }
  outfit.bar([-.01,1.6,-.094],[.01,1.6,-.094],.0024,0x6b5136,4);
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
 function pose(time:number,state:Gesture,walking:number,sitting=false){
  const {head,torso,eyes,wave,opening,stress,nod,lean,reach,weight,blink}=state;
  const t=time+seed,jitter=cos(t*3.54),sway=unsteady?.148*sin(t*2.35):.012*sin(t*1.85);
  const step=sin(t*9.615)*walking,arm=stress*(.42+.18*cos(t*5.478));
  const greeting=Math.max(wave,arm);
  const accent=sin(t*4.68+.62*sin(t*1.17));
  mesh.morphTargetInfluences![0]=opening;
  mesh.morphTargetInfluences![1]=blink;
  mesh.morphTargetInfluences![2]=eyes*(1-blink);
  mesh.position.y=sitting?-.418:.018*walking*sin(t*19.24);
  mesh.scale.y=sitting?.966:height;
  const breath=.013*sin(t*(1.95+.13*sin(seed)));
  bones[1].rotation.set((grandma?-.123:unsteady?-.129+.057*jitter:-.036)+breath-.123*lean-.079*reach,
    torso+sway+.087*arm*accent,sway+weight);
  bones[2].rotation.set((grandma?sitting?.074:-.167:-.016)+.015*jitter+nod-.18*reach,head-torso-sway*.5,.024*cos(t*1.95)-.74*weight);
  bones[3].rotation.set(.086-.45*step+.46*wave+.51*reach,-.05,-.124-.68*greeting);
  bones[4].rotation.x=sitting?1.215:(seller?.823:grandma?1.082:.096)+greeting*(seller||grandma?1.09:2.097)+.24*reach;
  bones[4].rotation.z=-.106+greeting*(.22+.221*sin(t*6.3));
  bones[5].rotation.set(.062+.16*greeting*accent,-.28*greeting,.33*greeting*sin(t*8.34));
  bones[6].rotation.set(.052+.45*step,0,.112);
  bones[7].rotation.x=sitting?1.226:(seller?.811:grandma?1.107:unsteady?.643:.138)+.21*arm;
  bones[8].rotation.set(unsteady?-.27:.084*arm*accent,.12+arm*.47,.11*arm*accent);
  if(grandma&&sitting){
   bones[3].rotation.z=.113;bones[6].rotation.z=-.109;
   bones[3].rotation.x=.204;bones[6].rotation.x=.218;
  }
  if(rank||sitting&&grandma){
   bones[9].rotation.x=sitting?1.452:.538*step;bones[12].rotation.x=sitting?1.47:-.538*step;
   bones[10].rotation.x=sitting?-1.41:-.492*walking*Math.max(0,cos(t*9.615));
   bones[13].rotation.x=sitting?-1.41:-.492*walking*Math.max(0,-cos(t*9.615));
   props.visible=grandma||!sitting;
  }
 }
 return {root,pose,skeleton:mesh.skeleton};
}
