import test from 'node:test';
import assert from 'node:assert/strict';
import {lockedMouse,lookKeys,viewSampler} from '../src/components/reflejo/gaze';

test('arrow controls integrate in screen time, down to fractional keyboard holds',()=>{
 for(const hz of [30,60,90,120,144,170,240]){
  const keys=lookKeys();
  let horizontal=0,vertical=0,last=0;
  function collect(x:number,y:number,t:number){
   horizontal+=x;vertical+=y;assert.ok(t>=last);last=t;
   assert.ok(Math.abs(x)<=.009401);
  }
  keys.change('ArrowRight',true,1.25,collect);
  keys.change('ArrowUp',true,1.25,collect);
  for(let i=1;i<=hz;i++)keys.advance(1.25+i*1000/hz,collect);
  keys.change('ArrowRight',false,1001.25,collect);
  keys.change('ArrowUp',false,1001.25,collect);
  keys.advance(1123,collect);
  assert.ok(Math.abs(horizontal+2.35)<1e-8);
  assert.ok(Math.abs(vertical-1.7)<1e-8);
  keys.clear();
  keys.advance(5010,collect);
  assert.ok(last<=1001.25);
 }
});

test('locked mouse rejects isolated origin jumps and paired cursor warps but preserves a flick',()=>{
 const mouse=lockedMouse();
 const feed:number[]=[];
 const take=(x:number)=>feed.push(x);
 for(const [t,x] of [2,3,308,-308,1,1,301,4,2,160,103,7].entries())mouse.sample(x,0,t*4,take);
 assert.deepEqual(feed,[2,3,1,1,4,2,160,103,7]);
 mouse.clear();
 mouse.sample(Number.NaN,7,90,take);
 mouse.sample(800,0,91,take);
 mouse.sample(125,0,94,take);mouse.clear();
 mouse.sample(80,0,95,take);
 assert.equal(feed.at(-2),7);
 assert.equal(feed.at(-1),80);
});

test('a 125 Hz sensor produces a continuous turn at high refresh, with no residual travel after release',()=>{
 for(const hz of [90,120,144,170,240]){
  const view=viewSampler();
  let next=0,raw=0,prev=-10;
  for(let sample=0;sample<=hz;sample++){
   const now=1000*sample/hz;
   while(next<=now){
    raw+=.02;view.push(.02,0,next);next+=8;
   }
   const offset=view.read(now);
   const screen=raw-offset.x;
   assert.ok(screen>prev&&offset.x>=0&&offset.x<=.062);
   prev=screen;
  }
  assert.equal(view.read(1035).x,0);
  view.push(.3,0,1051);
  view.read(1052);
  view.push(-.03,0,1054);
  assert.ok(view.read(1056).x<0);
  view.clear();assert.deepEqual(view.read(1057),{x:0,y:0});
 }
});
