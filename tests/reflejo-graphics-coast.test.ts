import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {sunShadows,waterReflections} from '../src/components/reflejo/coast';
import {Ground} from '../src/components/reflejo/ground';
import {reflectionLimit,shopGlass} from '../src/components/reflejo/shopglass';
import {mobileSun} from '../src/components/reflejo/visibility';

const direction=new T.Vector3(.72,.389,.52).normalize();
const levels=['performance','balanced','ultra'] as const;

for(const mobile of [false,true]){
 const device=mobile?'touch':'desktop';
 test(device+' changes the live shadow map and keeps its sampler and texel grid aligned',t=>{
  const sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera();
  const shadows=sunShadows(sun,direction,mobile,8192);
  const {shadow}=sun;
  assert.ok(sun.castShadow&&!shadow.autoUpdate);
  const initial=shadow.mapSize.x;
  const map=new T.WebGLRenderTarget(initial,initial);
  const depth=new T.DepthTexture(initial,initial);
  map.depthTexture=depth;
  shadow.map=map;
  t.after(()=>shadow.dispose());
  let releases=0;
  map.addEventListener('dispose',()=>releases++);
  const focus=new T.Vector3(3000,1.51,-450);
  const right=new T.Vector3(direction.z,0,-direction.x).normalize();
  const up=new T.Vector3().crossVectors(direction,right);
  const expected=mobile?[768,1024,1152]:[1280,2048,3072];
  for(const [i,level] of levels.entries()){
   shadows.graphics(level);
   assert.equal(shadow.needsUpdate,true);
   assert.deepEqual(shadow.mapSize.toArray(),[expected[i],expected[i]]);
   assert.equal(map.width,expected[i]);
   assert.equal(map.height,expected[i]);
   assert.equal(map.depthTexture,depth);
   assert.equal(releases,i+1);
   shadows.update(camera,focus,1);
   const unit=2*shadow.camera.right/map.width;
   for(const axis of [right,up]){
    const texel=sun.target.position.dot(axis)/unit;
    assert.ok(Math.abs(texel-Math.round(texel))<1e-8);
   }
   if(mobile){
    const footprint=mobileSun.get(camera)!;
    assert.equal(footprint.anchor,sun.target.position);
    assert.equal(footprint.fine,true);
    shadows.graphics(level,'performance');
    assert.equal(footprint.fine,false);
    shadows.graphics(level,'ultra');
    assert.equal(footprint.fine,true);
   }else assert.equal(mobileSun.get(camera),undefined);
   shadow.needsUpdate=false;
   shadows.graphics(level);
   assert.equal(releases,i+1);
   assert.equal(shadow.needsUpdate,false);
  }
 });

 test(device+' shadows throttle small moves, refresh static views and follow camera cuts immediately',t=>{
  const sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera();
  const shadows=sunShadows(sun,direction,mobile,8192);
  const {shadow}=sun;
  shadow.map=new T.WebGLRenderTarget(1,1);
  t.after(()=>shadow.dispose());
  const focus=new T.Vector3();
  function draw(time:number){
   shadow.needsUpdate=false;
   shadows.update(camera,focus,time);
   return shadow.needsUpdate;
  }
  for(const [i,level] of levels.entries()){
   shadows.graphics(level);
   assert.equal(draw(1),true);
   let count=0;
   for(let frame=1;frame<=60;frame++)if(draw(1+frame/60))count++;
   // 11 Hz on a 60 Hz clock rounds to one pass every six frames.
   assert.equal(count,(mobile?[10,15,20]:[15,30,60])[i]);
  }
  shadows.graphics('performance');
  assert.ok(draw(3));
  const previous=sun.target.position.clone();
  focus.x+=.45;
  assert.equal(draw(3.008),false);
  assert.ok(sun.target.position.equals(previous));
  focus.x+=7;
  assert.ok(draw(3.012));
  assert.ok(!sun.target.position.equals(previous));
  camera.rotation.y=Math.PI/2;
  assert.ok(draw(3.013));
  assert.ok(draw(.1));
 });

 test(device+' 8K keeps contact shadows stable in three axes and restores the 4K offsets',t=>{
  const sun=new T.DirectionalLight(),camera=new T.PerspectiveCamera();
  const shadows=sunShadows(sun,direction,mobile,8192);
  const {shadow}=sun;
  t.after(()=>shadow.dispose());
  shadows.graphics('ultra','ultra',true);
  const ultra=[shadow.mapSize.x,shadow.bias,shadow.normalBias,shadow.radius];
  assert.equal(ultra[0],mobile?2048:4096);
  shadows.graphics('ultra','ultra',true,true);
  assert.equal(shadow.mapSize.x,mobile?2304:4608);
  assert.ok(Math.abs(shadow.bias)<Math.abs(ultra[1])&&shadow.normalBias<ultra[2]&&shadow.radius<ultra[3]);
  const right=new T.Vector3(direction.z,0,-direction.x).normalize();
  const up=new T.Vector3().crossVectors(direction,right);
  const unit=2*shadow.camera.right/shadow.mapSize.x;
  shadows.update(camera,new T.Vector3(3000,1.52,-358),0);
  const original=sun.target.position.clone();
  for(const axis of [right,up,direction]){
   const texel=original.dot(axis)/unit;
   assert.ok(Math.abs(texel-Math.round(texel))<1e-8);
   const focus=original.clone().addScaledVector(axis,unit*.38).add(new T.Vector3(0,0,5.25));
   shadows.update(camera,focus,1);
   assert.ok(sun.target.position.distanceTo(original)<1e-8);
  }
  shadows.graphics('ultra','ultra',true);
  assert.deepEqual([shadow.mapSize.x,shadow.bias,shadow.normalBias,shadow.radius],ultra);
 });

 test(device+' planar water reuses captures, skips dry land and reactivates without a stale image',t=>{
  const water=new Reflector(new T.PlaneGeometry(200,100),{multisample:0});
  t.after(()=>{water.geometry.dispose();water.dispose()});
  const material=water.material as T.ShaderMaterial;
  const mirror=material.uniforms.mirrored={value:0};
  const seconds={value:0};
  const graphics=waterReflections(water,mobile,seconds);
  const {renderer,scene,camera,draws}=captures();
  const target=water.getRenderTarget(),group=new T.Group();
  let releases=0;
  target.addEventListener('dispose',()=>releases++);
  water.rotation.x=-Math.PI*.5;
  water.updateMatrixWorld();
  camera.position.set(0,2,47);
  function render(time:number){
   seconds.value=time;
   camera.updateMatrixWorld();
   water.onBeforeRender(renderer,scene,camera,water.geometry,material,group);
   assert.ok(renderer.shadowMap.autoUpdate);
  }
  graphics('balanced');
  render(1);render(1.002);
  assert.equal(mirror.value,1);
  assert.equal(draws.length,1);
  assert.equal(draws[0],target);
  assert.deepEqual([target.width,target.height],mobile?[288,192]:[576,384]);
  camera.position.x+=1;
  render(1.003);
  assert.equal(draws.length,2);
  camera.position.x=3000;
  render(1.1);
  assert.equal(mirror.value,0);
  assert.equal(draws.length,2);
  camera.position.x=0;
  graphics('performance');
  render(2);
  assert.equal(mirror.value,0);
  assert.equal(draws.length,2);
  assert.equal(releases,2);
  graphics('performance');
  assert.equal(releases,2);
  graphics('ultra');
  render(2.001);render(2.002);
  assert.equal(releases,3);
  assert.equal(draws.length,mobile?3:4);
  assert.equal(mirror.value,1);
  assert.deepEqual([target.width,target.height],mobile?[384,256]:[768,512]);
  graphics('ultra',true);
  render(2.003);
  assert.deepEqual([target.width,target.height],mobile?[576,384]:[1152,768]);
  const count=draws.length;
  graphics('ultra',true,true);
  render(2.004);
  assert.equal(material.uniforms.cinema.value,1);
  assert.equal(draws.length,count+1);
  assert.deepEqual([target.width,target.height],mobile?[768,512]:[1920,1280]);
  graphics('ultra',true);
  assert.equal(material.uniforms.cinema.value,0);
  assert.deepEqual([target.width,target.height],mobile?[576,384]:[1152,768]);
  graphics('ultra',false);
  assert.deepEqual([target.width,target.height],mobile?[384,256]:[768,512]);
  assert.equal(material.uniforms.tDiffuse.value,target.texture);
 });
}

test('shadow sizes respect hardware limits without reallocating an already capped target',()=>{
 const sun=new T.DirectionalLight();
 const shadows=sunShadows(sun,direction,false,1024);
 const target=sun.shadow.map=new T.WebGLRenderTarget(1024,1024);
 let releases=0;
 target.addEventListener('dispose',()=>releases++);
 for(const level of levels){
  shadows.graphics(level);
  shadows.graphics(level,'ultra',true,true);
  assert.equal(sun.shadow.mapSize.x,1024);
  assert.equal(releases,0);
 }
 sun.shadow.dispose();
 assert.equal(releases,1);
});

// Use the real Reflector camera, clipping and render target. Only record
// the WebGL calls that would submit a second scene to a physical GPU.
function captures(texture=8192,buffer=8192,width=8192,height=8192){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.5,.04,500);
 const draws:T.WebGLRenderTarget[]=[];
 let current:T.WebGLRenderTarget|null=null;
 const renderer={
  capabilities:{maxTextureSize:texture},
  getContext:()=>({
   MAX_RENDERBUFFER_SIZE:1,MAX_VIEWPORT_DIMS:2,
   getParameter:(id:number)=>id===1?buffer:new Int32Array([width,height]),
  }),
  xr:{enabled:false},shadowMap:{autoUpdate:true},autoClear:true,
  state:{buffers:{depth:{setMask(){}}}},
  getRenderTarget:()=>current,
  setRenderTarget(target:T.WebGLRenderTarget|null){current=target},
  render(){assert.ok(current);assert.equal(renderer.shadowMap.autoUpdate,false);draws.push(current)}
 } as unknown as T.WebGLRenderer;
 return {renderer,scene,camera,draws};
}

test('8K captures obey texture, renderbuffer and viewport limits even on a narrow device',t=>{
 for(const sizes of [[768,8192,8192,8192],[8192,768,8192,8192],[8192,8192,768,8192],[8192,8192,8192,768]]){
  const {renderer,scene,camera,draws}=captures(...sizes);
  const limit=reflectionLimit(renderer);
  assert.equal(limit,768);
  const water=new Reflector(new T.PlaneGeometry(200,100),{multisample:0});
  (water.material as T.ShaderMaterial).uniforms.mirrored={value:0};
  const graphics=waterReflections(water,false,{value:0},limit);
  graphics('ultra',true,true);
  assert.deepEqual([water.getRenderTarget().width,water.getRenderTarget().height],[768,512]);
  const ground=new Ground([{x:0,y:1.55,z:0,w:4,h:3,d:.08,surface:'glass',color:'#7193a3'}]);
  const grain=new T.Texture();
  const shop=shopGlass(ground,false,{value:0},{value:0},grain);
  t.after(()=>{water.geometry.dispose();water.dispose();shop.dispose();grain.dispose()});
  camera.position.set(0,1.55,3);
  camera.updateMatrixWorld();
  shop.update(renderer,scene,camera,1,true,true,true);
  assert.equal(draws.length,1);
  assert.equal(draws[0].width,768);
 }
});

test('desktop performance glass skips captures and frees the previous framebuffer once',t=>{
 const ground=new Ground([{x:0,y:1.55,z:0,w:4,h:3,d:.08,surface:'glass',color:'#7193a3'}]);
 const grain=new T.Texture();
 const shop=shopGlass(ground,false,{value:.65},{value:.3},grain);
 t.after(()=>{shop.dispose();grain.dispose()});
 const {renderer,scene,camera,draws}=captures();
 camera.position.set(0,1.55,3);
 camera.updateMatrixWorld();
 shop.update(renderer,scene,camera,1,false);
 assert.equal(draws.length,0);
 shop.update(renderer,scene,camera,1.01,true);
 assert.equal(draws.length,1);
 const target=draws[0];
 let releases=0;
 target.addEventListener('dispose',()=>releases++);
 shop.update(renderer,scene,camera,1.02,false);
 shop.update(renderer,scene,camera,1.03,false);
 assert.equal(releases,1);
 assert.equal(shop.material.uniforms.street.value,null);
 assert.equal(shop.material.uniforms.strength.value,0);
 assert.equal(shop.material.uniforms.time.value,1.03);
 shop.update(renderer,scene,camera,1.04,true);
 assert.equal(draws.length,2);
 assert.equal(shop.material.uniforms.street.value,target.texture);
 shop.update(renderer,scene,camera,1.041,true,true);
 assert.equal(target.width,1216);
 assert.equal(draws.length,3);
 shop.update(renderer,scene,camera,1.042,true,true);
 assert.equal(draws.length,3);
 shop.update(renderer,scene,camera,1.043,true);
 assert.equal(target.width,760);
 assert.equal(draws.length,4);
 shop.update(renderer,scene,camera,1.044,true,true,true);
 assert.deepEqual([target.width,target.height],[1728,1071]);
 assert.equal(shop.material.uniforms.cinema.value,1);
 shop.update(renderer,scene,camera,1.045,true,true,true);
 assert.equal(draws.length,5);
 shop.update(renderer,scene,camera,1.046,true,true);
 assert.equal(shop.material.uniforms.cinema.value,0);
 assert.equal(target.width,1216);
});
