import assert from 'node:assert/strict';
import test from 'node:test';
import {graphicsController,graphicsLevels,presets,readGraphics,keepGraphics,type GraphicsSettings} from '../src/components/reflejo/graphics';

const custom:GraphicsSettings={profile:'custom',values:{...presets.balanced,scale:65,shadows:'ultra',reflections:'performance'}};

test('Manual graphics remain fixed under load and can be overridden one option at a time',()=>{
 const game=graphicsController(true,custom);
 assert.deepEqual(game.current(),custom.values);
 for(const profile of graphicsLevels){
  game.select({profile});
  for(let i=0;i<1200;i++)assert.equal(game.sample(i<400?.08:.016),false);
  assert.deepEqual(game.current(),presets[profile]);
 }
 assert.deepEqual(graphicsLevels.map(key=>presets[key].scale),[70,85,100]);
 game.select({profile:'auto'});
 assert.equal(game.current().scale,70);
});

test('Auto uses actual play time, adapts in both directions and resists oscillation',()=>{
 const game=graphicsController(false,{profile:'auto'});
 const play=(frames:number,dt:number)=>{
  let changes=0;
  for(let i=0;i<frames;i++)if(game.sample(dt))changes++;
  return changes;
 };
 assert.equal(game.current().scale,85);
 assert.equal(play(30,.04),0);
 assert.equal(play(1,9),0);
 assert.equal(play(24,.04),0);
 assert.equal(play(28,.04),1);
 assert.equal(game.current().scale,70);
 assert.equal(play(1200,1/60),0);
 assert.equal(play(340,1/60),1);
 assert.equal(game.current().scale,85);
 assert.equal(play(1200,.016),1);
 assert.equal(game.current().scale,100);
});

test('Auto has a lower limit on slow displays and never changes saved preferences',()=>{
 const settings={profile:'auto'} as const;
 const game=graphicsController(true,settings);
 assert.equal(game.current().scale,70);
 for(let i=0;i<600;i++)game.sample(.06);
 assert.equal(game.current().scale,55);
 assert.deepEqual(settings,{profile:'auto'});
 game.select({profile:'performance'});
 assert.equal(game.current().scale,70);
});

test('Browser storage round trips custom and preset choices, and tolerates corrupt or disabled storage',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 let stored='';
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
   getItem(){return stored},setItem(_:string,value:string){stored=value},
  }});
  for(const settings of [custom,{profile:'balanced'},{profile:'auto'}] as const){
   assert.ok(keepGraphics(settings));
   assert.deepEqual(readGraphics(),settings);
  }
  for(const broken of ['{','null','{"profile":"x"}',...[
   {scale:57},{scale:0},{scale:110},{scale:'80'},{world:1},{shadows:'broken'},{reflections:null},{effects:false},
  ].map(patch=>JSON.stringify({...custom,values:{...custom.values,...patch}}))]){
   stored=broken;
   assert.deepEqual(readGraphics(),{profile:'auto'});
  }
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('blocked')}});
  assert.equal(keepGraphics(custom),false);
  assert.deepEqual(readGraphics(),{profile:'auto'});
 }finally{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else Reflect.deleteProperty(globalThis,'localStorage');
 }
});
