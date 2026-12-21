import test from 'node:test';
import assert from 'node:assert/strict';
import { controlsClock } from '../src/components/reflejo/input';
import { readStick,walkingClock } from '../src/components/reflejo/locomotion';
import { bodyAt } from '../src/components/reflejo/ground';

test('a short tap occurring entirely between two frames is preserved',()=>{
 for(const frame of [24,30,45,60,90,120,165,240]){
  const queue=controlsClock();
  const clock=walkingClock(bodyAt(),{surfaceHeight:()=>0});
  let elapsed=0,steps=0;
  let down=false,up=false;
  while(elapsed<1){
   elapsed+=1/frame;
   const now=1000*elapsed;
   if(now>100&&!down){queue.key('KeyW',true,100);down=true}
   if(now>124&&!up){queue.key('KeyW',false,124);up=true}
   clock.tick(1/frame,true,(_,lag)=>{steps+=queue.read(now-lag*1000).forward});
  }
  assert.equal(steps,3,frame+' Hz');
 }
});
test('opposite keys cancel, left and right Shift act independently and paused movement never resumes',()=>{
 const clock=controlsClock();
 clock.key('ShiftLeft',true,0);clock.key('ShiftRight',true,1);clock.key('ShiftLeft',false,2);
 clock.key('KeyW',true,3);clock.key('KeyS',true,4);
 assert.ok(clock.read(2).sprint);
 assert.equal(clock.read(3).forward,1);
 assert.equal(clock.read(4).forward,0);
 clock.key('KeyS',false,5);clock.key('ShiftRight',false,12);
 assert.ok(clock.read(11).sprint);
 assert.equal(clock.read(12).sprint,false);
 clock.key('KeyS',true,25);
 clock.reset();
 assert.equal(clock.read(35).forward,0);
 assert.equal(clock.read(36).sprint,false);
});
test('moving joystick and jumping are independent, with no speed gain from diagonals',()=>{
 const input=controlsClock();
 input.key('Space',true,5);
 input.thumb(.53,.44,8);input.thumb(.65,.39,8.05);input.thumb(0,0,29);
 assert.equal(input.read(6).up,true);
 assert.equal(input.read(8.06).side,.39);
 assert.equal(input.read(30).forward,0);
 assert.equal(input.read(30).side,0);
 assert.equal(input.read(30).up,true);
 assert.equal(Math.hypot(readStick(2,2).strafe,readStick(2,2).forward),0);
 for(const angle of [0,.9,1.8,2.7,3.8,5.1]){
  const reach=readStick(Math.cos(angle)*73,Math.sin(angle)*73);
  assert.ok(Math.abs(Math.hypot(reach.strafe,reach.forward)-1)<1e-8);
  assert.ok(Math.abs(Math.hypot(reach.offsetX,reach.offsetY)-34)<1e-8);
  assert.equal(reach.strain,1);
 }
});
test('camera turns and walking follow the same curve when event bursts straddle a render frame',()=>{
 const simulate=(frequency:number)=>{
  const queue=controlsClock(),clock=walkingClock(bodyAt(),{surfaceHeight:()=>0});
  let yaw=0,pitch=0,x=0,z=0;
  let next=1;
  queue.key('KeyW',true,1);
  for(let f=1;f<=frequency;f++){
   const now=f/frequency*1000;
   while(next<=now){
    const dx=Math.cos(next*.007)*.0103,dy=Math.sin(next*.005)*.00167;
    yaw+=dx;pitch+=dy;
    queue.turn(dx,dy,next);next+=2;
   }
   clock.tick(1/frequency,true,(dt,lag)=>{
    const step=queue.read(now-lag*1000);
    x+=Math.sin(yaw-step.waitingYaw)*dt*step.forward;
    z+=Math.cos(yaw-step.waitingYaw)*dt*step.forward;
    assert.ok(Math.abs(pitch-step.waitingPitch)<.6);
   });
  }
  assert.equal(queue.read(1200).waitingYaw,0);
  assert.equal(queue.read(1200).waitingPitch,0);
  return [x,z];
 };
 const [referenceX,referenceZ]=simulate(120);
 for(const hz of [15,22,24,30,40,60,90,120,144,165,240]){
  const [x,z]=simulate(hz);
  assert.ok(Math.hypot(referenceX-x,referenceZ-z)<1e-8,'divergence at '+hz+' Hz');
 }
});
