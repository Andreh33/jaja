import test,{type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {bromas} from '../src/components/reflejo/bromas';
import {wall,townHall,flight,hideSpot} from '../src/components/reflejo/bromas/space';
import {type Prank} from '../src/components/reflejo/bromas/protocol';
import {Arena,validTurns} from '../src/components/reflejo/network/arena';
import type {RoomClient} from '../src/components/reflejo/network/types';
import {world} from '../src/components/reflejo/casa/plan';

function friends(t:TestContext,hasWall=false){
  let time=1800000005000;
  const ids=['a'.repeat(24),'b'.repeat(24)];
  const bodies=[bodyAt(-1,-93),bodyAt(1,-93)];
  const ground=new Ground(hasWall?[{x:0,z:-95.55,y:2,w:8,d:.24,h:4,surface:'stone',color:'#ecd9b1'}]:[]);
  const players=ids.map((id,i)=>{
    const scene=new Scene(),camera=new PerspectiveCamera();
    const arena=new Arena(),messages:string[]=[],voices:string[]=[];
    const driver={
      driving:false,inTrunk:false,
      vehicle:undefined as {id:number;x:number;y:number;z:number;yaw:number;speed:number;steer:number;lights:number}|undefined,
      locked:false,
      hideKeys(id?:number){this.locked=id!==undefined;return true},
      prankCar(){return {id:24,owner:ids[1],trunk:true}},
      boardTrunk(){this.inTrunk=true;return true},exit(){this.inTrunk=false},
    };
    const peer=1-i;
    const room={
      playerId:id,serverTime:()=>time,
      sample:()=>[{id:ids[peer],seat:peer,online:true,pose:bodies[peer]}],
      play:(p:Prank)=>arena.send(p)
    } as unknown as RoomClient;
    const actions=bromas({room:()=>room,body:bodies[i],ground,scene,camera,driver,talk:c=>voices.push(c),notify:s=>messages.push(s)});
    t.after(()=>actions.dispose());
    return {scene,arena,camera,driver,actions,messages,voices,body:bodies[i]};
  });
  const flush=()=>{
    for(const [i,sender] of players.entries()){
      const receiver=players[1-i];
      const data=sender.arena.request();
      if(!data)continue;
      receiver.arena.receive({id:ids[i],seat:i,connection:'seat'+i},data);
      sender.arena.ack(data);
      for(const {from,seat,event} of receiver.arena.read()??[]){
        if(event.kind==='broma')receiver.actions.receive(from,seat,event);
      }
    }
  };
  function advance(ms:number){
    time+=ms;
    for(const p of players)p.actions.step(ms/1000,true);
  }
  return {a:players[0],b:players[1],advance,flush,ground};
}
test('Both people agree to a wedding at the town hall and see the celebration',t=>{
  const {a,b,flush}=friends(t);
  assert.equal(a.actions.panel().candidate,1);
  a.actions.act('ask');flush();
  assert.equal(b.actions.panel().incoming,0);
  assert.equal(a.actions.panel().partner,undefined);
  b.actions.act('yes');flush();
  assert.equal(a.actions.panel().partner,1);
  assert.equal(b.actions.panel().partner,0);
  for(const p of [a,b]){
    assert.ok(p.scene.getObjectByName('Alianzas'));
    assert.equal(p.voices.at(-1),'married');
  }
  assert.ok(townHall({x:3439.071,y:1,z:-666}));
  assert.ok(townHall({x:2694.42,y:1,z:895.11}));
  assert.ok(townHall({x:6178.31,y:1,z:3035.54}));
  assert.equal(townHall({x:50,y:0,z:30}),'');
});
test('A proposal can be declined or can expire, without creating a wedding',t=>{
  const {a,b,flush,advance}=friends(t);
  a.actions.act('ask');flush();
  b.actions.act('no');flush();
  assert.equal(a.actions.panel().proposed,undefined);
  assert.equal(a.actions.panel().partner,undefined);
  advance(3000);a.actions.act('ask');flush();
  advance(31000);b.actions.act('yes');flush();
  assert.equal(a.actions.panel().partner,undefined);
  assert.equal(b.actions.panel().partner,undefined);
});
test('A stopped car recovers its keys on foot. Timeout and cooldown protect the driver.',t=>{
  const {a,b,flush,advance,ground}=friends(t);
  const car=b.driver.vehicle={id:24,x:1,y:0,z:-93,yaw:0,speed:0,steer:0,lights:0};
  b.driver.driving=true;
  a.actions.act('keys');flush();
  assert.equal(b.driver.locked,true);
  assert.ok(b.scene.getObjectByName('Llaves escondidas'));
  b.driver.driving=false;
  const spot=hideSpot(ground,car,24)!;
  Object.assign(b.body,spot);
  advance(500);flush();
  assert.equal(b.driver.locked,false);
  assert.equal(b.scene.getObjectByName('Llaves escondidas'),undefined);
  Object.assign(b.body,{x:1,y:0,z:-93});b.driver.driving=true;
  advance(3000);a.actions.act('keys');flush();
  assert.equal(b.driver.locked,false);
  advance(61000);a.actions.act('keys');flush();
  assert.equal(b.driver.locked,true);
  advance(21000);assert.equal(b.driver.locked,false);
});
test('Thrown eggs stain a real wall, the bell starts a timed escape and both are seen by a friend',t=>{
  const {a,b,flush,advance,ground}=friends(t,true);
  a.actions.act('egg');flush();advance(400);
  for(const p of [a,b]){
    assert.ok(p.scene.getObjectByName('Clara y yema')?.visible);
    assert.ok(p.voices.includes('egg'));
  }
  a.actions.act('bell');flush();
  assert.ok(b.voices.includes('bellPrank'));
  a.body.x+=14;advance(2700);
  assert.match(a.actions.panel().message,/escapado/);
  const door=world(0,5.5,12);
  const hit=wall(ground,{...door,y:0},new Vector3(0,0,-1),true);
  assert.ok(hit);
  advance(21000);
  assert.equal(a.scene.getObjectByName('Clara y yema'),undefined);
});
test('Longest fridge throw wins. Walls stop the flight and both clients agree',t=>{
  const {a,b,flush,advance}=friends(t);
  a.camera.rotation.x=.37;
  b.camera.rotation.x=-.5;
  a.actions.act('fridge');b.actions.act('fridge');flush();
  assert.ok(b.scene.getObjectByName('Precios Locos · Frigorífico'));
  advance(4300);
  const left=a.actions.panel().records,right=b.actions.panel().records;
  assert.equal(left.length,2);
  assert.equal(left[0].player,'Tú');
  assert.equal(right[0].player,'J1');
  assert.deepEqual(left.map(r=>r.best),right.map(r=>r.best));
  const short=flight(friends(t,true).ground,a.body,new Vector3(0,0,-1),1)!;
  assert.ok(short.start.z-short.end.z<=2.1);
  advance(120000);
  assert.equal(b.actions.panel().records.length,0);
});
test('The arena rejects fabricated distances and unrelated fields',()=>{
  const base={kind:'broma',action:'fridge',at:10,start:{x:1,y:2,z:3},end:{x:12,y:.5,z:3},angle:0,duration:1};
  assert.ok(validTurns([{seq:1,event:base}]));
  for(const extra of [{end:{x:120,y:0,z:0}},{duration:.01},{angle:NaN},{other:true},{start:null},{action:'yes'},{action:'drive'}]){
    assert.equal(validTurns([{seq:1,event:{...base,...extra}}]),false);
  }
});

test('Simultaneous proposals lead to one ceremony and one decision',t=>{
  const {a,b,flush}=friends(t);
  a.actions.act('ask');b.actions.act('ask');flush();
  assert.equal(a.actions.panel().proposed,1);
  assert.equal(a.actions.panel().incoming,undefined);
  assert.equal(b.actions.panel().proposed,undefined);
  assert.equal(b.actions.panel().incoming,0);
  b.actions.act('yes');flush();
  assert.equal(a.actions.panel().partner,1);
  assert.equal(b.actions.panel().partner,0);
});
test('Keys cannot be hidden on another street and arbitrary events do not stain walls',t=>{
  const {a,b,flush,advance}=friends(t,true);
  b.driver.vehicle={id:24,x:1,y:0,z:-93,yaw:0,speed:0,steer:0,lights:0};
  b.driver.driving=true;
  a.body.x+=50;a.actions.act('keys');flush();
  assert.equal(b.driver.locked,false);
  b.actions.receive('a'.repeat(24),0,{kind:'broma',action:'egg',at:1800000005000,start:{x:1,y:1,z:-94},end:{x:2,y:1,z:-96},angle:0,duration:.3});
  advance(500);
  assert.equal(b.scene.getObjectByName('Clara y yema'),undefined);
});
