import assert from 'node:assert/strict';
import test from 'node:test';
import {Ground} from '../src/components/reflejo/ground';
import type {VehiclePose} from '../src/components/reflejo/network/types';
import {compactCar,validCar} from '../src/components/reflejo/network/fleet';
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics';
import {practiceSurface,strip} from '../src/components/reflejo/vehicles/practice';
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';

function trial(hz:number,direction:number,speed:number,steering=0){
 const car:VehiclePose={x:strip.x,y:.068,z:strip.z-direction*31,speed,id:150,lights:0,yaw:direction<0?Math.PI:0,steer:0};
 const ground=new Ground([]);ground.extension={roof:practiceSurface,paving:practiceSurface,blocked:()=>false};
 const physics=vehiclePhysics(ground,trafficSpec(car,6));
 let launches=0,stops=0,height=0;
 for(let k=0;k<8*hz;k++){
  const flying=physics.airborne;
  physics.step(car,1/hz,flying?0:1,flying?steering:0,false);
  if(!flying&&physics.airborne)launches++;
  if(physics.landing)stops++;
  height=Math.max(car.y,height);
  assert.ok([car.x,car.z,car.y,physics.pitch,physics.roll].every(Number.isFinite));
  if(car.z*direction>strip.z*direction+62)break;
 }
 return {launches,stops,height,x:car.x,distance:physics.range,car};
}
test('La rampa funciona en las dos direcciones y conserva el alcance al girar en el aire',()=>{
 const first=trial(60,1,16);
 for(const hz of [20,30,60,120])for(const direction of [1,-1]){
  const a=trial(hz,direction,16,1);
  assert.equal(a.launches,1);assert.equal(a.stops,1);assert.ok(a.height>2.8);
  assert.ok(Math.abs(a.distance/first.distance-1)<.05);
 }
});
test('En sala se conservan altura, giro e impulso vertical y se rechazan datos inválidos',()=>{
 const p={...trial(60,1,12).car,climb:3.72,pitch:.1,roll:-.4,lift:.307};
 assert.equal(compactCar(p).climb,3.72);assert.ok(validCar(p));
 for(const patch of [{climb:1e6},{roll:NaN},{lift:-1},{pitch:Infinity}])assert.ok(!validCar({...p,...patch}));
});
