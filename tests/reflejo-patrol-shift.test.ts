import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { shift,sites,type Service } from '../src/components/reflejo/jobs/shift';
import { radar } from '../src/components/reflejo/jobs/radar';
import { account } from '../src/components/reflejo/vehicles/account';
import { airPatrol } from '../src/components/reflejo/vehicles/air-patrol';
import { inspection } from '../src/components/reflejo/vehicles/inspection';

const control={town:'Montijo',street:'Prueba',distance:26,seconds:20,onRoad:true};

test('Control · documentos solo en reposo, lectura de entrada y una única sanción por control',()=>{
  const results:string[]=[];
  const station=inspection((reason,speed)=>results.push(reason+' '+speed));
  const car={id:1,speed:20};
  station.update(.1,{...control,onRoad:false},car);
  assert.equal(station.active,false);
  station.update(.1,control,car);
  station.show(car,true);
  car.speed=0;
  station.update(.1,{...control,distance:11},car);
  station.show(car,true);
  station.show(car,true);
  assert.deepEqual(results,['speed 72']);
  station.update(6,control,car);
  station.update(2,control,car);
  assert.equal(station.active,false);
  station.update(45,control,car);
  station.update(.1,{...control,distance:11},car);
  station.show(car,true);
  assert.deepEqual(results,['speed 72','clear 0']);
});

test('Control · sanción al rebasarlo, inmunidad al girar antes de llegar',()=>{
  const results:string[]=[];
  const station=inspection(reason=>results.push(reason));
  const car={id:1,speed:8};
  for(const distance of [21,18,24,36,26,10,19,30,40]) station.update(.1,{...control,distance},car);
  assert.deepEqual(results,['missed']);
});

test('Apoyo aéreo · no revela objetivos ocultos ni deja geometrías en escena',()=>{
  const scene=new Scene(),air=airPatrol(scene,new Ground([]),true);
  const target={x:1,y:0,z:0};
  air.update(10,target,true,false);
  assert.equal(air.active,false);
  air.update(3,target,true,false);
  assert.equal(air.active,true);
  const model=scene.getObjectByName('Patrulla aérea')!;
  assert.ok(model&&model.position.y>28);
  air.update(.2,{...target,x:5000},true,true);
  assert.ok(Math.abs(model.position.x)<100);
  air.update(.1,target,false,false);
  assert.equal(air.active,false);
  air.dispose();
  assert.equal(scene.children.length,0);
});

function precinct(id:'policiaPuebla'|'policiaMontijo'|'guardiaCivil'){
  const office=sites[id];
  const body={x:office.x,y:0,z:office.z};
  const frame={...body,id:-91,yaw:0,steer:0,lights:0,speed:0};
  const driver={driving:false,duty:undefined as Service|undefined,dutyPosition:frame,
    startDuty(kind:Service){this.driving=true;this.duty=kind;return true},
    endDuty(){this.driving=false;this.duty=undefined}};
  const wallet=account(),initial=wallet.balance;
  const scene=new Scene();
  const cars=[1,2,3].map(id=>({id,x:0,y:0,z:0,yaw:0,w:2,d:4,h:2,bus:false,speed:10}));
  const station=radar(scene,new Ground([]),()=>cars);
  const chase={phase:'idle' as 'idle'|'car'|'caught',start(){this.phase='car';return true},
    reset(){this.phase='idle'},target:new Vector3(),hits:0,update(){},bash:()=>false};
  const jobs=shift(body,driver,wallet,chase,()=>{},()=>{},station);
  assert.ok(jobs.select(id,[]));
  assert.ok(jobs.action());
  return {jobs,driver,scene,initial,wallet,cars,station,body,chase,frame};
}

for(const site of ['policiaMontijo','policiaPuebla'] as const)test('Radar y patrulla · '+site,()=>{
  const {jobs,driver,scene,initial,wallet,cars,station,body,chase,frame}=precinct(site);
  assert.equal(chase.phase,'idle');
  assert.equal(driver.duty,'local');
  const first=jobs.panel()!.point!;
  for(let n=0;n<2;n++){
    const post=jobs.panel()!.point!;
    assert.equal(post.zone,sites[site].zone);
    if(n===1)assert.notEqual(first.name,post.name);
    Object.assign(body,{x:post.x,z:post.z,y:0});
    Object.assign(frame,body);
    assert.equal(jobs.action(),false);
    driver.driving=false;
    assert.ok(jobs.action());
    if(n===0)for(const car of cars)Object.assign(car,body,{yaw:post.yaw});
    else cars.length=0;
    jobs.update(.16);
    assert.equal(station.status().count,n===0?3:0);
    assert.ok(scene.getObjectByName('Trípode de Policía Local'));
    jobs.update(n===0?5:14);
    driver.driving=true;
  }
  assert.equal(jobs.site,undefined);
  assert.equal(wallet.balance,initial+950);
  station.dispose();
  assert.equal(scene.children.length,0);
});

test('Guardia Civil · pago al completar la persecución sin repetir',()=>{
  const {jobs,driver,wallet,initial,chase}=precinct('guardiaCivil');
  assert.equal(driver.duty,'guardia');
  assert.equal(chase.phase,'car');
  chase.phase='caught';
  jobs.update(1);jobs.update(1);
  assert.equal(wallet.balance,initial+1250);
  assert.equal(jobs.site,undefined);
});
