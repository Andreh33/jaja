import assert from 'node:assert/strict';
import test from 'node:test';
import { dispatch, offences } from '../src/components/reflejo/vehicles/dispatch';
import { isPatrol, patrolLimit } from '../src/components/reflejo/vehicles/pursuit';
import type { Target } from '../src/components/reflejo/vehicles/force-impact';
import { traffic } from '../src/components/reflejo/paseantes/traffic';
import { bodyAt, Ground } from '../src/components/reflejo/ground';

const vehicle=()=>({id:42,x:0,y:0,z:0,speed:5,steer:0,yaw:0,lights:0,damage:0});
const none=()=>{};

test('El aviso distingue robo, conducción sin carnet y los dos umbrales de colisiones',()=>{
 const car=vehicle(),watch=offences(),reports={stolen:false,carHits:0,pedestrianHits:0};
 const check=()=>watch.inspect(car,true,reports,false);
 reports.carHits=1;reports.pedestrianHits=2;
 assert.equal(check(),undefined);
 reports.carHits++;
 assert.match(check()!,/choques/);
 assert.equal(check(),undefined);
 reports.pedestrianHits+=3;
 assert.match(check()!,/peatones/);
 watch.reset();reports.carHits=reports.pedestrianHits=0;
 reports.stolen=true;
 assert.match(check()!,/robado/);
 reports.carHits+=3;
 watch.inspect(car,true,reports,true);
 assert.equal(check(),undefined,'el mismo vehículo robado no reactiva la búsqueda tras escapar');
 watch.inspect(undefined,true,reports,false);
 reports.stolen=false;
 assert.match(watch.inspect(car,false,reports,false)!,/carnet/);
});

test('Una esquiva no genera un parte de atropello y un impacto lleva la matrícula del vehículo responsable',()=>{
 const flow=traffic(new Ground([])),car={...vehicle(),id:0,width:1.9,length:4.3,vx:0,vz:12,z:-10,active:true};
 const person={id:0,body:bodyAt(0,0),yaw:0,speed:0,distance:0,look:0,talk:0,scale:1,stunned:false};
 const reports:(number|undefined)[]=[];
 flow.sample(.05,[car]);
 flow.collide(.05,1,[person],(_p,_v,_at,_speed,id)=>reports.push(id));
 car.z=-2;
 flow.sample(.05,[car]);
 for(let i=0;i<6;i++)flow.collide(.05,1.1+i*.05,[person],(_p,_v,_at,_speed,id)=>reports.push(id));
 assert.deepEqual(reports,[undefined,0]);
});

test('Los refuerzos llegan cada 10 segundos y conservan distancia entre sí',()=>{
 const guards=dispatch(()=>true,undefined,()=>[],none),car=vehicle();
 guards.begin(car);
 const times:number[]=[];
 for(let i=1;i<=1100;i++){
  car.z+=car.speed*.05;
  const outcome=guards.step(.05,car,car,4.42,1.86,none);
  if(outcome?.type==='backup')times.push(i*.05);
  assert.equal(guards.units.length,Math.min(patrolLimit,1+Math.floor(i/200)));
  for(const a of guards.units){
   assert.ok(isPatrol(a.id));
   for(const b of guards.units)if(a!==b)assert.ok(Math.abs(a.z-b.z)>4.42);
  }
 }
 assert.deepEqual(times,[10,20,30]);
 assert.equal(isPatrol(-2)||isPatrol(-100),false);
 guards.reset();assert.equal(guards.units.length,0);assert.equal(guards.wanted,false);
});

test('Girar y ocultarse rompe el seguimiento, sin que aparezcan refuerzos en la calle oculta',()=>{
 let hidden=false;
 const guards=dispatch((a,b)=>!hidden||Math.hypot(a.x-b.x,a.z-b.z)<1,undefined,()=>[],none);
 const car=vehicle();guards.begin(car);
 for(let n=0;n<160;n++){car.z+=.4;guards.step(.05,car,car,4.42,1.86,none)}
 hidden=true;
 let lost=0;
 for(let n=1;n<120;n++){
  car.x+=.6;car.yaw=Math.PI/2;
  const event=guards.step(.05,car,car,4.42,1.86,none);
  assert.equal(guards.units.length,1);
  if(event?.type==='lost')lost=n*.05;
 }
 assert.ok(lost>=4&&lost<4.4);
 assert.equal(guards.wanted,false);
 assert.equal(guards.units[0].speed,0);
});

test('Un coche interceptado recibe un único impulso y frena la patrulla, sin afectar a vehículos en otro nivel',()=>{
 const impulses:number[]=[],alerts:number[]=[];
 const car={...vehicle(),speed:0};
 const traffic:Target={...car,id:70,bus:false,w:1.8,h:1.4,d:4.15,z:-20,onImpact:(_x,z)=>impulses.push(z)};
 const bridge={...traffic,id:71,z:-27,y:4,onImpact:()=>assert.fail('Otro nivel de la calle')};
 const guards=dispatch(()=>true,undefined,()=>[bridge,traffic],speed=>alerts.push(speed));
 guards.begin(car);
 for(let i=0;i<55;i++)guards.step(.05,car,car,4.42,1.86,none);
 assert.equal(impulses.length,1);assert.ok(impulses[0]>2);assert.ok(alerts[0]>5);
 assert.ok(guards.units[0].z<-24);assert.equal(guards.units[0].speed,0);
});
