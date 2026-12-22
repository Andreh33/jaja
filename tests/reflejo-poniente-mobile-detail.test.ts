import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {baseShape} from '../src/components/reflejo/materials';
import {sightLines} from '../src/components/reflejo/visibility';
import type {Part} from '../src/components/reflejo/city';

function fixture(compact:boolean){
 const geo=baseShape('moto-practice');
 const before=geo.index!.array.slice();
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),2);
 const selection=sightLines(compact);
 const camera=new T.PerspectiveCamera(68,2.16,.055,835);
 for(const [i,z] of [-100,-146].entries()){
  const p:Part={x:0,y:0,z,w:2,h:1.2,d:.78,surface:'steel',color:'#ffffff',shape:'moto-practice'};
  mesh.setMatrixAt(i,new T.Matrix4().makeScale(p.w,p.h,p.d).setPosition(0,0,z));
  selection.add({batch:mesh,i},p,true);
 }
 function view(distance:number,zoom=1){
  camera.position.z=distance-100;
  camera.zoom=zoom;
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  selection.prepare(camera);
  assert.equal(mesh.count,2);
  return geo.drawRange.start;
 }
 return {geo,before,view};
}

test('Mobile sculpture keeps the exact near mesh, switches once and responds to zoom',()=>{
 const {geo,before,view}=fixture(true);
 assert.equal(view(95),before.length);
 const reduced=geo.drawRange.count;
 assert.ok(reduced>0&&reduced<before.length*.45);
 const indices=geo.index!.array;
 assert.equal(indices.length,before.length+reduced);
 assert.deepEqual(indices.slice(0,before.length),before);
 for(let i=before.length;i<indices.length;i+=3){
  const [a,b,c]=indices.subarray(i,i+3);
  assert.ok(a!==b&&a!==c&&b!==c&&Math.max(a,b,c)<geo.attributes.position.count);
 }
 assert.equal(view(24),before.length);
 assert.equal(view(19),0);
 assert.equal(view(24),0);
 assert.equal(view(45),before.length);
 assert.equal(view(45,3),0);
 assert.equal(geo.drawRange.count,before.length);
 assert.equal(view(4),0);
});

test('Desktop draws the original index buffer at every distance',()=>{
 const {geo,before,view}=fixture(false);
 for(const d of [4,45,95])assert.equal(view(d),0);
 assert.equal(geo.drawRange.count,Infinity);
 assert.deepEqual(geo.index!.array,before);
});
