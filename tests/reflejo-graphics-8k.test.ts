import assert from 'node:assert/strict';
import test from 'node:test';
import {cinemaBudget, graphicsController, keepGraphics, presets, readGraphics, renderPlan, renderRatio} from '../src/components/reflejo/graphics';

const preset=presets['8k'],viewport=[16384,16384];

test('Ultra 8K uses up to 33.18 MP regardless of display density and preserves aspect',()=>{
 for(const [w,h] of [[1920,1080],[1280,720],[1080,1920],[3840,2160],[7680,4320],[1366,768],[5120,1440],[810,810]]){
  const plan=renderPlan(w,h,2,preset,16384,viewport,true),r=plan.ratio;
  assert.ok(plan.cinema&&!plan.limited);
  assert.ok(r*r*w*h<=7680*4320+.001&&r*Math.max(w,h)<=7680+.001);
  if(Math.max(w,h)*9===Math.min(w,h)*16){
   assert.equal(Math.max(w,h)*r,7680);
   assert.equal(Math.min(w,h)*r,4320);
  }
  assert.equal(renderRatio(w,h,1,{...preset,scale:50},16384,viewport),r*.5);
 }
});

test('8K honors the GPU and viewport limits and returns safely to lower modes',()=>{
 assert.ok(!cinemaBudget(false,4)&&!cinemaBudget(true));
 assert.ok(!cinemaBudget(false,16,true)&&cinemaBudget(false,8));
 for(const [side,view,allowed,long] of [
  [16384,viewport,false,3840],[4096,viewport,true,3840],[8192,[7800,4096],true,3840],
  [2048,viewport,true,2048],[8192,[8192,720],false,1280],
 ] as const){
  const plan=renderPlan(1920,1080,1,preset,side,view,allowed);
  assert.ok(plan.limited&&!plan.cinema);
  assert.equal(plan.ratio*1920,long);
 }
 assert.equal(renderPlan(1920,1080,1,presets.qhd,8192,viewport,false).ratio,2560/1920);
 assert.ok(!renderPlan(1920,1080,1,presets.uhd,8192,viewport,false).limited);
});

test('8K stays fixed unless the player selects dynamic resolution. The cap survives slow frames',()=>{
 const game=graphicsController(false,{profile:'8k'});
 const play=(frames:number,dt:number)=>{for(let i=0;i<frames;i++)game.sample(dt)};
 play(1000,.065);
 assert.equal(game.renderScale(),100);
 const values={...preset,dynamic:true,scale:85};
 game.select({profile:'custom',values});
 play(20,.06);play(1,2.1);play(20,.06);
 assert.equal(game.renderScale(),85);
 play(20,.06);
 assert.equal(game.renderScale(),65);
 play(350,.07);
 assert.equal(game.renderScale(),50);
 assert.deepEqual(game.current(),values);
 play(5500,.017);
 assert.equal(game.renderScale(),85);
 game.select({profile:'8k'});
 assert.equal(game.renderScale(),100);
 game.select({profile:'balanced'});
 assert.equal(game.renderScale(),85);
});

test('8K persists without turning automatic quality into 8K',t=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 let stored='';
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  setItem(_:string,value:string){stored=value},getItem(){return stored},
 }});
 t.after(()=>{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else Reflect.deleteProperty(globalThis,'localStorage');
 });
 for(const settings of [{profile:'8k'},{profile:'custom',values:{...preset,scale:90,dynamic:true}}] as const){
  assert.ok(keepGraphics(settings));
  assert.deepEqual(readGraphics(),settings);
 }
 const auto=graphicsController(false,{profile:'auto'});
 for(let i=0;i<5000;i++)auto.sample(.016);
 assert.equal(auto.current().target,undefined);
});
