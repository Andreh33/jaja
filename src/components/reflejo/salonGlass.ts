import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type {Workshop} from '../district/studio';
import {finishes} from '../district/brand-catalog';
import {mural} from '../district/surfaces';

// Each of the three salon chairs faces a round mirror. Their planes coincide,
// so the reflection camera and colour target can be shared by all three.
export function lookingGlass(s:Workshop,compact:boolean){
 const round=s.shapes.get('interior/polished-glass');
 if(!round)return;
 const prints:T.Mesh[]=[];
 s.root.traverse(node=>{if(node instanceof T.Mesh&&node.geometry===round)prints.push(node)});
 if(!prints.length)return;
 const root=s.group(s.root);
 const metal=s.metal('#d6b08c',.28);
 const oak=s.metal('#5e362b',.52);
 root.position.z=10.96;root.rotation.y=Math.PI;
 s.box(root,0,2.77,0,17,5.6,.15,'#926559');
 s.box(root,0,2.4,.187,6.51,3.8,.29,'#442e29');
 s.box(root,0,2.4,.344,6.19,3.58,.08,'#fff5e3');
 const aspect=finishes['my-special-hair'].aspect;
 mural(s,root,'/district/brands/my-special-hair.webp',0,2.31,.397,4.87,4.87/aspect,aspect,.661);
 for(const d of [-1,1]){
  const x=d*5.15;
  for(let n=0;n<18;n++)s.box(root,x+(n-8.5)*.198,2.76,.18,.114,5.54,.18,n%4?oak:metal);
  for(const z of [-1,1])s.pole(root,[x+1.51*z,0,.29],[x+1.51*z,5.42,.29],.018,metal);
  s.box(root,x,1.083,.57,3.22,.094,.712,oak);
  s.box(root,x,.546,.46,3.02,1.08,.629,'#d7c2ae');
  s.box(root,x,2.869,.327,2.284,2.284,.081,metal);
  mural(s,root,'/district/reflejo/estudio/'+(d>0?'tratamiento':'sistema-capilar')+'.webp',x,2.869,.381,2.221,2.221,1,.821);
  for(let i=0;i<5;i++){
   const h=.318+.059*(i%3),bx=x+(i-2)*.298;
   s.tube(root,bx,1.115+h*.5,.752,.104,h,i%2?oak:metal,.9);
   s.tube(root,bx,1.151+h,.752,.048,.095,metal,.84);
  }
 }
 const z=prints[0].position.z+.006;
 const circles=prints.map(node=>{
  node.removeFromParent();
  return round.clone().translate(node.position.x,node.position.y,0);
 });
 const group=mergeGeometries(circles);
 for(const geo of circles)geo.dispose();
 const mirror=new Reflector(group,{clipBias:.0006,textureWidth:compact?640:1220,textureHeight:compact?390:768,multisample:0,color:'#bcb1ad'});
 mirror.position.z=z;
 const holder=s.group(s.root);
 holder.add(mirror);
 s.external.add(holder);
 const mat=mirror.material as T.ShaderMaterial;
 const colour=mat.uniforms.color.value as T.Color;
 const off=new T.Color('#afaaa9'),on=new T.Color('#cfc8c0');
 s.turns.push(()=>{colour.copy(off).lerp(on,s.action('my-special-hair'))});
 s.onDispose.add(()=>{mirror.dispose();group.dispose()});
}
