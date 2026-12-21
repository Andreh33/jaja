import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import type {Part} from '../src/components/reflejo/city';
import {bodyAt,Ground,radius,WALK_SPEED,RUN_SPEED} from '../src/components/reflejo/ground';
import {walkingClock,targetSpeed,strideTime} from '../src/components/reflejo/locomotion';
import {planarContact} from '../src/components/reflejo/contact';

const part=(args:Partial<Part>={}):Part=>({x:0,y:1,z:0,w:1,h:2,d:1,surface:'tile',color:'#f67',...args});
const eps=(a:number,b:number,t=.00001)=>assert.ok(Math.abs(a-b)<t,a+' differs from '+b);
test('clock advances the same physical and visual distance at 24–240 Hz with irregular frames',()=>{
 for(const frames of [[24],[30],[60],[75],[90],[120],[144],[165],[240],[90,127,45,144,72,37,113,24]]){
  const b=bodyAt(); const ground=new Ground([]);
  b.vx=WALK_SPEED;
  const travel=walkingClock(b,ground);
  let frame=0,elapsed=0;
  while(elapsed<1.998){
   const delta=1/frames[frame++%frames.length];
   const p=travel.tick(delta,true,dt=>ground.advance(b,dt));
   elapsed+=delta;
   eps(p.x,Math.max(0,elapsed-strideTime)*WALK_SPEED);
   assert.ok(p.x<=b.x+1e-8);
   assert.ok(b.x-p.x<=strideTime*WALK_SPEED+1e-7);
  }
  const last=b.x;
  travel.tick(1.7,false,dt=>ground.advance(b,dt));
  assert.equal(last,b.x);
  b.x=-31.4;b.y=9;b.z=31;
  travel.tick(0,true,dt=>ground.advance(b,dt));
  eps(travel.sample.x,-31.4);eps(travel.sample.eye,9);
 }
});
test('stick speed is continuous through the walk and sprint boundary',()=>{
 let last=0;
 for(let i=0;i<=1000;i++){
  const t=i/1000;
  const speed=targetSpeed(t,t,false,false,false);
  assert.ok(speed>=last-1e-9);
  assert.ok(speed-last<.03);
  if(t<=.05)assert.equal(speed,0);
  last=speed;
 }
 eps(last,RUN_SPEED);
 eps(targetSpeed(Math.SQRT2,0,false,false,false),WALK_SPEED);
 eps(targetSpeed(1,0,true,false,false),RUN_SPEED);
});
test('round posts and elliptical columns clear their outside corners',()=>{
 const g=new Ground([part({shape:'cylinder'}),part({x:6,w:3,d:.5,shape:'disc'})]);
 const actor=bodyAt(.59,.59);
 assert.ok(g.safe(actor));
 assert.ok(!g.safe(bodyAt(.56,.56)));
 for(const o of g.pieces){
  const a=o.part.w/2,b=o.part.d/2;
  for(let i=0;i<80;i++){
   const t=Math.PI*2*i/80;
   const x=a*Math.cos(t),z=b*Math.sin(t);
   const length=Math.hypot(x/(a*a),z/(b*b));
   const u=x/(a*a*length),v=z/(b*b*length);
   const at=(d:number)=>({x:o.part.x+x+u*d,z:o.part.z+z+v*d});
   assert.equal(planarContact(at(radius+.0002),o,radius),false);
   const normal={x:0,z:0,depth:0};
   assert.equal(planarContact(at(radius-.0002),o,radius,normal),true);
   eps(normal.x,u);eps(normal.z,v);eps(normal.depth,.0002);
  }
 }
});
test('glancing contact removes only the inward velocity on either face of a tilted wall',()=>{
 for(const angle of [0,.28,-1.28,1.8,Math.PI/2]){
  const g=new Ground([part({w:12,d:.15,ry:angle})]);
  const s=Math.sin(angle),c=Math.cos(angle);
  for(const sign of [-1,1]){
   const b=bodyAt(.42*s*sign,.42*c*sign);
   b.vx=2*c-s*sign;
   b.vz=-2*s-c*sign;
   for(let i=0;i<120;i++){
    g.advance(b,strideTime);
    assert.ok(g.safe(b));
   }
   eps(b.x*c-b.z*s,2);
   eps((b.x*s+b.z*c)*sign,.075+radius);
   eps(Math.hypot(b.vx,b.vz),2);
  }
 }
});
test('the outside of a rounded corner stays walkable with no invisible square cap',()=>{
 const g=new Ground([part()]);
 assert.equal(g.safe(bodyAt(.74,.74)),true);
 assert.equal(g.safe(bodyAt(.72,.72)),false);
 const b=bodyAt(0,1.9);b.vz=-21;
 g.advance(b,.129,true);
 eps(b.z,.5+radius);eps(b.vz,0);assert.ok(g.safe(b));
});
test('repair, grab and orbit use the curved front of a column, including cap and ellipse hits',()=>{
 const g=new Ground([part({shape:'cylinder',w:2})]);
 for(const mode of ['grab','camera','aim'] as const){
  const hit=g.ray(new Vector3(.8,1,2),new Vector3(0,0,-1),3,mode);
  eps(hit.length,1.7);
 }
 assert.equal(g.ray(new Vector3(.88,3,.44),new Vector3(0,-1,0),5).item,undefined);
 eps(g.ray(new Vector3(.5,3,.22),new Vector3(0,-1,0),5).length,1);
 g.set(0,true);
 eps(g.ray(new Vector3(.8,1,2),new Vector3(0,0,-1),3,'repair').length,1.7);
});
test('steps retain their physical height while the eye follows an uninterrupted incline',()=>{
 const g=new Ground(Array.from({length:8},(_,i)=>part({tread:.25,w:1.9,h:(i+1)*.25,y:(i+1)*.125,d:.51,z:-.51*i})));
 const b=bodyAt(0,.65);b.vz=-WALK_SPEED;
 const travel=walkingClock(b,g);
 let prev=0;
 for(let i=0;i<109;i++){
  const point=travel.tick(1/60,true,dt=>g.advance(b,dt));
  assert.ok(b.grounded);
  assert.ok(point.eye-prev>=-1e-4);
  assert.ok(point.eye-prev<.047);
  prev=point.eye;
 }
 eps(b.y,2);
 eps(g.footHeight(0,-3.56,b.y),2);
 assert.ok(prev>1.82);
});
