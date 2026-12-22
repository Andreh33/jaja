import assert from 'node:assert/strict';
import test, {type TestContext} from 'node:test';
import {Scene} from 'three';
import {Ground} from '../src/components/reflejo/ground';
import {roadTraffic} from '../src/components/reflejo/traffic';
import {recoil} from '../src/components/reflejo/traffic/recoil';
import {commuterBase} from '../src/components/reflejo/vehicles/force-impact';
import {trafficSize} from '../src/components/reflejo/vehicles/traffic-physics';
import {rush} from '../src/components/reflejo/vega/rush';
import type {Valley} from '../src/components/reflejo/vega/data';

function canvas(t:TestContext){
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

test('Damped impulses are stable at low and high frame rates and ignore invalid input',()=>{
 const ground=new Ground([]);
 for (const hz of [15,30,120]) {
  const r=recoil(false,1.8,4.22,1.532);
  const lane={x:0,z:0,yaw:0};
  r.onImpact(NaN,1,1);
  assert.ok(!r.active);
  r.onImpact(8,3,-2);
  for(let i=0;i<hz;i++)assert.ok(r.advance(ground,{x:r.x,y:0,z:r.z},r.yaw,lane,1/hz));
  assert.ok(Math.abs(r.x-8*Math.exp(-3.1))<1e-8);
  assert.ok(Math.abs(r.z-3*Math.exp(-3.1))<1e-8);
  assert.ok(Math.abs(r.yaw+2*Math.exp(-3.1))<1e-8);
 }
});

test('Distrito · the visual pose, braking and collider follow a glancing blow and settle back on the route',t=>{
 canvas(t);
 const ground=new Ground([{...trafficSize(5),x:0,z:0,ry:0,traffic:5,automobile:'occasion',fixed:true,surface:'steel',color:'#aaaaaa'}]);
 const ride=roadTraffic(new Scene(),ground,false,{emit(){}});
 t.after(()=>ride.dispose());
 const advance=(frame:number)=>ride.advance(18000+frame*1000/60,{x:0,z:0,y:0},[],true);
 advance(0);
 const start={...ride.motion(0)!};
 ride.impact(0,-2,9,2);
 for(let i=1;i<=18;i++)advance(i);
 const p=ride.motion(0)!;
 assert.ok(p.z>start.z+1 && p.yaw>start.yaw+.2);
 assert.ok(p.speed<start.speed*.66 && (p.lights&2)!==0);
 assert.ok(Math.abs(ground.pieces[0].hull.centerZ-p.z)<1e-6);
 // The driver now stops to get out and returns before resuming the route.
 for(let i=19;i<=574;i++)advance(i);
 assert.ok(Math.abs(p.z-start.z)<.001 && Math.abs(p.yaw-start.yaw)<.001);
 assert.ok(p.speed>start.speed*.99);
 ride.pose({...p},0,0,0,true,0);
 ride.impact(0,12,3,2);
 advance(575);
 assert.equal(ride.motion(0),undefined);
 assert.ok(Math.abs(ground.pieces[0].hull.centerZ-start.z)<.001);
});

test('A swept coach cannot rotate through a wall or a streamed building',()=>{
 for(const streamed of [true,false]){
  const ground=new Ground(streamed?[]:[{
   x:502.025,y:2,z:0,w:.05,h:4,d:12,color:'#ffffff',surface:'stone',fixed:true,
  }]);
  if(streamed)ground.extension={roof:()=>0,blocked:x=>x>502};
  const r=recoil(true,2.46,9.82,3.164);
  r.onImpact(12,0,3);
  let blocked=false;
  for(let i=0;i<180;i++){
   const moved=r.advance(ground,{x:500+r.x,y:0,z:0},r.yaw,{x:500,z:0,yaw:0},1/30);
   if(!moved)blocked=true;
   assert.ok(r.x+1.23*Math.cos(r.yaw)+4.91*Math.abs(Math.sin(r.yaw))<=2);
  }
  assert.ok(blocked&&!r.active);
 }
});

test('Montijo · ambient targets react without modifying the shared track or their ownership',t=>{
 canvas(t);
 const data:Valley={names:['Avenida'],places:[],streets:[],network:[],squares:[],plazas:[],tiles:{0:[[],[
  [300000,-70000,320000,-70000,700,1,0,0,0],[320000,-70000,320000,-50000,700,1,0,0,0],
  [320000,-50000,300000,-50000,700,1,0,0,0],[300000,-50000,300000,-70000,700,1,0,0,0],
 ]]}};
 const ground=new Ground([]);
 ground.extension={roof:()=>0,blocked:()=>false};
 const traffic=rush(new Scene(),ground,data,true);
 t.after(()=>traffic.dispose());
 const step=(ms:number)=>traffic.update(3085,-712,100000+ms,0);
 const car=()=>Array.from(traffic.targets()).find(t=>t.id===commuterBase+4)!;
 for(let i=0;i<400&&!car();i++)step(0);
 const start=car();
 assert.ok(start?.onImpact && start.speed!==undefined);
 start.onImpact(0,7,-1.7);
 for(let i=1;i<=9;i++)step(i*1000/30);
 const drift=car();
 assert.ok(drift.speed!==undefined && drift.z-start.z>.7 && drift.yaw<start.yaw-.15 && drift.speed<start.speed*.8);
 for(let i=10;i<=150;i++)step(i*1000/30);
 assert.ok(Math.abs(car().z-start.z)<.001);
 assert.ok(traffic.withdraw(start.id));
 start.onImpact(0,20,1);
 step(5033);
 assert.equal(car(),undefined);
});
