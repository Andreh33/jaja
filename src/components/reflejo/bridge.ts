import * as T from 'three';
import { reflectionLayer } from './shopglass';
import { drawbridge } from './drawbridge';
import type { structures } from './materials';
import type { Player } from './network/types';
import { bounds, canal, liftAngle, desk, dist, type Body, type Ground } from './ground';

export function controlAt(body:Body){
 if(body.y>3)return '';
 if(dist(body,desk)<3.6)return 'maqueta';
 if(Math.abs(body.x)<5.4&&Math.min(Math.abs(body.z-canal.near),Math.abs(body.z-canal.far))<4.2)return 'muelle';
 return '';
}

export function modelScale(){
 const size=Math.min(1.462/(bounds.east-bounds.west),1.356/(bounds.south-bounds.north));
 const x=(bounds.east+bounds.west)*.5,z=(bounds.south+bounds.north)*.5;
 return {size,x,z};
}

// A live relief, built from the same world transforms as the full-size town.
// Keep a single GPU slot per visible piece. Doors and cranes move with their
// hinges. A hole in a roof stays open on the table until someone repairs it.
function diorama(ground:Ground){
 const frame=new T.Group();
 frame.position.set(desk.x,.944,desk.z);
 frame.name='Mesa del puerto';
 const {size,x,z}=modelScale();
 const model=new T.Group();
 const expansion=1.41;
 model.scale.set(size,size*expansion,size);
 model.position.set(-x*size,.009,-z*size);
 frame.add(model);
 const box=new T.BoxGeometry();
 const round=new T.CylinderGeometry(.5,.5,1,14);
 const crown=new T.SphereGeometry(.5,8,6);
 const fin=new T.ConeGeometry(.5,1,10);
 const lamp=new T.MeshStandardMaterial({color:'#fff6ce',emissive:'#ffbf4a',emissiveIntensity:1.04});
 const brass=new T.MeshStandardMaterial({metalness:.45,roughness:.372});
 const gypsum=new T.MeshStandardMaterial({metalness:.031,roughness:.681,emissive:'#ac8360',emissiveIntensity:.162});
 const all:T.InstancedMesh[]=[];
 const blank=new T.Matrix4().makeScale(0,0,0);
 const tint=new T.Color();
 const t=new T.Object3D();
 const glaze=new T.Color('#eddac1');
 const elements=ground.pieces.filter(({part:p})=>{
  if(p.y<.021||p.y<.97&&Math.max(p.w,p.d)<.88)return false;
  if(Math.abs(p.x-desk.x)<1.07&&Math.abs(p.z-desk.z)<.88)return false;
  if(p.surface==='glass'&&p.h<1.6)return false;
  return Math.max(p.w,p.d,p.h)>=1.56||p.foliage||p.brand||p.automobile||p.motion;
 });
 const details:{mesh:T.InstancedMesh;items:typeof elements}[]=[];
 const look=(shape:typeof elements[number]['part']['shape'])=>
  shape==='sphere'||shape==='dome'?crown:shape==='cone'?fin:shape==='disc'||shape==='cylinder'?round:box;
 for(const geo of [box,round,crown,fin]){
  const items=elements.filter(({part:p})=>look(p.shape)===geo);
  if(!items.length)continue;
  const mesh=new T.InstancedMesh(geo,gypsum,items.length);
  mesh.name='Maqueta · ciudad';
  for(let i=0;i<items.length;i++){
   const {part:p,matrix}=items[i];
   tint.set(p.color);
   if(p.surface==='glass'||p.surface==='light')tint.set('#6c9792');
   else if(p.foliage)tint.set('#679176');
   else if(p.surface==='tile'||p.surface==='brick')tint.lerp(new T.Color('#a96b4a'),.38);
   else tint.lerp(glaze,p.brand?.16:.52);
   mesh.setColorAt(i,tint);mesh.setMatrixAt(i,matrix);
  }
  mesh.receiveShadow=true;mesh.frustumCulled=false;
  all.push(mesh);model.add(mesh);details.push({mesh,items});
 }
 type Row=[number,number,number,number,number,number,string,number?,number?];
 function pack(parent:T.Group,rows:Row[],geo:T.BufferGeometry=box,material=brass){
  const mesh=new T.InstancedMesh(geo,material,rows.length);
  mesh.name='Maqueta · latón';
  rows.forEach(([x,y,z,w,h,d,color,angle=0,rx=0],i)=>{
   t.position.set(x,y,z);t.scale.set(w,h,d);t.rotation.set(rx,0,angle);t.updateMatrix();
   mesh.setMatrixAt(i,t.matrix);mesh.setColorAt(i,tint.set(color));
  });
  mesh.castShadow=mesh.receiveShadow=true;
  all.push(mesh);parent.add(mesh);
  return mesh;
 }
 const gold='#c39855',sea='#2e7981',black='#1c3539',paper='#e2d5b9',clay='#b57c58';
 const tile:Row[]=[[0,-.006,0,1.492,.014,1.384,sea]];
 const hw=size*(bounds.east-bounds.west),hh=size*(bounds.south-bounds.north);
 function bank(x0:number,z0:number,x1:number,z1:number){
  tile.push([(x0+x1-2*x)*.5*size,.006,(z0+z1-2*z)*.5*size,(x1-x0)*size,.008,(z1-z0)*size,paper]);
 }
 bank(bounds.west,bounds.north,bounds.east,canal.near);
 bank(bounds.west,canal.far,bounds.east,bounds.south);
 for(const side of [1,-1]){
  bank(side<0?bounds.west:canal.x,canal.near,side<0?-canal.x:bounds.east,canal.far);
  tile.push([side*.739,.012,0,.009,.025,1.398,gold],[0,.012,side*.684,1.482,.025,.009,gold]);
  for(let j=-10;j<=10;j++){
   tile.push([side*(hw*.5+.002),.016,j*hh/22,j%5===0?.033:.014,.005,.0032,gold]);
   tile.push([j*hw/22,.016,side*(hh*.5+.019),.0032,.005,j%5===0?.043:.019,gold]);
  }
 }
 pack(frame,tile);
 const streets:Row[]=[];
 for(const {part:o} of ground.pieces){
  if(!o.fixed||o.y>.14||o.h>.24||o.w*o.d<1.27||o.y<-.151)continue;
  if(o.map!=='calzada'&&o.map!=='adoquin'&&o.map!=='plaza')continue;
  const colour=o.map==='calzada'?'#928674':o.map==='adoquin'?'#d8c6a9':'#b4ad99';
  streets.push([o.x,.221+(o.map==='calzada'?.078:0),o.z,o.w,.043,o.d,colour]);
 }
 if(streets.length)pack(model,streets,box,gypsum);
 const fixed:Row[]=[];
 const hinges:T.Group[]=[];
 for(const sign of [1,-1]){
  const pivot=new T.Group();
  pivot.position.set(0,.255,sign===1?canal.near:canal.far);
  model.add(pivot);hinges.push(pivot);
  const mid=(canal.far-canal.near)*.25*sign;
  const deck:Row[]=[[0,.22,mid,4.4,.74,7.48,clay]];
  for(const s of [-1,1]){
   deck.push([s*2,.68,mid,.33,.79,7.48,black],[s*2,1.11,mid,.51,.19,7.48,gold]);
   fixed.push([s*2.35,.55,pivot.position.z,.68,1.12,.68,gold]);
  }
  pack(pivot,deck);
 }
 pack(model,fixed);
 const lever=new T.Group();
 lever.position.set(.901,.081,0);
 frame.add(lever);
 const pins:Row[]=[];
 for(const side of [-1,1]){
  const x=side*.898;
  pins.push([x,.023,0,.15,.062,.15,black],[x,.055,0,.141,.017,.141,gold],[x,.068,0,.115,.014,.115,black]);
  for(let i=0;i<16;i++){
   const a=i/16*Math.PI*2;
   pins.push([x+Math.cos(a)*.09,.009,Math.sin(a)*.09,.009,.01,.009,i%4===0?paper:gold]);
  }
  for(const s of [-1,1]){
   pins.push([x,.017,s*.661,.044,.018,.044,black],[x,.028,s*.661,.029,.012,.029,gold]);
  }
 }
 pack(frame,pins,round);
 pack(frame,[[-.898,.085,0,.061,.041,.061,'#ebac49']],round,lamp);
 pack(lever,[[0,0,.07,.029,.027,.164,gold]]);
 pack(lever,[[0,.003,0,.043,.028,.043,gold],[0,.027,.141,.049,.091,.049,'#903324']],round);
 pack(lever,[[0,.072,.141,.056,.055,.056,'#ba4228']],crown);
 const marker=pack(model,Array.from({length:5},()=>[0,0,0,1,1,1,'#eb6039'] as Row),crown,lamp);
 marker.name='Maqueta · posiciones';
 marker.frustumCulled=false;
 const needle=pack(model,Array.from({length:5},()=>[0,0,0,1,1,1,'#ffd678'] as Row),round);
 needle.frustumCulled=false;
 let last=-1,revision=-1;
 function update(time:number,angle:number,camera:T.Vector3,body:Body,players:Player[]){
  const d=dist(camera,desk);
  frame.visible=d<17;
  if(!frame.visible)return;
  model.visible=d<9.5;
  hinges[0].rotation.x=-angle;hinges[1].rotation.x=angle;
  lever.rotation.y=angle*2.381;
  if(!model.visible)return;
  if(revision!==ground.revision||time-last>.058){
   const dirty=revision!==ground.revision;
   for(const {mesh,items} of details){
    let updated=false;
    for(let i=0;i<items.length;i++){
     const {part:o,matrix,dead}=items[i];
     if(!dirty&&!o.motion&&!o.automobile&&o.carrier===undefined)continue;
     mesh.setMatrixAt(i,dead?blank:matrix);
     updated=true;
    }
    if(updated)mesh.instanceMatrix.needsUpdate=true;
   }
   last=time;revision=ground.revision;
  }
  marker.count=needle.count=Math.min(5,players.length+1);
  for(let i=0;i<marker.count;i++){
   const p=i===0?body:players[i-1].pose;
   const h=Math.max(9.42,p.y+5)+Math.sin(time*2.6+i)*.37;
   t.position.set(p.x,h,p.z);t.scale.set(2.64,1.94,2.64);t.rotation.set(0,0,0);t.updateMatrix();
   marker.setMatrixAt(i,t.matrix);
   t.position.y=h*.5;t.scale.set(.41,h,.41);t.updateMatrix();needle.setMatrixAt(i,t.matrix);
  }
  marker.instanceMatrix.needsUpdate=true;needle.instanceMatrix.needsUpdate=true;
 }
 return {frame,update,dispose(){
  frame.removeFromParent();box.dispose();round.dispose();crown.dispose();fin.dispose();
  gypsum.dispose();lamp.dispose();brass.dispose();for(const mesh of all)mesh.dispose();
 }};
}

export function lock(scene:T.Scene,ground:Ground,materials:ReturnType<typeof structures>){
 const quays=new T.Group();
 quays.position.z=canal.center;scene.add(quays);
 const bridge=drawbridge(quays,materials.atlasSet,materials.wet,materials.sunset);
 quays.traverse(o=>o.layers.enable(reflectionLayer));
 const model=diorama(ground);
 scene.add(model.frame);
 return {
  update(open:number,time:number,camera:T.Vector3,body:Body,players:Player[]){
   const angle=open*liftAngle;
   bridge.hinges[0].rotation.x=-angle;
   bridge.hinges[1].rotation.x=angle;
   bridge.update(open,time);
   model.update(time,angle,camera,body,players);
  },
  dispose(){
   model.dispose();bridge.dispose();quays.removeFromParent();
  }
 };
}
