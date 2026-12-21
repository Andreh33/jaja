import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { council } from '../src/components/reflejo/city/town';
import { Frame, sides } from '../src/components/reflejo/city/kit';
import { type City } from '../src/components/reflejo/city';
import { first, storey, terrace, sideDoor } from '../src/components/reflejo/city/town/layout';
import { Ground, bodyAt, RUN_SPEED, WALK_SPEED, pieceAt } from '../src/components/reflejo/ground';
import { portals, festivalLevel } from '../src/components/reflejo/geography';
import { undergroundStation } from '../src/components/reflejo/station';
import { Support } from '../src/components/reflejo/structure';

const city: City = {parts:[],places:[]};
const frame = new Frame(city);
council(frame);
const palace = city.parts.slice();
undergroundStation(frame);
const ground = new Ground(city.parts);
type RoutePoint=[x:number,z:number,y?:number];

function walk(route: RoutePoint[], speed=RUN_SPEED) {
  const [origin,...rest] = route;
  const body=bodyAt(origin[0],origin[1]-103,origin[2]??0);
  for(const [x,z,height] of rest){
    const target=z-103;
    const steps=Math.ceil(Math.hypot(body.x-x,body.z-target)*90/speed);
    const vx=(x-body.x)*90/steps,vz=(target-body.z)*90/steps;
    for(let i=0;i<steps;i++){
      body.vx=vx;body.vz=vz;
      const previous=body.y;
      ground.advance(body,1/90);
      assert.ok(Math.abs(body.y-previous)<.35 && !body.swimming, 'Sudden step at '+[body.x,body.z,body.y]);
    }
    assert.ok(Math.hypot(body.x-x,body.z-target)<.002,'Blocked route to '+[x,z]+', last '+[body.x,body.z+103,body.y]);
    if(height!==undefined)assert.ok(Math.abs(body.y-height)<.012,'Wrong altitude at '+[x,z]+', last '+body.y);
  }
}

test('the civic palace budget, skyline and entrance grid leave all four subway mouths open',()=>{
  const ornament=palace.flatMap(p=>p.extra??[]);
  assert.ok(palace.length<4000);
  assert.ok(ornament.length<16000);
  assert.ok(palace.some(p=>p.text==='AYUNTAMIENTO LATECH'));
  const doors=city.places.find(p=>p.id==='ayuntamiento');
  assert.ok(doors&&ground.safe(bodyAt(doors.x,doors.z)));
  assert.ok(Math.max(...palace.map(p=>p.y))>40);
  for(const part of [...palace,...ornament]){
    const box=pieceAt(part,-1).box;
    for(const [x0,z0,x1,z1] of portals){
      const outside=box.max.x<=x0||box.min.x>=x1||box.max.z<=z0||box.min.z>=z1;
      assert.ok(outside, 'Blocked mouth by '+[part.x,part.y,part.z,part.shape]);
    }
  }
});

test('both return flights meet the council gallery, civic balcony and rear entrance without jumping',()=>{
  for(const s of sides)for(const speed of [WALK_SPEED,RUN_SPEED]){
    const grand:RoutePoint[]=[[0,21.88,0],[0,-4,first],[0,-16.1,first+storey*.5],[s*11.9,-16.1,first+storey],
      [s*11.9,-2.61],[s*5.6,-2.61],[s*5.6,.785,first+storey]];
    walk(grand,speed);walk(grand.slice().reverse(),speed);
    const path:RoutePoint[]=[[s*10.266,5.576,0],[s*10.266,-3.147,first],[s*7.68,-3.147],
      [s*7.68,-39.081,first],[s*7.68,-44.3],[0,-44.3],[0,-51.1,0]];
    walk(path,speed);walk(path.slice().reverse(),speed);
  }
});

test('both stair towers reach three levels of offices and lead to the same glazed rooftop',()=>{
  for(const s of sides){
    const path:RoutePoint[]=[[s*22.78,-32.7,first]];
    for(let i=0;i<3;i++){
      const landing=first+(i+1)*storey;
      path.push([s*22.78,-41,landing-storey*.5],[s*25.7,-41],[s*25.7,-32.7,landing],[s*22.78,-32.7]);
    }
    path.push([s*16.1,-32.7,terrace],[s*16.1,-44.212,terrace],[0,-44.212,terrace]);
    walk(path);walk(path.slice().reverse());
    walk([[s*43,sideDoor],[s*17,sideDoor,first],[s*7.61,sideDoor,first]]);
  }
});

test('from the square the subway stair reaches the concourse on either hand',()=>{
  for(const s of sides)for(const r of [23,68]){
    const route:RoutePoint[]=[[s*(r+2.442),15,0],[s*(r-10.591),15,festivalLevel]];
    walk(route);walk(route.slice().reverse());
  }
});

test('the lamp breaks free with the drum while the adjacent glass breaks independently',()=>{
  const support=new Support(ground);
  const sole=ground.pieces.find(o=>o.part.shape==='dome'&&o.part.w>17);
  assert.ok(sole);
  ground.set(sole.id,true);
  try{
    const detached=support.unstable([sole.id]).map(i=>ground.pieces[i]);
    assert.ok(detached.some(o=>o.part.shape==='glassHouse'&&o.box.min.y>36));
    assert.ok(detached.some(o=>o.part.group==='viento-civico'));
    assert.ok(!detached.some(o=>o.part.roof));
  }finally{ground.set(sole.id,false);}
  const origin=new Vector3(3.155,12.69,-133);
  const direction=new Vector3(0,1,0);
  const pane=ground.ray(origin,direction,15).item;
  assert.ok(pane&&pane.part.surface==='glass'&&pane.part.roof&&!pane.part.fixed);
  ground.set(pane.id,true);
  try{
    assert.equal(ground.ray(origin,direction,15).item,undefined);
  }finally{ground.set(pane.id,false);}
});
