import {Vector3} from 'three';
import {westHeight} from '../src/components/reflejo/poniente/terrain';
import {road} from '../src/components/reflejo/poniente/routes';
import test from 'node:test';
import assert from 'node:assert/strict';
import {bay,canal,carve,coastline,bounds,extent,waterAt,type Rect} from '../src/components/reflejo/geography';
import {Ground,bodyAt,sea} from '../src/components/reflejo/ground';

const area=(strips:readonly Rect[])=>strips.reduce((a,[w,n,e,s])=>a+(e-w)*(s-n),0);
test('dry land, canal and tidal harbour exactly partition the full map',()=>{
 assert.equal(extent.x*extent.z,150960);
 assert.equal(area(coastline),extent.x*extent.z-2*canal.x*15-192*46);
 for(let z=bounds.north+.16;z<bounds.south;z+=.75){
  for(let x=bounds.west+.18;x<bounds.east;x+=.85){
   const count=coastline.filter(([w,n,e,s])=>w<x&&x<e&&n<z&&z<s).length;
   if(count+Number(waterAt(x,z))!==1)assert.fail(JSON.stringify({x,z,count}));
  }
 }
});

test('portal cuts spanning adjacent strips have no overlap or extra triangles',()=>{
 const rectangle:Rect=[-6,-6,6,6];
 const cuts:Rect[]=[[-2,-8,2,8],[-1,-1,2,1],[-6,-2,6,2]];
 const slabs=carve([rectangle],cuts);
 assert.equal(slabs.length,4);assert.equal(area(slabs),64);
 assert.deepEqual(carve(slabs,cuts),slabs);
});

test('the open harbour allows swimming and mantling onto each of its three shores',()=>{
 const ground=new Ground([]);
 for(const [x,z,vx,vz] of [[-94,145,-2,0],[94,145,2,0],[20,120,0,-2]]){
  assert.ok(bay(x,z));
  const b=bodyAt(x,z,sea-.66);
  assert.ok(b.swimming);
  for(let i=0;i<180;i++){
   b.vx=vx;b.vz=vz;
   ground.advance(b,1/90);
  }
  assert.equal(b.y,0);assert.equal(b.swimming,false);assert.equal(b.grounded,true);
  assert.equal(bay(b.x,b.z),false);
 }
});
import {district} from '../src/components/reflejo/expansion';
import {festivalLevel as concourse} from '../src/components/reflejo/geography';
import {walkingClock} from '../src/components/reflejo/locomotion';

test('both plaza stations descend all the way and connect to both outer stations without swimming',()=>{
 const city=district();
 const g=new Ground(city.parts);
 for(const sign of [-1,1])for(const offset of [0,-1.7,1.7]){
  const b=bodyAt(sign*24.08,-88+offset);
  const journey=walkingClock(b,g);
  const tick=(vx:number,vz:number,fps:number)=>{
   journey.tick(1/fps,true,(dt)=>{
    b.vx=vx;b.vz=vz;
    g.advance(b,dt);
    assert.equal(b.swimming,false,JSON.stringify(b));
   });
  };
  for(const fps of [30,60,144]){
   Object.assign(b,bodyAt(sign*24.08,-88+offset));journey.snap();
   for(let i=0;i<fps*3;i++)tick(-sign*4.5,0,fps);
   assert.ok(Math.abs(b.y-concourse)<.01,JSON.stringify(b));
   assert.ok(Math.abs(b.x)<11,JSON.stringify(b));
   for(let i=0;i<fps*3;i++)tick(sign*4.5,0,fps);
   assert.ok(Math.abs(b.y)<.01&&Math.abs(b.x)>23.8,JSON.stringify(b));
   const other=bodyAt(sign*69.123,-88+offset);
   Object.assign(b,other);journey.snap();
   for(let i=0;i<fps*3;i++)tick(-sign*4.5,0,fps);
   assert.ok(Math.abs(b.y-concourse)<.01,JSON.stringify(b));
   for(let i=0;i<fps*3;i++)tick(sign*4.5,0,fps);
   assert.ok(Math.abs(b.y)<.01&&Math.abs(b.x)>68.8,JSON.stringify(b));
  }
 }
 const point=city.places.find(o=>o.id==='intercambiador')!;
 const body=bodyAt();
 g.recover(body,point);
 assert.equal(body.y,concourse);
 assert.equal(body.x,point.x);
 assert.equal(body.z,point.z);
});

test('the mountain road, soles and camera rays all hit the same triangle on either side of every bend',()=>{
 const g=new Ground([]);
 const b=bodyAt(-135.5,87);
 let peak=0;
 for(const direction of [1,-1]){
  const n=Math.ceil(road.length/.126);
  for(let i=1;i<=n;i++){
   const {x,z}=road.at(road.length*(direction===1?i/n:1-i/n));
   b.vx=(x-b.x)*60;b.vz=(z-b.z)*60;g.advance(b,1/60);
   const y=westHeight(x,z);peak=Math.max(y,peak);
   assert.ok(Math.abs(b.y-y)<.00001&&Math.hypot(x-b.x,z-b.z)<.00001&&b.grounded,JSON.stringify({b,x,y,z}));
   const ray=g.ray(new Vector3(x,y+3,z),new Vector3(0,-1,0),6,'camera');
   assert.ok(Math.abs(ray.length-3)<.00001,JSON.stringify({x,y,z,ray}));
   assert.ok(g.peerHeight(x,z,y-.14,true)>=y-.0001);
  }
 }
 assert.ok(peak>10);
 const blocked=g.ray(new Vector3(-121,2,-138),new Vector3(-1,0,0),99);
 assert.ok(blocked.terrain&&blocked.length<73);
 assert.ok(Math.abs(westHeight(blocked.point.x,blocked.point.z)-2)<.0001);
});

test('three stairways to the lower platforms survive a demolition and the train is traversable',()=>{
 const city=district(),g=new Ground(city.parts);
 function traverse(from:{x:number;y:number;z:number},x:number,z:number){
  const b=bodyAt(from.x,from.z,from.y);
  const j=walkingClock(b,g);
  const steps=Math.ceil(Math.hypot(x-b.x,z-b.z)/.057);
  for(let i=0;i<steps;i++){
   j.tick(1/120,true,(dt)=>{
    b.vx=(x-from.x)*120/steps;b.vz=(z-from.z)*120/steps;
    g.advance(b,dt);
   });
  }
  assert.ok(Math.hypot(b.x-x,b.z-z)<.001,JSON.stringify({from,x,z,b}));
  return {x:b.x,z:b.z,y:b.y};
 }
 for(const sx of [-48,0,48]){
  for(const dx of [-1.4,0,1.4]){
   const x=sx+dx;
   const lower=traverse({x,y:concourse,z:-91.62},x,-107.53);
   assert.ok(Math.abs(lower.y+10.8)<.001,JSON.stringify(lower));
   const upper=traverse(lower,x,-91.62);
   assert.ok(Math.abs(upper.y-concourse)<.001,JSON.stringify(upper));
  }
 }
 const enter=traverse({x:-6.65,y:-10.8,z:-114},-6.65,-120.88);
 const aisle=traverse(enter,-53,-120.88);
 assert.ok(aisle.y>-10.27);
 const leave=traverse(aisle,-53,-126.66);
 assert.ok(Math.abs(leave.y+10.8)<.001);
 for(const o of g.pieces)if(o.part.y<0)g.set(o.id,true);
 for(const x of [-48,0,48]){
  const upper=traverse({x,y:-10.8,z:-107.87},x,-92.31);
  assert.ok(Math.abs(upper.y-concourse)<.001);
 }
});
