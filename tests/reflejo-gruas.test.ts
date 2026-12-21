import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {bodyAt,Ground,type Piece} from '../src/components/reflejo/ground';
import {buildCity,cranes,craneTravel,type CraneId} from '../src/components/reflejo/city';
import {gantries,cargoAt,positionOfHook} from '../src/components/reflejo/gantries';
import type {Change,CranePosition,World} from '../src/components/reflejo/network/types';
import {ROOM_VERSION} from '../src/components/reflejo/network/wire';

const parts=buildCity().parts;
function setup(id:CraneId){
 const ground=new Ground(parts);
 const {x,z}=cranes[id].console;
 const body=bodyAt(x,z);
 const messages:Change[]=[];
 const flying:{id:number;velocity:Vector3;position:Vector3;local:boolean}[]=[];
 const drawing=new Map<number,Vector3>();
 const speech:string[]=[];
 const workshop={
  detach:(o:Piece)=>!!ground.set(o.id,true),
  hurl:(o:Piece,p:Vector3,v:Vector3,local:boolean)=>{flying.push({id:o.id,position:p.clone(),velocity:v.clone(),local})},
  carrying:false,
 };
 const controls=gantries({ground,body,blocks:{update:(o,m)=>{
  if(m)drawing.set(o.id,new Vector3().setFromMatrixPosition(m));
  else drawing.delete(o.id);
 }},workshop,send:c=>messages.push(c),notify:s=>speech.push(s),sound:{hit(){}}});
 let time=0;
 function step(n=1,turn=0,lift=0){
  for(let i=0;i<n;i++){
   controls.control(1/90,turn,lift);
   controls.update(1/90,time+=1/90);
  }
 }
 function world(value:CranePosition,quiet=false){
  const w:World={version:ROOM_VERSION,broken:[],bridge:0,revision:1,cranes:{[id]:value}};
  controls.sync(w,quiet);
 }
 function packet(){
  const c=messages.at(-1);
  assert.ok(c?.kind==='crane'&&c.id===id);
  return c;
 }
 return {ground,body,controls,workshop,world,messages,flying,speech,drawing,packet,step};
}
for(const id of ['este','oeste'] as const){
 test(id+' · operator, safety interlock, travel and emergency release on a broken hook',()=>{
  const {ground,body,workshop,controls,packet,drawing,step,flying,speech}=setup(id);
  const c=controls;
  assert.equal(c.station(),id);
  body.grounded=false;assert.equal(c.use(),false);body.grounded=true;
  workshop.carrying=true;c.use();assert.equal(c.current,undefined);workshop.carrying=false;
  assert.ok(c.use());assert.equal(c.current,id);assert.ok(c.panel()?.ready);
  c.trigger();
  const part=ground.pieces[packet().load!];
  assert.ok(part.dead&&cargoAt(id,part)&&c.hands?.hold);
  step(340,1,1);
  assert.equal(c.panel()?.turn,-1);assert.equal(c.panel()?.lift,1);
  const hook=positionOfHook(id,{turn:-1,hoist:1},new Vector3());
  assert.equal(hook.y,craneTravel.eye+craneTravel.up);
  hook.y-=.385+part.part.h*.5;
  assert.ok(drawing.get(part.id)!.distanceTo(hook)<1e-6);
  const steel=ground.pieces.find(o=>o.part.crane===id&&o.part.hook)!;
  steel.dead=true;
  step(40);
  assert.equal(flying.length,1);assert.equal(flying[0].local,true);
  assert.equal(packet().load,undefined);assert.equal(c.current,undefined);
  assert.ok(!drawing.has(part.id));assert.match(speech.at(-1)!,/Repara/);
  steel.dead=false;
  assert.ok(c.use());
  body.z+=4;step();assert.equal(c.current,undefined);
 });
 test(id+' · synchronized throw and late join never replays an old shot',()=>{
  const a=setup(id),b=setup(id);
  a.controls.use();a.controls.trigger();
  const load=a.packet().load!;
  b.ground.set(load,true);
  b.world(a.packet(),true);
  a.step(83,-1,1);b.step(83);
  a.controls.trigger(true);b.world(a.packet());
  assert.equal(a.packet().throw,true);
  assert.equal(a.flying.length,1);assert.equal(b.flying.length,1);
  assert.ok(a.flying[0].local&&!b.flying[0].local);
  assert.ok(a.flying[0].velocity.length()>9);
  assert.ok(a.flying[0].position.distanceTo(b.flying[0].position)<1e-5);
  assert.ok(a.flying[0].velocity.distanceTo(b.flying[0].velocity)<1e-5);
  b.world(a.packet());b.world(a.packet(),true);b.step(5);
  assert.equal(b.flying.length,1);
  assert.equal(b.messages.length,0);
 });
 test(id+' · repair releases an unattended magnet exactly once without spawning a duplicate',()=>{
  const {controls,packet,ground,flying,messages,step,drawing}=setup(id);
  controls.use();controls.trigger();step(50);
  const load=packet().load!;
  controls.leave();const count=messages.length;
  ground.set(load,false);step(40);
  assert.equal(messages.length,count+1);
  assert.equal(packet().load,undefined);
  assert.ok(!ground.pieces[load].dead);
  assert.equal(flying.length,0);
  assert.ok(!drawing.has(load));
 });
}
