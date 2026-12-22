import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Matrix4, MeshBasicMaterial, Scene, Vector3, type InstancedMesh } from 'three';
import { district } from '../src/components/reflejo/expansion';
import { coachwork } from '../src/components/reflejo/city/panels';
import { figure } from '../src/components/reflejo/figures';
import { bodyAt, Ground, works } from '../src/components/reflejo/ground';
import { validCar } from '../src/components/reflejo/network/fleet';
import { compatibleSave, layoutKey, registerLayout } from '../src/components/reflejo/network/layout';
import { MAX_VEHICLES } from '../src/components/reflejo/network/wire';
import { extraCars, townCars } from '../src/components/reflejo/traffic/avenues';
import { trafficParts } from '../src/components/reflejo/traffic/route';
import { assembly } from '../src/components/reflejo/vehicles/assembly';
import { cruise } from '../src/components/reflejo/vehicles/cruise';
import { bikeEye, withMotorcycles } from '../src/components/reflejo/vehicles/motorcycles';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { cars } from '../src/components/reflejo/vehicles/stage';
import { streetPaving } from '../src/components/reflejo/vega/aceras';
import { plazaPaving, type Valley } from '../src/components/reflejo/vega/data';
import { roomRequest } from '../src/lib/reflejo-red/validation';

test('all eight motorbikes can be ridden, parked and reclaimed without renumbering saved vehicles', t => {
  const original = [...district().parts, ...works(), ...trafficParts(), ...townCars()];
  const previous = withMotorcycles(original);
  const ground = new Ground([...previous, ...extraCars()]);
  registerLayout(ground.pieces, original);
  assert.ok(compatibleSave(layoutKey(original.map((part, id) => ({ part, id })))));
  assert.ok(compatibleSave(layoutKey(previous.map((part, id) => ({ part, id })))));
  for (const [id, part] of original.entries()) if (part.automobile) assert.equal(ground.pieces[id].part, part);
  assert.equal(ground.pieces.filter(o => o.part.automobile).length, MAX_VEHICLES);
  const bikes = ground.pieces.filter(o => o.part.automobile === 'motorcycle');
  assert.equal(bikes.length, 8);
  assert.equal(ground.pieces.filter(o => o.part.shape === 'moto-practice').length, 1, 'showroom display');
  const valley: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'));
  const paving = streetPaving(valley), plaza = plazaPaving(valley);
  ground.extension = { blocked: () => false, roof: () => 0, paving: (x,z) => Math.max(paving(x,z), plaza(x,z)) };
  const body = bodyAt(0,0);
  const blocks: Partial<Parameters<typeof cruise>[0]['blocks']> = { update() {}, signals() {} };
  const driver = cruise({
    ground, body, blocks: blocks as Parameters<typeof cruise>[0]['blocks'],
    active: () => true, room: () => null, changed() {}, notify() {},
    sound: { hit() {}, motor() {}, emit() {} },
  });
  t.after(() => driver.dispose());
  for (const { id, part } of bikes) {
    const yaw = part.ry ?? 0;
    Object.assign(body,bodyAt(part.x+Math.cos(yaw),part.z-Math.sin(yaw),part.y-part.h/2));
    assert.ok(driver.enter());
    assert.equal(driver.drivingId, id);
    assert.equal(driver.panel()?.name, 'Moto · 650');
    assert.equal(driver.model, -1);
    driver.control('grab',true);
    driver.control('focus',true);
    assert.equal(driver.panel()?.exterior, false);
    for (let i=0; i<35; i++) {
      driver.step(1/60,1,.25,false);
      driver.frame(1/60,true);
    }
    const state = driver.parking();
    const pose = state.cars.find(c => c.id===id)!;
    assert.ok(pose.speed > 4 && pose.steer>0 && pose.lights===1 && validCar(pose));
    assert.ok(Math.hypot(part.x-pose.x,part.z-pose.z)>1);
    for (let i=0; i<40; i++) driver.step(1/60,0,0,true);
    assert.equal(driver.speed,0);
    driver.exit();
    assert.ok(ground.safe(body));
    assert.equal(driver.find()?.car.id, id);
    driver.reset();
    driver.loadGarage(state);
    assert.equal(driver.drivingId, id);
    assert.equal(driver.speed,0);
    driver.reset();
  }
});

test('steering, roll and tyre spin share the front axle, and the rider reaches both foot pegs', () => {
  const ground = new Ground(withMotorcycles([]));
  ground.extension = { blocked: () => false, roof: () => 0 };
  const rig = assembly(ground), spec = rig.spec(0), pose = {...spec.rest};
  const physics = vehiclePhysics(ground, spec);
  for (let i=0; i<100; i++) physics.step(pose,1/60,1,1,false);
  assert.ok(physics.roll>.1 && physics.roll<.7);
  assert.ok(pose.steer>0 && pose.steer<.35);
  const fork = new Matrix4(), wheel = new Matrix4();
  rig.pose(pose,physics.pitch,physics.roll,physics.spin,(piece,world) => {
    if (piece.id===2) wheel.copy(world);
    if (piece.part.shape==='moto-fork') fork.copy(world);
  });
  const pivot = new Vector3(0,spec.radius/1.211-.5,spec.wheelbase*.5/spec.length).applyMatrix4(fork);
  assert.ok(pivot.distanceTo(new Vector3().setFromMatrixPosition(wheel))<1e-6);
  const actor = figure({kind:1,color:2},0,true);
  actor.pilot(.05,0,0,'motorcycle');
  actor.root.updateMatrixWorld();
  const at=(name:string)=>new Vector3().setFromMatrixPosition(actor.root.getObjectByName(name)!.matrixWorld);
  for(const s of [-1,1]){
    assert.ok(at('Pie '+s).distanceTo(new Vector3(s*.226,.435-bikeEye.y,.214+bikeEye.z))<.005);
    assert.ok(at('Guante '+s).distanceTo(new Vector3(s*.324,1.016-bikeEye.y,bikeEye.z-.397))<.1);
  }
  assert.ok(at('Cabeza').length()<.09);
  actor.dispose();
});

test('the kickstand retracts while riding and the parked model keeps its front assembly', () => {
  const scene=new Scene(), ground=new Ground(withMotorcycles([]).slice(0,5));
  const mat=new MeshBasicMaterial();
  const stage=cars({
    scene, ground, baseShape: shape=>coachwork(shape)!, mat, inlay:mat, crystal:mat,
    finish:new Proxy({} as Parameters<typeof cars>[0]['finish'],{get:()=>[.5,.5,.5,.5]}),
    surface:()=>[1,2,3,4],reflectionLayer:5,
  });
  const stand=scene.getObjectByName('moto-stand') as InstancedMesh;
  const matrix=new Matrix4();
  for (const mounted of [true,false]){
    stage.signals(0,1,0,mounted);
    stand.getMatrixAt(0,matrix);
    assert.equal(matrix.elements[13]<-400,mounted);
  }
  assert.ok(scene.getObjectByName('moto-fork'));
  assert.equal((scene.getObjectByName('moto-wheel') as InstancedMesh).count,2);
  stage.dispose();
  mat.dispose();
});

test('room and local fleet validators accept all paint codes and reject invalid option digits', () => {
  const rest=assembly(new Ground(withMotorcycles([]))).spec(0).rest;
  for(const digit of '0123456789abcdefghijklmno'){
    const car={...rest,tuning:digit+'0'.repeat(19)};
    const packet={action:'sync',id:'1'.repeat(64),connection:'2'.repeat(24),frame:1,revision:0,drive:{kind:'take',tick:1,car}};
    assert.ok(validCar(car) && roomRequest.safeParse(packet).success);
    car.tuning='0'+digit+'0'.repeat(18);
    assert.equal(roomRequest.safeParse(packet).success,digit<='4');
  }
});
