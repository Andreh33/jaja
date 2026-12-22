import assert from 'node:assert/strict';
import test,{type TestContext} from 'node:test';
import {readFileSync} from 'node:fs';
import {Matrix4,PerspectiveCamera,Scene,SkinnedMesh,Vector3} from 'three';
import {figure} from '../src/components/reflejo/figures';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import type {RoomClient,VehiclePose} from '../src/components/reflejo/network/types';
import {roadTraffic} from '../src/components/reflejo/traffic';
import {townCars} from '../src/components/reflejo/traffic/avenues';
import {rush} from '../src/components/reflejo/vega/rush';
import {cruise} from '../src/components/reflejo/vehicles/cruise';
import {decodeStyle} from '../src/components/reflejo/vehicles/custom/catalog';
import {approach} from '../src/components/reflejo/vehicles/takeover';
import {trafficSeat,trafficSize,trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';

type Host=Parameters<typeof cruise>[0];
const pose=(x=3000):VehiclePose=>({id:0,x,y:0,z:-700,yaw:0,speed:8,steer:.12,lights:0});
function street(t:TestContext,index=6,room:Host['room']=()=>null,ambient?:Host['ambient']){
 const scene=new Scene(),doors:number[]=[],messages:string[]=[],sounds:string[]=[];
 const p=pose(ambient?3400:3000),size=trafficSize(index);
 const ground=new Ground([{...size,x:p.x,z:p.z,traffic:index,automobile:'occasion',fixed:true,surface:'steel',color:'#386491'}]);
 ground.extension={blocked:()=>false,roof:()=>0};
 const body=bodyAt(3001.6,-700.72);
 let driven:VehiclePose|undefined;
 const api=cruise({
  scene,ground,body,room,ambient,
  active:()=>true,changed(){},notify:label=>messages.push(label),
  sound:{emit(label){sounds.push(label)},motor(){},hit(){}},
  blocks:{wet:{value:0},sunset:{value:0}} as Host['blocks'],
  ride:{
   motion:()=>driven?undefined:p,
   pose(car,_pitch,_roll,_spin,_human,open){
    driven={...car};doors.push(open);
    const matrix=new Matrix4().makeRotationY(car.yaw)
     .scale(new Vector3(size.w,size.h,size.d)).setPosition(car.x,car.y+size.y,car.z);
    ground.moveVehicle(ground.pieces[0],matrix);
   },
   reset(){driven=undefined}
  }
 });
 t.after(()=>api.dispose());
 return {api,p,scene,ground,body,doors,messages,sounds,driven:()=>driven};
}

test('E opens the NPC door, moves the driver outside and blends the suit into the steering pose',t=>{
 const {api,doors,sounds,scene,driven,p}=street(t);
 const avatar=figure({kind:1,color:2},0,true);
 t.after(()=>avatar.dispose());
 const camera=new PerspectiveCamera(65,1.9,.05,1100),here=new Vector3(),right=new Vector3();
 assert.equal(api.prompt(),'Robar coche');
 assert.equal(api.enter(),true);
 assert.equal(api.taking,true);
 const npc=scene.getObjectByName('Conductor saliendo');
 assert.ok(npc instanceof SkinnedMesh);
 const hips=npc.skeleton.bones[0];
 assert.ok(Math.abs(hips.position.x-trafficSeat(6).x)<.001);
 assert.equal(driven()?.speed,0);
 api.release();
 api.control('lever',true);
 api.control('gas',true);
 api.look(1.2,.5);
 assert.equal(api.deliver(0),false);
 assert.equal(api.tune(1,decodeStyle(),0),false);
 api.frame(4,false);
 assert.equal(api.taking,true);
 assert.equal(api.driving,true);
 const previous=new Vector3();
 let visible=false;
 for(let i=0;i<180&&api.taking;i++){
  api.step(1/60,1,1,false);
  api.frame(1/60,true);
  assert.equal(driven()?.speed,0);
  assert.equal(api.pilot(avatar,1/60,i/60),true);
  visible=api.cameraView(camera,here,right,1/60,false,0);
  avatar.root.updateMatrixWorld(true);
  assert.ok(avatar.frame.arms[0].hand.matrixWorld.elements.every(Number.isFinite));
  assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
  if(i)assert.ok(camera.position.distanceTo(previous)<.42);
  previous.copy(camera.position);
  if(i===46)assert.ok(visible&&doors.at(-1)!>.99);
  if(i===82){
   assert.ok(hips.position.x>1.45&&hips.position.y>.85);
   assert.ok(avatar.root.position.x>p.x+1.15);
  }
 }
 assert.equal(api.taking,false);
 assert.equal(visible,false);
 assert.equal(npc.parent,null);
 assert.equal(doors.at(-1),0);
 assert.equal(sounds.filter(x=>x==='door').length,2);
 api.step(1/60,1,0,false);
 assert.ok(api.speed>0);
 api.exit();
 assert.equal(api.prompt(),'Conducir');
 assert.ok(api.enter());
 assert.equal(api.taking,false);
});

test('All five chassis can be reached from the passenger side without crossing the bonnet',()=>{
 for(let index=5;index<10;index++){
  const p={...pose(),yaw:(index-5)*.81};
  const spec=trafficSpec(p,index);
  const ground=new Ground([{...trafficSize(index),x:p.x,z:p.z,ry:p.yaw,traffic:index,automobile:'occasion',fixed:true,surface:'steel',color:'#386491'}]);
  ground.extension={blocked:()=>false,roof:()=>0};
  const body=bodyAt(p.x-1.6*Math.cos(p.yaw),p.z+1.6*Math.sin(p.yaw));
  const path=approach(ground,body,p,spec);
  assert.ok(path);
  assert.ok(path.points.every(pt=>Math.abs(pt.x)>spec.width*.5||Math.abs(pt.z)>spec.length*.5));
  assert.ok(path.points.at(-1)!.x>1.2);
 }
});

test('Blocked driver doors abort before claiming the vehicle, buses keep the usual boarding action',t=>{
 const {ground,api,driven,messages}=street(t);
 ground.extension!.blocked=(x,z)=>x>3001.1&&z>-700.48;
 assert.ok(api.enter());
 assert.equal(driven(),undefined);
 assert.equal(api.driving,false);
 assert.match(messages[0],/bloqueada/);
 const bus=street(t,0);
 assert.equal(bus.api.prompt(),'Conducir');
 assert.ok(bus.api.enter());
 assert.equal(bus.api.taking,false);
});

test('No door animation for player-owned cars or rejected network claims',async t=>{
 const other={...pose(),speed:0,driver:'other'};
 let claims=0;
 const room={playerId:'me',driving:null,vehicles:()=>[other],takeVehicle:async()=>{claims++;return other},
  park:()=>assert.fail('must not release another driver') } as unknown as RoomClient;
 const a=street(t,6,()=>room);
 a.api.network(0,.01);
 assert.equal(a.api.prompt(),undefined);
 assert.ok(a.api.enter());
 assert.equal(claims,0);
 assert.equal(a.api.driving,false);
 const b=street(t,6,()=>room);
 b.api.enter();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(claims,1);
 assert.equal(b.api.taking,false);
 assert.equal(b.driven(),undefined);
});

test('The room grants the wheel before the animation starts and can revoke it mid-action',async t=>{
 const room={playerId:'me',driving:0,vehicles:()=>[],drive(){},park(){},
  takeVehicle:async()=>({...pose(),driver:'me'}) };
 const {api,scene,doors}=street(t,6,()=>room as unknown as RoomClient);
 assert.ok(api.enter());
 assert.equal(api.taking,false);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(api.taking,true);
 api.frame(.82,true);
 assert.equal(doors.at(-1),1);
 room.driving=-1;
 api.network(2,.016);
 assert.equal(doors.at(-1),0);
 assert.equal(api.driving,false);
 assert.equal(scene.getObjectByName('Conductor saliendo'),undefined);
});

test('Reset, destruction and disposal remove the temporary skeleton and shut the door',t=>{
 for(const action of ['reset','destroy','dispose']){
  const {api,ground,scene,doors}=street(t);
  assert.ok(api.enter());
  api.frame(.91,true);
  assert.equal(doors.at(-1),1);
  if(action==='reset')api.reset();
  else if(action==='destroy'){ground.pieces[0].dead=true;api.network(0,.016)}
  else api.dispose();
  assert.equal(api.taking,false);
  assert.equal(scene.getObjectByName('Conductor saliendo'),undefined);
  assert.equal(doors.at(-1),0);
 }
});

test('Solo commuters move into one distant available slot and preserve the paint and damage',t=>{
 let taken=0;
 const ambient:Host['ambient']={
  ambient:()=>[{...pose(),id:97,bus:false,w:1.8,h:1.532,d:4.22}],
  withdrawAmbient(id){assert.equal(id,97);taken++;return {...pose(),speed:0,damage:.5,tuning:'80000000000000000000'}}
 };
 const online=street(t,6,()=>({} as RoomClient),ambient);
 assert.equal(online.api.prompt(),undefined);
 assert.equal(online.api.enter(),false);
 const solo=street(t,6,()=>null,ambient);
 assert.equal(solo.api.prompt(),'Robar coche');
 assert.equal(taken,0);
 assert.ok(solo.api.enter());
 assert.equal(taken,1);
 assert.equal(solo.api.taking,true);
 assert.equal(solo.api.drivingId,0);
 assert.equal(solo.driven()?.x,3000);
 assert.equal(solo.driven()?.damage,.5);
 assert.equal(solo.api.style(1).paint,8);
});

function canvas(t:TestContext){
 // Only the advertisement canvas on the buses needs DOM methods.
 const noop=()=>{};
 const ctx={scale:noop,fillRect:noop,fillText:noop,save:noop,restore:noop,beginPath:noop,rect:noop,clip:noop};
 for(const [key,value] of Object.entries({Image:class {},document:{createElement:()=>({getContext:()=>ctx})}})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(()=>{
   if(previous)Object.defineProperty(globalThis,key,previous);
   else Reflect.deleteProperty(globalThis,key);
  });
 }
}

test('A moving town car relinquishes its route, hides the baked driver and articulates the actual door',t=>{
 canvas(t);
 const ground=new Ground([townCars()[0]]);
 ground.extension={blocked:()=>false,roof:()=>0};
 const scene=new Scene(),camera=new PerspectiveCamera(65,1.9,.05,1100);
 const sound={emit(){},motor(){},hit(){}};
 const ride=roadTraffic(scene,ground,true,sound);
 const p=ride.motion(0)!;
 for(let i=1;i<200&&p.speed<1;i++)ride.advance(i*1000,bodyAt(),[],true);
 assert.ok(p.speed>1);
 const body=bodyAt(p.x+1.6*Math.cos(p.yaw),p.z-1.6*Math.sin(p.yaw),p.y);
 camera.position.set(body.x,body.y+1.5,body.z);
 ride.draw(camera,0);
 const baked=scene.getObjectByName('Conductor')!;
 const hinge=scene.getObjectByName('Puerta')!.parent!.parent!;
 assert.ok(baked.visible);
 const api=cruise({scene,ride,ground,body,room:()=>null,sound,
  active:()=>true,changed(){},notify(){},
  blocks:{wet:{value:0},sunset:{value:0}} as Host['blocks']});
 t.after(()=>{api.dispose();ride.dispose()});
 assert.equal(api.prompt(),'Robar coche');
 api.enter();
 assert.ok(api.taking);
 api.frame(.92,true);
 ride.advance(82000,body,[],true);
 ride.draw(camera,0);
 assert.equal(baked.visible,false);
 assert.ok(hinge.rotation.y<-.99);
 assert.equal(ride.motion(0),undefined);
 assert.ok(scene.getObjectByName('Conductor saliendo'));
 api.frame(2,true);
 ride.draw(camera,0);
 assert.ok(Math.abs(hinge.rotation.y)<.001);
 assert.equal(baked.visible,false);
 assert.equal(scene.getObjectByName('Conductor saliendo'),undefined);
});

test('The original commuter does not reappear beside its new drivable counterpart',t=>{
 canvas(t);
 const data=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
 const ground=new Ground([]);
 ground.extension={blocked:()=>false,roof:()=>0};
 const traffic=rush(new Scene(),ground,data,true);
 t.after(()=>traffic.dispose());
 for(let i=0;i<150&&!Array.from(traffic.targets()).length;i++)traffic.update(3046,-702,100000+i*31,0);
 const car=Array.from(traffic.targets()).find(t=>!t.bus);
 assert.ok(car);
 const source=traffic.withdraw(car.id);
 assert.ok(source);
 assert.equal(source.x,car.x);
 assert.equal(traffic.withdraw(car.id),undefined);
 traffic.update(car.x,car.z,100001,0);
 assert.ok(!Array.from(traffic.targets()).some(t=>t.id===car.id));
});
