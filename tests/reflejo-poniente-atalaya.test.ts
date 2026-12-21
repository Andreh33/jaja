import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Frame } from '../src/components/reflejo/city/kit';
import { mechanisms } from '../src/components/reflejo/city/motion';
import { sculpt } from '../src/components/reflejo/city/geometry';
import { bodyAt, Ground, motionBounds, pieceAt, RUN_SPEED, WALK_SPEED } from '../src/components/reflejo/ground';
import { atalaya } from '../src/components/reflejo/poniente/atalaya';
import { paseo } from '../src/components/reflejo/poniente/atalaya-paseo';
import { westHeight } from '../src/components/reflejo/poniente/terrain';

function build(){
  const f=new Frame({parts:[],places:[]});
  atalaya(f);
  return f.city;
}
const city=build();
const [place]=city.places;

test('Atalaya fits the west mesa, leaves the avenue clear and has stable demolition IDs',()=>{
  assert.deepEqual(build(),city);
  const parts=city.parts;
  const details=parts.flatMap(p=>p.extra??[]);
  assert.ok(parts.length<=1050);
  assert.ok(details.length<=4300);
  assert.ok(parts.filter(p=>p.text).length<=5);
  for(const p of parts.concat(details)){
    assert.ok(p.w>0&&p.h>0&&p.d>0);
    assert.ok(!p.text||p.text.length<=22);
    const {min,max}=pieceAt(p,-1).box;
    assert.ok(min.x>=-221&&max.x<=-136&&min.z>=-169&&max.z<=-86&&max.y<54,
      [p.shape,p.x,p.y,p.z].join(' '));
  }
  for(const p of details)assert.ok(!p.extra&&!p.motion&&!p.text&&!p.foliage);
  for(const group of new Ground(parts).groups.values())assert.ok(group.length<=5);
});

test('The folded shutters, optical head and tiled compass fit their instance envelopes',()=>{
  for(const name of ['meridianShutter','meridianLens','meridianRose'] as const){
    const geometry=sculpt(name)!;
    assert.ok(geometry);
    geometry.computeBoundingBox();
    const box=geometry.boundingBox!;
    for(const axis of ['x','y','z'] as const){
      assert.ok(Math.abs(box.min[axis]+.5)<.00001);
      assert.ok(Math.abs(box.max[axis]-.5)<.00001);
    }
    const normals=geometry.getAttribute('normal');
    for(let i=0;i<normals.count;i++){
      const n=Math.hypot(normals.getX(i),normals.getY(i),normals.getZ(i));
      assert.ok(Math.abs(n-1)<.00001,name+' normal '+i);
    }
    geometry.dispose();
  }
});

type Point=readonly [x:number,z:number,y?:number];
const plaza:Point=[place.x,place.z,place.y];
const climb:Point[]=[[-155,-85,0],...paseo,plaza];
const eclipse:Point[]=[plaza,[-200,-130],[-202.72,-133.5],[-203,-138],[-202.76,-142],[-201.56,-145],[-200.143,-147.288,19.179]];
const summit:Point[]=[plaza,[-204,-129],[-207,-128],[-207,-120],[-207,-113],[-205.867,-109.4],[-204.849,-106.821],[-208.4,-106.821,29.729]];

function walk(world:Ground,points:Point[],speed:number){
  const [x0,z0,y0]=points[0];
  const body=bodyAt(x0,z0,y0);
  assert.ok(world.safe(body,true));
  for(const [x,z,y] of points.slice(1)){
    const gap=()=>Math.hypot(x-body.x,z-body.z);
    const budget=10+Math.ceil(gap()*60/speed);
    for(let i=0;i<budget&&gap()>.001;i++){
      const scale=Math.min(speed/gap(),60);
      body.vx=(x-body.x)*scale;
      body.vz=(z-body.z)*scale;
      const prev=body.y;
      world.advance(body,1/60);
      assert.ok(Math.abs(body.y-prev)<.345);
    }
    assert.ok(gap()<.001,'blocked en route to '+x+', '+z);
    assert.ok(world.safe(body,true));
    if(y!==undefined)assert.ok(Math.abs(body.y-y)<.01,'altitude at '+x+', '+z);
  }
  return body;
}

test('Walking and running are continuous from the gate to the observatory, eclipse and belfry',()=>{
  const world=new Ground(city.parts);
  for(const speed of [WALK_SPEED,RUN_SPEED]){
    for(const route of [climb,eclipse,summit]){
      walk(world,route,speed);
      walk(world,[...route].reverse(),speed);
    }
  }
});

test('The dark disk and the luminous sun form an annulus from the small rose',()=>{
  const world=new Ground(city.parts);
  const body=walk(world,eclipse,WALK_SPEED);
  const disks=city.parts.filter(p=>p.shape==='disc'&&p.x>body.x&&Math.abs(p.z-body.z)<.001&&p.rz===Math.PI/2);
  assert.equal(disks.length,2);
  const [moon,sun]=disks;
  assert.equal(sun.surface,'light');
  for(const p of disks)assert.ok(Math.abs(p.y-body.y-1.578)<.001);
  const radiusRatio=(moon.w/(moon.x-body.x))/(sun.w/(sun.x-body.x));
  assert.ok(radiusRatio>.75&&radiusRatio<.87);
});

test('Travel to Atalaya survives a full demolition, then the rebuilt mechanism resumes in phase',()=>{
  const world=new Ground(city.parts);
  const moving=world.pieces.filter(o=>o.part.motion);
  const bounds=moving.map(motionBounds);
  const shutters=moving.filter(o=>o.part.shape==='meridianShutter');
  assert.equal(shutters.length,2);
  const lens=moving.find(o=>o.part.shape==='meridianLens')!;
  const mechanism=mechanisms(world,{update(){}});
  const center=(piece:typeof lens)=>new Vector3().setFromMatrixPosition(piece.matrix);
  const body=bodyAt();
  for(const dead of [false,true,false]){
    for(const o of world.pieces)world.set(o.id,dead);
    world.recover(body,place);
    assert.ok(world.safe(body,true));
    assert.equal(body.x,place.x);
    assert.equal(body.z,place.z);
    assert.ok(Math.abs(body.y-(dead?westHeight(place.x,place.z):place.y!))<.001);
    for(const seconds of [0,2.1,10,19,42,60]){
      mechanism.update(seconds);
      if(dead)continue;
      for(const [i,piece] of moving.entries())assert.ok(bounds[i].containsBox(piece.box));
      const split=center(shutters[0]).sub(center(shutters[1])).normalize();
      const midpoint=center(shutters[0]).lerp(center(shutters[1]),.5);
      assert.ok(Math.abs(center(lens).sub(midpoint).dot(split))<1e-5);
    }
  }
});
