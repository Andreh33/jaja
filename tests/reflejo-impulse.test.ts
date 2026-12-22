import assert from 'node:assert/strict';
import test from 'node:test';
import {Ground} from '../src/components/reflejo/ground';
import type {VehiclePose} from '../src/components/reflejo/network/types';
import {resolveImpact} from '../src/components/reflejo/vehicles/collision-response';
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics';
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';

const a={x:0,z:0,l:2.2,w:.93,s:0,c:1};
const b={centerX:0,centerZ:4.4,u:1,v:0,across:.93,along:2.2,round:false};

test('Un impacto frontal reparte el impulso según la masa y disipa energía',()=>{
  const front=resolveImpact(a,b,0,-1,16,24,0)!;
  assert.equal(front.yaw,0);
  assert.equal(front.z,-front.otherZ);
  assert.equal(front.x,-front.otherX);
  assert.ok(Math.abs(front.x)<Math.abs(front.z)*.15);
  assert.ok((24+front.z)**2+front.otherZ**2<24**2);
  const bus=resolveImpact(a,{...b,along:5},0,-1,16,24,0)!;
  assert.ok(Math.abs(bus.z)>Math.abs(front.z)&&bus.otherZ<front.otherZ);
  assert.equal(resolveImpact(a,b,0,-1,10,0,0),undefined);
  assert.equal(resolveImpact(a,b,0,-1,0,-4,0),undefined);
});

function crash(hz:number,x:number){
  const player:VehiclePose={x:0,y:0,z:-60,yaw:0,speed:14,steer:0,lights:0,id:44};
  const solver=vehiclePhysics(new Ground([]),trafficSpec(player,5));
  let hits=0,turn=0;
  const traffic={...player,id:2,speed:0,x,z:-54,w:1.9,h:1.48,d:4.26,bus:false,
    onImpact(vx:number,vz:number,yaw:number){hits++;turn=yaw;assert.ok(vz>0)}};
  for(let i=0;i<.7*hz;i++){
    solver.traffic(player,[traffic],[]);
    solver.step(player,1/hz,0,0,false);
  }
  return {player,turn,hits};
}

test('Rozar las dos esquinas opuestas gira la carrocería en sentidos distintos, sin repetir el golpe',()=>{
  for(const hz of [20,60,120]){
    const left=crash(hz,1.3),right=crash(hz,-1.3);
    assert.ok(left.player.yaw>.2&&Math.abs(left.player.yaw+right.player.yaw)<.01);
    assert.ok(left.turn>0&&right.turn<0);
    assert.equal(left.hits,1);
    assert.equal(right.hits,1);
    assert.equal(crash(hz,0).player.yaw,0);
  }
});
