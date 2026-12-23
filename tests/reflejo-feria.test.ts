import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {feria,feriaPlace} from '../src/components/reflejo/fiesta';
import {world,games,site,track} from '../src/components/reflejo/fiesta/site';
import {storm} from '../src/components/reflejo/fiesta/storm';
import {bumperRun} from '../src/components/reflejo/fiesta/games';
import {foundations} from '../src/components/reflejo/vega/solid';
import type {Valley} from '../src/components/reflejo/vega/data';

test('Recinto ferial · entrada real, cinco actividades, cobro único, salida y descarga',async()=>{
 const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
 const scene=new T.Scene(),g=new Ground([]),base=foundations(data,g),prizes:number[]=[];
 base.focus(site.x,site.z);
 const f=feria(scene,g,true,{hit(){},emit(){}},n=>prizes.push(n),()=>{});
 const b=bodyAt(feriaPlace.x,feriaPlace.z);
 assert.ok(g.safe(b));
 f.update(.016,0,b);
 for(let i=0;i<100&&!scene.children.length;i++)await new Promise(r=>setTimeout(r,10));
 assert.equal(scene.children.length,1);
 assert.ok(!g.safe(bodyAt(site.x+track.x,site.z+track.z)));
 scene.traverse(o=>{
  if(o instanceof T.Mesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),o.name);
 });
 for(const k of games){
  Object.assign(b,world(k));
  assert.ok(g.safe(b),k);
  assert.ok(f.cue(b),k);
  assert.ok(f.start(b),k);
  assert.ok(f.active);
  function tick(dt:number){f.step(dt,b,1,.43);f.update(dt,0,b)}
  if(k==='wheel'){
   tick(34);
   assert.ok(b.y>28);
  }else if(k==='cups'){
   const x=b.x;tick(9.5);assert.ok(Math.abs(x-b.x)>9);
  }else if(k==='cars'){
   for(let i=0;i<1921;i++)tick(1/60);
   assert.equal(f.button,'Otra vez');
  }else{
   const count=prizes.length;
   for(let i=0;i<3;i++){
    tick(k==='hammer'?(i?1.53:.765):(i?Math.PI/2.13:0));
    f.pulse(true);f.pulse(true);
   }
   assert.equal(f.button,'Otra vez');
   assert.deepEqual(prizes.slice(count),[500]);
  }
  f.stop();assert.ok(!f.active&&g.safe(b));
 }
 f.update(.1,0,bodyAt(0,0));
 assert.equal(scene.children.length,0);
 assert.ok(g.safe(bodyAt(site.x+track.x,site.z+track.z)));
 f.dispose();base.dispose();
});

test('Coches de choque · recarga de turbo, rebotes dentro de pista y reinicio',()=>{
 const run=bumperRun();
 assert.ok(run.turbo());assert.ok(!run.turbo());
 for(let i=0;i<1920;i++){
  run.step(1/60,1,Math.sin(i*.012),true,()=>{});
  for(const p of run.racers){
   assert.ok(Math.abs(p.x)<=track.w/2-1.23);
   assert.ok(Math.abs(p.z)<=track.d/2-1.23);
  }
 }
 assert.ok(run.turbo());run.reset();assert.equal(run.score,0);assert.equal(run.delay,0);
});

test('Temporal · relámpago antes del trueno, corte de barrio sin afectar a la periferia',()=>{
 const scene=new T.Scene(),cam=new T.Camera(),events:string[]=[];
 const env=storm(scene,{emit(k){events.push(k)}});
 const t=19+7.4+3.1*Math.sin(13.71)+.11;
 cam.position.set(site.x,1.6,site.z);
 const lamp=new T.PointLight(0xffbb55,1,10,1.82),far=lamp.clone();
 lamp.position.copy(cam.position);scene.add(lamp,far);
 assert.equal(env.weather(.02,cam,false,1,true,t,1),1);
 assert.ok(env.weather(.02,cam,true,1,true,t,1)<.25);
 assert.ok(lamp.intensity<1);assert.equal(far.intensity,1);assert.equal(events.length,0);
 for(let i=1;i<=270;i++){
  lamp.intensity=1;
  env.weather(.02,cam,true,1,true,t+i*.02,1);
 }
 assert.equal(lamp.intensity,1);
 assert.deepEqual(events,['strike','collapse','collapse']);
 env.dispose();assert.equal(scene.children.length,2);
});