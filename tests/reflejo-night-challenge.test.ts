import test from 'node:test';
import assert from 'node:assert/strict';
import {account} from '../src/components/reflejo/vehicles/account';
import {rivalAt,highBeams} from '../src/components/reflejo/vehicles/challenge';
import {courseAt,sprint,grid,traceCourse} from '../src/components/reflejo/vehicles/sprint';
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics';
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';
import {Ground} from '../src/components/reflejo/ground';
import {showroomSlots} from './reflejo-model-slots';

test('La apuesta se reserva una vez, no se duplica y derrapar no desbloquea el nitro',()=>{
 const w=account();
 assert.equal(w.enterEvent(-100,false),undefined);
 assert.equal(w.enterEvent(70,false),undefined);
 const entry=w.enterEvent(500,false)!;
 assert.equal(w.balance,1500);
 assert.equal(entry(true),3500);
 assert.equal(w.balance,5500);
 assert.equal(entry(true),0);
 assert.equal(w.wins,1);
 const run=w.enterEvent(100,true)!;
 assert.equal(run(true),850);
 assert.equal(w.balance,6350);
 assert.equal(w.wins,1);
 const abandoned=w.enterEvent(1000,false)!;
 assert.equal(abandoned(false),-1000);
 assert.equal(abandoned(true),0);
 assert.equal(w.balance,5350);
 assert.equal(w.wins,1);
});
test('Sin saldo suficiente solo se admiten las pruebas gratuitas',()=>{
 const w=account();
 w.enterEvent(1000,false)!(false);
 w.enterEvent(1000,false)!(false);
 assert.equal(w.enterEvent(100,false),undefined);
 assert.equal(w.balance,0);
 assert.equal(w.enterEvent(0,false)!(true),3000);
});
const car={id:99,x:0,y:0,z:13,yaw:Math.PI*.5,lights:4,speed:0,steer:0};
const peer={...car,id:45,x:8,bus:false,w:2,h:1.6,d:4.7};
test('La primera carrera se puede ganar con el utilitario. A diez victorias hace falta un coche más rápido o nitro',()=>{
 for(const length of [84,210])for(const hz of [30,60]){
  const ground=new Ground([]);
  ground.extension={blocked:()=>false,roof:()=>0};
  const roads=grid([[100000,0,100000,length*100,680,1,0,0,0]]);
  for(const [model,wins,expected] of [[5,0,'won'],[5,10,'lost'],[9,10,'won']] as const){
   const p={...car,x:1001.3,z:0,yaw:0};
   const run=sprint(traceCourse(p,roads)!,p,wins);
   const motor=vehiclePhysics(ground,trafficSpec(p,showroomSlots[model]));
   run.step(3,p);
   let result:ReturnType<typeof run.step>;
   for(let frame=0;frame<16*hz&&!result;frame++){
    motor.step(p,1/hz,1,0,false);
    result=run.step(1/hz,p);
   }
   assert.equal(result,expected,`${length} m · ${hz} Hz · modelo ${model} · ${wins} victorias`);
  }
 }
});
test('Ráfagas selecciona coches cercanos en el mismo sentido y conserva freno y claxon',()=>{
 const invalid=[{...peer,x:2,bus:true},{...peer,yaw:-car.yaw},{...peer,z:32},{...peer,x:24},{...peer,x:-12},{...peer,y:4}];
 assert.equal(rivalAt(car,invalid),undefined);
 assert.equal(rivalAt(car,[...invalid,peer]),peer);
 const lights=highBeams(),p={...car};
 lights.start(p);
 assert.equal(p.lights,5);
 p.lights|=2;
 lights.tick(.2,p);assert.equal(p.lights,6);
 lights.tick(.16,p);assert.equal(p.lights,7);
 lights.tick(.2,p);assert.equal(p.lights,6);
 lights.start(p);lights.tick(.01,undefined);assert.equal(p.lights,6);
});
test('El reto del rival visible solo enfrenta a dos coches y mantiene el acabado del rival',()=>{
 const track=courseAt(car)!;
 const race=sprint(track,car,0,{...peer,tuning:'pintura'});
 assert.equal(race.rivals.length,1);
 assert.equal(race.rivals[0].pose.tuning,'pintura');
 assert.equal(race.rivals[0].pose.x,peer.x);
 for(let i=0;i<31;i++)race.step(.1,car);
 assert.equal(race.atStart,false);
 assert.equal(race.rivals.length,1);
});
