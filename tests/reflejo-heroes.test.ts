import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {bodyAt,Ground,type Body} from '../src/components/reflejo/ground';
import {heroes,type HeroEvent} from '../src/components/reflejo/heroes';
import {Arena} from '../src/components/reflejo/network/arena';
import type {Player} from '../src/components/reflejo/network/types';
import {throwScale} from '../src/components/reflejo/force';

const alice='a'.repeat(24),bob='b'.repeat(24);
const front=new Vector3(0,0,-1),back=new Vector3(0,0,1);
const eye=(b:Body)=>new Vector3(b.x,b.y+1.53,b.z);
function room(gap=3,ground=new Ground([])){
  const a=bodyAt(28,0),b=bodyAt(28,-gap);
  const aLink=new Arena(),bLink=new Arena();
  const hud:string[]=[];
  const one=heroes(ground,a,e=>aLink.send(e),s=>hud.push(s));
  const two=heroes(ground,b,e=>bLink.send(e),s=>hud.push(s));
  function player(id:string,seat:number,pos:Body,yaw:number):Player{
    return {id,seat,online:true,avatar:{kind:0,color:0},pose:{...pos,yaw,pitch:0,action:0}};
  }
  let angle=0;
  function sync(){
    one.sync(alice,[player(bob,1,b,Math.PI)]);
    two.sync(bob,[player(alice,0,a,angle)]);
  }
  function flush(){
    sync();
    const A=aLink.request(),B=bLink.request();
    bLink.receive({id:alice,seat:0,connection:'a'},A);
    aLink.receive({id:bob,seat:1,connection:'b'},B);
    aLink.ack(A);bLink.ack(B);
    for(const d of bLink.read()??[])two.receive(d.from,d.event as HeroEvent);
    for(const d of aLink.read()??[])one.receive(d.from,d.event as HeroEvent);
  }
  function run(seconds:number,hz=60){
    for(let i=0;i<Math.round(seconds*hz);i++){
      flush();
      if(!one.step(1/hz))ground.advance(a,1/hz);
      if(!two.step(1/hz))ground.advance(b,1/hz);
    }
  }
  sync();
  return {a,b,one,two,run,flush,hud,turn(yaw:number){angle=yaw}};
}

test('Friends can launch one another on the first frame from eye or shoulder view',()=>{
  for(const third of [false,true])for(const reverse of [false,true]){
    const {a,b,one,two,flush,run}=room(1.05);
    const [caster,target,attacker,victim,dir]=reverse?[two,one,b,a,back] as const:[one,two,a,b,front] as const;
    const origin=eye(attacker),aim=dir.clone();
    if(third){
      origin.addScaledVector(dir,-3.5).add(new Vector3(.81,.74,0));
      aim.copy(eye(attacker).addScaledVector(dir,16.5)).sub(origin).normalize();
    }
    const before=victim.z;
    assert.equal(caster.punch(origin,aim,0),true);
    flush();
    assert.equal(target.thrown,true);
    assert.ok(Math.abs(victim.vz-aim.z*17*throwScale)<.001);
    run(.32);
    assert.ok((victim.z-before)*dir.z>4&&victim.y>1);
    run(1.8);
    assert.ok(!target.thrown&&victim.grounded);
  }
});

test('Grip follows caster yaw with collision and launches in the chosen direction at 30, 60 and 120 fps',()=>{
  for(const hz of [30,60,120]){
    const {a,b,one,two,run,turn,flush}=room(12);
    assert.equal(one.grab(eye(a),front),true);
    run(.82,hz);
    assert.equal(one.holding,bob);
    assert.equal(two.heldBy,alice);
    assert.ok(b.y>.36&&Math.abs(b.z+2.04)<.08);
    turn(-Math.PI/2);
    run(.56,hz);
    assert.ok(b.x>29.9&&Math.abs(b.z)<.06);
    const left=one.energy;
    assert.equal(one.punch(eye(a),new Vector3(1,.12,0).normalize(),1),true);
    flush();
    assert.ok(one.energy<left&&one.holding===null&&two.heldBy===null&&two.thrown);
    run(.48,hz);
    assert.ok(b.x>48&&b.y>4.5);
    run(5,hz);
    assert.ok(b.grounded&&!two.thrown&&one.energy===1);
  }
});

test('Blocked lines and wrong identities are rejected, wall hits rebound and cannot tunnel',()=>{
  const wall=new Ground([{x:28,y:6,z:-5,w:8,h:12,d:.25,color:'#ccc',surface:'brick'}]);
  const {a,b,one,two,run}=room(9,wall);
  assert.equal(one.grab(eye(a),front),false);
  assert.equal(two.receive(alice,{kind:'throw',to:bob,x:0,y:0,z:-1,power:1}),false);
  assert.equal(two.receive('f'.repeat(24),{kind:'grab',to:bob,x:0,y:0,z:-1,power:1}),false);
  assert.equal(two.receive(alice,{kind:'punch',to:bob,x:Infinity,y:0,z:-1,power:1}),false);
  assert.equal(two.receive(alice,{kind:'punch',to:alice,x:0,y:0,z:-1,power:1}),false);
  b.z=-2;
  run(.1);
  assert.equal(one.punch(eye(a),front,1),true);
  run(.18,30);
  assert.ok(b.vz>0&&b.z>-4.7);
});

test('Crossed grabs resolve once. Release, timeout, lost peers and restore never strand a player',()=>{
  const {a,b,one,two,run,flush}=room(2);
  one.grab(eye(a),front);two.grab(eye(b),back);
  run(.18);
  assert.equal(one.holding,bob);assert.equal(two.heldBy,alice);
  one.grab(eye(a),front);flush();
  assert.ok(!one.holding&&!two.heldBy);
  run(1.5);
  one.grab(eye(a),front);
  run(4.7);
  assert.ok(!one.holding&&!two.heldBy&&one.energy<.15);
  run(6);
  assert.equal(one.energy,1);
  one.grab(eye(a),front);run(.1);
  two.sync(bob,[]);one.sync(alice,[]);
  assert.ok(!one.holding&&!two.heldBy&&!two.thrown);
  one.clear();two.clear();
  assert.ok(one.energy===1&&two.energy===1);
});
