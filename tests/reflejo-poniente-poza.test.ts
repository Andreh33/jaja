import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Frame} from '../src/components/reflejo/city/kit';
import {Ground,bodyAt,pieceAt} from '../src/components/reflejo/ground';
import {district} from '../src/components/reflejo/expansion';
import {poza,springs} from '../src/components/reflejo/poniente/poza';
import {baths,spout,shrine,lampKey} from '../src/components/reflejo/poniente/pozaPlan';

function build(){
 const frame=new Frame({parts:[],places:[]});
 poza(frame);
 return frame.city;
}
test('The sanctuary stays inside its rock shelf with a wide, unobstructed eastern entry',()=>{
 const city=build();
 assert.deepEqual(city,build());
 assert.equal(city.places.length,0);
 assert.ok(city.parts.length<=220);
 assert.ok(city.parts.reduce((n,p)=>n+(p.extra?.length??0),0)<=680);
 for(const part of city.parts.flatMap(p=>[p,...p.extra??[]])){
  assert.ok(!part.text);
  const {min,max}=pieceAt(part,0).box;
  assert.ok(min.y>3.9&&max.y<10);
  for(const x of [min.x,max.x])for(const z of [min.z,max.z]){
   assert.ok(Math.hypot(x-baths.x,z-baths.z)<6.5);
   assert.ok(x< -194.5||Math.abs(z-baths.z)>1.95);
  }
 }
});

test('Walk through the district arcade, wade over the rim and return without jumping',()=>{
 const ground=new Ground(district().parts);
 for(const offset of [-.65,0,.65]){
  const body=bodyAt(-178,-52+offset,4);
  ground.recover(body,{...body});
  for(const sign of [-1,1]){
   const target=sign<0?-198.8:-178;
   for(let i=0;i<870&&Math.abs(body.x-target)>.045;i++){
    body.vx=sign*2.28;body.vz=0;
    ground.advance(body,1/60);
    assert.ok(body.y>=3.9&&body.y<4.35);
    assert.equal(body.swimming,false);
   }
   assert.ok(Math.abs(body.x-target)<.05,'blocked at '+JSON.stringify(body));
  }
 }
});

test('The spring loads on entry, tracks contact and damage, hides outside and disposes once',()=>{
 const scene=new T.Scene(),ground=new Ground(build().parts),camera=new T.PerspectiveCamera();
 const bath=springs(scene,ground);
 const body=bodyAt();
 const tick=(time:number)=>bath.update(1/60,time,body,camera,0,0);
 tick(0);
 assert.equal(scene.children.length,0);
 camera.position.set(-191,5.6,-52);tick(.1);
 const root=scene.children[0];
 assert.ok(root.visible);
 const [rock,water,relief,stream,steam]=root.children as T.Mesh[];
 const u=(water.material as T.ShaderMaterial).uniforms;
 assert.ok(rock.visible&&relief.visible&&stream.visible&&steam.visible);
 assert.equal(u.jet.value,1);
 assert.equal(u.fan.value,1);
 assert.equal(u.oil.value.x,1);
 const resources=new Set<T.BufferGeometry|T.Material|T.Texture>([u.deposit.value]);
 for(const child of root.children as T.Mesh[]){
  resources.add(child.geometry);
  resources.add(child.material as T.Material);
  for(const attr of Object.values(child.geometry.attributes)){
   assert.ok(Array.from(attr.array).every(Number.isFinite));
  }
 }
 Object.assign(body,bodyAt(-198,-52,4),{vx:1.9});
 tick(2);
 assert.equal(u.stepPulse.value.z,2);
 for(const key of [spout,shrine,lampKey+'-1']){
  for(const piece of ground.groups.get(key)!)ground.set(piece.id,true);
 }
 tick(3);
 assert.equal(stream.visible,false);
 assert.equal(relief.visible,false);
 assert.equal(u.jet.value,0);
 assert.equal(u.fan.value,0);
 assert.equal(u.oil.value.x,0);
 assert.equal(u.oil.value.y,1);
 assert.ok(rock.visible&&water.visible);
 for(const id of ground.broken)ground.set(id,false);
 tick(4);
 assert.ok(stream.visible&&relief.visible);
 assert.equal(u.jet.value,1);
 assert.equal(u.oil.value.x,1);
 Object.assign(body,bodyAt(-198,-52,25));
 camera.position.set(-198,27,-52);
 tick(5);
 assert.equal(root.visible,false);
 camera.position.set(-196,5.6,-52);tick(6);
 assert.ok(root.visible);
 assert.equal(scene.children.length,1);
 let disposed=0;
 for(const resource of resources)resource.addEventListener('dispose',()=>disposed++);
 bath.dispose();bath.dispose();tick(7);
 assert.equal(disposed,resources.size);
 assert.equal(scene.children.length,0);
});
