import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coordinate} from '../src/components/reflejo/vega/atlas';
import {guideTo, measure} from '../src/components/reflejo/vega/map-route';
import type {Valley} from '../src/components/reflejo/vega/data';

test('La marca libre conserva el punto exacto y el cálculo de distancia en la misma calle',()=>{
 const place={id:'map-pin',zone:'Distrito',hint:'',name:'Punto marcado',x:10,z:35,yaw:0};
 assert.deepEqual(coordinate(place),{x:10,z:35});
 const route=guideTo(coordinate(place));
 assert.equal(route({x:22,z:35}).distance,12);
 assert.equal(route({x:11,z:35}).distance,1);
 assert.equal(route({x:11,z:35}).turn,'finish');
 assert.equal(measure(1545),'1,5 km');
});

test('Los giros se orientan según el sentido de llegada y se recalculan si cambias de calle',()=>{
 const right=guideTo({x:-45,z:35}), left=guideTo({x:45,z:35});
 const start={x:0,z:20};
 assert.equal(right(start).turn,'right');
 assert.equal(left(start).turn,'left');
 assert.equal(right(start).metres,15);
 assert.equal(right({x:-65,z:20}).turn,'left');
 assert.equal(right({x:-65,z:20}).distance,35);
});

test('Al levantarse el puente la ruta bordea el canal del Distrito',()=>{
 const start={x:0,z:20},end={x:0,z:72};
 assert.equal(guideTo(end)(start).distance,52);
 const detour=guideTo(end,[],true)(start);
 assert.equal(detour.distance,182);
 assert.ok(detour.line.some(p=>Math.abs(p.x)>=65));
});

test('Los cuatro núcleos conectan con Autos RS por las vías reales del juego y las zonas aisladas indican rumbo',()=>{
 const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
 const goal={x:3046.92,z:-702.12};
 const route=guideTo(goal,data.network);
 for(const p of [{x:0,z:30},{x:6172,z:3040},...data.plazas.map(({at:[x,z]})=>({x,z}))]){
  const {line,direct,distance}=route(p);
  assert.equal(direct,false);
  assert.deepEqual(line.at(-1),goal);
  assert.ok(distance>Math.hypot(p.x-goal.x,p.z-goal.z)&&distance<7000);
  if(p.x===0)assert.ok(line.some(pt=>pt.x===350&&pt.z===87));
 }
 assert.equal(route({x:16000,z:13000}).direct,true);
});
