import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { createRoomService } from '../src/lib/reflejo-red/service';
import { type RoomReply } from '../src/components/reflejo/network/wire';

import { Group, PerspectiveCamera, Vector3 } from 'three';
import { figure } from '../src/components/reflejo/figures';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { cruise } from '../src/components/reflejo/vehicles/cruise';
import { trafficSize } from '../src/components/reflejo/vehicles/traffic-physics';
import { phase } from '../src/components/reflejo/network/show';
import { Fleet } from '../src/components/reflejo/network/fleet';
import type { Boarding, Occupant, RoomClient, Vehicle } from '../src/components/reflejo/network/types';
import type { Peer } from '../src/components/reflejo/network/wire';
import { showroomSlots } from './reflejo-model-slots';

const invite = 'e'.repeat(48);
const pose = { x: 0, y: 1.65, z: 8, yaw: Math.PI, pitch: 0, action: 0 };
const avatar = { kind: 2, color: 3 };
const guest = (i: number) => ({
  token: i.toString(16).padStart(64, '0'),
  connection: i.toString(16).padStart(24, '0'),
  ip: '192.0.2.1',
});
function entrance(i: number, action = 'join') {
  return { action, invite, pose, avatar, rtc: true, connection: guest(i).connection };
}

function fixture(t: { after(f: () => void): void }) {
  // Explicit local databases only. Do not import the application's production db.
  const client = createClient({ url: ':memory:' });
  t.after(() => client.close());
  let now = 1_800_000_000_000;
  const service = createRoomService(client, () => now);
  const connect = (i: number, action = 'join') => service(entrance(i, action), guest(i)) as Promise<RoomReply>;
  const sync = (id: string, i: number, frame: number, options = {}) =>
    service({ action: 'sync', connection: guest(i).connection, id, revision: 0, frame, ...options }, guest(i)) as Promise<RoomReply>;
  const wait = (ms: number) => { now += ms; };
  return { service, connect, sync, wait, client };
}

const car={id:12,x:1,y:1,z:8,yaw:0,speed:0,steer:0,lights:0};
test('Sierra · four passengers share a car and only one drives', async t=>{
  const {connect,sync,wait}=fixture(t);
  const {id,playerId:driver}=await connect(1,'create');
  const friends=await Promise.all([2,3,4,5].map(i=>connect(i)));
  await sync(id,1,1,{drive:{kind:'take',car,places:4,tick:1}});
  const cabin={car:12,driver,places:4};
  await Promise.all([2,3,4,5].map(i=>sync(id,i,1,{cabin})));
  const party=(await sync(id,1,2,{drive:{kind:'drive',car:{...car,speed:20},tick:2}})).vehicles![0];
  assert.equal(party.driver,driver);
  assert.deepEqual(new Set(party.passengers!.map(p=>p.id)),new Set(friends.map(f=>f.playerId)));
  assert.deepEqual(new Set(party.passengers!.map(p=>p.seat)),new Set([1,2,3,4]));
  const leaving=(await sync(id,2,2,{cabin:null})).vehicles![0];
  assert.equal(leaving.passengers?.length,3);
  assert.equal((await sync(id,2,3,{cabin})).vehicles![0].passengers?.length,3,'moving car');
  const parked=(await sync(id,1,3,{drive:{kind:'park',car,tick:3}})).vehicles![0];
  assert.equal(parked.passengers,undefined);
  assert.equal((await sync(id,1,4,{drive:{kind:'take',car,places:4,tick:4}})).vehicles![0].passengers,undefined,'new trip');
  assert.equal((await sync(id,2,4,{cabin})).vehicles![0].passengers?.length,1);
  wait(7100);
  assert.equal((await sync(id,2,5)).vehicles![0].passengers,undefined);
});
test('Passengers cannot sit on the driver, override a locked car, board from afar or exceed capacity',async t=>{
  const {connect,sync}=fixture(t);
  const {id,playerId:driver}=await connect(1,'create');
  await connect(2);await connect(3);
  const cabin={car:12,driver,places:4};
  await sync(id,1,1,{drive:{kind:'take',car:{...car,lockedBy:driver},places:1,tick:1}});
  assert.equal((await sync(id,2,1,{cabin})).vehicles![0].passengers,undefined);
  await sync(id,1,2,{drive:{kind:'drive',car,tick:2}});
  assert.equal((await sync(id,1,3,{cabin})).vehicles![0].passengers,undefined);
  await sync(id,2,2,{pose:{...pose,x:105}});
  assert.equal((await sync(id,2,3,{cabin})).vehicles![0].passengers,undefined);
  await sync(id,2,4,{pose});
  const first=(await sync(id,2,5,{cabin})).vehicles![0];
  assert.equal(first.passengers?.length,1);
  assert.deepEqual((await sync(id,3,1,{cabin})).vehicles![0].passengers,first.passengers);
});


test('Vacated seat is never reassigned twice after a network interruption',async t=>{
  const {connect,sync,wait}=fixture(t);
  const {id,playerId:driver}=await connect(1,'create');
  await connect(2);
  const replacement=await connect(3);
  const cabin={car:12,driver,places:4};
  await sync(id,1,1,{drive:{kind:'take',car,places:1,tick:1}});
  await sync(id,2,1,{pose:{...pose,x:105}});
  const riders=(await sync(id,2,2,{cabin,pose})).vehicles![0].passengers;
  assert.equal(riders?.length,1,'boarding uses current pose');
  wait(4500);
  await sync(id,1,2,{drive:{kind:'drive',car,tick:2}});
  wait(3300);
  const next=(await sync(id,3,1,{cabin})).vehicles![0].passengers;
  assert.deepEqual(next,[{id:replacement.playerId,seat:1}]);
  assert.deepEqual((await sync(id,2,3,{pose})).vehicles![0].passengers,next);
});

test('Moving Sierra · a passenger follows the driver, sees the others and cannot steer or exit at speed',async t=>{
  const traffic=showroomSlots[10];
  const ground=new Ground([{...trafficSize(traffic),x:0,z:0,traffic,automobile:'occasion',fixed:true,surface:'steel',color:'#386491'}]);
  ground.extension={blocked:()=>false,roof:()=>0};
  const body=bodyAt(-2,0);
  const state:Vehicle={...car,id:0,x:0,y:0,z:0,driver:'friend'};
  const messages:string[]=[];
  let controlled=0;
  let boardings=0;
  const room={
    playerId:'me',driving:null,vehicles:()=>[state],
    park(){controlled++},drive(){controlled++},takeVehicle(){controlled++},
    async board(request:Boarding|null){
      if(request){
        if(request.trunk){state.passengers=[{id:'me',seat:5}];return 5}
        assert.deepEqual(request,{car:0,driver:'friend',places:4});
        state.passengers=[{id:'me',seat:1}];
        boardings++;
        return 1;
      }
      state.passengers=[];
      return 0;
    },
  } as unknown as RoomClient;
  const api=cruise({ground,body,blocks:{} as Parameters<typeof cruise>[0]['blocks'],active:()=>true,
    room:()=>room,changed(){},notify:s=>messages.push(s),
    sound:{hit(){},motor(){},emit(){}},ride:{motion:()=>undefined,pose(){},reset(){}}});
  t.after(()=>api.dispose());
  const dt=1/60;
  api.network(0,dt);
  assert.equal(api.prompt(),'Subir de copiloto');
  assert.ok(api.enter());
  assert.ok(api.enter());
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(boardings,1);
  assert.equal(api.passenger,'Copiloto');
  assert.equal(api.drivingId,undefined);
  assert.equal(api.vehicle,undefined);
  state.passengers!.push({id:'right',seat:2},{id:'left',seat:3},{id:'middle',seat:4});
  state.z=16;state.speed=12;
  api.network(1000,dt);
  api.step(dt,1,1,true);
  api.frame(dt,true);
  const seatPosition=(id?:string)=>{
    const root=new Group();
    let passenger=false;
    const model={root,pilot(...args:unknown[]){passenger=!!args[4]}} as unknown as Parameters<typeof api.pilot>[0];
    assert.ok(api.pilot(model,dt,1,id));
    assert.equal(passenger,id!=='friend');
    return root.position;
  };
  const me=seatPosition(),driver=seatPosition('friend'),middle=seatPosition('middle');
  assert.ok(me.x<0&&driver.x>0&&me.z===driver.z&&middle.z<me.z);
  assert.equal(middle.x,0);
  assert.ok(seatPosition('left').x>0&&seatPosition('right').x<0);
  assert.equal(body.z,me.z);
  const camera=new PerspectiveCamera();
  assert.equal(api.cameraView(camera,new Vector3(),new Vector3(),dt,false,0),false);
  assert.deepEqual(camera.position,me);
  api.control('focus',true);
  assert.equal(api.cameraView(camera,new Vector3(),new Vector3(),dt,false,0),true);
  api.control('lever',true);
  assert.equal(messages.at(-1),'Espera a que pare el coche');
  assert.equal(api.passenger,'Copiloto');
  state.speed=0;
  api.control('lever',true);
  assert.equal(api.passenger,'Copiloto','still waiting for the stop to reach the client');
  api.network(1100,dt);
  api.control('lever',true);
  assert.equal(api.passenger,undefined);
  assert.equal(api.driving,false);
  assert.equal(state.passengers?.length,0);
  assert.equal(api.prankCar()?.trunk,true);
  assert.equal(api.boardTrunk(),true);
  await new Promise(resolve=>setImmediate(resolve));
  api.network(1110,dt);
  assert.equal(api.inTrunk,true);
  assert.equal(api.passenger,'Maletero');
  const stowaway={root:new Group()} as unknown as Parameters<typeof api.pilot>[0];
  assert.ok(api.pilot(stowaway,dt,1));
  assert.equal(stowaway.root.visible,false);
  assert.equal(api.cameraView(camera,new Vector3(),new Vector3(),dt,false,0),false);
  assert.ok(camera.position.distanceTo(body as unknown as Vector3)>2);
  api.control('lever',true);
  assert.equal(api.inTrunk,false);
  assert.ok(body.z<state.z-3);
  assert.ok(api.enter());
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(api.passenger,'Copiloto');
  state.driver=null;state.passengers=undefined;
  api.network(1200,dt);
  assert.equal(api.passenger,undefined);
  assert.equal(controlled,0);
});

test('Direct motion can refresh coordinates but cannot assign or steal seats',()=>{
  const fleet=new Fleet('me',()=>{});
  const peers=[{id:'host',connection:'host-instance'} as Peer];
  const passengers:Occupant[]=[{id:'me',seat:1}];
  const initial={...car,tick:30,lease:5000,driver:'host',passengers};
  fleet.update([initial],peers,0,1);
  const spoof={...car,x:12,passengers:[{id:'stranger',seat:1}]};
  fleet.direct('host','host-instance',spoof,60,10);
  assert.deepEqual(fleet.vehicles(11)[0].passengers,passengers);
  fleet.update([{...initial,passengers:undefined}],peers,30,1);
  assert.equal(fleet.vehicles(32)[0].passengers,undefined);
});

test('Remote friends are visible to the driver, and braking syncs immediately even with WebRTC',async ()=>{
  let wakes=0;
  const fleet=new Fleet('driver',()=>wakes++);
  const acquired=fleet.take(car,4);
  const now=performance.now();
  const take=fleet.request(20,now,false);
  assert.equal(take?.kind,'take');
  assert.equal(take?.places,4);
  const active={...car,driver:'driver',lease:5000,tick:20};
  fleet.update([active],[],now,1,take);
  assert.ok(await acquired);
  const passengers=[{id:'p1',seat:1},{id:'p2',seat:2}];
  fleet.update([{...active,passengers}],[],now+200,1);
  assert.deepEqual(fleet.vehicles(now+202)[0].passengers,passengers);
  fleet.drive({...car,x:8,speed:14});
  assert.equal(fleet.request(230,now+210,false),undefined);
  const before=wakes;
  fleet.drive({...car,x:18});
  assert.equal(wakes,before+1);
  const stopped=fleet.request(350,now+330,false);
  assert.equal(stopped?.car.x,18);
  fleet.update([{...active,x:18,tick:350}],[],now+350,1,stopped);
  assert.equal(fleet.request(375,now+355,false),undefined);
  assert.equal(fleet.vehicles(now+360)[0].passengers,undefined);
});

test('A seated passenger rests both hands in their own lap while the driver steers',()=>{
  const rig=figure({kind:1,color:2},1,false);
  for(const steer of [-1,1]){
    for(let i=0;i<64;i++)rig.pilot(1/60,steer,i/60,'occasion',true);
    rig.root.updateMatrixWorld(true);
    for(const s of [-1,1]){
      const wrist=rig.root.getObjectByName('Guante '+s)!;
      const point=wrist.localToWorld(new Vector3(0,-.084,0));
      assert.ok(Math.abs(point.x)<.17 && point.y<-.46 && point.z>-.37);
    }
  }
  rig.dispose();
});

test('The Autos RS night meet shares tally by branch, disallows self-votes, closes and renews',async t=>{
  const {connect,sync,wait}=fixture(t);
  const {id,playerId:driver,now}=await connect(1,'create');
  const second=await connect(2);
  await connect(3);
  const near={...pose,x:37.62,z:14.69};
  const first={...car,x:37,z:14,plate:'RS44'};
  const other={...car,id:14,x:40,z:18};
  const vote={car:12,owner:driver,round:phase(now).round};
  const choice={vote,pose:near};
  const drive={kind:'take',car:first,places:4,tick:1};
  await sync(id,1,1,{drive,pose:near});
  await sync(id,2,1,{drive:{...drive,car:other},pose:near});
  assert.equal((await sync(id,3,1,choice)).showcase,undefined,'night only');
  await sync(id,1,2,{command:{seq:1,changes:[{kind:'sky',sky:{night:true}}]}});
  const board=(await sync(id,1,3,choice)).showcase!;
  assert.equal(board.entries.length,2);
  assert.equal(board.entries[0].votes,0,'no self-vote');
  const out=await sync(id,3,2,{vote,pose:{...near,x:3043,z:-705}});
  assert.equal(out.showcase!.entries[0].votes,0,'wrong branch');
  const ok=await sync(id,3,3,choice);
  assert.equal(ok.showcase!.entries[0].votes,1);
  assert.equal(ok.showcase!.entries[0].selected,true);
  assert.equal(ok.showcase!.entries[0].plate,'RS44');
  const repeated=await sync(id,3,4,choice);
  assert.equal(repeated.showcase!.entries[0].votes,1);
  assert.equal((await sync(id,1,4)).showcase!.entries[0].selected,false);
  const switched=await sync(id,3,5,{pose:near,vote:{...vote,car:14,owner:second.playerId}});
  assert.deepEqual(switched.showcase!.entries.map(e=>[e.id,e.votes]),[[14,1],[12,0]]);
  assert.ok(switched.peers.every(p=>!('vote' in p.pose)));
  for(let i=0;i<30;i++){
    wait(5000);
    await sync(id,1,5+i,{drive:{kind:'drive',car:first,tick:i+2}});
    await sync(id,2,2+i,{drive:{kind:'drive',car:other,tick:i+2}});
    await sync(id,3,6+i);
  }
  const closed=await sync(id,3,37,choice);
  assert.equal(phase(closed.now).voting,false);
  assert.deepEqual(closed.showcase!.entries.map(e=>[e.id,e.votes]),[[14,1],[12,0]]);
  assert.equal(phase(closed.now+30000).round,vote.round+1);
});

test('The boot has one exclusive passenger and does not displace a front seat',async t=>{
  const {connect,sync}=fixture(t);
  const {id,playerId:driver}=await connect(1,'create');
  const guests=await Promise.all([2,3,4].map(i=>connect(i)));
  const cabin={car:12,driver,places:1,trunk:true};
  await sync(id,1,1,{drive:{kind:'take',car,places:1,tick:1}});
  await Promise.all([2,3].map(i=>sync(id,i,1,{cabin})));
  const board=(await sync(id,4,1,{cabin:{car:12,driver,places:1}})).vehicles![0];
  assert.deepEqual(board.passengers!.map(p=>p.seat).sort(),[1,5]);
  assert.equal(board.passengers!.find(p=>p.seat===1)?.id,guests[2].playerId);
  const parked=await sync(id,1,2,{drive:{kind:'park',car,tick:2}});
  assert.equal(parked.vehicles![0].passengers,undefined);
  await sync(id,1,3,{drive:{kind:'take',car,tick:3}});
  assert.equal((await sync(id,2,2,{cabin})).vehicles![0].passengers,undefined);
});
