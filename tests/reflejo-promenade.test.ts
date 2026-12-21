import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import type { Person } from '../src/components/reflejo/paseantes/rig';
import { getValley, type Valley } from '../src/components/reflejo/vega/data';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { neighbours } from '../src/components/reflejo/vega/neighbours';
import { avoidCars, stroll, walksNear } from '../src/components/reflejo/vega/promenade';
import { foundations } from '../src/components/reflejo/vega/solid';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const scene = new T.Scene();
const sites: [string,number,number][] = [
  ['Barbaño · Plaza de España',6179.52,3033.6],['Barbaño · Mayor',6021.77,3038.88],
  ['Colón',3173.24,-100.82],['Carmen Amigo',2353.61,1273.58],['Mercadona',3177.25,187.4],
];
for (const [name,,x,z,,,branch] of data.places) if (branch) sites.push([name,x,z]);

function fixture() {
  const ground = new Ground([]);
  const walls = foundations(data,ground), props = furniture(scene,ground,data,false);
  return {
    ground,
    focus(x: number,z: number) {walls.focus(x,z); props.focus(x,z);},
    dispose() {props.dispose(); walls.dispose();},
  };
}

test('Street walkers have continuous, collision-free paths by the shops, avenues and Barbaño',()=>{
  const {ground,focus,dispose} = fixture();
  const person: Person = {
    id: 2,body:bodyAt(),scale:1,yaw:0,speed:0,distance:0,talk:0,look:0,stunned:false,
  };
  try {
    assert.equal(walksNear(data,ground,{x:20,z:0},60).length,0);
    for(const [name,x,z] of sites) {
      focus(x,z);
      const routes = walksNear(data,ground,{x,z},62).slice(0,16);
      if(name==='Mercadona') {
        assert.equal(routes.filter(p=>p.key.startsWith('market/')&&p.y===.083).length,2);
        assert.equal(routes.filter(p=>p.key.startsWith('arcade/')&&p.y===.109).length,2);
      }
      let nearest = Infinity;
      for(const path of routes) {
        const cycle = 2 * (path.length / path.speed + .55 + path.pause);
        for(let t=0;t<cycle+.25;t+=.25) {
          const {x:ox,z:oz} = person.body;
          stroll(path,1800000000+t,person);
          const p = person.body;
          nearest = Math.min(nearest,Math.hypot(p.x-x,p.z-z));
          if(t>0) assert.ok(Math.hypot(p.x-ox,p.z-oz)<=path.speed*.25+.00001,path.key);
          assert.equal(p.y,path.y);
          assert.ok(ground.safe(p),name+' · '+path.key);
          assert.ok(Number.isFinite(person.yaw)&&Number.isFinite(person.look));
        }
      }
      assert.ok(nearest<28,name);
    }
    const [,x,z] = sites[0];
    focus(x,z);
    const first = walksNear(data,ground,{x,z},62);
    focus(3100,-580);
    focus(x,z);
    assert.deepEqual(walksNear(data,ground,{x,z},62),first);
  } finally {dispose();}
});

test('Pedestrians anticipate an approaching car, give parked cars room and ignore overhead traffic',()=>{
  const car = {id:0,x:0,y:.12,z:-10,yaw:0,vx:0,vz:12,width:1.9,length:4.32,active:true};
  const walker = {x:.44,z:0};
  assert.ok(avoidCars(walker,[car],0,1.3)>1);
  assert.ok(avoidCars({...walker,x:-.44},[car],0,1.3)<-1);
  assert.ok(avoidCars(walker,[{...car,vz:0,z:-3.3}],0,1.3)>1);
  assert.equal(avoidCars(walker,[{...car,y:5}],0,1.3),0);
  assert.equal(avoidCars(walker,[{...car,vz:-12}],0,1.3),0);
  assert.equal(avoidCars(walker,[{...car,active:false}],0,1.3),0);
});

test('Street cast and bags follow travel across towns and hide in interiors and the main city',async(t)=>{
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>data}));
  await getValley();
  const {ground,focus,dispose} = fixture();
  const camera = new T.PerspectiveCamera(73,1.8,.05,1100);
  const cast = neighbours(scene,ground,true);
  const group = scene.getObjectByName('Vecinos de las Vegas Bajas')!;
  const bags = group.getObjectByName('Vecinos · bolsas de papel') as T.InstancedMesh;
  let time = 1800000000000;
  function travel(x:number,y:number,z:number) {
    focus(x,z);
    camera.position.set(x,y,z);
    camera.lookAt(x+10,1.6,z);
    for(let i=0;i<5;i++) cast.update(time+=16,camera);
    return group.visible&&group.children.some((o)=>o instanceof T.BatchedMesh&&o.visible);
  }
  try {
    assert.ok(travel(3177,1.6,187.4));
    assert.ok(bags.count>0);
    const pose = new T.Matrix4();
    bags.getMatrixAt(0,pose);
    assert.ok(pose.elements[13]>.48&&pose.elements[13]<1.9);
    assert.ok(travel(6172,1.6,3040));
    assert.equal(bags.count,0);
    assert.ok(travel(6021,1.6,3039));
    assert.ok(travel(3390,1.6,-847));
    assert.equal(travel(3469,-10,-675),false);
    assert.ok(travel(2722,1.6,877));
    assert.equal(travel(10,1.6,20),false);
    assert.ok(travel(3177,1.6,187.4));
  } finally {cast.dispose(); dispose();}
  assert.equal(group.parent,null);
});
