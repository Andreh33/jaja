import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { approach } from '../src/components/reflejo/emergencias/route';
import { railFixtures } from '../src/components/reflejo/vega/aceras';
import { barrierKey } from '../src/components/reflejo/vega/barriers';
import type { Block, Lane, Valley } from '../src/components/reflejo/vega/data';
import { guideTo } from '../src/components/reflejo/vega/map-route';
import { originalLane } from '../src/components/reflejo/vega/peatonales';
import { alignStreets, furnitureSurvey } from '../src/components/reflejo/vega/replanteo';
import { supplement } from '../src/components/reflejo/vega/supplement';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
supplement(data);
alignStreets(data);
const survey = furnitureSurvey(data);
const lanes = (v: Valley) => Object.values(v.tiles).flatMap(([,rows]) => rows);
const rows = lanes(data), changed = rows.filter(r => originalLane(r) !== r);

// Numbers of street segments, map edges and remaining class 0 approaches.
const sections: [string,number,number,number][] = [
  ['Calle Poeta Miguel Hernández',8,4,0],
  ['Calle Lepanto',2,1,1],
  ['Calle Palafox',2,1,2],
  ['Calle Santa Eulalia',2,1,2],
  ['Calle la Concha',1,1,3],
  ['Calle Castelar',1,1,2],
  ['Plaza Constitución',4,4,2],
  ['Calle Teide',1,1,3],
  ['Modesto Cabezas de la Riva',9,5,0],
  ['Pedro Grajera',3,1,3],
  ['Luna',4,3,0],
  ['Carretera Puebla A Lobón',3,1,19],
];

test('Peatonales · solo cambia el uso de los ejes cotejados en Montijo y Puebla', () => {
  assert.deepEqual([0,1].map(t => changed.filter(r => r[7] === t).length), [33,7]);
  for (const row of changed) {
    const source = originalLane(row);
    assert.equal(source[5],0);
    const copy = source.slice();
    copy[5] = 2;
    assert.deepEqual(row,copy);
  }
  for (const [name,n,m,access] of sections) {
    const i = data.names.indexOf(name);
    assert.equal(changed.filter(r => r[6] === i).length,n,name);
    assert.equal(rows.filter(r => r[6] === i && r[5] === 0).length,access,name);
    const walks = data.network.filter(r => r[1] === i && r[2] === 2);
    assert.equal(walks.reduce((sum,[,,,xy]) => sum + xy.length / 2 - 1,0),m,name);
  }
  assert.equal(changed.filter(r => r[8]).length,4);
});

test('Peatonales · el mapa conserva los cruces, los accesos por ambos lados y la carretera a Lobón', () => {
  function edges(v: Valley) {
    const list: number[][] = [];
    for (const [town,i,,xy] of v.network)
      for (let j = 2; j < xy.length; j += 2)
        list.push([town,i,xy[j-2],xy[j-1],xy[j],xy[j+1]]);
    return list;
  }
  assert.deepEqual(edges(data),[
    ...edges(survey),
    [1,39,26887,9615,26506,9575],
    [1,39,26506,9575,26468,9584],
    [0,448,36131,-11596,36323,-11114],
    [0,449,45451,-10897,45565,-10594],
    [0,449,45565,-10594,45669,-10294],
    [0,449,45669,-10294,45609,-9950],
    [0,449,45609,-9950,45559,-9650],
    [0,449,45559,-9650,45508,-9350],
    [0,449,45508,-9350,45442,-8990],
    [0,449,45442,-8990,45355,-8509],
  ]);
  const kind = (path: number[]) => data.network.find(([,,,xy]) => xy.join() === path.join())?.[2];
  assert.equal(kind([43880,-3693,43784,-3710]),0);
  assert.equal(kind([43784,-3710,43265,-3800]),2);
  assert.equal(kind([34570,-7506,34489,-7470,34416,-7590]),0);
  assert.equal(kind([28843,13271,28857,13356]),0);
  assert.equal(kind([28857,13356,29748,13358]),2);
  assert.equal(kind([28857,13356,28873,13449]),0);
  const start = {x:3405.1,z:-1046.6}, end = {x:3339.9,z:-1265.6};
  const route = guideTo(end,data.network)(start);
  assert.equal(route.direct,false);
  assert.ok(route.distance > guideTo(end,survey.network)(start).distance + 30);
  const luna = guideTo({x:2363.8,z:964.3},data.network)({x:2263,z:960.9});
  assert.equal(luna.direct,false);
  assert.ok(luna.line.some(p => p.x === 2300.1 && p.z === 963.8));
  const lepanto = {x:4352.45,z:-375.5};
  const stop = approach(lepanto,data.network)?.[0].getPoint(0);
  assert.ok(stop && Math.hypot(stop.x-lepanto.x,stop.z-lepanto.z) > 10);
});

test('Pintor Murillo · continuidad de la guía y parada de emergencia entre Silos y Pintor Rosales', () => {
  const link = [26887,9615,26506,9575,26468,9584];
  assert.deepEqual(data.network.filter(([, , ,xy])=>xy.join()===link.join()),[[1,39,0,link]]);
  assert.equal(data.streets.find(([town,i])=>town===1&&i===39)?.[5],278);
  const a = {x:2717.8,z:963.8}, b = {x:2614.1,z:958.1};
  for (const [start,end] of [[a,b],[b,a]]) {
    const route = guideTo(end,data.network)(start);
    assert.equal(route.direct,false);
    assert.ok(route.distance > 104 && route.distance < 105);
    assert.ok(route.line.some(p=>p.x===2650.6 && p.z===957.5));
    assert.ok(guideTo(end,survey.network)(start).distance > route.distance+100);
  }
  const stop = approach({x:2672,z:960},data.network)?.[0].getPoint(0);
  assert.ok(stop && Math.hypot(stop.x-2672,stop.z-960)<.3);
});

test('Hipólito Gragera · los cruces con Isaac Peral y Gabriel y Galán enlazan sin invadir Tajo', () => {
  const i = data.names.indexOf('Calle Hipólito Gragera Barragán');
  assert.equal(i,448);
  assert.equal(data.streets.find(([town,id])=>town===0&&id===i)?.[5],52);
  const a = {x:3593.2,z:-1154}, b = {x:3627.9,z:-1109.5};
  for (const [start,end] of [[a,b],[b,a]]) {
    const route = guideTo(end,data.network)(start);
    assert.equal(route.direct,false);
    assert.ok(route.distance > 77 && route.distance < 78);
    assert.ok(route.line.some(p=>p.x===3613.1 && p.z===-1159.6));
    assert.ok(route.line.some(p=>p.x===3632.3 && p.z===-1111.4));
    assert.ok(guideTo(end,survey.network)(start).distance > route.distance+140);
  }
  const stop = approach({x:3622.69,z:-1135.5},data.network)?.[0].getPoint(0);
  assert.ok(stop && Math.hypot(stop.x-3622.69,stop.z+1135.5)<.05);
});

test('Punto Limpio · acceso desde Estación y fin del asfalto antes del recinto', () => {
  const i = data.names.indexOf('Calle del Punto Limpio');
  assert.equal(i,449);
  assert.equal(data.streets.find(([town,id])=>town===0&&id===i)?.[5],245);
  const route=guideTo({x:4535.5,z:-850.9},data.network)({x:4450.6,z:-1057.5});
  assert.equal(route.direct,false);
  assert.ok(route.distance>345 && route.distance<346);
  assert.ok(route.line.some(p=>p.x===4545.1 && p.z===-1089.7));
  assert.ok(route.line.every(p=>p.z<=-850.9));
  const stop = approach({x:4557.15,z:-972.5},data.network)?.[0].getPoint(0);
  assert.ok(stop && Math.hypot(stop.x-4557.15,stop.z+972.5)<.05);
});

test('Peatonales · claves persistentes de barandillas y cierres, incluido el acceso al Punto Limpio', () => {
  // Reconstruct the aligned streets immediately before their change of use.
  // Use fresh rows to force an independent railing plan for both passes.
  const tiles: Record<number,Block> = {};
  for (const [id,[plots,lanes]] of Object.entries(data.tiles)) {
    const old = survey.tiles[+id]?.[1] ?? [];
    assert.ok(lanes.length>=old.length);
    tiles[+id] = [plots,lanes.slice(0,old.length).map((row,j) => {
      if (old[j][5] <= 1) assert.equal(barrierKey(data,row,63),barrierKey(survey,old[j],63));
      assert.equal(originalLane(row)[5],old[j][5]);
      return originalLane(row).slice() as Lane;
    })];
  }
  const previous = {...data, tiles, network:survey.network};
  const fixtures = (v: Valley) => railFixtures(lanes(v),v,true).filter(p => p.breakaway);
  const before = fixtures(previous);
  assert.ok(before.length > 6000);
  const after = fixtures(data);
  assert.deepEqual(after.map(p=>p.breakaway),before.map(p=>p.breakaway));
  const stable = (p:typeof before[number])=>p.breakaway!==3462081 && p.breakaway!==3462082;
  assert.deepEqual(after.filter(stable),before.filter(stable));
  const rail = (id:number)=>after.find(p=>p.breakaway===id)!;
  assert.ok(Math.abs(rail(3462081).x-4531.19433)<.0001);
  assert.ok(rail(3462082).w>3.7 && rail(3462082).w<3.8);
  assert.ok(rail(3462113).w>2 && rail(3462113).w<2.5);
});
