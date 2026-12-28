import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4} from 'three';
import {bodyAt} from '../src/components/reflejo/ground';
import {blinkAt,fixation,writeExpression} from '../src/components/reflejo/paseantes/expression';
import {neighbours} from '../src/components/reflejo/paseantes/portrait-plaza';
import {residentModel} from '../src/components/reflejo/paseantes/residents';
import {joint,type Person} from '../src/components/reflejo/paseantes/rig';

test('La mirada precede al cuello, se estabiliza y conserva las pausas de voz',()=>{
 const p:Person={id:1,resident:'ivan',scale:1,body:bodyAt(0,0),yaw:Math.PI-.1,
  speed:0,distance:0,look:.48,talk:1,stunned:false};
 const head=new Matrix4().makeRotationY(p.yaw),pose=new Float32Array(4);
 writeExpression(pose,0,p,head,.7,.5);
 assert.ok(pose[0]>.87);
 assert.equal(pose[3],.5);
 head.makeRotationY(p.yaw+p.look-2*Math.PI);
 writeExpression(pose,0,p,head,.7,0);
 assert.ok(Math.abs(pose[0])<.31);
 assert.equal(pose[3],0);
 p.stunned=true;
 writeExpression(pose,0,p,head,.7,1);
 assert.ok(pose.every(v=>v===0));
});

test('El párpado cierra por completo y la fijación no deriva entre sacadas',()=>{
 assert.equal(fixation(.1,0),fixation(.92,0));
 for(let id=0;id<8;id++){
  let closures=0,held=false;
  for(let i=0;i<60*20;i++){
   const lid=blinkAt(i/60,id);
   assert.ok(lid>=0&&lid<=1);
   if(lid===1&&!held)closures++;
   held=lid===1;
  }
  assert.ok(closures>=3&&closures<=7);
 }
});

test('Los retratos conservan el puente de la nariz desde la calle y en primer plano',()=>{
 for(const name of neighbours)for(const street of [false,true]){
  const g=residentModel(name,0,street);
  const {joint:bones,finish,position:p}=g.attributes;
  const depth=(y:number)=>{
   let front=0;
   for(let i=0;i<p.count;i++){
    if(bones.getX(i)!==joint.head||finish.getX(i)!==7+neighbours.indexOf(name))continue;
    if(Math.abs(p.getY(i)-y)<.005)front=Math.max(front,-p.getZ(i));
   }
   return front;
  };
  const tip=depth(.08),bridge=depth(.104),brow=depth(.124);
  assert.ok(tip>bridge+.006&&bridge>brow+.001,name+' '+[tip,bridge,brow]);
  g.dispose();
 }
});
