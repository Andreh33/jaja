import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {canoas,amarres} from '../src/components/reflejo/canoa';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {loadRivers} from '../src/components/reflejo/vega/cauces';
import {aguaNavegable} from '../src/components/reflejo/vega/ribera';
import {addresses,getValley} from '../src/components/reflejo/vega/data';
import {foundations} from '../src/components/reflejo/vega/solid';

before(async()=>{
 const original=globalThis.fetch;
 globalThis.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
 try{await Promise.all([loadRivers(),getValley()])}finally{globalThis.fetch=original}
});

for(const mobile of [false,true])test('Canoa · acceso, nado y desembarco en las dos orillas '+(mobile?'móvil':'PC'),async()=>{
 const v=await getValley(),g=new Ground([]),scene=new T.Scene(),map=foundations(v,g);
 const a=addresses(v).find(p=>p.id==='vega-local-canoa-guadiana')!;
 const game=canoas(scene,g,mobile);
 try{
  assert.equal(game.cue(bodyAt(3200,-140)),undefined);
  for(const [i,p] of [a,{x:4075.69,z:4431.43}].entries()){
   const b=bodyAt(p.x,p.z);map.focus(b.x,b.z);
   assert.equal(aguaNavegable(b.x,b.z),undefined);
   game.update(0,0,b);
   assert.equal(game.cue(b),'Coger canoa');
   const start=game.start(b)!;
   assert.equal(start.yaw,amarres[i].yaw);
   assert.equal(game.cue(b),'Desembarcar');
   game.stop();
   assert.ok(!b.swimming&&g.safe(b,true));
   assert.ok(game.start(b));
   game.pulse(true);
   for(let j=0;j<185;j++){
    game.step(1/60,0,0);game.update(1/60,j/60,b);
    assert.ok(aguaNavegable(b.x,b.z)!==undefined);
   }
   game.pulse(false);
   assert.ok(Math.hypot(b.x-p.x,b.z-p.z)>9);
   game.stop();assert.ok(b.swimming);
   assert.equal(game.cue(b),'Coger canoa');
   game.start(b);assert.ok(!b.swimming);
   let steer=0;
   for(let k=0;k<730;k++){
    steer+=game.step(1/60,k<100?-1:1,k<105?1:0);
    assert.ok(aguaNavegable(b.x,b.z)!==undefined);
   }
   assert.ok(Math.abs(steer)>.15);
   game.stop();assert.ok(!game.active);
  }
 }finally{game.dispose();map.dispose()}
 assert.equal(scene.children.length,0);
});
