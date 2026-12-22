import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {salon} from '../src/components/reflejo/fenfe-salon';
import {fenfeTrain} from '../src/components/reflejo/fenfe';
import {Frame} from '../src/components/reflejo/city/kit';
import {undergroundStation} from '../src/components/reflejo/station';
import {Ground,bodyAt,radius} from '../src/components/reflejo/ground';
import {metro} from '../src/components/reflejo/metro';
import {firstStopMs,lines} from '../src/components/reflejo/metro-tags';
import {tunnelLevel} from '../src/components/reflejo/geography';

test('599 · 32 butacas por coche, límites de gálibo, mallas compartidas y liberación',()=>{
 const unit=salon(),{root}=unit;
 const seats=root.getObjectByName('599 · Pareja de butacas');
 assert.ok(seats instanceof T.InstancedMesh);
 assert.equal(seats.count,16);
 assert.equal(root.children.length,6);
 const bounds=new T.Box3().setFromObject(root);
 assert.ok(bounds.min.y>.585&&bounds.max.y<2.901);
 assert.ok(bounds.min.x> -8.57&&bounds.max.x<8.57);
 assert.ok(bounds.min.z> -1.35&&bounds.max.z<1.35);
 let released=0,triangles=0;
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  const geometry:T.BufferGeometry=o.geometry;
  for(const a of Object.values(geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  triangles+=o.geometry.index!.count/3*(o instanceof T.InstancedMesh?o.count:1);
  o.geometry.addEventListener('dispose',()=>released++);
 });
 assert.ok(triangles<48000);
 unit.dispose();
 assert.equal(released,6);
 assert.equal(root.children.length,0);
});

test('599 · mamparas móviles con paso despejado y puertas exteriores sin interferencias',()=>{
 const unit=salon();
 const ray=new T.Raycaster();
 const crossing=(x:number,y:number,z:number,dx:number,dz:number,reach:number)=>{
  unit.root.updateMatrixWorld(true);
  ray.set(new T.Vector3(x,y,z),new T.Vector3(dx,0,dz));ray.far=reach;
  return ray.intersectObject(unit.root,true);
 };
 for(const sign of [-1,1]){
  unit.update(0,0);
  assert.ok(crossing(3.9*sign,1.81,.12,sign,0,.61).length>0);
  unit.update(4.16*sign,0);
  for(const y of [.72,1.22,1.95,2.211]){
   for(const z of [-radius,0,radius])assert.equal(crossing(3.89*sign,y,z,sign,0,.61).length,0);
   for(const d of [-.774,0,.774])assert.equal(crossing(5.35*sign+d,y,-1.45,0,1,2.9).length,0);
  }
 }
 unit.dispose();
});

test('599 · solo se monta una cabina próxima, incluso al cambiar de coche',()=>{
 const train=fenfeTrain(false);
 const cabin=()=>train.root.getObjectByName('599 · Media Distancia');
 assert.equal(cabin(),undefined);
 train.update(1,1,-17.8,1.1);
 const root=cabin();
 assert.ok(root?.visible);
 assert.equal(root.position.x,-17.82);
 train.update(0,-1,18,0);
 assert.equal(cabin(),root);
 assert.equal(root.position.x,17.82);
 train.update(0,-1,1,50);
 assert.equal(root.visible,false);
 train.dispose();
});

test('599 · la cabina de Central sigue al viajero y se retira al atravesar el portal',()=>{
 const plan=new Frame({parts:[],places:[]});undergroundStation(plan);
 const ground=new Ground(plan.city.parts);
 const scene=new T.Scene(),train=metro(ground,{update(){}},{emit(){}},scene);
 const b=bodyAt(5.35,lines[0].z+2.83,tunnelLevel+.256);
 train.update(firstStopMs+2100,b);
 const cabin=scene.getObjectByName('599 · Media Distancia');
 assert.ok(cabin?.visible);
 assert.equal(cabin.position.y,tunnelLevel);
 assert.ok(train.passenger.use(b,0));
 train.update(firstStopMs+33750,b);
 assert.ok(Math.abs(cabin.position.x+1.07-b.x)<.001);
 assert.equal(cabin.position.z,b.z);
 assert.ok(ground.safe(b,true));
 train.update(firstStopMs+69000,b);
 assert.equal(cabin.visible,false);
 train.dispose();
 assert.equal(scene.getObjectByName('599 · Media Distancia'),undefined);
});
