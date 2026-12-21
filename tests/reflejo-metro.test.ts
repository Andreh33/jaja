import test from 'node:test';
import assert from 'node:assert/strict';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {Frame} from '../src/components/reflejo/city/kit';
import {undergroundStation} from '../src/components/reflejo/station';
import {metro,departure} from '../src/components/reflejo/metro';
import {subwayCar} from '../src/components/reflejo/metro-tags';
import {booking} from '../src/components/reflejo/fare';

function setup(){
 const f=new Frame({parts:[],places:[]});
 undergroundStation(f);
 const ground=new Ground(f.city.parts);
 const sounds:string[]=[];
 const sound={emit(cue:string){sounds.push(cue)},hit(){},note(){}};
 const train=metro(ground,{update(){}},sound);
 const fare=booking(ground,[...f.city.places,{id:'faro',x:0,z:93,yaw:0,name:'Faro',zone:'Ría',hint:''}],sound,()=>{});
 return {ground,train,fare,sounds};
}

test('Both trains dwell at three stops, depart with doors shut and return in the same epoch phase',()=>{
 for(const index of [0,1]){
  const stops=new Set<number>();
  for(let t=0;t<68000;t+=50){
   const state=departure(t,index);
   assert.deepEqual(departure(t+68000*20000,index).stage,state.stage);
   if(state.open)stops.add(state.x);
   if(departure(t+1,index).x!==state.x)assert.equal(state.open,0);
   assert.ok(Math.abs(state.x)<=44);
  }
  assert.deepEqual([...stops].sort((a,b)=>a-b),[-44,0,44]);
 }
});

test('Board at the open door, ride 44 m, punch a ticket and exit onto the next platform',()=>{
 const {ground,train,fare,sounds}=setup();
 const b=bodyAt(5.35,-116.5,-10.544);
 train.update(19000,b);
 const gate=ground.pieces.find(o=>o.part.text?.startsWith('BILLETES'))!.part;
 assert.ok(fare.use(bodyAt(gate.x,gate.z+1.276,-5.4)));
 for(let i=0;i<110;i++){
  b.vz=-2.39;
  train.update(19000+i*1000/60,b);ground.advance(b,1/60);
 }
 assert.ok(Math.abs(b.z+120.88)<.05,JSON.stringify(b));
 b.vz=0;
 for(let t=21000;t<=36000;t+=50){
  train.update(t,b);
  ground.advance(b,1/60);
  assert.ok(ground.safe(b,true),JSON.stringify({t,b}));
 }
 assert.ok(Math.abs(b.x-49.35)<.001,JSON.stringify(b));
 assert.equal(fare.cue(b),'Picar billete');
 assert.ok(sounds.includes('door')&&sounds.includes('train'));
 for(let i=0;i<110;i++){
  b.vz=2.39;
  train.update(36000+i*1000/60,b);ground.advance(b,1/60);
 }
 assert.ok(Math.abs(b.z+116.5)<.05,JSON.stringify(b));
});

test('Carriage solids, damaged parts and the spatial index follow the same live pose',()=>{
 const {ground,train}=setup();
 const b=bodyAt(5.35,-118.4,-10.544);
 train.update(24900,b);
 for(let i=0;i<75;i++){b.vz=-2.4;ground.advance(b,1/60)}
 assert.ok(b.z> -119.2,JSON.stringify(b));
 const doors=ground.pieces.filter(o=>subwayCar.get(o.part)?.leaf);
 assert.equal(doors.length,48);
 const o=doors[0];
 const x=o.matrix.elements[12];
 ground.set(o.id,true);
 train.update(41900,b);
 assert.ok(o.dead);
 assert.ok(Math.abs(o.matrix.elements[12]-x-44)<.001);
 ground.set(o.id,false);
 assert.ok(ground.local(o.matrix.elements[12],o.part.z,.1).includes(o));
 assert.ok(!ground.local(x,o.part.z,.1).includes(o));
});

test('Closing doors do not pin passengers or drag people waiting on the platform',()=>{
 for(const delta of [1.32,1.58,2.13]){
  const {ground,train}=setup();
  const b=bodyAt(5.35,-116.5,-10.544);
  train.update(19000,b);
  Object.assign(b,bodyAt(5.35,-120.88+delta,-10.214));
  for(let t=23000;t<=36000;t+=100){
   train.update(t,b);
   ground.advance(b,1/60);
   assert.ok(ground.safe(b),JSON.stringify({delta,t,b}));
  }
  assert.ok(Math.abs(b.x-(delta<1.46?49.35:5.35))<.001,JSON.stringify({delta,b}));
 }
});

test('A late arrival inside a carriage keeps the room position and rides back on line two',()=>{
 const {train,ground}=setup();
 const b=bodyAt();
 train.update(1000,b);
 Object.assign(b,bodyAt(0,-140.41,-10.214));
 train.update(7000,b);
 assert.ok(Math.abs(b.x)<.001);
 for(let t=7100;t<=24000;t+=100){
  train.update(t,b);
  assert.ok(ground.safe(b,true));
 }
 assert.ok(Math.abs(b.x+44)<.001,JSON.stringify(b));
});
