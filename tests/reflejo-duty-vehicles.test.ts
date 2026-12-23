import assert from 'node:assert/strict';
import test,{type TestContext} from 'node:test';
import {Scene,Mesh} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {cruise} from '../src/components/reflejo/vehicles/cruise';
import {dutyStart,dutyVehicle} from '../src/components/reflejo/vehicles/duty';
import {account} from '../src/components/reflejo/vehicles/account';
import {driving} from '../src/components/reflejo/vehicles/driving';
import {oficinas} from '../src/components/reflejo/vega/oficinas';
import {readFileSync} from 'node:fs';
import {portals} from '../src/components/reflejo/vega/access';
import {outerLanes,survey,type Valley} from '../src/components/reflejo/vega/data';
import {furniture} from '../src/components/reflejo/vega/furniture';
import {foundations} from '../src/components/reflejo/vega/solid';
import {supplement} from '../src/components/reflejo/vega/supplement';
import {chase} from '../src/components/reflejo/jobs/chase';
import {schedules} from '../src/components/reflejo/vega/rush-routes';
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics';
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';

type Host=Parameters<typeof cruise>[0];
function canvas(t:TestContext){
 const context={fillRect(){},fillText(){},save(){},restore(){},translate(){},rotate(){},beginPath(){},lineTo(){},moveTo(){},fill(){}};
 for(const [name,value] of Object.entries({localStorage:{getItem(){return null},setItem(){}},
  document:{createElement:()=>({getContext:()=>context})}})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,configurable:true});
  t.after(()=>previous?void Object.defineProperty(globalThis,name,previous):void Reflect.deleteProperty(globalThis,name));
 }
}
function service(room:Host['room']=()=>null){
 const ground=new Ground([]),body=bodyAt(0,-60);
 let siren:number|undefined;
 const sound={hit(){},emit(){},motor(){},radio(){},siren(n?:number){siren=n}};
 const driver=cruise({ground,body,blocks:{} as Host['blocks'],active:()=>true,room,changed(){},notify(){},sound});
 return {ground,body,driver,sound,get siren(){return siren}};
}
test('Los vehículos de turno se aparcan, se recuperan y se retiran sin alterar el garaje ni la flota de sala',()=>{
 const room={sample(){return []},vehicles(){return []}} as unknown as NonNullable<ReturnType<Host['room']>>;
 const {ground,body,driver}=service(()=>room);
 for(const role of ['local','guardia','correos'] as const){
  Object.assign(body,bodyAt(0,-60));
  assert.ok(driver.startDuty(role));
  assert.equal(driver.duty,role);
  assert.ok(!driver.startDuty(role));
  assert.equal(driver.parking().active,null);
  assert.equal(driver.parking().cars.length,0);
  assert.equal(driver.carOnly,false);
  const car=driver.dutyPosition!;
  for(let i=0;i<60;i++){
   driver.network(i*16,1/60);
   driver.step(1/60,1,0,false);driver.frame(1/60,true);
  }
  assert.ok(car.z>-58);
  driver.exit();
  assert.equal(driver.duty,undefined);
  assert.equal(driver.dutyPosition,car);
  assert.equal(driver.prompt(),'Conducir');
  assert.ok(driver.enter());
  assert.equal(driver.duty,role);
  assert.equal(driver.vehicle,car);
  driver.endDuty();
  assert.equal(driver.dutyPosition,undefined);
  assert.ok(!driver.driving);
  assert.equal(ground.local(0,-60,40).length,0);
 }
});
test('El fugitivo puntúa por impacto separado y el coche averiado permanece sólido',()=>{
 const {driver}=service();
 assert.ok(driver.startDuty('guardia'));
 const car=driver.vehicle!;
 const fugitive={...car,id:-90,z:car.z+5,damage:0};
 const hits:number[]=[];
 const step=()=>{
  driver.dutyTarget(fugitive,id=>hits.push(id));
  driver.step(1/60,1,0,false);driver.frame(1/60,true);
 };
 for(let i=1;i<=5;i++){
  car.z=fugitive.z-5;car.speed=10;
  for(let j=0;j<90;j++)step();
  assert.ok(fugitive.z-car.z>3.9);
  assert.equal(driver.dutyHits,i);
 }
 assert.deepEqual(hits,[-90,-90,-90,-90,-90]);
 fugitive.damage=1;car.z=fugitive.z-5;car.speed=10;
 for(let j=0;j<60;j++)step();
 assert.ok(fugitive.z-car.z>3.9);
 assert.equal(driver.dutyHits,5);
 driver.endDuty();
 assert.equal(driver.dutyHits,0);
});
test('Sin carnet en servicio, sirena solo al conducir patrullas y sin sanciones',t=>{
 canvas(t);
 const engine=service();
 const {ground,driver,body,sound}=engine;
 const scene=new Scene(),wallet=account();
 const road=driving({scene,ground,driver,body,sound:sound as unknown as Parameters<typeof driving>[0]['sound'],
  mobile:true,wallet,notify(){},ambient:()=>[],withdraw:()=>undefined,focus(){}});
 for(const kind of ['correos','local','guardia'] as const){
  assert.ok(driver.startDuty(kind));
  driver.vehicle!.speed=4;
  for(let n=0;n<200;n++)road.update(.1,true,n*100);
  assert.ok(!road.wanted&&!road.detained&&!driver.stalled);
  assert.equal(engine.siren!==undefined,kind!=='correos');
  road.update(.1,false,20000);
  assert.equal(engine.siren,undefined);
  driver.exit();road.update(.1,true,20100);
  assert.equal(engine.siren,undefined);
  driver.endDuty();
 }
 road.dispose();
});
test('En las cinco oficinas, el vehículo se orienta en paralelo a la fachada y se desmonta entero',t=>{
 canvas(t);
 const scene=new Scene(),ground=new Ground([]);
 ground.extension={blocked:()=>false,roof:()=>0};
 for(const [key,office] of Object.entries(oficinas)){
  const kind=key.startsWith('policia')?'local':key.startsWith('guardia')?'guardia':'correos';
  const start=dutyStart(kind,office);
  assert.ok(Math.abs(Math.cos(start.yaw-office.yaw))<.14);
  const unit=dutyVehicle(ground,scene,kind,start,()=>false,true)!;
  assert.ok(unit);
  unit.apply(unit.entry.car,0,0,true,.2,false,.15,false);
  let geometry=0;
  scene.traverse(obj=>{if(obj instanceof Mesh)geometry+=obj.geometry.getAttribute('position').count});
  assert.ok(geometry>5000);
  unit.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(ground.local(start.x,start.z,5).length,0);
 }
});
test('Un recinto ocupado no permite montar el vehículo dentro de una pared',()=>{
 const {ground,driver}=service();
 ground.extension={blocked:()=>true,roof:()=>0};
 assert.ok(!driver.startDuty('local',{x:2200,z:-60,yaw:0}));
 assert.equal(driver.dutyPosition,undefined);
});
test('Vegas Bajas · la moto y las patrullas salen de sus cinco sedes y admiten volver al asiento',t=>{
 const read=(name:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+name+'.json','utf8'));
 const data:Valley=read('valle');
 survey(data,read('alturas-v1'));
 outerLanes(data,read('vias-v1'));
 supplement(data);portals(data);
 const {ground,driver,body}=service();
 const map=foundations(data,ground),objects=furniture(new Scene(),ground,data,true);
 const pursuit=chase(new Scene(),ground,driver,true);
 const streets=schedules(data);
 t.after(()=>{pursuit.dispose();driver.dispose();objects.dispose();map.dispose()});
 for(const [key,office] of Object.entries(oficinas)){
  const kind=key.startsWith('policia')?'local':key.startsWith('guardia')?'guardia':'correos';
  map.focus(office.x,office.z);objects.focus(office.x,office.z);
  Object.assign(body,bodyAt(office.x,office.z,ground.surfaceHeight(office.x,office.z,0)));
  assert.ok(driver.startDuty(kind),key);
  const start={...driver.vehicle!};
  assert.ok(Math.hypot(start.x-office.x,start.z-office.z)<15,key);
  driver.exit();
  assert.ok(ground.safe(body),key+' · bajar en la sede');
  assert.ok(driver.enter(),key+' · volver a montar');
  for(let n=0;n<111;n++){
   driver.step(1/60,1,0,false);driver.frame(1/60,true);
  }
  const car=driver.vehicle!;
  const travel=Math.hypot(car.x-start.x,car.z-start.z);
  assert.ok(travel>9,key+' · salida sin obstáculos');
  driver.exit();
  assert.ok(ground.safe(body),key+' · bajar tras conducir');
  assert.ok(driver.enter(),key+' · continuar la ruta');
  if(kind!=='correos'){
   assert.ok(pursuit.start(office,streets));
   const target=pursuit.car!;
   // Start each approach on a clear straight, six metres behind the
   // getaway car. Only the production collision solver can award a hit.
   const check=vehiclePhysics(ground,trafficSpec(car,8));
   for(let n=1;n<=5;n++){
    for(let i=0;i<200;i++){
     map.focus(target.x,target.z);objects.focus(target.x,target.z);
     if(Math.abs(target.steer)<.12&&[6,5,4,3].every(d=>check.free(
      target.x-d*Math.sin(target.yaw),target.z-d*Math.cos(target.yaw),target.yaw,target.y)))break;
     pursuit.update(.07,body,car);
    }
    Object.assign(car,{x:target.x-6*Math.sin(target.yaw),z:target.z-6*Math.cos(target.yaw),
     y:target.y,yaw:target.yaw,speed:target.speed+11});
    for(let i=0;i<32&&pursuit.hits<n;i++){
     driver.step(1/60,1,0,false);driver.frame(1/60,true);
     pursuit.update(1/60,body,car);
    }
    assert.equal(pursuit.hits,n,key+' · golpe en persecución '+n);
   }
   assert.equal(pursuit.phase,'foot');
   assert.equal(target.damage,1);
   pursuit.reset();
  }
  driver.endDuty();
 }
});
