import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Ground} from '../src/components/reflejo/ground';
import {flight,patio} from '../src/components/reflejo/pistas-vuelo';
import {pistas} from '../src/components/reflejo/pistas';
import {courts,madrono} from '../src/components/reflejo/pistas-madrono';
import {terrazas} from '../src/components/reflejo/terrazas';
import {seats} from '../src/components/reflejo/terrazas-mesas';

test('Ambos extremos en Madroño, los dos juegos del patio, pausa, cinco tiros y revancha',()=>{
 const ground=new Ground([]),scene=new T.Scene(),game=pistas(scene,ground,true);
 game.update(.1,0,{x:0,y:0,z:0},0,0);
 assert.equal(scene.children.length,0);
 const point=(x:number,z:number)=>new T.Vector3(x,0,z).applyAxisAngle(new T.Vector3(0,1,0),madrono.yaw)
  .add(new T.Vector3(madrono.x,0,madrono.z));
 assert.ok(ground.safe(point(-9.7,32)));
 assert.ok(!ground.safe(point(0,32)));
 function play(body:T.Vector3,basket:boolean){
  const pose=game.start(body);
  assert.ok(pose);
  const frame=(dt:number)=>game.update(dt,0,body,pose.yaw,pose.pitch);
  assert.equal(game.status().title,basket?'Baloncesto':'Fútbol');
  for(let i=0;i<5;i++){
   game.pulse(true);game.pulse(false);
   for(let j=0;j<20;j++)frame(0);
   assert.match(game.status().hint,/en juego/);
   for(let j=0;j<120;j++)frame(1/30);
  }
  assert.equal(game.status().score,(basket?'15':'5')+' pts · 5 de 5');
  game.pulse(true);game.pulse(false);
  assert.match(game.status().score,/Tiro 1/);
  game.stop();
 }
 for(const j of courts)for(const d of [-3,3])play(point(d,j+2.5),true);
 for(const d of [-2,2])play(new T.Vector3(patio.x+d,0,patio.z),d>0);
 game.dispose();
 assert.ok(ground.safe(point(0,32)));assert.equal(scene.children.length,0);
});

test('El aro solo puntúa en descenso y los postes repelen el balón',()=>{
 const shot=flight('baloncesto');
 shot.shoot(new T.Vector3(patio.hoop,2.77,0),new T.Vector3(0,4,0));
 shot.advance(.16);assert.ok(!shot.scored);
 for(let i=0;i<6;i++)shot.advance(.125);
 assert.ok(shot.scored);
 const post=flight('futbol');
 post.shoot(new T.Vector3(9,1,patio.post),new T.Vector3(20,0,0));
 post.advance(.16);
 assert.ok(post.rim&&!post.scored&&post.v.x<0);
});

test('Cada silla orienta al tablero, admite cambio de bebida y conserva el cuerpo y el volumen en pausa',()=>{
 const scene=new T.Scene(),game=terrazas(scene,new Ground([]),false);
 for(const s of seats){
  const body={x:s.x,y:0,z:s.z};
  const pose=game.start(body);
  assert.ok(pose);
  assert.equal(game.placement?.y,1.291);
  assert.ok(Math.abs(s.x-Math.sin(pose.yaw)*.705-s.cx)<1e-5);
  assert.ok(Math.abs(s.z-Math.cos(pose.yaw)*.705-s.cz)<1e-5);
  game.pulse(true);game.pulse(false);
  assert.match(game.status().score,/naranja/);
  game.pulse(true);
  for(let i=0;i<120;i++)game.update(1/60,0,body);
  const volume=game.status().meter!;
  assert.ok(volume<.9&&volume>.5);
  game.update(0,0,body);assert.equal(volume,game.status().meter);
  game.stop();game.update(.1,0,body);
  assert.equal(game.placement,undefined);
  assert.deepEqual(body,{x:s.x,y:0,z:s.z});
 }
 game.dispose();assert.equal(scene.children.length,0);
});
