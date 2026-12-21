import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import type { Part } from '../src/components/reflejo/city';
import { Ground } from '../src/components/reflejo/ground';
import { trafficSeat, trafficSize, trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { axles, carriage } from '../src/components/reflejo/transit/coach';

const pose = { x: 0, y: 0, z: 0, yaw: 0, speed: 14, steer: 0, lights: 0, id: 0 };
const steel = { color: '#dddddd', surface: 'steel' } as const;
function vehicle(index: number, x = 0, z = 0): Part {
  return { ...steel, ...trafficSize(index), x, z, automobile: 'occasion', traffic: index };
}
function drive(index: number, obstacle: Part, steps = 39) {
  const ground = new Ground([vehicle(index), obstacle]);
  const car = { ...pose };
  const phy = vehiclePhysics(ground, trafficSpec(car, index));
  let impact = 0;
  for (let i = 0; i < steps; i++) {
    phy.step(car, 1 / 60, 1, 0, false);
    impact = Math.max(impact, phy.impact);
  }
  return { car, ground, phy, impact };
}
test('all fleet slots use tyre contact as datum and independent rest poses', () => {
  for (let index = 0; index < 13; index++) {
    const { w, h, d, y } = trafficSize(index);
    const seat = trafficSeat(index);
    const car = { ...pose };
    const spec = trafficSpec(car, index);
    assert.ok(Math.abs(y + 0.5 * h - spec.height) < 1e-8);
    assert.ok(y - 0.5 * h > 0.15);
    assert.equal(w, spec.width);
    assert.equal(d, spec.length);
    assert.ok(seat.x > 0 && seat.x < w * 0.5 && Math.abs(seat.z) < d * 0.5);
    assert.ok(seat.y < spec.height && seat.y > 1);
    car.x = 18;
    assert.equal(spec.rest.x, 0);
    if (index < 5) assert.ok(Math.abs(spec.wheelbase - (axles[1] - axles[0])) < 1e-8);
  }
});
test('physical bus includes roof equipment and the whole bumper, with a separate driver', () => {
  const spec = trafficSpec(pose, 2);
  for (const mobile of [false, true]) {
    const { body, glass, lights, driver } = carriage(0x444444, 2, mobile);
    const seat = trafficSeat(2);
    body.computeBoundingBox();
    driver.computeBoundingBox();
    const box = body.boundingBox!;
    assert.ok(Math.abs(box.max.y - spec.height) < 0.003);
    assert.ok(Math.abs(box.max.z - box.min.z - spec.length) < 0.025);
    assert.ok(driver.boundingBox!.containsPoint(new Vector3(seat.x, seat.y, seat.z)));
    for (const mesh of [body, glass, lights, driver]) mesh.dispose();
  }
});
test('overhead height, narrow gaps and turning clearance distinguish a bus from a compact', () => {
  const arch = { ...steel, x: 0, y: 3.19, z: 11, w: 12, h: 0.19, d: 0.15 };
  const post = { ...steel, x: 1.15, y: 1.22, z: 11, w: 0.136, h: 2, d: 0.136 };
  for (const item of [arch, post]) {
    const bus = drive(0, item);
    const car = drive(8, item, 52);
    assert.ok(bus.impact > 0.65 && bus.car.z < 6.1);
    assert.ok(car.impact === 0 && car.car.z > 11);
  }
});
test('a commuter can stop against a rotated bus and resume after the bus moves', () => {
  const crossing = { ...vehicle(0, 0, 10), ry: Math.PI / 2 };
  const { car, ground, impact, phy } = drive(5, crossing, 60);
  assert.ok(impact > 0.75);
  assert.ok(Math.abs(car.z + trafficSize(5).d * 0.5 + crossing.w * 0.5 - 10) < 0.005);
  const piece = ground.pieces[1];
  ground.moveVehicle(piece, new Matrix4().copy(piece.matrix).setPosition(18, crossing.y, 10));
  for (let i = 0; i < 120; i++) phy.step(car, 1 / 60, 1, 0, false);
  assert.ok(car.z > 12);
});
