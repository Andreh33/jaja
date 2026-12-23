import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addresses, type Valley} from '../src/components/reflejo/vega/data';
import {shift,sites,deliveries,atMarket,type Service} from '../src/components/reflejo/jobs/shift';
import {inventory} from '../src/components/reflejo/inventory';
import {account} from '../src/components/reflejo/vehicles/account';
import {Vector3} from 'three';
const valley:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const places=addresses(valley);

test('Correos · cada oficina ofrece tres destinos distintos y se paga una sola vez al bajar con la moto cerca',()=>{
 for(const id of ['correosMontijo','correosPuebla'] as const){
  const office=sites[id];
  for(let n=0;n<40;n++){
   const route=deliveries(office,places,()=>n/40);
   assert.equal(new Set(route.map(p=>p.id)).size,3);
   assert.ok(route.every(p=>p.zone===office.zone));
  }
  const wallet=account(),initial=wallet.balance;
  const body={x:office.x,y:0,z:office.z};
  const motor={...body,id:-91,yaw:0,steer:0,lights:0,speed:0};
  const driver={driving:false,duty:undefined as Service|undefined,dutyPosition:motor,
    startDuty(kind:Service){this.driving=true;this.duty=kind;return true},
    endDuty(){this.driving=false;this.duty=undefined}};
  const jobs=shift(body,driver,wallet,{phase:'idle',target:new Vector3(),hits:0,start:()=>false,update(){},reset(){},bash:()=>false},()=>{},()=>{});
  assert.ok(jobs.select(id,places));
  assert.ok(jobs.action());
  assert.equal(driver.duty,'correos');
  for(let i=1;i<=3;i++){
   const p=jobs.panel()!.point!;
   Object.assign(body,{x:p.x,z:p.z,y:p.y??0});
   assert.equal(jobs.action(),false);
   driver.driving=false;
   assert.equal(jobs.action(),false);
   Object.assign(motor,body);
   assert.ok(jobs.action());
   assert.equal(wallet.balance,initial+500*i);
   assert.equal(jobs.action(),false);
   assert.equal(wallet.balance,initial+500*i);
   driver.driving=i<3;
  }
  assert.equal(jobs.site,undefined);
  assert.equal(driver.duty,undefined);
 }
});

test('El mercado solo compra piezas de la mochila, conserva las equipadas y comprueba la posición en cada venta',()=>{
 const wallet=account(),initial=wallet.balance;
 wallet.award(4,'local-market');
 wallet.equipSlot(0,'game');
 for(const site of [sites.mercadoMontijo,sites.mercadoPuebla])assert.ok(atMarket({...site,y:site.y??0}));
 const body={x:0,y:0,z:0};
 const bag=inventory(wallet,()=>!!atMarket(body));
 assert.equal(bag.sellGame(true),0);
 Object.assign(body,sites.mercadoPuebla);
 assert.equal(bag.sellGame(),120);
 assert.equal(bag.sellGame(true),240);
 assert.equal(bag.sellGame(true),0);
 assert.equal(wallet.balance,initial+360);
 assert.equal(wallet.slots[0],'game');
});
