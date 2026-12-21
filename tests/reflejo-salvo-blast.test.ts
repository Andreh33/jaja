import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {explosions} from '../src/components/reflejo/war/salvo/blast';

function stage(mobile:boolean){
 const camera=new T.PerspectiveCamera(54,16/9,.055,360);
 camera.position.set(1,1.56,7);
 camera.lookAt(0,1.42,0);camera.updateMatrixWorld(true);
 const root=new T.Group();
 const fx=explosions(root,mobile);
 const meshes=root.children.filter((o):o is T.Mesh=>o instanceof T.Mesh);
 const lamps=root.children.filter((o):o is T.PointLight=>o instanceof T.PointLight);
 const active=()=>meshes.filter(o=>o.visible);
 return {root,camera,fx,lights:lamps,active,meshes};
}

for(const mobile of [true,false]){
 test(`Blast batches are bounded, transient and disposable (${mobile?'mobile':'desktop'})`,()=>{
  const {root,camera,fx,lights,meshes,active}=stage(mobile);
  assert.equal(active().length,0);
  assert.ok(meshes.length<=3);
  assert.equal(lights.length,mobile?0:1);
  const point=new T.Vector3(0,.1,0);
  fx.blast(point,1);
  point.set(300,300,300);
  fx.update(1/60,0,camera);
  assert.equal(active().length,3);
  if(!mobile){
   assert.ok(lights[0].intensity>10&&!lights[0].castShadow);
   assert.ok(lights[0].position.distanceTo(new T.Vector3())<1);
  }
  fx.update(1.7,1.7,camera);
  assert.equal(active().length,1);
  if(!mobile)assert.equal(lights[0].intensity,0);
  fx.update(6,7.7,camera);
  assert.equal(active().length,0);
  const before=root.children.length;
  for(let i=0;i<100;i++){
   point.set(Math.sin(i),0,Math.cos(i));
   fx.blast(point,[.6,1,1.5][i%3]);
   fx.update(.016,8+i*.016,camera);
   assert.equal(root.children.length,before);
   for(const o of meshes){
    if(o instanceof T.InstancedMesh){
     assert.ok(o.count<=o.instanceMatrix.count);
     assert.ok(o.instanceMatrix.array.every(Number.isFinite));
    }else{
     const geometry=o.geometry as T.InstancedBufferGeometry;
     assert.ok(geometry.instanceCount<=geometry.getAttribute('lobe').count);
     assert.ok(geometry.getAttribute('weight').array.every(Number.isFinite));
    }
   }
  }
  let released=0;
  for(const m of meshes)m.geometry.addEventListener('dispose',()=>released++);
  fx.dispose();fx.dispose();
  assert.equal(root.children.length,0);
  assert.equal(released,meshes.length);
  fx.blast(point,1);fx.update(.016,10,camera);
  assert.equal(root.children.length,0);
 });
}
test('Power controls the radiance, a paused game retains the same frame',()=>{
 const {camera,fx,lights,meshes}=stage(false);
 const at=new T.Vector3(0,.4,0);
 let last=0;
 for(const power of [.6,1,1.5]){
  fx.blast(at,power);
  fx.update(.08,.08,camera);
  assert.ok(lights[0].intensity>last);
  last=lights[0].intensity;
  const snapshot=()=>meshes.map(o=>o instanceof T.InstancedMesh?
   o.instanceMatrix.array.slice():o.geometry.getAttribute('lobe').array.slice());
  const before=snapshot();
  fx.update(0,457,camera);
  assert.deepEqual(snapshot(),before);
  fx.update(10,467,camera);
 }
 fx.dispose();
});
test('The camera can look away and back without discarding the simulation',()=>{
 const {camera,fx,active}=stage(true);
 fx.blast(new T.Vector3(0,.1,0),1.5);
 camera.lookAt(0,1.56,20);
 camera.updateMatrixWorld(true);
 fx.update(.03,.03,camera);
 assert.equal(active().length,0);
 camera.lookAt(0,1.56,0);
 camera.updateMatrixWorld(true);
 fx.update(.03,.06,camera);
 assert.equal(active().length,3);
 fx.dispose();
});
