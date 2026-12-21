import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3} from 'three';
import {buttons} from '../src/components/reflejo/war/buttons';
import {contact,Score,waveSize,gunIndex} from '../src/components/reflejo/war/rules';
import {packUnit,unpackUnit} from '../src/components/reflejo/war/squad';
import {validState} from '../src/components/reflejo/network/squad-check';
import {powers,atCouncil} from '../src/components/reflejo/powers/catalog';
import {district} from '../src/components/reflejo/expansion';
import {Ground} from '../src/components/reflejo/ground';
import {descent,descend} from '../src/components/reflejo/rubble/descent';
import {foley,rate} from '../src/components/reflejo/foley';

test('Mouse chords keep the independent trigger and sight state across duplicated browser events',()=>{
 for(const mask of [1,2]){
  const seen:string[]=[];
  const gun=buttons((k,on)=>seen.push(k+Number(on)));
  for(const flag of [mask,mask,3,3,mask,mask,0,0])gun.set(flag);
  assert.deepEqual(seen,mask===2?['scope1','trigger1','trigger0','scope0']:['trigger1','scope1','scope0','trigger0']);
  assert.equal(gun.held,false);
  gun.set(3);gun.reset();assert.equal(gun.held,false);
 }
});
test('Guerra rewards stack, fatal damage stops the round and cover stops the shot',()=>{
 const score=new Score();
 for(let i=0;i<15;i++)score.kill();
 assert.equal(score.missiles,4);assert.equal(score.overdrive,10);assert.ok(score.hurt(102));
 assert.equal(score.dead,true);score.step(8);assert.equal(score.health,0);
 assert.equal(waveSize(1),12);assert.equal(waveSize(200),96);
 assert.equal(gunIndex(0,'previous'),3);assert.equal(gunIndex(3,'next'),0);
 const from={x:0,y:1.62,z:0},dir={x:0,y:0,z:-1},feet={x:0,y:0,z:-17};
 assert.equal(contact(from,dir,feet,1,16),undefined);
 assert.ok(contact(from,dir,feet,1,18)?.head);
});
test('A handover preserves a just-fallen actor and supports compact negative terrain heights',()=>{
 const unit=unpackUnit([18,-10,-300,399,0,0,130,0,1,0,0,45]);
 unit.fall=.0001;unit.yaw=4*Math.PI;
 const wire=packUnit(unit);assert.equal(wire[10],1);
 assert.ok(validState({match:3,tick:7,round:2,health:84,kills:13,ack:[1,0,0,2,0],pending:2,wait:0,units:[wire]}));
 assert.equal(unpackUnit(wire).y,-3);
});
test('All the actual shops have a distinct power. The balcony needs height as well as coordinates',()=>{
 const shops=district().places.map(p=>p.project).filter(Boolean);
 assert.deepEqual([...new Set(shops)].sort(),Object.keys(powers).sort());
 assert.equal(new Set(Object.values(powers).map(o=>o.action)).size,shops.length);
 assert.ok(atCouncil({x:1,y:2,z:-104}));assert.ok(!atCouncil({x:1,y:0,z:-104}));
});
test('Descent accelerates downwards, tipping toward missing bearings, then makes ground contact',()=>{
 const g=new Ground([{x:0,y:6,z:0,w:4,d:2,h:.24,surface:'stone',color:'#ffeeaa'}]);
 const p=g.pieces[0],m=new Matrix4(),impact=new Vector3(),start=new Vector3(0,0,0);
 g.set(0,true);
 for(const x of [1,-1]){
  const fall=descent(p,g,start,2,{x,z:0});
  assert.ok(!descend(p,fall,fall.start+.2,m,impact));
  const first=6-m.elements[13];assert.ok(first>.19&&first<.2);
  assert.ok(x*m.elements[12]>0);
  assert.ok(!descend(p,fall,fall.start+.4,m,impact));
  assert.ok(Math.abs((6-m.elements[13])/first-4)<.001);
  assert.ok(descend(p,fall,fall.start+2,m,impact));
  assert.ok(impact.y<.05);
 }
 const sound=foley('collapse');assert.ok(sound.length>rate*3);
 assert.ok(sound.every(v=>Number.isFinite(v)&&Math.abs(v)<.95));
 assert.ok(sound.slice(rate*2).some(v=>Math.abs(v)>.001));
});