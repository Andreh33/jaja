import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {rescate} from '../src/components/reflejo/emergencias';
import {approach} from '../src/components/reflejo/emergencias/route';
import type {Valley} from '../src/components/reflejo/vega/data';

const {network}:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));

test('112 · accesos por calles reales de Montijo, Puebla y un cruce del Distrito',()=>{
 for(const [x,z] of [[3446,-1301],[2720,876],[25,-31]]){
  const paths=approach({x,z},network);
  assert.ok(paths?.length,`${x} ${z}`);
  for(const p of paths){
   assert.ok(p.getLength()>29);
   const v=p.getPointAt(0);assert.ok(Math.hypot(v.x-x,v.z-z)<28);
   for(let j=0;j<20;j++)assert.ok(p.getPointAt(j/20).toArray().every(Number.isFinite));
  }
 }
 assert.equal(approach({x:1e6,z:0},network),undefined);
});

test('112 · ambulancia y bomberos llegan, balizan, bajan y se retiran',async()=>{
 const driver={carHits:0,pedestrianHits:0,vehicle:undefined};
 const events:string[]=[],scene=new Scene(),at=bodyAt(-65,-31),ground=new Ground([]);
 const team=rescate(scene,ground,driver,{emit(k){events.push(k)}},true);
 await team.call(at,true);
 assert.equal(scene.children.length,2);
 assert.match(scene.children[0].name,/Ambulancia/);
 assert.match(scene.children[1].name,/Bomberos/);
 const first=scene.children[0].position;
 const gap=()=>Math.hypot(first.x-at.x,first.z-at.z);
 for(let i=0;i<20;i++)team.update(.05,at);
 const initial=gap();assert.ok(initial>30);
 driver.carHits++;
 for(let i=0;i<300;i++)team.update(.05,at);
 assert.ok(gap()<10);
 const parked=first.clone();assert.equal(ground.safe(parked),false);
 assert.ok(events.includes('horn')&&events.includes('brake'));
 for(const root of scene.children)assert.ok(root.getObjectByName('Conos')?.visible);
 for(let i=0;i<700;i++)team.update(.05,at);
 assert.equal(scene.children.length,0);
 assert.equal(team.active,false);
 assert.ok(ground.safe(parked));
 driver.pedestrianHits++;team.update(.04,at);
 assert.ok(team.active);
 team.reset();assert.equal(team.active,false);
 const loading=team.call(at,true);team.dispose();await loading;
 assert.equal(scene.children.length,0);
});
