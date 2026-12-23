import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { rotorTone } from '../src/components/reflejo/vehicles/siren';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { tunnel,inTunnel,washing } from '../src/components/reflejo/vehicles/wash';
import { winch } from '../src/components/reflejo/vehicles/winch';

function make(id:number,z:number,slot=32){
  const car={id,x:0,y:0,z,yaw:0,lights:0,steer:0,speed:0};
  return {car,spec:trafficSpec(car,slot)};
}

test('Sierra · reductora con velocidad limitada, sin nitro, solo en parado',()=>{
  const ground=new Ground([]);
  const {car,spec}=make(0,0);
  const physics=vehiclePhysics(ground,spec);
  assert.equal(physics.toggleLowRange(car),true);
  assert.equal(physics.triggerNitro(car),false);
  for(let i=0;i<80;i++)physics.step(car,1/60,1,0,false);
  assert.ok(car.speed>4.5&&car.speed<=5.9);
  assert.equal(physics.toggleLowRange(car),false);
  physics.setRacing(true);
  assert.equal(physics.lowRange,false);
  const other=make(2,0,9);
  assert.equal(vehiclePhysics(ground,other.spec).toggleLowRange(other.car),false);
});

test('Sierra · remolque de coche parado y giro hacia el punto de amarre',()=>{
  const owner=make(0,0),other=make(1,-11,5),scene=new Scene();
  const cable=winch<typeof owner>(new Ground([]),scene);
  assert.equal(cable.connect(owner,[owner,other],()=>true),'tow');
  let tension=0;
  cable.step(owner,1/60,()=>true,(car,_x,z)=>{assert.equal(car,other);tension=z});
  assert.ok(tension>0);
  assert.ok(scene.getObjectByName('Cable de rescate'));
  other.car.z=-30;
  cable.step(owner,1/60,()=>true,()=>assert.fail('Fuera de alcance'));
  assert.equal(cable.mode,undefined);
  cable.dispose();
  assert.equal(scene.children.length,0);
});

test('Sierra · anclaje delantero real que se suelta cuando se derriba el muro',()=>{
  const ground=new Ground([{x:0,y:2,z:10,w:4,h:4,d:.3,color:'#444444',surface:'stone'}]);
  const owner=make(1,0);
  const cable=winch<typeof owner>(ground);
  assert.equal(cable.connect(owner,[],()=>true),'pull');
  let tension=0;
  cable.step(owner,1/60,()=>true,(car,_x,z)=>{assert.equal(car,owner);tension=z});
  assert.ok(tension>0);
  ground.set(0,true);
  cable.step(owner,1/60,()=>true,()=>assert.fail('Soporte destruido'));
  assert.equal(cable.mode,undefined);
});

test('Lavado · cortina solo dentro de la pista a baja velocidad, limpieza progresiva y liberación',()=>{
  const scene=new Scene(),wash=washing(scene,true);
  const p={...tunnel,y:0,speed:0};
  assert.equal(inTunnel({...p,x:p.x+4*Math.cos(p.yaw),z:p.z-4*Math.sin(p.yaw)}),false);
  assert.equal(wash.step({...p,speed:7},.1,1),undefined);
  let mud=1;
  for(let step=0;step<30;step++){
    const result=wash.step(p,.1,mud);
    if(result){
      assert.ok(result.mud<mud);
      assert.equal(result.start,step===0);
      mud=result.mud;
    }
  }
  assert.equal(mud,0);
  assert.equal(scene.children[0].visible,false);
  wash.dispose();assert.equal(scene.children.length,0);
});

test('Rotor · audio acotado y bucle sin chasquido',()=>{
  const buffer=rotorTone();
  assert.ok(buffer.length>24000);
  assert.ok(Math.abs(buffer[0])<.001&&Math.abs(buffer[buffer.length-1])<.001);
  assert.ok(buffer.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert.ok(buffer.some(v=>Math.abs(v)>.2));
});
