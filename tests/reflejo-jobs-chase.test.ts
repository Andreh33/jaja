import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Vector3 } from 'three';
import { Ground, RUN_SPEED } from '../src/components/reflejo/ground';
import { chase } from '../src/components/reflejo/jobs/chase';
import { dutyStart, dutyVehicle } from '../src/components/reflejo/vehicles/duty';
import type { Valley } from '../src/components/reflejo/vega/data';
import { oficinas } from '../src/components/reflejo/vega/oficinas';
import { schedules } from '../src/components/reflejo/vega/rush-routes';
import { foundations } from '../src/components/reflejo/vega/solid';

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
const routes=schedules(data);
function job(site:'policiaMontijo'|'policiaPuebla'|'guardiaCivil') {
  const origin=oficinas[site];
  const kind=site==='guardiaCivil' ? 'guardia' : 'local';
  const scene=new Scene(), ground=new Ground([]);
  const valley=foundations(data,ground);
  valley.focus(origin.x,origin.z);
  const duty=dutyVehicle(ground,undefined,kind,dutyStart(kind,origin),()=>false);
  assert.ok(duty);
  const cruiser=duty.entry.car;
  const service=chase(scene,ground,{dutyTarget:duty.pursue,dutyPosition:cruiser},true);
  assert.equal(service.start(origin,new Map()),false);
  assert.ok(service.start(origin,routes));
  assert.equal(service.start(origin,routes),false);
  assert.equal(service.phase,'car');
  assert.ok(service.car && service.car.id===-90);
  const first=service.target.clone();
  for (let i=0;i<70;i++) service.update(.05,cruiser,cruiser);
  assert.ok(first.distanceTo(service.target)>3);
  valley.focus(service.target.x,service.target.z);
  assert.ok(duty.collide([]).includes(service.car));
  duty.score(-4,20); duty.score(-90,1);
  assert.equal(service.hits,0);
  const actor=service.car;
  for (let i=1;i<=5;i++) {
    // Break contact, then hold the bumper against the target for ten ticks.
    cruiser.x=actor.x+12; cruiser.z=actor.z; cruiser.yaw=actor.yaw;
    duty.collide([]);
    cruiser.x=actor.x-4.1*Math.sin(actor.yaw); cruiser.z=actor.z-4.1*Math.cos(actor.yaw);
    for (let j=0;j<10;j++) { duty.collide([]); duty.score(-90,11); }
    assert.equal(service.hits,i);
    assert.equal(service.car.damage,i/5);
    assert.equal(service.phase,i===5?'foot':'car');
  }
  assert.equal(service.car.speed,0);
  assert.equal(duty.hits,5);
  assert.ok(duty.collide([]).includes(service.car));
  cruiser.x+=10;
  const door=service.target.clone();
  for (let i=0;i<30;i++) service.update(1/30,cruiser);
  const moved=door.distanceTo(service.target);
  assert.ok(moved>1 && moved<RUN_SPEED,'runner advances more slowly than a sprint: '+moved);
  return {service,scene,ground,finish(){
    const star=scene.getObjectByName('Estrellas de aturdimiento');
    assert.ok(star);
    for (let i=0;i<10;i++) service.update(.1,cruiser);
    assert.ok(star.visible);
    assert.equal(service.phase,'stunned');
    service.update(0,cruiser);
    for (let i=0;i<10;i++) service.update(.1,cruiser);
    assert.equal(service.phase,'caught');
    service.reset();
    assert.equal(service.phase,'idle');
    assert.equal(service.hits,0);
    assert.equal(star.visible,false);
    assert.equal(duty.collide([]).length,0);
    service.dispose(); duty.dispose(); valley.dispose();
    assert.equal(scene.children.length,0);
  }};
}
for (const office of ['policiaMontijo','policiaPuebla'] as const) {
  test(office+' · cinco contactos distintos, huida a pie, porra a corta distancia y captura',()=>{
    const {service,ground,finish}=job(office);
    const eye=service.target.clone().add(new Vector3(0,1.45,-1.5));
    const dir=new Vector3(0,0,1);
    assert.equal(service.bash(eye.clone().addScaledVector(dir,-5),dir),false);
    assert.equal(service.bash(eye.clone(),dir.clone().negate()),false);
    const remove=ground.fixtures([{x:eye.x,y:eye.y,z:eye.z+.8,w:3,h:3,d:.04,surface:'brick',color:'#ddd'}]);
    assert.equal(service.bash(eye,dir),false);
    remove();
    assert.ok(service.bash(eye,dir));
    assert.equal(service.bash(eye,dir),false);
    finish();
  });
}
test('Guardia Civil · intercepción con la patrulla en movimiento',()=>{
  const {service,finish}=job('guardiaCivil');
  const car=service.target.clone();
  service.update(.01,car,{x:car.x,y:car.y,z:car.z-2.1,speed:0,yaw:0});
  assert.equal(service.phase,'foot');
  service.update(.05,car,{x:car.x,y:car.y,z:car.z-1.6,speed:11,yaw:0});
  assert.equal(service.phase,'stunned');
  finish();
});
