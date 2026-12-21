import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {bodyAt,Ground} from '../src/components/reflejo/ground';
import {motion} from '../src/components/reflejo/paseantes/motion';
import {rest,type Person,type Rig} from '../src/components/reflejo/paseantes/rig';

function actor(ground:Ground,id=0,speed=1.35){
 const person:Person={id,speed,body:bodyAt(0,0),yaw:0,scale:1,talk:0,look:0,distance:0,stunned:false};
 return {person,figure:motion(ground,person)};
}
const v=new Vector3(),w=new Vector3();
function joints(rig:Rig){
 for(const i of [3,4,6,7,9,10,12,13]){
  const d=v.setFromMatrixPosition(rig[i]).distanceTo(w.setFromMatrixPosition(rig[i+1]));
  assert.ok(Math.abs(d-(rest[i][1]-rest[i+1][1]))<1e-5);
 }
 for(const m of rig)assert.ok(m.elements.every(Number.isFinite));
}
function heel(rig:Rig,i:number){
 return Math.min(w.set(0,-.085,-.192).applyMatrix4(rig[i]).y,w.set(0,-.085,.075).applyMatrix4(rig[i]).y);
}
test('Heel strikes alternate and a foot remains in contact through each walking step',()=>{
 const {figure,person:p}=actor(new Ground([]));
 let last=0,count=0;
 for(let i=0;i<360;i++){
  p.distance+=p.speed/60;
  p.body.z=-p.distance;
  figure.update(1/60,i/60,0);
  joints(figure.rig);
  assert.ok(Math.abs(Math.min(heel(figure.rig,11),heel(figure.rig,14)))<.003);
  if(figure.step){
   if(last)assert.equal(figure.step,-last);
   last=figure.step;count++;
  }
 }
 assert.ok(count>=10&&count<=13);
 p.speed=0;p.talk=1;p.look=.81;
 for(let i=0;i<120;i++){
  figure.update(1/60,6+i/60,0);
  assert.equal(figure.step,0);
 }
 assert.ok(v.set(0,0,-1).transformDirection(figure.rig[2]).x<-.53);
});
test('Phone tracks the ear when the head turns, then moves out to reading distance',()=>{
 const {figure,person}=actor(new Ground([]),3,0);
 person.look=.61;
 const distance=()=>v.set(-.024,-.079,-.004).applyMatrix4(figure.rig[8])
  .distanceTo(w.setFromMatrixPosition(figure.rig[2]));
 for(let i=0;i<60;i++)figure.update(1/60,i/60,0);
 assert.ok(distance()>.09&&distance()<.153);
 figure.update(1/60,10,0);
 assert.ok(distance()>.34);
});
test('The impulse tumbles the body and resolves through a grounded get-up at several frame rates',()=>{
 for(const fps of [30,60,120]){
  const ground=new Ground([]),{figure,person:p}=actor(ground);
  figure.launch(new Vector3(8,7,0),new Vector3(0,.8,0));
  const before=figure.rig.map(m=>m.clone());
  figure.update(0,0,1);
  assert.deepEqual(figure.rig,before);
  let impact=0,tumbled=false;
  for(let f=0;f<fps*5&&p.stunned;f++){
   figure.update(1/fps,f/fps,0);
   joints(figure.rig);
   if(figure.rig[2].elements[13]<figure.rig[0].elements[13]-.11)tumbled=true;
   assert.ok(figure.thump>=0&&figure.thump<=1);
   if(figure.thump)impact++;
   assert.equal(figure.step,0);
   assert.ok(Math.min(heel(figure.rig,11),heel(figure.rig,14))>-.012);
  }
  assert.ok(tumbled&&impact>0&&!p.stunned&&p.body.grounded&&ground.safe(p.body,true));
  assert.ok(p.body.x>5&&p.body.x<9);
 }
});
test('A fast impact respects a thin wall, accepts a second impulse and resets cleanly',()=>{
 const ground=new Ground([{x:2.3,y:6,z:0,w:.05,h:12,d:24,color:'#444444',surface:'stone'}]);
 const {figure,person:p}=actor(ground,6);
 figure.launch(new Vector3(22,9,0),new Vector3(-3,1,1));
 for(let f=0;f<70;f++){
  figure.update(1/60,f/60,0);
  assert.ok(p.body.x<2.3);
  if(f===25){
   figure.launch(new Vector3(0,6,-3),new Vector3(p.body.x,2,0));
   const vz=p.body.vz;
   figure.repel(0,-1.3);
   assert.ok(p.body.vz<vz);
  }
 }
 assert.ok(p.stunned&&p.body.z<-1);
 figure.reset();
 assert.ok(!p.stunned&&!figure.step&&!figure.thump);
});
test('Harbour impacts find a dry standing position',()=>{
 const ground=new Ground([]),{figure,person:p}=actor(ground);
 Object.assign(p.body,bodyAt(11,38));
 figure.reset();
 figure.launch(new Vector3(0,5,7),new Vector3(11,.8,38));
 let wet=false;
 for(let f=0;f<300&&p.stunned;f++){
  figure.update(1/60,f/60,1);
  wet||=p.body.swimming;
 }
 assert.ok(wet&&!p.stunned&&!p.body.swimming&&ground.safe(p.body,true));
 assert.ok(p.body.y===0&&p.body.z<=39.7&&p.body.z>32);
});
