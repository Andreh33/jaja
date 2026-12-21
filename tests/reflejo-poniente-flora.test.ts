import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Frame} from '../src/components/reflejo/city/kit';
import {pieceAt} from '../src/components/reflejo/ground';
import {crown} from '../src/components/reflejo/orchard';
import {flora} from '../src/components/reflejo/poniente/flora';
import {floraSculpt,westCrown} from '../src/components/reflejo/poniente/flora-mesh';
import {swifts} from '../src/components/reflejo/poniente/flora-life';
import {westHeight,wild} from '../src/components/reflejo/poniente/terrain';
import {carFloor,local,run} from '../src/components/reflejo/poniente/cableLine';

function grove(){
 const f=new Frame({parts:[],places:[]});
 flora(f);
 return f.city.parts;
}
const hosts=grove(),all=hosts.flatMap(host=>[host,...host.extra??[]]);

test('Poniente anchors are repeatable, destructible and clear of the tracks and cabins',()=>{
 assert.deepEqual(hosts,grove());
 assert.ok(hosts.length>650&&hosts.length<=1250);
 assert.ok(all.length-hosts.length<=5700);
 for(const p of hosts){
  assert.ok(!p.fixed&&!p.text);
  const y=westHeight(p.x,p.z);
  assert.ok(p.y-p.h*.5<y&&p.y+p.h*.5>y);
  const radius=.5*Math.hypot(p.w,p.d);
  assert.ok(wild(p.x,p.z,radius));
  if(p.shape==='westPine')assert.ok(p.extra?.some(q=>q.foliage==='pinar'||q.foliage==='cypress'));
  for(const detail of p.extra??[])assert.equal(detail.solid,false);
 }
 for(const p of all){
  const at=local(p.x,p.z);
  if(at.distance<0||at.distance>run)continue;
  assert.ok(Math.abs(at.lateral)-Math.hypot(p.w,p.d)*.5>=4.1);
 }
});

test('sculpted plants and ridges have valid normals, native wind attributes and bounded draw cost',()=>{
 const cache=new Map<string,T.BufferGeometry>();
 const point=new T.Vector3();
 let triangles=0;
 for(const p of all){
  const kind=p.foliage??p.shape!;
  if(!cache.has(kind)){
   const g=p.foliage?crown(p,false):floraSculpt(kind);
   assert.ok(g);
   const position=g.getAttribute('position'),normal=g.getAttribute('normal');
   assert.equal(normal.count,position.count);
   assert.equal(g.getAttribute('color').count,position.count);
   for(let i=0;i<normal.count;i++)assert.ok(point.fromBufferAttribute(normal,i).lengthSq()>.97);
   if(!p.foliage)for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i);
    assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<=.5001);
   }
   cache.set(kind,g);
  }
  const g=cache.get(kind)!;
  triangles+=(g.index?.count??g.getAttribute('position').count)/3;
  const {matrix}=pieceAt(p,-1);
  const positions=g.getAttribute('position');
  let low=Infinity,high=-Infinity;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(matrix);
   assert.ok(point.x>=-221.5&&point.x<=-135.2&&point.z>=-66&&point.z<=160.5&&point.y<54);
   const gap=point.y-westHeight(point.x,point.z);
   low=Math.min(low,gap);high=Math.max(high,gap);
  }
  if(p.foliage!=='pinar'&&p.shape!=='westBough'){
   assert.ok(low<.03,kind+' floating');
   assert.ok(high>.01,kind+' buried');
  }
 }
 assert.ok(triangles<650000);
 for(const g of cache.values())g.dispose();
 for(const kind of ['pinar','jara'] as const){
  const g=westCrown(kind),uv=g.getAttribute('uv'),flex=g.getAttribute('flex');
  assert.equal(uv.count,g.getAttribute('position').count);
  assert.equal(flex.count,uv.count);
  for(let i=0;i<uv.count;i++){
   assert.ok(uv.getX(i)>.5&&uv.getX(i)<1);
   assert.equal(uv.getY(i)>.5,kind==='pinar');
   assert.ok(flex.getX(i)>=0&&flex.getX(i)<.03);
  }
  g.dispose();
 }
});

test('the two thermals clear the terrain and moving cabins and release the entire flock',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const birds=swifts(scene),flock=scene.children[0] as T.InstancedMesh;
 assert.equal(scene.children.length,1);
 const matrix=new T.Matrix4(),v=new T.Vector3();
 camera.position.set(-170,12,43);
 for(let i=0;i<400;i++){
  birds.update(i*.1,camera,0,1);
  for(let j=0;j<flock.count;j++){
   flock.getMatrixAt(j,matrix);
   assert.ok(matrix.determinant()>0);
   v.setFromMatrixPosition(matrix);
   assert.ok(v.x>=-221.5&&v.x<=-135.2&&v.z>=-66&&v.z<=160.5);
   assert.ok(v.y>westHeight(v.x,v.z)+1);
   const at=local(v.x,v.z);
   if(at.distance>=0&&at.distance<=run&&Math.abs(at.lateral)<4.2){
    assert.ok(v.y>carFloor(at.distance/run)+5);
   }
  }
 }
 flock.getMatrixAt(0,matrix);camera.position.setFromMatrixPosition(matrix);
 birds.update(40,camera,0,1);
 flock.getMatrixAt(0,matrix);
 assert.ok(v.setFromMatrixPosition(matrix).y>camera.position.y);
 let disposed=0;
 flock.geometry.addEventListener('dispose',()=>disposed++);
 (flock.material as T.Material).addEventListener('dispose',()=>disposed++);
 birds.dispose();
 assert.equal(disposed,2);
 assert.equal(scene.children.length,0);
});
