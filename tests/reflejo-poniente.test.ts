import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Frame} from '../src/components/reflejo/city/kit';
import {bodyAt,Ground,pieceAt} from '../src/components/reflejo/ground';
import {district} from '../src/components/reflejo/expansion';
import {poniente} from '../src/components/reflejo/poniente';
import {elevationGrid,grid,westHeight,westRay} from '../src/components/reflejo/poniente/terrain';
import {solarEye} from '../src/components/reflejo/poniente/balcony';
import {lowerTrail,quarryPath,ridgeTrail,road} from '../src/components/reflejo/poniente/routes';

function build(){
 const frame=new Frame({parts:[],places:[]});
 poniente(frame);
 return frame.city;
}
test('Poniente fits its land, ID, lettering and detail budgets deterministically',()=>{
 const city=build(),parts=city.parts;
 const other=build();
 assert.deepEqual(city,other);
 const detail=parts.flatMap(p=>p.extra??[]);
 assert.ok(parts.length<=3500&&detail.length<=15000);
 assert.ok(parts.filter(p=>p.text).length<=15);
 for(const p of [...parts,...detail]){
  const {min,max}=pieceAt(p,0).box;
  assert.ok(p.w>0&&p.h>0&&p.d>0);
  assert.ok(!p.text||p.text.length<=22);
  assert.ok(min.x>=-221.5&&max.x<=-135.2&&min.z>=-169.5&&max.z<=160.5,JSON.stringify([p.shape,min,max]));
  assert.ok(max.x< -174||min.z> -71||max.z< -81);
 }
 const h=elevationGrid();
 assert.ok(Math.max(...h)<52&&Math.max(...h)>40);
 for(let i=0;i<h.length;i++){
  const x=i%grid.columns,z=Math.floor(i/grid.columns);
  assert.ok(h[i]>=0);
  if(!x||!z||x===grid.columns-1||z===grid.rows-1)assert.equal(h[i],0);
 }
});

test('All western fast travel points survive complete destruction and repair',()=>{
 const city=build(),ground=new Ground(city.parts);
 for(const dead of [false,true,false]){
  for(const piece of ground.pieces)ground.set(piece.id,dead);
  for(const place of city.places){
   const b=bodyAt();
   ground.recover(b,place);
   assert.equal(b.x,place.x);
   assert.equal(b.z,place.z);
   assert.ok(ground.safe(b,true));
   assert.ok(Math.abs((place.y??0)-b.y)<=.25);
  }
 }
});

test('Two lanes and both hiking trails are connected on the live district',()=>{
 const ground=new Ground(district().parts);
 for(const path of [road,ridgeTrail,lowerTrail]){
  for(const lane of path===road?[-3,-1.5,0,1.5,3]:[0]){
   const start=path.at(0,lane),b=bodyAt(start.x,start.z,westHeight(start.x,start.z));
   const samples=Math.ceil(path.length/.101);
   for(let i=1;i<=samples;i++){
    const {x,z}=path.at(path.length*i/samples,lane);
    const y=westHeight(x,z);
    if(path===road){
     const gradient=Math.hypot(westHeight(x+.01,z)-y,westHeight(x,z+.01)-y)/.01;
     assert.ok(gradient<.25,'grade '+gradient+' at '+[x,z]);
    }
    b.vx=(x-b.x)*60;b.vz=(z-b.z)*60;
    ground.advance(b,1/60);
    assert.ok(Math.hypot(x-b.x,z-b.z)<.001,'blocked '+[x,z,lane]);
    assert.ok(b.grounded&&ground.safe(b,true),'lost support '+[x,z,lane]);
   }
  }
 }
});

test('Camera and tool rays intersect the very same triangle as foot placement',()=>{
 const dir=new Vector3(),p=new Vector3();
 let hits=0;
 for(let i=1;i<=347;i++){
  const origin=new Vector3(-105-(i%10)*14,52,(i*107)%350-180);
  dir.set(Math.cos(i*13.4),-.67,Math.sin(i*1.72)).normalize();
  const t=westRay(origin,dir,128);
  if(!Number.isFinite(t))continue;
  p.copy(origin).addScaledVector(dir,t);
  assert.ok(Math.abs(westHeight(p.x,p.z,p.y+.01)-p.y)<1e-6);
  assert.equal(westRay(origin,dir,t-.0001),Infinity);
  hits++;
 }
 assert.ok(hits>100);
 assert.equal(westRay({x:-130,y:1,z:0},{x:1,y:0,z:0},20),Infinity);
 assert.equal(westRay({x:-192,y:42,z:35},{x:0,y:-1,z:0},11),10);
});

test('Above the spring, walkers and camera rays stay on the upper skin in either direction',()=>{
 const ground=new Ground(build().parts);
 function traverse(points:{x:number;z:number}[],upper:boolean){
  for(const path of [points,points.slice().reverse()]){
   const level=upper?26:0;
   const first=path[0];
   const b=bodyAt(first.x,first.z,ground.floor(first.x,first.z,level));
   for(const {x,z} of path){
    const y=ground.floor(x,z,level);
    b.vx=(x-b.x)*60;b.vz=(z-b.z)*60;
    ground.advance(b,1/60);
    assert.ok(Math.hypot(x-b.x,z-b.z)<.001,'blocked '+[x,z]);
    assert.ok(Math.abs(y-b.y)<.001&&b.grounded&&ground.safe(b,true),'floor '+[x,z,y,b.y]);
    if(upper){
     const d=westRay({x,y:42,z},{x:0,y:-1,z:0},42);
     assert.ok(Math.abs(d+y-42)<.00001);
     assert.ok(y>14.37);
    }
   }
  }
 }
 traverse(Array.from({length:220},(_,i)=>quarryPath.at(i*quarryPath.length/219)),false);
 traverse(Array.from({length:234},(_,i)=>({x:-170-i*.1,z:-52})),false);
 traverse(Array.from({length:172},(_,i)=>({x:-207.6+i*.1,z:-52})),true);
 traverse(Array.from({length:172},(_,i)=>({x:-198,z:-60.6+i*.1})),true);
 const arch=ground.ray(new Vector3(-198,5.6,-52),new Vector3(0,1,0),20,'camera');
 assert.ok(arch.length>7&&arch.length<8.5);
});

test('The brass marker sights the same sun as the sky through a clear aperture',()=>{
 const ground=new Ground(build().parts);
 const {x,y,z,target}=solarEye;
 const eye=new Vector3(x,y+1.578,z);
 const direction=new Vector3(target.x,target.y,target.z).sub(eye).normalize();
 assert.ok(direction.distanceTo(new Vector3(.72,.389,.52).normalize())<1e-8);
 assert.equal(ground.ray(eye,direction,12,'camera').length,12);
});
