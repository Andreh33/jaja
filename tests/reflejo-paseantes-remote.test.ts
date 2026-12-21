import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {Ground} from '../src/components/reflejo/ground';
import {paseantes,type CrowdHit} from '../src/components/reflejo/paseantes';
import {compactHit,StreetInbox,validHit} from '../src/components/reflejo/network/street';
import {traffic} from '../src/components/reflejo/paseantes/traffic';
import {routes} from '../src/components/reflejo/paseantes/routes';
import type {instrument} from '../src/components/reflejo/sound';

function client(mobile:boolean){
 const scene=new Scene(),ground=new Ground([]);
 const camera=new PerspectiveCamera(65,1,.05,480);
 const {body}=routes(ground).people[0];
 const target=new Vector3(body.x,body.y+1.23,body.z);
 camera.position.copy(target);camera.position.z+=4;
 camera.lookAt(target);
 const cues:string[]=[],sent:CrowdHit[]=[];
 const sound={enabled:true,step(){},emit(name:string){cues.push(name)}};
 const crowd=paseantes(scene,ground,mobile,sound as unknown as ReturnType<typeof instrument>);
 let time=0;
 function frames(n:number,war=false){
  for(let i=0;i<n;i++)crowd.update(1/60,time+=1/60,camera,0,.4,war);
 }
 function sight(x:number,y:number,z:number){
  return crowd.trace(new Vector3(x,y,z+1.6),new Vector3(0,0,-1),3.2);
 }
 crowd.onHit(hit=>sent.push(hit));
 crowd.update(0,0,camera,0,.4,false);
 return {crowd,target,cues,sent,frames,sight};
}

test('Both clients receive a single strike, play the launch and can hit the walker in flight without echo',()=>{
 const a=client(false),b=client(true);
 try{
  b.frames(95);
  assert.equal(a.crowd.impact(a.target,.42,.9,new Vector3(0,0,-1)),1);
  assert.equal(a.sent.length,1);
  const event=a.sent[0];
  assert.equal(event.id,0);
  assert.ok(event.vy>5&&event.vz< -4);
  assert.ok(Math.abs(event.y+event.dy-a.target.y)<.2);
  const packet={by:'desktop',seq:7,at:0,hits:[compactHit(event)]};
  const inbox=new StreetInbox();
  let launched=0;
  for(let i=0;i<3;i++)inbox.accept([packet],false,hit=>{
   assert.ok(b.crowd.remoteHit(hit));
   launched++;
  });
  assert.equal(launched,1);
  assert.equal(b.crowd.remoteHit({...packet.hits[0]}),false);
  assert.equal(b.sent.length,0);
  assert.equal(b.cues.filter(cue=>cue==='vault').length,1);
  assert.ok(Number.isFinite(b.sight(event.x,event.y+1.12,event.z)));
  a.frames(8);b.frames(8);
  const air=new Vector3(event.x+event.vx*.12,event.y+1+event.vy*.12,event.z+event.vz*.12);
  for(const peer of [a,b]){
   assert.ok(Number.isFinite(peer.sight(air.x,air.y,air.z)));
  }
  assert.equal(b.crowd.impact(air,.68,.95,new Vector3(1,0,0)),1);
  assert.equal(b.sent.length,1);
  assert.equal(b.sent[0].id,event.id);
  assert.ok(b.sent[0].y>event.y+.3);
  assert.ok(a.crowd.remoteHit(compactHit(b.sent[0])));
  assert.equal(a.sent.length,1);
  a.frames(12);b.frames(12);
  assert.equal(a.sent.length,1);
  assert.equal(b.sent.length,1);
 }finally{
  a.crowd.dispose();b.crowd.dispose();
 }
});

test('Invalid, duplicate, hidden and late impacts are ignored, reset clears duplicate state',()=>{
 const {crowd,frames,sent,target}=client(false);
 const event:CrowdHit={id:0,x:target.x,y:0,z:target.z,yaw:0,vx:3,vy:9,vz:6,dx:0,dy:.8,dz:0};
 for(const fields of [{id:1.2},{id:500},{vx:Infinity},{x:NaN},{z:900},{dy:8},{vy:1e6},{yaw:NaN}]){
  assert.equal(crowd.remoteHit({...event,...fields}),false);
 }
 frames(1,true);
 assert.equal(crowd.remoteHit(event),false);
 frames(1);
 assert.ok(crowd.remoteHit(event));
 crowd.reset();
 assert.ok(crowd.remoteHit(event));
 assert.equal(sent.length,0);
 crowd.reset();
 assert.equal(crowd.impact(target,.42,.9),1);
 assert.equal(sent.length,1);
 crowd.reset();
 crowd.onHit();
 assert.equal(crowd.impact(target,.42,.9),1);
 assert.equal(sent.length,1);
 crowd.dispose();
 assert.equal(crowd.remoteHit(event),false);
});

test('Only the driver resolves a vehicle strike. A delayed replica cannot launch the same body twice',()=>{
 const ground=new Ground([{x:-3,y:.62,z:0,w:1.8,h:1,d:4,surface:'steel',color:'#abc',automobile:'school',ry:Math.PI*.5}]);
 const walker=routes(ground).people[0];
 Object.assign(walker.body,{x:0,y:0,z:0});
 const flow=traffic(ground);
 const chassis=ground.pieces[0];
 let count=0;
 function step(x:number,time:number,driver:number){
  chassis.matrix.setPosition(x,.62,0);
  flow.sample(.05);
  flow.collide(.05,time,[walker],()=>{count++},id=>id===driver);
 }
 step(-2,1,-1);
 assert.equal(count,0);
 flow.suppress(walker,1.02);
 step(-1,1.05,0);
 assert.equal(count,0);
 step(0,2,0);
 assert.equal(count,1);
 step(1,2.05,0);
 assert.equal(count,1);
});

test('Every member of the 130-person cast can be addressed, compacted and struck by a peer',()=>{
 const a=client(false),b=client(true);
 try{
  const {people}=routes(new Ground([]));
  for(const p of people){
   const {x,y,z}=p.body;
   a.crowd.impact(new Vector3(x,y+1.14,z),.35,1,new Vector3(0,0,-1));
  }
  assert.equal(people.length,130);
  assert.equal(new Set(a.sent.map(h=>h.id)).size,people.length);
  for(const hit of a.sent){
   const packet=compactHit(hit);
   assert.ok(validHit(packet));
   assert.ok(b.crowd.remoteHit(packet));
  }
  assert.equal(b.sent.length,0);
 }finally{
  a.crowd.dispose();b.crowd.dispose();
 }
});
