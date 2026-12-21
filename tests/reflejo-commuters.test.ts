import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {district} from '../src/components/reflejo/expansion';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {tunnelLevel} from '../src/components/reflejo/geography';
import {lines,visitMs} from '../src/components/reflejo/metro-tags';
import {departure,metro} from '../src/components/reflejo/metro';
import {commuters} from '../src/components/reflejo/commuters';
import {passenger,passengerCount} from '../src/components/reflejo/commuters/route';

test('Metro · both train phases, open door clearance, platform walking and no intersecting passengers',()=>{
 const boarded=new Set<number>(),departed=new Set<number>();
 let previous:ReturnType<typeof passenger>[]=[];
 for(let epoch=0;epoch<=visitMs*2;epoch+=80){
  const crowd=Array.from({length:passengerCount},(_,id)=>passenger(id,epoch));
  for(let id=0;id<crowd.length;id++){
   const p=crowd[id],train=departure(epoch,p.line),platform=Math.abs(p.z-lines[p.line].z);
   const opening=train.x+(Math.floor(p.gate/2)-1)*17.82+(p.gate%2?5.35:-5.35);
   if(platform>1.18&&platform<1.88){
    assert.ok(train.open>.98&&Math.abs(opening-p.x)<.09);
   }
   if(p.carrier){
    boarded.add(id);
    assert.ok(Math.abs(p.x-opening)<.001&&p.y>tunnelLevel+.58);
   }
   if(previous.length){
    const q=previous[id];
    // Inside the off-screen loop the carriage changes tunnel. Passengers
    // must keep their exact position relative to the moving floor.
    const reset=p.carrier&&q.carrier&&Math.abs(q.vehicleX-p.vehicleX)>200;
    const delta=reset?p.vehicleX-q.vehicleX:0;
    assert.ok(Math.hypot(p.x-q.x-delta,p.z-q.z)<.62);
    if(!p.carrier&&q.carrier)departed.add(id);
   }
   for(let j=0;j<id;j++)assert.ok(Math.hypot(p.x-crowd[j].x,p.z-crowd[j].z)>.58,id+' vs '+j+' at '+epoch);
  }
  previous=crowd;
 }
 assert.equal(boarded.size,passengerCount);
 assert.equal(departed.size,passengerCount);
 for(let id=0;id<passengerCount;id++)assert.deepEqual(passenger(id,-10),passenger(id,visitMs*2-10));
});

test('Metro · near and far passengers reuse the animated wardrobe, disappear upstairs, dispose idempotently',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(73,1.33,.1,120);
 const view=commuters(scene,new Ground([]),true);
 camera.position.set(6,tunnelLevel+1.92,-117.8);
 camera.lookAt(-16,tunnelLevel+1.35,-121);
 camera.updateMatrixWorld();
 for(const ms of [3,6500,8500,11000,13230,20060,26080])view.update(ms,camera);
 const group=scene.children[0];
 assert.ok(group.visible&&group.children.some(o=>o instanceof T.BatchedMesh&&o.visible));
 camera.position.y=2;view.update(30000,camera);
 assert.equal(group.visible,false);
 view.dispose();view.dispose();
 assert.equal(scene.children.length,0);
});

test('Metro · no collisions with real door leaves, train sills or masonry over a complete service',()=>{
 const ground=new Ground(district().parts);
 const trains=metro(ground,{update(){}},{emit(){}});
 const observer=bodyAt(-20,-115,tunnelLevel+.26);
 for(let t=0;t<visitMs*2;t+=220){
  trains.update(t,observer);
  for(let id=0;id<passengerCount;id++){
   const p=passenger(id,t);
   assert.ok(ground.safe(p),'passenger '+id+' blocked at '+t);
  }
 }
});
