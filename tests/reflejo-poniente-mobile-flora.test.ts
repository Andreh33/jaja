import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Ground} from '../src/components/reflejo/ground';
import {lowTide} from '../src/components/reflejo/pools';
import {shopGlass} from '../src/components/reflejo/shopglass';

const block=()=>new Ground([
 {x:0,y:1.55,z:0,w:4,h:3,d:.08,surface:'glass',color:'#7193a3'},
 {x:0,y:2.55,z:7,w:4,h:5,d:4,surface:'stone',color:'#8a6854'}
]);

test('mobile glass shares a damage-aware skyline without issuing a scene capture',()=>{
 const ground=block();
 const wet={value:.65},dusk={value:.3},grain=new T.Texture();
 const water=lowTide(ground,true,wet);
 const shop=shopGlass(ground,true,wet,dusk,grain,water.field);
 const camera=new T.PerspectiveCamera();
 camera.position.set(0,1.66,3);
 const scene=new T.Scene();
 const renderer=new Proxy({} as T.WebGLRenderer,{
  get(){throw new Error('unexpected renderer access while reflecting the window');}
 });
 water.update(0);
 const pixels=water.field.image.data as Uint8Array;
 assert.ok(pixels.byteLength<1_400_000);
 assert.ok(pixels.some(v=>v>0));
 assert.equal(shop.material.uniforms.street.value,water.field);
 for(let i=0;i<20;i++)shop.update(renderer,scene,camera,i/10,i%2===0);
 assert.equal(shop.material.uniforms.time.value,1.9);
 const original=pixels.slice();
 ground.set(1,true);
 water.update(2);
 assert.ok(pixels.every(v=>v===0));
 ground.set(1,false);
 water.update(3);
 assert.deepEqual(pixels,original);
 let disposed=0;
 water.field.addEventListener('dispose',()=>disposed++);
 shop.dispose();
 assert.equal(disposed,0);
 water.dispose();
 assert.equal(disposed,1);
 grain.dispose();
});

test('puddle impacts expire and preserve separate budgets on touch and desktop',()=>{
 const ground=block();
 const wet={value:1};
 const counts=[4,10];
 for(const [i,compact] of [true,false].entries()){
  const water=lowTide(ground,compact,wet);
  const pavement=water.bind(new T.MeshStandardMaterial());
  const shader={uniforms:{},defines:{},fragmentShader:'uniform sampler2D finishNormal;\nvec2 groundInfo=vec2(0.);\n#include <opaque_fragment>'} as T.WebGLProgramParametersWithUniforms;
  pavement.onBeforeCompile(shader,{} as T.WebGLRenderer);
  assert.equal(shader.uniforms.streetProfile.value,water.field);
  assert.equal(shader.uniforms.basins.value.anisotropy,compact?1:4);
  assert.equal(shader.uniforms.wavelets.value.length,counts[i]);
  assert.equal(shader.defines?.WAVE_COUNT,counts[i]);
  assert.equal(!!shader.defines?.MOBILE_POOLS,compact);
  let x=0;
  while(x<30&&water.contact(x,0,0,0,1)<.2)x+=.05;
  assert.ok(x<30);
  for(let j=0;j<20;j++)water.contact(x,0,0,j*.01,1);
  assert.equal(shader.uniforms.rings.value,counts[i]);
  water.update(2);
  assert.equal(shader.uniforms.rings.value,0);
  assert.equal(water.contact(x,1,0,2,1),0);
  pavement.dispose();
  water.dispose();
 }
});
