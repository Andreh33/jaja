import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {district} from '../src/components/reflejo/expansion';
import {mouth,waterAt} from '../src/components/reflejo/geography';
import {bodyAt,Ground,works} from '../src/components/reflejo/ground';
import {routes} from '../src/components/reflejo/paseantes/routes';
import {walks} from '../src/components/reflejo/paseantes/route-map';
import {populate,type Walker} from '../src/components/reflejo/paseantes/route-cast';
import {unsafeCrossing} from '../src/components/reflejo/paseantes/route-steer';
import {traffic} from '../src/components/reflejo/paseantes/traffic';

const world=new Ground([...district().parts,...works()]);
const camera=new PerspectiveCamera();
camera.position.set(0,1.63,9);

test('Every pavement leg fits a standing body, including kerbs, the quay and mountain paths',()=>{
 const body=bodyAt();
 let total=0,crossings=0;
 for(const {stops} of walks){
  for(let i=1;i<stops.length;i++){
   const [x,z,a]=stops[i-1],[u,v,b]=stops[i];
   const length=Math.hypot(u-x,v-z);
   assert.ok(length>0);
   total+=length;
   const cross=a==='kerb'&&b==='kerb';
   if(cross)crossings++;
   const n=Math.ceil(length/.085);
   for(let j=0;j<=n;j++){
    body.x=x+(u-x)*j/n;body.z=z+(v-z)*j/n;
    const floor=world.floor(body.x,body.z);
    const y=world.footHeight(body.x,body.z,floor);
    if(j)assert.ok(Math.abs(y-body.y)<.2);
    body.y=y;
    assert.ok(!waterAt(body.x,body.z)&&!mouth(body.x,body.z));
    assert.ok(world.safe(body,true),'blocked at '+body.x+', '+body.z);
    if(!cross&&j%6===0)assert.notEqual(world.floorSound(body.x,body.z,y),'asphalt','asphalt at '+body.x+', '+body.z);
   }
  }
 }
 assert.ok(total>2000&&crossings>=20);
});

test('Local simulation preserves body identity, pauses with the clock and resets deterministically',()=>{
 const sim=routes(world);
 const initial=structuredClone(sim.people);
 const bodies=sim.people.map(p=>p.body);
 const identities=sim.people.slice();
 assert.ok(sim.people.length>=100&&sim.people.length<=130);
 for(const [id,p] of sim.people.entries()){
  assert.equal(p.id,id);
  assert.ok(p.scale>=.93&&p.scale<=1.09&&world.safe(p.body,true));
  assert.ok(Math.hypot(p.body.x,p.body.z-9)>2);
  for(const other of sim.people.slice(0,id)){
   assert.ok(Math.hypot(p.body.x-other.body.x,p.body.z-other.body.z)>1.1);
  }
 }
 sim.update(0,1,camera);
 assert.deepEqual(sim.people,initial);
 for(let i=0;i<60;i++)sim.update(1/30,i/30,camera);
 assert.ok(sim.people.some(p=>p.distance>1));
 assert.ok(sim.people.filter(p=>Math.hypot(p.body.x,p.body.z-9)>120).every(p=>!p.distance));
 sim.reset();
 assert.deepEqual(sim.people,initial);
 for(const [id,p] of sim.people.entries()){
  assert.equal(p,identities[id]);assert.equal(p.body,bodies[id]);
 }
});

test('A mixed crowd yields, pauses and speaks in turns without clipping the city or other walkers',()=>{
 const sim=routes(world,traffic(world).cars);
 const [first,second]=sim.people;
 let voiceA=0,voiceB=0;
 let resting=0,walking=0;
 const old=sim.people.map(p=>({...p.body}));
 for(let i=0;i<900;i++){
  const dt=i%4===0?1/18:1/30;
  sim.update(dt,i/26,camera);
  if(i<130){
   voiceA=Math.max(voiceA,first.talk);
   voiceB=Math.max(voiceB,second.talk);
  }
  for(const p of sim.people){
   const b=p.body,a=old[p.id];
   assert.ok(Math.abs(Math.hypot(b.x-a.x,b.z-a.z)-p.speed*dt)<1e-6||Math.hypot(b.x,b.z-9)>=105);
   Object.assign(a,b);
   assert.ok(p.talk>=0&&p.talk<=1&&Math.abs(p.look)<1);
   if(i%15)continue;
   assert.ok(world.safe(b,true));
   assert.ok(!waterAt(b.x,b.z));
   for(let j=0;j<p.id;j++){
    const q=sim.people[j].body;
    assert.ok((q.x-b.x)**2+(q.z-b.z)**2>.45);
   }
   if(Math.hypot(b.x,b.z-9)<60){
    if(p.speed>.3)walking++;else resting++;
   }
  }
 }
 assert.ok(voiceA>.6&&voiceB>.6);
 assert.ok(walking>resting&&resting>walking*.05);
});

test('People interrupt a conversation to flee, leaving a stunned body to the physics simulation',()=>{
 const sim=routes(world);
 const [a,b]=sim.people;
 const point={x:(a.body.x+b.body.x)*.5,y:1,z:(a.body.z+b.body.z)*.5};
 const gap=()=>Math.hypot(a.body.x-point.x,a.body.z-point.z);
 b.stunned=true;
 const frozen=structuredClone(b);
 sim.startle(point,7);
 let peak=0;
 for(let i=0;i<60;i++){
  sim.update(1/30,i/30,camera);
  peak=Math.max(peak,a.speed);
 }
 assert.ok(gap()>3&&peak>1.95&&a.talk<.01);
 assert.deepEqual(b,frozen);
 b.stunned=false;
 b.body.x=-8.9;b.body.z=1.6;
 const landing=structuredClone(b.body);
 const before=b.distance;
 sim.resume(b);
 sim.update(.03,2.03,camera);
 assert.deepEqual(b.body,landing);
 assert.equal(b.distance,before);
 for(let i=0;i<90;i++)sim.update(1/30,2.03+i/30,camera);
 assert.ok(b.distance>1&&world.safe(b.body,true));
});

test('A pedestrian at the kerb predicts an approaching car, then accepts a clear crossing',()=>{
 const cast:Walker[]=[];
 populate(world,cast);
 const w=cast[0];
 w.stops=[[0,-71,'kerb'],[0,-81,'kerb']];w.to=1;w.dir=1;
 w.person.body=bodyAt(0,-71);w.pace=1.45;
 const car={id:1,x:-27,y:.5,z:-76,yaw:Math.PI*.5,vx:9,vz:0,width:1.75,length:4.22,active:true};
 assert.equal(unsafeCrossing(w,[car]),true);
 car.vx=-9;
 assert.equal(unsafeCrossing(w,[car]),false);
 car.vx=9;car.active=false;
 assert.equal(unsafeCrossing(w,[car]),false);
});

test('After landing on a low obstacle, feet stay supported to the edge and descend under gravity',()=>{
 const ground=new Ground([{x:-7,y:.64,z:2,w:1.75,h:1.28,d:2.6,surface:'stone',color:'#ffffff'}]);
 const sim=routes(ground),p=sim.people[0];
 Object.assign(p.body,bodyAt(-7,2,1.28));
 p.yaw=Math.PI*.5;
 sim.resume(p);
 let airborne=false;
 for(let i=0;i<180;i++){
  const y=p.body.y;
  sim.update(1/60,i/60,camera);
  airborne||=!p.body.grounded;
  assert.ok(ground.safe(p.body,true));
  assert.ok(Math.abs(y-p.body.y)<.16);
 }
 assert.ok(airborne);
 assert.ok(p.body.grounded&&p.body.y<.1&&p.distance>2);
});
