import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import type {Part} from '../src/components/reflejo/city';
import {sightLines} from '../src/components/reflejo/visibility';
import {entry, portals} from '../src/components/reflejo/vega/access';
import {field, sector, type Shell, type Valley} from '../src/components/reflejo/vega/data';
import {distantTown} from '../src/components/reflejo/vega/distant';
import {masking} from '../src/components/reflejo/vega/masking';
import {streetLead} from '../src/components/reflejo/vega/streaming';
import {streetVisibility} from '../src/components/reflejo/vega/visibility';

test('La cámara ordena las calles al girar en parado y el coche mantiene su dirección de precarga',()=>{
  const camera=new T.PerspectiveCamera();
  const lead=streetLead(false,[]);
  camera.updateMatrixWorld();
  lead.sample(0,0,0,false,camera);
  assert.ok(lead.priority(0,-100,100)<lead.priority(0,100,100));
  camera.rotation.y=Math.PI;
  camera.updateMatrixWorld();
  lead.sample(0,0,.01,false,camera);
  assert.ok(lead.priority(0,-100,100)>lead.priority(0,100,100));
  lead.sample(10,0,.25,false,camera);
  assert.ok(lead.priority(100,0,100)<lead.priority(-100,0,100));
  assert.ok(lead.approaching(160,0,145));
  assert.ok(!lead.approaching(-160,0,145));
  lead.sample(3000,0,.26,false,camera);
  assert.equal(lead.priority(0,-100,100),lead.priority(0,100,100));
  assert.ok(!lead.approaching(160,0,145));
});

for(const compact of [false,true])test('Giro, daño y regreso conservan los datos de cada instancia en '+(compact?'móvil':'escritorio'),()=>{
  const selection=sightLines(compact);
  const camera=new T.PerspectiveCamera(76,compact?.56:1.75,.05,835);
  const count=2049;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),count);
  const labels=new T.InstancedBufferAttribute(new Float32Array(count),1);
  mesh.geometry.setAttribute('marker',labels);
  const slots=Array.from({length:count},(_,i)=>{
    const z=i===0?-140:i===count-1?140:-3;
    const part:Part={x:0,y:0,z,w:2,h:2,d:2,color:'#ffffff',surface:'stone'};
    mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,z));
    mesh.setColorAt(i,new T.Color(i,1,1));
    labels.setX(i,i);
    const slot={batch:mesh,i};
    selection.add(slot,part,true);
    return slot;
  });
  const attrs=[mesh.instanceMatrix,mesh.instanceColor!,labels];
  // Mirror the WebGL buffers. Only a submitted draw consumes dirty ranges.
  const gpu=attrs.map(a=>a.array.slice());
  const versions=attrs.map(a=>a.version);
  function draw(){
    let bytes=0;
    for(const [k,a] of attrs.entries()){
      if(versions[k]!==a.version){
        const changes=a.updateRanges.length?a.updateRanges:[{start:0,count:a.array.length}];
        for(const {start,count} of changes){
          gpu[k].set(a.array.subarray(start,start+count),start);
          bytes+=count*a.array.BYTES_PER_ELEMENT;
        }
        a.clearUpdateRanges();
        versions[k]=a.version;
      }
      const end=mesh.count*a.itemSize;
      assert.deepEqual(gpu[k].subarray(0,end),a.array.subarray(0,end));
    }
    return bytes;
  }
  function show(yaw:number,x=0){
    camera.position.x=x;
    camera.rotation.y=yaw;
    selection.prepare(camera);
  }
  show(0);
  draw();
  assert.equal(mesh.count,count-1);
  show(Math.PI);
  assert.equal(mesh.count,count-1);
  const bytes=draw(),full=attrs.reduce((sum,a)=>sum+mesh.count*a.itemSize*a.array.BYTES_PER_ELEMENT,0);
  assert.ok(bytes>0 && bytes<full/16,`${bytes} de ${full} bytes`);
  // Skip one draw, edit a part well outside the moved pages, then render
  // without moving the camera. The stale range must not swallow this hit.
  show(0);
  mesh.setMatrixAt(slots[800].i,new T.Matrix4().makeTranslation(0,-500,0));
  mesh.instanceMatrix.needsUpdate=true;
  show(0);
  draw();
  mesh.setMatrixAt(slots[800].i,new T.Matrix4().makeTranslation(0,0,-3));
  mesh.instanceMatrix.needsUpdate=true;
  show(Math.PI);
  draw();
  show(0,3000);
  show(Math.PI,3150);
  assert.equal(mesh.count,0);
  show(0);
  draw();
  assert.equal(mesh.count,count-1);
  for(const [i,slot] of slots.entries())assert.equal(labels.getX(slot.i),i);
  mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();
});

for(const door of [false,true])test('El horizonte y las copas respetan '+(door?'el hueco del portal':'la rotura y la reparación del muro'),()=>{
  const row:Shell=[640,0,0,2,4199,[4],[119400,-500,120600,-500,120600,600,119400,600],[0,1,2,0,2,3],door?[[0,-1]]:[]];
  const far:Shell=[550,0,0,2,4200,[4],[119500,-42000,120500,-42000,120500,-41000,119500,-41000],[0,1,2,0,2,3],[]];
  const here=sector(field(1200),field(-5)),there=sector(field(1200),field(-415));
  const data:Valley={tiles:{[here]:[[row],[]],[there]:[[far],[]]},plazas:[],places:[],squares:[],streets:[],names:[],network:[]};
  portals(data);
  assert.equal(!!entry(row),door);
  const mask=masking(),camera=new T.PerspectiveCamera(76,1.75,.055,835);
  const material=new T.MeshBasicMaterial(),geometry=new T.BoxGeometry();
  const wall=new T.Mesh(geometry,material),trees=new T.InstancedMesh(geometry,material,1);
  wall.castShadow=true;
  trees.setMatrixAt(0,new T.Matrix4().makeTranslation(1200,4,-168));
  const patches=new Map([[here,{body:wall,dist:10,trees}]]);
  const horizon=distantTown(new T.Group(),data,false,patches,[]);
  horizon.update(1200,0,'ultra',0,Infinity);
  const profile=Array.from(horizon.profiles.values()).find(c=>c.mesh)?.mesh;
  assert.ok(profile);
  const cull=streetVisibility(data,patches,mask,()=>0,()=>{},horizon.profiles);
  camera.position.set(1200,1.7,0);
  function check(visible:boolean){
    camera.updateMatrixWorld();
    cull(camera);
    assert.equal(profile!.visible,visible);
    assert.equal(trees.visible,visible);
    assert.equal(wall.visible,true);
  }
  check(door);
  mask.set(row[4],true);
  check(true);
  camera.rotation.y=Math.PI;
  check(false);
  camera.rotation.y=0;
  check(true);
  mask.set(row[4],false);
  check(door);
  camera.near=6;
  camera.updateProjectionMatrix();
  check(true);
  camera.near=.055;
  camera.updateProjectionMatrix();
  trees.castShadow=true;
  cull(camera);
  assert.equal(trees.visible,true);
  patches.clear();
  cull(camera);
  assert.equal(profile.visible,true);
  horizon.dispose();
  assert.equal(horizon.profiles.size,0);
  trees.dispose();geometry.dispose();material.dispose();
});
