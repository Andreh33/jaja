import test from 'node:test';
import assert from 'node:assert/strict';
import {inertia} from '../src/components/reflejo/figures/inertia';
import {graphicsController,presets,renderRatio} from '../src/components/reflejo/graphics';
import {lightBudget} from '../src/components/reflejo/photometry';

test('Ultra conserva píxeles internos, aspecto y límites de la GPU al girar y redimensionar',()=>{
 for(const profile of ['qhd','uhd'] as const){
  const values=presets[profile],long=profile==='qhd'?2560:3840;
  for(const [w,h] of [[1280,720],[720,1280],[854,480],[1024,1024],[3200,990],[5120,2880]]){
   const ratio=renderRatio(w,h,1,values,8192,[8192,8192]);
   assert.ok(w*h*ratio**2<=long*values.target+.01);
   assert.ok(Math.max(w,h)*ratio<=long+.01);
   if(w===1280||h===1280){
    assert.equal(Math.max(w,h)*ratio,long);
    assert.equal(Math.min(w,h)*ratio,values.target);
   }
   assert.equal(renderRatio(w,h,1,{...values,scale:50},8192,[8192,8192]),ratio*.5);
  }
  assert.equal(renderRatio(1280,720,1,values,2048,[8192,8192]),2048/1280);
  assert.equal(renderRatio(720,1280,1,values,8192,[1024,2048]),1024/720);
 }
 assert.equal(renderRatio(1280,720,1.5,presets.balanced,4096,[8192,8192]),1.275);
});

test('El ajuste manual no cambia con la carga y el automático vuelve al presupuesto móvil',()=>{
 const g=graphicsController(true,{profile:'uhd'});
 for(let i=0;i<200;i++)assert.equal(g.sample(.06),false);
 assert.equal(g.current().target,2160);
 g.select({profile:'qhd'});
 assert.equal(g.current().target,1440);
 g.select({profile:'auto'});
 assert.equal(g.current().target,undefined);
 assert.equal(g.current().scale,70);
});

test('Ultra mejora el detalle de la luz sin duplicar la memoria de MSAA',()=>{
 const base=lightBudget(false,true,3840,2160,4);
 const high=lightBudget(false,true,3840,2160,4,'ultra',true);
 assert.ok(high.w>base.w&&high.h>base.h);
 assert.equal(high.aa,0);
 assert.equal(lightBudget(false,true,2560,1440,4,'ultra',true).aa,0);
 assert.ok(lightBudget(true,true,3840,2160,4,'ultra',true).w<high.w);
});

test('El gesto anticipa la muñeca, amortigua al frenar y respeta el salto de ±π',()=>{
 const k=inertia();
 k.step(0,0,Math.PI-.001);
 const first=k.step(.02,5,-Math.PI+.001);
 assert.ok(first.pitch>first.lag&&first.lag>0);
 assert.ok(first.bank>0&&first.bank<.01);
 for(let i=0;i<100;i++)k.step(.02,5,-Math.PI+.001);
 assert.ok(k.step(.02,0,0).pitch<0);
 k.reset();
 assert.deepEqual(k.step(0,6,2),{pitch:0,lag:0,bank:0});
 assert.deepEqual(k.step(.6,0,-1),{pitch:0,lag:0,bank:0});
});
