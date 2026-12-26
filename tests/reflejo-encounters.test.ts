import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {figure} from '../src/components/reflejo/figures';
import {tennis,type TennisEvent} from '../src/components/reflejo/tennis';
import {storyBeat} from '../src/components/reflejo/verbena/compania';
import {validTurns} from '../src/components/reflejo/network/arena';
import {rollover} from '../src/components/reflejo/vehicles/rollover';
import {ferrisSignal} from '../src/components/reflejo/fiesta/signal';

test('La práctica completa seis saques sin puntos ni envíos a la sala',()=>{
 const scene=new T.Scene(),player=figure({kind:1,color:2},0,true);
 const sent:TennisEvent[]=[];
 const court=tennis(scene,e=>sent.push(e));
 court.join(0);
 const start=court.start(0);
 player.root.position.set(start.x,.161,start.z);
 player.root.rotation.y=start.yaw;
 const tick=()=>court.update(1/60,0,0,player,new Map());
 tick();
 for(let i=0;i<6;i++){
  court.hit();tick();assert.match(court.status().score,/Saque/);
  for(let f=0;f<163;f++)tick();
 }
 assert.match(court.status().hint,/Serie terminada/);
 assert.equal(sent.filter(e=>e.kind!=='join').length,0);
 court.leave();court.dispose();player.dispose();
 assert.ok(!scene.getObjectByName('Zona Sport · seis saques'));
});

test('Vuelco lateral, techo y vuelta completa a velocidades distintas con salida segura',()=>{
 for(const hz of [20,30,60,120])for(const direction of [1,-1]){
  const car=rollover(1.85,1.5);
  car.strike(3);assert.equal(car.active,false);
  for(const [kick,angle] of [[10.5,Math.PI/2],[12,Math.PI],[17,0]]){
   car.strike(kick*direction);
   for(let i=0;i<hz*2;i++)car.step(1/hz);
   assert.ok(Math.abs(car.angle+direction*angle)<.01);
   assert.equal(car.stranded,angle!==0);
   car.recover();
   for(let i=0;i<hz;i++)car.step(1/hz);
   assert.equal(car.angle,0);assert.equal(car.lift,0);assert.ok(!car.active);
  }
 }
});

test('Los sucesos compartidos se validan y la función conserva su desenlace',()=>{
 const ring={kind:'bells' as const,at:1e6,car:3,answer:false};
 const valid=(event:unknown)=>validTurns([{seq:1,event}]);
 for(const event of [ring,{kind:'cover',at:10,id:12,done:false},{kind:'company',at:1e6,evening:400,step:1},
  {kind:'contact',at:30,car:42,other:40,x:0,z:13,spin:3}])assert.ok(valid(event));
 for(const event of [{...ring,car:17},{...ring,at:NaN},{...ring,other:1},
   {kind:'contact',at:30,car:12,other:12,x:0,z:13,spin:3},
   {kind:'contact',at:30,car:12,other:14,x:0,z:130,spin:3}])assert.equal(valid(event),false);
 assert.equal(storyBeat(storyBeat(0,1),2),2);
 assert.equal(storyBeat(2,1),2);assert.equal(storyBeat(3,2),3);
 const lamp=ferrisSignal(),root=new T.Group();
 lamp.mount(root);lamp.receive(ring,1e6);lamp.update(1e6+80,true);
 assert.equal(root.children[0].visible,true);
 lamp.update(1e6+12000,true);assert.equal(root.children[0].visible,false);
 lamp.dispose();assert.equal(root.children.length,0);
});

import {company,theatreClue} from '../src/components/reflejo/verbena/compania';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {civicHalls,civicLevel} from '../src/components/reflejo/vega/council';

test('La maleta se puede recoger en El Molino y entregar en Puebla. El mantel permite otro final',()=>{
 for(const accept of [true,false]){
  const world=new T.Scene(),camera=new T.PerspectiveCamera(),ground=new Ground([]);
  const body=bodyAt(theatreClue.x+3.1,theatreClue.z+.7,.61),reports:boolean[]=[];
  const troupe=company(world,ground,body,()=>null,()=>{},value=>reports.push(value));
  function see(){camera.position.set(body.x,body.y+1.6,body.z);troupe.update(1801000000000,camera,true,0,true)}
  see();assert.match(troupe.cue(),/maleta/);
  if(accept){
   assert.ok(troupe.interact());assert.ok(troupe.carried);
   Object.assign(body,troupe.destination,{y:0});see();
   assert.match(troupe.cue(),/Entregar/);assert.ok(troupe.interact());assert.ok(!troupe.carried);
  }
  Object.assign(body,civicHalls[3].point(0,0),{y:civicLevel});see();see();
  assert.deepEqual(reports,[accept]);
  assert.ok(world.getObjectByName(accept?'Vestido de estreno':'Mantel de cuadros')?.visible);
  Object.assign(body,{x:6167.52,y:.11,z:3039.9});see();
  assert.match(troupe.cue(),/Amnis/);
  troupe.dispose();assert.equal(world.children.length,0);
 }
});
