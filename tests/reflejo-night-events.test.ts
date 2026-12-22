import test from 'node:test';
import assert from 'node:assert/strict';
import {InstancedMesh,Matrix4,Scene} from 'three';
import type {VehiclePose} from '../src/components/reflejo/network/types';
import {Ground} from '../src/components/reflejo/ground';
import {driftMarkers,driftRun,nightSprint} from '../src/components/reflejo/vehicles/night-events';
import {driftZones,nightRoutes,type NightRoute} from '../src/components/reflejo/vehicles/night-routes';
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics';

type Start={x:number;z:number;yaw:number};
const pose=({x,z,yaw}:Start):VehiclePose=>({x,z,yaw:yaw+Math.PI,id:14,y:0,speed:0,steer:0,lights:1});
const detour:NightRoute={
 name:'Ensayo',start:{id:'test',name:'Salida',hint:'',zone:'',x:0,z:0,yaw:Math.PI},
 path:[{x:0,z:0},{x:0,z:80},{x:100,z:80},{x:100,z:100},{x:30,z:100},{x:30,z:180}],
 gates:[2,5],
};
test('Salida en parado, cambio de vehículo y orden de las puertas de la ruta libre',()=>{
 const car=pose(detour.start);
 assert.equal(nightSprint(detour,car,0).step(.1,{...car,id:15}),'lost');
 assert.equal(nightSprint(detour,car,0).step(1,{...car,z:5.1}),'lost');
 const alternate={...car,z:-10,x:-1.34};
 const queue=nightSprint(detour,alternate,0);
 assert.ok(queue.rivals.every(r=>r.pose.z<=alternate.z-6));
 assert.equal(queue.step(3,alternate),undefined);
 assert.equal(queue.atStart,false);
 const race=nightSprint(detour,car,0);
 for(const count of [3,2,1]){
  assert.equal(race.status(car).countdown,count);
  assert.ok(race.atStart);
  assert.equal(race.step(1,car),undefined);
 }
 assert.equal(race.atStart,false);
 assert.equal(race.step(.1,{...car,...detour.path[5]}),undefined);
 assert.equal(race.status(car).gate,1);
 assert.equal(race.final,false);
 assert.equal(race.next.x,100);
 assert.equal(race.step(.1,{...car,...detour.path[2]}),undefined);
 assert.equal(race.final,true);
 assert.equal(race.next.z,180);
 // The front axle can go from one side of the finish to the other in one tick.
 assert.equal(race.step(.1,{...car,x:26,z:180}),undefined);
 assert.equal(race.step(.1,{...car,x:34,z:180}),'won');
 assert.equal(race.status(car).gate,2);
});
test('Cruzar en diagonal entre puertas es legal y nunca obliga a seguir la carretera de los rivales',()=>{
 const car=pose(detour.start),race=nightSprint(detour,car,0);
 race.step(3,car);
 let result:ReturnType<typeof race.step>;
 for(const i of detour.gates){
  const from={...car},target=detour.path[i];
  for(let n=1;n<=360&&!result;n++){
   car.x=from.x+(target.x-from.x)*n/360;
   car.z=from.z+(target.z-from.z)*n/360;
   result=race.step(1/60,car);
  }
 }
 assert.equal(result,'won');
 assert.equal(race.status(car).rank,1);
});
test('Los NPC reaccionan al tráfico ordinario sin escribir en él',()=>{
 const car={...pose(detour.start),x:-1.17};
 const van=Object.freeze({...car,id:55,x:0,z:20,w:2.32,h:2.4,d:5.2,bus:false});
 let clear=false;
 const race=nightSprint(detour,car,8,()=>clear?[]:[van]);
 race.step(3,car);
 for(let i=0;i<160;i++)race.step(.05,car);
 for(const r of race.rivals){
  assert.ok(r.pose.z<van.z-4.7);
  assert.ok(r.velocity<.1);
  assert.ok(r.pose.lights&1);
 }
 clear=true;
 for(let i=0;i<60;i++)race.step(.05,car);
 assert.ok(race.rivals.every(r=>r.pose.z>van.z));
 assert.equal(van.z,20);
});
test('Dos rivales con luces recorren de principio a fin las calles reales, incluidos los estrechamientos',()=>{
 for(const route of nightRoutes){
  const car=pose(route.start);
  car.x-=1.17*Math.cos(car.yaw);car.z+=1.17*Math.sin(car.yaw);
  const race=nightSprint(route,car,100);
  const [a,b]=race.rivals;
  assert.deepEqual(race.rivals.map(r=>r.pose.id),[-1,-2]);
  assert.deepEqual(race.rivals.map(r=>r.top),nightSprint(route,car,10).rivals.map(r=>r.top));
  assert.ok(a.at<0&&a.at>b.at);
  race.step(3,car);
  let result:ReturnType<typeof race.step>;
  for(let t=0;t<5000&&!result;t++){
   const {x,z,yaw}=a.pose;
   result=race.step(.05,car);
   for(const r of race.rivals){
    const dx=r.pose.x-car.x,dz=r.pose.z-car.z;
    if(Math.abs(dx*Math.sin(car.yaw)+dz*Math.cos(car.yaw))<4.8)
      assert.ok(Math.abs(dx*Math.cos(car.yaw)-dz*Math.sin(car.yaw))>2.05,'El rival debe poder adelantar al jugador inmóvil');
   }
   assert.ok(Math.hypot(a.pose.x-x,a.pose.z-z)<1.25);
   const delta=a.pose.yaw-yaw;
   assert.ok(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<.27);
   assert.ok(Math.hypot(a.pose.x-b.pose.x,a.pose.z-b.pose.z)>4.4);
   assert.ok(a.pose.lights&1&&b.pose.lights&1);
   const status=race.status(car);
   assert.ok(status.rank>=1&&status.rank<=3&&Number.isFinite(status.turn));
  }
  assert.equal(result,'lost');
  const end=route.path.at(-1)!;
  assert.ok(Math.hypot(a.pose.x-end.x,a.pose.z-end.z)<4);
 }
});
test('Ni quemar rueda ni acelerar recto ni dar un salto de posición suman derrape',()=>{
 const zone=driftZones[0],run=driftRun(zone),p=pose(zone.start);
 for(let i=0;i<100;i++)run.step(.05,p,1);
 p.speed=10;p.yaw=0;
 for(let i=0;i<100;i++){p.z+=.5;run.step(.05,p,1)}
 p.x+=10;run.step(.05,p,1);
 assert.equal(run.status().score,0);
 assert.equal(run.status().drifting,false);
 assert.equal(run.step(.05,{...p,id:p.id+1},1),'lost');
 const slow=driftRun(zone);
 for(let i=0;i<59;i++)assert.equal(slow.step(1,p,0),undefined);
 assert.equal(slow.step(1,p,0),'lost');
 assert.equal(slow.status().seconds,0);
});
test('El perímetro da cinco segundos para regresar y corta la cadena al salir',()=>{
 const zone=driftZones[0],run=driftRun(zone),p=pose(zone.start);
 p.speed=15;p.yaw=.4;
 for(let i=0;i<25;i++){p.z+=.75;run.step(.05,p,.8)}
 assert.ok(run.status().combo>1&&run.status().drifting);
 const score=run.status().score;
 p.x+=zone.radius+10;
 assert.equal(run.step(4,p,.9),undefined);
 assert.equal(run.status().grace,1);
 assert.equal(run.status().combo,1);
 assert.equal(run.status().score,score);
 assert.equal(run.step(.1,pose(zone.start),0),undefined);
 assert.equal(run.status().grace,5);
 assert.equal(run.step(5,p,.9),'lost');
});
test('La física del freno de mano permite ganar sin agotar los neumáticos a 30 y 120 Hz',()=>{
 for(const hz of [30,120]){
  const ground=new Ground([]);
  ground.extension={blocked:()=>false,roof:()=>0};
  const zone=driftZones[hz===30?0:1],run=driftRun(zone),p=pose(zone.start);
  const physics=vehiclePhysics(ground,trafficSpec(p,5));
  let brake=false,outcome:ReturnType<typeof run.step>;
  for(let i=0;i<60*hz&&!outcome;i++){
   if(p.speed>=17)brake=true;
   if(p.speed<7)brake=false;
   physics.step(p,1/hz,1,brake?1:0,brake);
   outcome=run.step(1/hz,p,physics.drift);
  }
  assert.equal(outcome,'won');
  assert.ok(run.status().score>=run.status().target);
  assert.ok(physics.tyres>0&&physics.tyres<1);
 }
});
test('La delimitación se adapta al suelo, se reutiliza al cambiar de polígono y se retira al terminar',()=>{
 const scene=new Scene(),ground=new Ground([]),markers=driftMarkers(scene,ground);
 assert.equal(scene.children.length,0);
 const m=new Matrix4();
 for(const zone of driftZones){
  markers.show(zone);markers.show(zone);
  assert.equal(scene.children.length,1);
  const mesh=scene.children[0];
  assert.ok(mesh instanceof InstancedMesh&&mesh.count>0&&mesh.visible);
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m);
   const x=m.elements[12],z=m.elements[14];
   assert.ok(Math.abs(Math.hypot(x,z)-zone.radius)<.001);
   const y=ground.surfaceHeight(zone.start.x+x,zone.start.z+z,0);
   assert.ok(m.elements[13]-m.elements[5]/2>=y-.001);
  }
  markers.show(undefined);
  assert.equal(mesh.visible,false);
 }
 markers.dispose();
 assert.equal(scene.children.length,0);
});
