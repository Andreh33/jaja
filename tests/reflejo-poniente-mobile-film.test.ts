import test from 'node:test';
import assert from 'node:assert/strict';
import {lightBudget} from '../src/components/reflejo/photometry';

test('Mobile native-density buffers shed multisample attachments before two million pixels',()=>{
 const single=lightBudget(true,true,844,390,4);
 const high=lightBudget(true,true,1688,780,4);
 const dense=lightBudget(true,true,2532,1170,4);
 const slow=lightBudget(true,false,2532,1170,4);
 assert.equal(single.aa,4);
 assert.equal(high.aa,0);
 assert.equal(dense.aa,0);
 assert.ok(dense.w*dense.h<=429000&&slow.w*slow.h<=257000);
 assert.ok(single.w*single.h<72000);
 assert.ok(Math.abs(dense.w/dense.h-844/390)<.008);
 assert.deepEqual(lightBudget(true,false,390,844,0),{aa:0,w:137,h:297});
});

test('Desktop budgets preserve full quality and respect texture limits on extreme resizes',()=>{
 assert.deepEqual(lightBudget(false,true,1440,900,4),{aa:4,w:1184,h:740});
 const k=lightBudget(false,true,3840,2160,4);
 assert.equal(k.aa,0);
 assert.ok(k.w*k.h<1732000);
 assert.deepEqual(lightBudget(true,true,2,2,0),{aa:0,w:2,h:2});
});
