import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, type InstancedMesh, type Mesh } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { customCar } from '../src/components/reflejo/vehicles/custom/model';
import { models } from '../src/components/reflejo/vehicles/custom/catalog';
import { showroomSlots } from './reflejo-model-slots';

function vehicle(id: number, speed: number, hz = 60) {
  const pose = { x: 0, y: 0, z: -60, yaw: 0, id: 44, steer: 0, speed, lights: 0 };
  const spec = trafficSpec(pose, showroomSlots[id]);
  const mode = vehiclePhysics(new Ground([]), spec);
  const run = (seconds: number, pedal = 0, steer = 0) => {
    for (let i = 0; i < Math.round(hz * seconds); i++) mode.step(pose, 1 / hz, pedal, steer, false);
  };
  return { pose, mode, spec, run };
}

test('tyre wear and model affect stopping distance, then brakes hold briefly before reverse', () => {
  function stop(id: number, wear: number, hz: number) {
    const { pose, mode, run } = vehicle(id, 20, hz);
    mode.setWear(wear);
    for (let i = 0; i < hz * 4 && pose.speed > 0; i++) run(1 / hz, -1);
    assert.equal(pose.speed, 0);
    const stop = pose.z;
    run(0.1, -1);
    assert.equal(pose.z, stop);
    assert.ok(pose.lights & 2);
    run(0.2, -1);
    assert.ok(pose.speed < 0 && pose.z < stop);
    return stop + 60;
  }
  const reference = stop(4, 0, 120);
  for (const hz of [20, 60, 120]) {
    const fresh = stop(4, 0, hz);
    assert.ok(Math.abs(fresh - reference) < 0.06);
    assert.ok(stop(4, 0.9, hz) > fresh * 1.15);
    assert.ok(stop(5, 0, hz) > fresh * 1.1);
  }
});

test('high-speed steering respects the tyre limit, recentres and stays stable through boost', () => {
  const launch = (id: number) => {
    const { run, pose } = vehicle(id, 0);
    run(2, 1);
    return pose.speed;
  };
  assert.ok(launch(4) > launch(5) + 2);
  for (const id of models.keys()) {
    const headings = [20, 60, 120].map((hz) => {
      const { pose, mode, spec, run } = vehicle(id, 24, hz);
      run(0.6, 0, 1);
      const lateral = pose.speed ** 2 * Math.tan(pose.steer * spec.steering) / spec.wheelbase;
      assert.ok(lateral > 8 && lateral <= spec.handling!.cornering);
      assert.ok(pose.yaw < 0 && mode.roll < 0);
      const yaw = pose.yaw;
      run(0.6);
      assert.ok(Math.abs(pose.steer) < 0.001 && Math.abs(mode.roll) < 0.001);
      return yaw;
    });
    assert.ok(Math.max(...headings) - Math.min(...headings) < 0.003);
    const { pose, run, mode, spec } = vehicle(id, 5);
    run(0.3, 0, 1);
    assert.ok(mode.triggerNitro(pose));
    for (let i = 0; i < 60; i++) {
      const { yaw, speed } = pose;
      run(1 / 60, 1, 1);
      assert.ok(Math.abs(pose.yaw - yaw) * 60 * speed < spec.handling!.cornering + 0.05);
    }
  }
});

function hub(wheels: InstancedMesh, index: number) {
  const m = new Matrix4();
  wheels.getMatrixAt(index, m);
  return m.premultiply(wheels.matrixWorld);
}

test('sprung body pitches under braking but all four wheel hubs and calipers follow the road', () => {
  for (const id of models.keys()) {
    const { mode, spec, pose, run } = vehicle(id, 20);
    const car = customCar(id, id % 2 === 0);
    try {
      run(0.4, -1, 0.19);
      const travel = mode.suspension!;
      assert.ok(mode.pitch > 0.013 && travel[0] < -0.02 && travel[2] > 0.02);
      car.update(mode.spin, pose.steer, pose.lights, 0, false, 0, 0, pose.speed, false, 0, mode.rearSpin, travel);
      car.root.rotation.set(mode.pitch, pose.yaw, mode.roll, 'YXZ');
      car.root.updateMatrixWorld(true);
      for (const name of ['Ruedas', 'Pinzas']) {
        const wheels = car.root.getObjectByName(name) as InstancedMesh;
        for (let i = 0; i < 4; i++) {
          const y = hub(wheels, i).elements[13];
          assert.ok(Math.abs(y - spec.radius) < 0.003, name + ' ' + models[id] + ' ' + y);
        }
      }
      for (let i = 0; i < 120; i++) mode.step(pose, 1 / 60, 0, 0, true);
      assert.equal(pose.speed, 0);
      assert.ok(mode.suspension!.every((load) => Math.abs(load) < 0.001));
    } finally {
      car.dispose();
    }
  }
});

test('inner wheels cover less ground in a bend and keep their phase on steering release', () => {
  const car = customCar(0, true);
  try {
    const wheels = car.root.getObjectByName('Ruedas') as InstancedMesh;
    const pads = car.root.getObjectByName('Pinzas') as InstancedMesh;
    car.update(1, 1, 1, 0, false, 0);
    const z = (i: number) => hub(wheels, i).elements[10];
    assert.ok(z(0) > z(1) && z(2) > z(3));
    const previous = z(0);
    car.update(1, 0, 1, 0, false, 0);
    assert.equal(z(0), previous);
    assert.ok(z(2) > z(3));
    assert.equal(hub(pads, 0).elements[10], hub(pads, 1).elements[10]);
  } finally {
    car.dispose();
  }
});

test('curved panes have complete coordinates and use separate rear and windscreen finishes', () => {
  for (const mobile of [false, true]) {
    const car = customCar(0, mobile);
    try {
      for (const name of ['Cristales', 'Luna']) {
        const { attributes } = (car.root.getObjectByName(name) as Mesh).geometry;
        assert.equal(attributes.position.count, attributes.uv.count);
        assert.equal(attributes.uv.itemSize, 2);
        assert.equal(attributes.uv.normalized, true);
        if (name === 'Cristales') {
          assert.deepEqual(new Set(attributes.detail.array), new Set([12, 21, 22]));
        }
      }
      const parts = (car.root.getObjectByName('Accesorios') as Mesh).geometry;
      assert.ok(parts.attributes.detail.array.includes(20));
    } finally {
      car.dispose();
    }
  }
});

test('El contravolante recupera antes el eje trasero y las reacciones del conductor se amortiguan',()=>{
 const trial=(direction:number)=>{
  const {mode,pose}=vehicle(1,21);
  for(let i=0;i<21;i++)mode.step(pose,1/60,1,1,true);
  const initial=Math.abs(mode.slipAngle);
  for(let i=0;i<8;i++)mode.step(pose,1/60,0,direction,false);
  assert.ok(Math.abs(mode.slipAngle)<initial);
  return Math.abs(mode.slipAngle);
 };
 assert.ok(trial(-1)<trial(0)*.75);
 const {mode,run}=vehicle(0,0);
 mode.bump(.5,.4,.45);run(.05);
 assert.ok(Math.abs(mode.inertia.lateral)>.035&&mode.inertia.longitudinal>.22);
 run(2);
 assert.ok(Math.abs(mode.inertia.lateral)+Math.abs(mode.inertia.longitudinal)<.001);
});
