import assert from 'node:assert/strict';
import test from 'node:test';
import {Ground} from '../src/components/reflejo/ground';
import {recoil} from '../src/components/reflejo/traffic/recoil';
import {resolveImpact} from '../src/components/reflejo/vehicles/collision-response';
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics';
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics';

const a={x:0,z:-60,l:2.2,w:.93,s:0,c:1};
const b={centerX:0,centerZ:-55.6,u:1,v:0,across:.93,along:2.2,round:false};
const hit=(speed:number,angle=0,target=b)=>resolveImpact(a,target,0,-1,speed*Math.sin(angle),speed*Math.cos(angle),0)!;
const start={x:0,y:0,z:b.centerZ,yaw:0,speed:0,id:44,steer:0,lights:0};

function parked(ground:Ground,impact:ReturnType<typeof hit>,hz:number,yaw=0) {
  const pose={...start,yaw}, solver=vehiclePhysics(ground,trafficSpec(pose,5));
  solver.impulse(pose,impact.otherX,impact.otherZ,impact.otherYaw,true);
  for(let i=0;i<2*hz;i++)solver.step(pose,1/hz,0,0,true);
  assert.ok(Math.abs(pose.speed)<.01);
  return Math.hypot(pose.x,pose.z-start.z);
}
function traffic(ground:Ground,impact:ReturnType<typeof hit>,hz:number,entry=0){
  const r=recoil(false,1.86,4.4,1.55);
  r.onImpact(impact.otherX,impact.otherZ,impact.otherYaw);
  let peak=0;
  for(let i=0;i<2*hz;i++){
    r.advance(ground,{...start,x:r.x,z:start.z+r.z},r.yaw,start,1/hz,entry);
    peak=Math.max(peak,Math.hypot(r.x,r.z));
  }
  return peak;
}

test('El impulso desplaza igual en cualquier orientación, incluso marcha atrás, sin depender de los FPS',()=>{
  const ground=new Ground([]);
  for(const hz of [15,30,60,120])for(const speed of [16,24,27]){
    const impulse=hit(speed);
    const expected=impulse.otherZ**2/24;
    for(const yaw of [0,Math.PI,Math.PI*.5,1.29]){
      assert.ok(Math.abs(parked(ground,impulse,hz,yaw)-expected)<.01);
    }
    assert.ok(Math.abs(traffic(ground,impulse,hz)-expected)<.01);
  }
});

test('Los roces y los impactos contra mayor masa desplazan menos que un golpe directo',()=>{
  const ground=new Ground([]);
  for(const measure of [parked,traffic]){
    const full=measure(ground,hit(24),30);
    assert.ok(full>9&&full<10.1);
    assert.ok(measure(ground,hit(24,Math.PI/4),30)<full*.6);
    assert.ok(measure(ground,hit(24,0,{...b,along:5}),30)<1);
    assert.ok(measure(ground,hit(6),30)<.6);
  }
  // Both drivers approach at 18 m/s. Only the rebound remains after impact.
  assert.ok(Math.abs(traffic(ground,hit(36),30,-18)-5.22**2/24)<.01);
});

test('El barrido no cruza ni una pared fina ni un segundo coche',()=>{
  for(const vehicle of [true,false]){
    const ground=new Ground([{x:0,y:1,z:-48,w:10,h:2,d:vehicle?2:.02,color:'#aaaaaa',surface:'steel',fixed:true,
      automobile:vehicle?'occasion':undefined}]);
    for(const measure of [parked,traffic]){
      const travelled=measure(ground,hit(27),15);
      assert.ok(travelled>2.8&&travelled<5.7,String(travelled));
    }
  }
});
