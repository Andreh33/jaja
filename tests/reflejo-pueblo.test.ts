import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {Ground,bodyAt} from '../src/components/reflejo/ground';
import {pueblo} from '../src/components/reflejo/pueblo';
import {sellers,mercado,counter,taximetro,type Cue} from '../src/components/reflejo/pueblo/negocios';
import {elders,rincones,ranks,balconies,gap} from '../src/components/reflejo/pueblo/sitios';
import {foundations} from '../src/components/reflejo/vega/solid';
import type {Valley} from '../src/components/reflejo/vega/data';
import type {VehiclePose} from '../src/components/reflejo/network/types';
import {account} from '../src/components/reflejo/vehicles/account';
import {detour,follow} from '../src/components/reflejo/pueblo/desvio';
import {vecinos} from '../src/components/reflejo/pueblo/vecinos';
import {lots,partition,failure} from '../src/components/reflejo/vega/fracture';
import {furniture} from '../src/components/reflejo/vega/furniture';
const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const quiet=()=>{};
const driver=()=>({vehicle:undefined as VehiclePose|undefined,selected:1,carOnly:false,carHits:0,pedestrianHits:0,taking:false,driving:false});
function park(r=0){
 const car={id:19,x:ranks[r].x+1.6,y:0,z:ranks[r].z-2,yaw:0,speed:0,steer:0,lights:0};
 return {...driver(),driving:true,carOnly:true,vehicle:car};
}
const weather={busy:false,wanted:false,night:false,damage:0};
test('Los rincones y puntos de taxi están sobre el mapa actual y libres de obstáculos',()=>{
 const g=new Ground([]),base=foundations(data,g);
 for(const n of [...rincones,...elders,...ranks,...new Set(ranks.flatMap(r=>r.destinations))]){
  const {x,y=0,z}=n;base.focus(x,z);
  assert.ok(g.safe({x,y,z}),x+' '+z);
 }
 for(const v of sellers){
  const at={...v,z:v.z+2.7};base.focus(v.x,v.z);
  assert.ok(g.safe(at));assert.equal(counter(at),v);
  assert.equal(counter({...at,z:at.z+1.21}),undefined);
 }
 base.dispose();
});
test('Regateo · paga una sola vez, no pierde mercancía por tardar y respeta el precio fijado',()=>{
 const w=account(),events:Cue[]=[];
 const m=mercado(w,quiet,k=>events.push(k));
 const n=sellers[0];
 w.catchFish({name:'Pieza',species:0,cm:43,kg:1,price:1,legendary:false});
 const price=w.fish[0].price,balance=w.balance;
 assert.ok(m.action(n));m.tick(4,n);
 assert.equal(events.at(-1),'refuse');assert.equal(w.fish.length,1);
 m.tick(4,n);assert.ok(m.action(n));m.tick(1.81,n);assert.ok(m.action(n));
 const agreed=m.deal!.offer!;assert.ok(agreed>price);
 m.tick(2,n);assert.ok(m.action(n));assert.equal(w.fish.length,0);
 assert.equal(w.balance,balance+agreed);assert.equal(m.action(n),false);
 m.tick(3,n);assert.ok(m.action(n));m.tick(1.76,n);m.action(n);m.action(n);m.tick(6,n);
 assert.equal(m.action(n),false);
});
test('Taxi con vehículo propio · GPS, embarque, propina, pago y protección ante saltos',()=>{
 const w=account(),d=park(),car=d.vehicle,tx=taximetro(d,w,quiet,quiet);
 car.speed=2;assert.equal(tx.action(car),false);
 car.speed=0;assert.ok(tx.action(car));tx.tick(2,false,false);
 const point=tx.panel(car)!.point!,start=w.balance;
 assert.ok(gap(point,car)>100);
 while(gap(car,point)>4){
  const delta=Math.min(1,2/gap(car,point));
  car.x+=(point.x-car.x)*delta;car.z+=(point.z-car.z)*delta;
  tx.tick(.1,false,false);
 }
 car.speed=3;assert.equal(tx.action(car),false);
 car.speed=0;assert.equal(tx.panel(car)?.button,'Cobrar');assert.ok(tx.action(car));
 const balance=w.balance;assert.ok(balance>start);
 tx.tick(.1,false,false);assert.equal(tx.action(car),false);assert.equal(w.balance,balance);
 tx.tick(25,false,false);car.x=ranks[0].x;car.z=ranks[0].z;
 assert.ok(tx.action(car));tx.tick(2,false,false);car.x=9999;tx.tick(.016,false,false);
 assert.equal(tx.fare,undefined);assert.equal(w.balance,balance);
});
test('Plaza y discoteca · vecino, balcón, saludo del pasajero y reinicio',async()=>{
 const b=bodyAt(elders[0].x,elders[0].z,.626),d=driver(),scene=new Scene(),events:Cue[]=[];
 const v=pueblo(scene,new Ground([]),b,d,account(),true,quiet,line=>events.push(line));
 v.update(.1,weather);assert.equal(v.cue(),'Saludar');assert.ok(v.action());
 for(let i=0;i<80&&!scene.children.length;i++)await new Promise(r=>setTimeout(r,10));
 assert.ok(scene.children.length);assert.equal(events[0],'family');
 const n=balconies[0];b.x=n.x;b.z=n.z-4;b.y=0;
 v.update(6,{...weather,wanted:true});
 assert.equal(events.at(-1),'grannyPolice');
 Object.assign(d,park(2));v.update(6,weather);
 assert.equal(events.at(-1),'drunkTaxi');
 assert.ok(v.action());assert.equal(events.at(-1),'drunkRide');v.update(.2,weather);
 assert.equal(v.riding,true);v.reset();assert.equal(v.riding,false);
 v.dispose();assert.equal(scene.children.length,0);
});
test('Taxi · se reserva el asiento de los amigos y no se cobra al perder una carrera',()=>{
 const w=account(),d={...park(1),frontOccupied:true},tx=taximetro(d,w,quiet,quiet);
 const balance=w.balance;
 assert.equal(tx.action(d.vehicle),false);
 d.frontOccupied=false;assert.equal(tx.action(d.vehicle),true);
 tx.tick(.32,false,false);d.frontOccupied=true;tx.tick(.1,false,false);
 assert.equal(tx.fare,undefined);assert.equal(w.balance,balance);
 d.frontOccupied=false;tx.tick(11,false,false);
 assert.equal(tx.action(d.vehicle),true);
 tx.tick(2,false,false);tx.tick(.1,false,true);
 assert.equal(tx.fare,undefined);assert.equal(w.balance,balance);
});

test('Mercadillo · apartarse de la mesa cancela el trato sin cobrar',()=>{
 const w=account(),m=mercado(w,quiet,quiet),v=sellers[2],balance=w.balance;
 assert.ok(m.action(v));m.tick(1.82,v);m.action(v);
 m.tick(.1);assert.equal(m.deal,undefined);assert.equal(w.balance,balance);
});

test('Taxi · ante la fachada caída de Correos se puede elegir una salida segura y terminar a pie',()=>{
 const scene=new Scene(),g=new Ground([]),base=foundations(data,g),props=furniture(scene,g,data,true);
 const view=vecinos(scene,g,true,[ranks[0]]);
 try {
  const d=park(),car=d.vehicle,w=account(),balance=w.balance;
  const notices:string[]=[];
  const tx=taximetro(d,w,msg=>notices.push(msg),quiet,(c,p,loss)=>detour(g,c,p,loss,data));
  assert.ok(tx.action(car));
  tx.tick(2,false,false);
  const goal=tx.fare!.point;
  const end={x:goal.x+22*Math.sin(goal.yaw),z:goal.z+22*Math.cos(goal.yaw)};
  while(gap(car,end)>1e-6){
   const k=Math.min(1,2.4/gap(car,end));
   car.x+=(end.x-car.x)*k;car.z+=(end.z-car.z)*k;
   tx.tick(.1,false,false);
  }
  car.yaw=goal.yaw+Math.PI;
  base.focus(car.x,car.z);props.focus(car.x,car.z);
  assert.equal(tx.panel(car)?.button,undefined);
  const index=lots(data),id=16071,plan=partition(index.rows[id],index.starts[id]);
  const keys=new Set(plan.base.map(cell=>cell.key));
  base.change(id,{plan,state:failure(plan,keys)});
  car.speed=2;
  tx.tick(.5,false,false,keys);
  assert.equal(tx.panel(car)?.button,undefined);
  assert.match(tx.panel(car)?.hint??'',/Frena/);
  car.speed=0;
  const rail=g.fixtures([-1,1].map(side=>({
   x:car.x+Math.cos(car.yaw)*side*1.65,z:car.z-Math.sin(car.yaw)*side*1.65,
   y:1,w:1,d:1.9,h:2,ry:car.yaw,color:'#545454',surface:'stone' as const,fixed:true,
  })));
  tx.tick(.5,false,false,keys);
  assert.match(tx.panel(car)?.hint??'',/No hay paso/);
  assert.equal(tx.action(car),false);
  rail();
  tx.tick(.5,false,false,keys);
  assert.equal(tx.panel(car)?.button,'Dejar aquí');
  // Repair between the offer and the click. No stale route or reward.
  const copy=new Set(keys);
  keys.clear();base.change(id);
  assert.equal(tx.action(car),false);
  assert.equal(w.balance,balance);
  base.change(id,{plan,state:failure(plan,copy)});
  tx.tick(.5,false,false,copy);
  const walk=tx.fare!.walk!;
  assert.ok(walk.length>=20&&walk.length<32);
  for(let t=0;t<=walk.length;t+=.14){
   const p=follow(walk,t);
   assert.ok(g.safe(p)&&!g.inWater(p.x,p.z,p.y));
  }
  const finish=follow(walk,walk.length);
  assert.ok(gap(finish,goal)<3.3);
  view.update(10,car,tx.fare,d,false);
  assert.ok(tx.action(car));
  const paid=w.balance;
  assert.ok(paid>balance);
  assert.match(notices.at(-1)!,/Sigue a pie/);
  assert.equal(tx.action(car),false);assert.equal(w.balance,paid);
  for(let t=10;t<=10+walk.length/1.26+1;t+=.05)view.update(t,car,tx.fare,d,false);
  const actor=scene.getObjectByName('Maleta de cabina')!.parent!;
  assert.ok(actor.visible&&gap(actor.position,finish)<.1);
 } finally {view.dispose();props.dispose();base.dispose()}
});
