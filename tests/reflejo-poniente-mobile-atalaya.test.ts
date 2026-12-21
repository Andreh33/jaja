import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import type {Part} from '../src/components/reflejo/city';
import {mobileSun,sightLines} from '../src/components/reflejo/visibility';

const body=(x:number,y:number,z:number):Part=>({x,y,z,w:2,h:2,d:2,color:'#ffffff',surface:'stone'});
function instances(parts:Part[],compact=true,shadows=true){
 const sight=sightLines(compact);
 const geometry=new T.BoxGeometry();
 const marker=new T.InstancedBufferAttribute(new Float32Array(parts.length*2),2);
 geometry.setAttribute('marker',marker);
 const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),parts.length);
 mesh.castShadow=shadows;
 const slots=parts.map((p,id)=>{
  mesh.setMatrixAt(id,new T.Matrix4().makeScale(p.w,p.h,p.d).setPosition(p.x,p.y,p.z));
  mesh.setColorAt(id,new T.Color(id+.125,id+.5,id+.25));
  marker.setXY(id,id,1-id);
  const slot={batch:mesh,i:id};
  sight.add(slot,p,true);
  return slot;
 });
 const ids=()=>new Set(Array.from({length:mesh.count},(_,i)=>marker.getX(i)));
 function passes(){
  const visible=ids();
  let cast=new Set<number>();
  if(mesh.castShadow){
   (mesh.onBeforeShadow as ()=>void)();
   cast=ids();
   (mesh.onAfterShadow as ()=>void)();
   assert.deepEqual(ids(),visible);
  }
  return {visible,cast};
 }
 function verify(){
  assert.equal(new Set(slots.map(slot=>slot.i)).size,parts.length);
  for(const [id,slot] of slots.entries()){
   assert.equal(marker.getX(slot.i),id);
   assert.equal(marker.getY(slot.i),1-id);
   assert.equal(mesh.instanceColor!.getX(slot.i),id+.125);
   assert.equal(mesh.instanceMatrix.array[slot.i*16+12],parts[id].x);
  }
 }
 return {...sight,verify,passes,mesh};
}

function sun(camera:T.PerspectiveCamera){
 const dir=new T.Vector3(.72,.389,.52).normalize();
 const right=new T.Vector3(dir.z,0,-dir.x).normalize();
 const up=new T.Vector3().crossVectors(dir,right);
 const light={anchor:camera.position.clone(),up,right,half:27.75,fine:true};
 mobileSun.set(camera,light);
 return light;
}

test('Shadow draws retain the offscreen roofline and dynamic pieces, and restore the colour draw',()=>{
 const camera=new T.PerspectiveCamera(63,1,.05,835);
 const light=sun(camera);
 const moving=body(412,0,0);
 moving.motion={pivot:[0,0,0],axis:'y',rate:1,phase:0};
 const objects=[body(0,0,-5),body(0,0,-129),body(0,0,146),body(72,38.9,52),moving];
 const group=instances(objects);
 group.prepare(camera);
 const {visible,cast}=group.passes();
 assert.deepEqual(cast,new Set([0,3,4]));
 assert.deepEqual(visible,new Set([0,1,3,4]));
 group.verify();
 light.anchor.set(0,0,-129);
 group.prepare(camera);
 assert.deepEqual(group.passes().cast,new Set([1,4]));
 group.verify();
 camera.rotation.y=Math.PI;
 group.prepare(camera);
 assert.ok(group.passes().visible.has(2));
 group.verify();
});

test('Rotating from portrait to landscape keeps visible geometry and all instance attributes in sync',()=>{
 const camera=new T.PerspectiveCamera(63,1,.05,835);
 const light=sun(camera);
 const points:Part[]=[];
 for(let x=-144;x<=144;x+=12)for(let z=-144;z<=144;z+=12)points.push(body(x,0,z));
 const group=instances(points);
 let narrow=0,wide=0;
 for(let k=0;k<32;k++){
  camera.aspect=k%2===0?.493:2.16;
  camera.position.set(k<2?0:k,1.8,k<2?0:k*.5);
  camera.rotation.y=k<2?0:k*.45;
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  light.anchor.copy(camera.position);
  light.fine=k<16;
  group.prepare(camera);
  const {visible,cast}=group.passes();
  if(k===0)narrow=visible.size;
  if(k===1)wide=visible.size;
  for(const id of cast)assert.ok(visible.has(id));
  for(const [id,p] of points.entries()){
   const ndc=new T.Vector3(p.x,p.y,p.z).project(camera);
   if(Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))<1)assert.ok(visible.has(id));
  }
  group.verify();
 }
 assert.ok(narrow<wide*.75);
});

test('Desktop draws keep the original shadow population and glazing never casts',()=>{
 const camera=new T.PerspectiveCamera(63,1,.05,835);
 const parts=[body(0,0,-5),body(0,0,-120),body(0,0,140)];
 const city=instances(parts,false),panes=instances(parts,true,false);
 sun(camera);
 city.prepare(camera);panes.prepare(camera);
 const normal=city.passes();
 assert.deepEqual(normal.cast,normal.visible);
 assert.equal(panes.passes().cast.size,0);
 assert.equal(panes.mesh.castShadow,false);
});

test('A camera roll updates the short axis of a wide mobile frustum',()=>{
 const camera=new T.PerspectiveCamera(54,2.4,.05,835);
 sun(camera);
 const group=instances([body(0,83,-80)]);
 group.prepare(camera);
 assert.equal(group.mesh.count,0);
 camera.rotation.z=Math.PI*.5;
 group.prepare(camera);
 assert.equal(group.mesh.count,1);
 group.verify();
});
