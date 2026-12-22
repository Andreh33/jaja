import assert from 'node:assert/strict';
import test, {before} from 'node:test';
import {readFileSync} from 'node:fs';
import {checkpointAt,checkpointClock,checkpointSites,patrolRoutes} from '../src/components/reflejo/vehicles/checkpoints';
import {getValley,type Valley} from '../src/components/reflejo/vega/data';
import {sample,schedules} from '../src/components/reflejo/vega/rush-routes';
import {Ground} from '../src/components/reflejo/ground';
import {foundations} from '../src/components/reflejo/vega/solid';

let data:Valley;
before(async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async p=>new Response(readFileSync('public'+String(p).split('?')[0]));
 try{data=await getValley()}finally{globalThis.fetch=previous}
});

test('El reloj de sala mueve los dos controles cada 20 segundos sin repetir hasta cerrar la ronda',()=>{
 const now=1_800_000_000_000;
 for(const town of [0,1] as const){
  const visited=new Set<string>();
  const count=checkpointSites[town].length;
  for(let i=0;i<count;i++){
   const stamp=now+20_000*i,point=checkpointAt(town,stamp);
   assert.equal(point,checkpointAt(town,stamp+19_999));
   assert.notEqual(point,checkpointAt(town,stamp+20_000));
   visited.add(point.street);
  }
  assert.equal(visited.size,count);
  assert.equal(checkpointAt(town,now),checkpointAt(town,now+count*20_000));
 }
});

test('El control respeta la posición inicial, la aproximación y la retirada al correr o ser perseguido',()=>{
 const {tick}=checkpointClock();
 const p=checkpointAt(0,0),q=checkpointAt(0,20_000);
 const player={x:p.x+90,z:p.z};
 assert.equal(tick(0,p,true),undefined);
 assert.equal(tick(19_999,player,true),undefined);
 assert.equal(tick(20_000,player,true),undefined);
 assert.equal(tick(20_010,q,true)?.point,q);
 assert.equal(tick(20_020,q,false),undefined);
 assert.equal(tick(20_050,q,true),undefined);
 assert.equal(tick(NaN,q,true),undefined);
 assert.equal(tick(0,player,true)?.seconds,20);
 assert.equal(tick(19_999,p,true)?.seconds,1);
 assert.equal(tick(20_000,p,true),undefined);
 assert.equal(tick(20_001,{x:q.x+160,z:q.z},true),undefined);
});

test('Los vehículos y los conos caben en arcenes de vías reales y quedan fuera de la calzada y las entradas',()=>{
 const roads=Object.values(data.tiles).flatMap(tile=>tile[1]);
 const ground=new Ground([]),base=foundations(data,ground);
 try{
  for(const town of [0,1] as const)for(const p of checkpointSites[town]){
   const road=roads.find(row=>p.axis.every((v,i)=>v===row[i]));
   assert.ok(road,p.street);
   const [x,z,u,v,width,,name,area]=road;
   assert.equal(area,town);
   assert.equal(data.names[name].toLowerCase(),p.street.toLowerCase());
   assert.equal(width,p.width);
   assert.ok(Math.hypot(u-x,v-z)>2400);
   assert.ok(data.places.every(point=>Math.hypot(p.x-point[2],p.z-point[3])>=34));
   base.focus(p.x,p.z);
   const y=ground.surfaceHeight(p.x,p.z,0);
   const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
   for(const a of [-.95,0,.95,1.29])for(const b of [-4.3,-2,-1,0,1,2,4.3]){
    const q={x:p.x+a*c+b*s,z:p.z-a*s+b*c,y};
    const edgeDistance=Math.abs((q.x-x*.01)*(v-z)-(q.z-z*.01)*(u-x))/Math.hypot(u-x,v-z)-width*.005;
    assert.ok(edgeDistance>.22,p.street);
    assert.ok(Math.abs(ground.surfaceHeight(q.x,q.z,0)-y)<.045,p.street);
    assert.ok(ground.safe(q,true),p.street);
   }
  }
 }finally{base.dispose()}
});

test('Las patrullas usan cuatro circuitos distintos del tráfico sin saltos al cerrar cada vuelta',()=>{
 const timetable=schedules(data);
 const routes=patrolRoutes(data);
 assert.ok(routes);
 assert.equal(routes.length,4);
 assert.equal(new Set(routes.map(route=>route.track)).size,4);
 const car=()=>({x:0,z:0,speed:0,yaw:0,steer:0,arc:0});
 for(const route of routes){
  const {track,phase}=route;
  assert.ok(track.length>300);
  assert.ok([...timetable.values()].some(list=>list.some(t=>t.track===track)));
  assert.ok([...timetable.values()].every(list=>list.every(t=>t.track!==track||t.phase!==phase)));
  const start=sample(route,track.period-phase-.002,car());
  const end=sample(route,track.period-phase+.002,car());
  const turn=end.yaw-start.yaw;
  assert.ok(Math.hypot(end.x-start.x,end.z-start.z)<.04);
  assert.ok(Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))<.04);
  assert.ok(track.line.every(k=>k.speed>0&&k.speed<=8.61));
 }
});

test('La huella de cada patrulla libra las fachadas durante todo el recorrido',()=>{
 if(!patrolRoutes(data))schedules(data);
 const routes=patrolRoutes(data);
 assert.ok(routes);
 const ground=new Ground([]),base=foundations(data,ground);
 const p={x:0,z:0,speed:0,yaw:0,steer:0,arc:0};
 try{
  for(const trip of routes)for(let t=0;t<trip.track.period;t+=.1){
   sample(trip,t,p);
   base.focus(p.x,p.z);
   const y=ground.surfaceHeight(p.x,p.z,0);
   const s=Math.sin(p.yaw),c=Math.cos(p.yaw);
   for(const a of [-.83,0,.83])for(const b of [-1.99,0,1.99]){
    const q={x:p.x+c*a+s*b,z:p.z-s*a+c*b,y};
    assert.ok(ground.safe(q,true),`Ruta ${trip.id} en ${q.x},${q.z}`);
   }
  }
 }finally{base.dispose()}
});
