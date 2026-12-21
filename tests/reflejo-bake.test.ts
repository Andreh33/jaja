import test from 'node:test';
import assert from 'node:assert/strict';
import type {WebGLRenderer,Texture,Box3,Vector3} from 'three';
import {Ground} from '../src/components/reflejo/ground';
import {lightMap} from '../src/components/reflejo/lamps';
import {radiance} from '../src/components/reflejo/radiance';
import {streetscape} from '../src/components/reflejo/pools';
import {type Part} from '../src/components/reflejo/city';

const parts:Part[]=[];
for(const [x,z] of [[-1.6,-95.7],[220,162],[39.61,-18],[40.72,-19],[-218,-169]]){
 for(const [w,h,d,y,surface] of [
  [1,.25,.72,3.8,'light'],[5.1,.813,4,5.75,'stone'],[.82,3.1,.75,1.56,'steel'],[.761,.243,.761,-2.61,'light']
 ] as const)parts.push({x,y,z,ry:.39,w,h,d,surface,color:'#64c49c'});
}

function maps(g:Ground){
 const lamps=lightMap(g);
 const water=streetscape(g,false);
 const bounce=radiance(g);
 function read(){
  const m=[lamps.sheet,water.field,bounce.uniforms.irradianceField.value];
  return m.map(t=>Buffer.from(t.image.data as Uint8Array));
 }
 function refresh(renderer?:WebGLRenderer){
  let count=0,total=0;
  do{
   count=lamps.update(10,renderer)+water.update(renderer)+bounce.update(renderer);
   total+=count;
  }while(count>0);
  return total;
 }
 return {read,refresh,dispose(){lamps.dispose();water.dispose();bounce.dispose()}};
}
test('partial lighting, cover and wet street uploads match a full bake after distant cuts and repairs',()=>{
 const ground=new Ground(parts);
 const m=maps(ground);
 assert.ok(m.refresh()>0);
 const start=m.read();
 assert.ok(start.every(b=>b.some(v=>v>0)));
 const bytes=start.map(b=>b.length).reduce((a,b)=>a+b,0);
 let transfer=0;
 const device={
  copyTextureToTexture(s:Texture,d:Texture,r:Box3,v:Vector3){
   assert.deepEqual(v.toArray(),r.min.toArray());
   assert.equal(s.image,d.image);
   const length=r.max.clone().sub(r.min);
   transfer+=length.x*length.y*length.z*4;
  }
 } as WebGLRenderer;
 for(const dead of [true,false]){
  for(const id of [0,1,2,3,7,9,13,14,16,19])ground.set(id,dead);
  const spent=transfer;
  assert.ok(m.refresh(device)>0);
  assert.ok(transfer-spent<bytes*.08);
  assert.equal(m.refresh(device),0);
  const exact=maps(ground);
  exact.refresh();
  const fresh=exact.read();
  for(const [i,result] of m.read().entries()){
   assert.ok(result.equals(fresh[i]),'full bake mismatch on layer '+i);
   assert.equal(result.equals(start[i]),!dead);
  }
  exact.dispose();
 }
 m.dispose();
});
test('a late lighting reader never misses damage when its history has wrapped',()=>{
 const g=new Ground(parts);
 const ids:number[]=[];
 for(let i=0;i<5000;i++)g.set(i%2,i%4<2);
 assert.equal(g.since(0,id=>ids.push(id)),false);
 assert.equal(ids.length,0);
 assert.equal(g.since(g.revision-2,id=>ids.push(id)),true);
 assert.deepEqual(ids,[0,1]);
});
