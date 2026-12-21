import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {salvo} from '../src/components/reflejo/war/salvo';

function fixture(mobile:boolean){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,2,.055,835);
 const fx=salvo(scene,mobile);
 const lines=scene.getObjectByName('Guerra · trazadoras') as T.Mesh<T.InstancedBufferGeometry>;
 const smoke=scene.getObjectByName('Guerra · estelas') as T.Mesh<T.InstancedBufferGeometry>;
 const muzzle=new T.Vector3(.18,.04,-1.38),end=new T.Vector3(11,2,-22);
 let t=0;
 const tick=(dt:number)=>fx.update(dt,t+=dt,camera);
 return {scene,camera,fx,lines,smoke,muzzle,end,tick};
}

test('Both teams share one hot pass. Pausing freezes positions, camera-relative width and colour',()=>{
 const {fx,lines,smoke,muzzle,end,tick}=fixture(false);
 const before=muzzle.clone(),target=end.clone();
 assert.equal(lines.visible||smoke.visible,false);
 fx.trace(muzzle,muzzle,'bullet');
 tick(1/60);
 assert.equal(lines.visible,false);
 fx.trace(muzzle,end,'bullet');fx.trace(end,muzzle,'enemy');
 tick(1/60);tick(.026);
 assert.equal(lines.geometry.instanceCount,4);
 assert.equal(smoke.geometry.instanceCount,2);
 const colour=lines.geometry.getAttribute('pigment');
 assert.ok(colour.getY(0)>colour.getY(2));
 const nose=lines.geometry.getAttribute('nose');
 const first=nose.array.slice();
 tick(0);assert.deepEqual(nose.array,first);
 tick(.022);assert.notDeepEqual(nose.array,first);
 tick(.18);assert.ok(!lines.visible&&smoke.visible);
 tick(.41);assert.equal(smoke.visible,false);
 assert.deepEqual(muzzle,before);assert.deepEqual(end,target);
 fx.dispose();
});

test('Missile trail persists after the hot core. Dense impacts use bounded mobile buffers',()=>{
 const {scene,fx,lines,smoke,end,tick}=fixture(true);
 for(let i=0;i<16;i++){
  const p=new T.Vector3(0,2,-i*1.7);
  fx.trace(p,p.clone().add(new T.Vector3(0,0,-1.7)),'missile');
  tick(.016);
 }
 tick(.15);
 assert.ok(!lines.visible&&smoke.visible);
 assert.ok(smoke.geometry.instanceCount>24);
 for(let i=0;i<175;i++){
  fx.impact(end,i%2===0);
  fx.trace(new T.Vector3(i,2,-1),end,'rocket');
 }
 tick(.017);tick(.041);
 assert.equal(scene.children.length,1);
 for(const mesh of [lines,smoke]){
  assert.ok(mesh.visible&&mesh.geometry.instanceCount<=96);
  for(const name of ['tail','nose','state','pigment']){
   const attr=mesh.geometry.getAttribute(name);
   assert.ok(attr.count>=mesh.geometry.instanceCount);
   assert.ok(attr.array.every(Number.isFinite));
  }
 }
 tick(3.1);
 assert.equal(lines.visible||smoke.visible,false);
 assert.equal(lines.geometry.instanceCount+smoke.geometry.instanceCount,0);
 let frees=0;
 for(const mesh of [lines,smoke])mesh.geometry.addEventListener('dispose',()=>frees++);
 fx.dispose();fx.dispose();
 assert.equal(frees,2);
 assert.equal(scene.children.length,0);
 fx.blast(end,1);fx.impact(end,true);tick(.02);
 assert.equal(scene.children.length,0);
});

test('A volley emits a single muzzle flash and smoke. Offscreen wisps take no fragment budget',()=>{
 const {fx,lines,smoke,muzzle,end,tick}=fixture(true);
 for(let i=0;i<9;i++)fx.trace(muzzle,end.clone().setX(i), 'bullet');
 tick(1/60);
 assert.equal(lines.geometry.instanceCount,10);
 assert.equal(smoke.geometry.instanceCount,1);
 tick(1);
 fx.trace(new T.Vector3(0,0,4),new T.Vector3(0,0,8),'rocket');tick(.016);
 assert.equal(smoke.visible,false);
 fx.dispose();
});

test('The local view model owns the muzzle flash, including through the telescopic sight',()=>{
 const {camera,fx,lines,end,tick}=fixture(true);
 camera.fov=21;camera.updateProjectionMatrix();
 fx.trace(new T.Vector3(0,-.067,-.82),end,'bullet');
 tick(1/60);
 assert.equal(lines.geometry.instanceCount,1);
 fx.dispose();
});

test('Steel impact scatters ballistic hot particles, masonry leaves a denser dust puff',()=>{
 const {fx,lines,smoke,end,tick}=fixture(false);
 fx.impact(end,true);tick(0);tick(.061);
 const steel=lines.geometry.instanceCount,vapour=smoke.geometry.instanceCount;
 const head=lines.geometry.getAttribute('nose'),tail=lines.geometry.getAttribute('tail');
 assert.ok(head.getY(1)!==tail.getY(1));
 tick(1);
 fx.impact(end,false);tick(0);tick(.061);
 assert.ok(lines.geometry.instanceCount<steel);
 assert.ok(smoke.geometry.instanceCount>vapour);
 fx.dispose();
});
