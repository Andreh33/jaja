import assert from 'node:assert/strict';
import test from 'node:test';
import {Ground} from '../src/components/reflejo/ground';
import type {VehiclePose} from '../src/components/reflejo/network/types';
import {recoil} from '../src/components/reflejo/traffic/recoil';
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics';
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';

function setup(speed=0){
  const car:VehiclePose={x:0,y:0,z:-60,yaw:0,speed,steer:0,lights:0,id:44};
  const ground=new Ground([]),spec=trafficSpec(car,5);
  const physics=vehiclePhysics(ground,spec);
  const target={...car,id:2,w:spec.width,h:spec.height,d:spec.length,bus:false};
  return {car,physics,spec,ground,target};
}

test('Un choque frontal entre coches iguales los hace rebotar con menos velocidad y sin volcar',()=>{
  for(const hz of [20,60,120]){
    const speed=18;
    const {car,physics,spec,target}=setup(speed);
    let otherVelocity=-speed;
    physics.traffic(car,[{...target,z:car.z+spec.length+.02,yaw:Math.PI,
      onImpact(_vx,vz){otherVelocity+=vz}}],[]);
    physics.step(car,1/hz,0,0,false);
    assert.ok(car.speed<0 && car.speed>-speed);
    assert.ok(otherVelocity>0 && otherVelocity<speed);
    assert.ok(Math.abs(car.speed+otherVelocity)<.1);
    assert.ok(!physics.rolling && !physics.lift);
  }
});

test('Un impacto fuerte en el costado levanta al jugador, gira en el sentido del golpe y vuelve a las ruedas',()=>{
  for(const hz of [20,60,120])for(const side of [-1,1]){
    const {car,physics,spec,target}=setup();
    const contact=(spec.width+spec.length)/2;
    physics.traffic(car,[{...target,x:-side*(contact-.02),yaw:side*Math.PI/2,speed:24}],[]);
    physics.step(car,1/hz,0,0,false);
    assert.ok(physics.rolling);
    physics.traffic(car,[],[]);
    let angle=0,peak=0;
    for(let i=0;i<2*hz;i++){
      physics.step(car,1/hz,0,0,false);
      angle=Math.max(angle,-side*physics.roll);
      peak=Math.max(peak,physics.lift);
    }
    assert.ok(peak>=spec.height && angle>1.9*Math.PI);
    assert.ok(!physics.rolling && Math.abs(physics.roll)<.01);
    assert.equal(physics.lift,0);
    assert.equal(car.y,0);
  }
});

test('Solo el vehículo que recibe un golpe lateral fuerte vuelca al cruzarse en la ruta',()=>{
  for(const speed of [8,24]){
    const {ground,car,physics,spec,target}=setup(speed);
    const traffic=recoil(false,spec.width,spec.length,spec.height);
    const crossing={...target,z:car.z+(spec.length+spec.width)/2+.02,
      yaw:Math.PI/2,speed:0,onImpact:traffic.onImpact};
    physics.traffic(car,[crossing],[]);
    physics.step(car,1/60,0,0,false);
    traffic.advance(ground,crossing,crossing.yaw,crossing,1/60);
    assert.ok(traffic.active && !physics.rolling);
    assert.equal(traffic.flip.active,speed===24);
  }
});

test('Un segundo impacto fuerte puede volcar un coche que está detenido por el primer choque',()=>{
  const {ground,spec,target}=setup();
  const traffic=recoil(false,spec.width,spec.length,spec.height);
  const tick=()=>traffic.advance(ground,{...target,x:target.x+traffic.x},0,target,1/60);
  traffic.onImpact(5,0,0);
  for(let i=0;i<60;i++)tick();
  assert.ok(traffic.hold>0 && !traffic.flip.active);
  const previousHold=traffic.hold;
  traffic.onImpact(13,0,0);
  tick();
  assert.ok(traffic.flip.active && traffic.hold>previousHold);
  for(let i=0;i<120;i++)tick();
  assert.ok(!traffic.flip.active && traffic.hold>0);
});

test('Acelerador, freno y giro permiten trompos desde parado hasta reventar los neumáticos',()=>{
  for(const hz of [20,60,120])for(const side of [-1,1]){
    const {car,physics,spec}=setup();
    const startZ=car.z;
    let angle=0;
    for(let i=0;i<9*hz;i++){
      const old=car.yaw;
      physics.step(car,1/hz,1,side,true);
      const delta=car.yaw-old;
      angle+=Math.atan2(Math.sin(delta),Math.cos(delta));
      assert.equal(car.speed,0);
      assert.ok(Math.hypot(car.x,car.z-startZ)<spec.wheelbase);
    }
    assert.ok(-side*angle>2*Math.PI);
    assert.equal(physics.tyres,1);
    const final=car.yaw;
    for(let i=0;i<hz;i++)physics.step(car,1/hz,1,side,true);
    assert.equal(car.yaw,final);
    assert.ok(!physics.burnout);
  }
});
