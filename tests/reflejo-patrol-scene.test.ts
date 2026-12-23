import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Matrix4, type Object3D, Scene, SkinnedMesh, Vector3 } from 'three';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import type { VehiclePose } from '../src/components/reflejo/network/types';
import { account } from '../src/components/reflejo/vehicles/account';
import { cruise } from '../src/components/reflejo/vehicles/cruise';
import { dimensions } from '../src/components/reflejo/vehicles/custom/catalog';
import { customCar } from '../src/components/reflejo/vehicles/custom/model';
import { driving } from '../src/components/reflejo/vehicles/driving';
import { modelIndex, trafficSize } from '../src/components/reflejo/vehicles/traffic-physics';

function replaceGlobal(t: TestContext, key: 'localStorage' | 'document', value: unknown) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
  Object.defineProperty(globalThis, key, { configurable: true, value });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  });
}

for (const hz of [20, 60, 120]) test(`Patrulla a ${hz} Hz · primero la avería, luego la detención, ambos coches permanecen`, t => {
  replaceGlobal(t, 'localStorage', { getItem: () => null, setItem() {} });
  replaceGlobal(t, 'document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText(){},save(){},restore(){},translate(){},rotate(){},beginPath(){},lineTo(){},moveTo(){},fill(){} }) }) });

  // One straight, level street and a single traffic car. Mirror its render
  // pose into Ground just as the game's transit renderer does.
  const scene = new Scene(), slot = 8, mobile = hz === 20;
  const { w, h, d, y } = trafficSize(slot);
  const ground = new Ground([{ x: 0, z: 0, w, h, d, y, traffic: slot, automobile: 'occasion', fixed: true, surface: 'steel', color: '#386491' }]);
  const body = bodyAt(-2, 0), wallet = account(), balance = wallet.balance;
  const fine = t.mock.method(wallet, 'fine');
  const traffic: VehiclePose = { x: 0, y: 0, z: 0, yaw: 0, speed: 5, steer: 0, lights: 0, id: 0, damage: 0 };
  const car = customCar(modelIndex(slot), mobile);
  scene.add(car.root);
  const matrix = new Matrix4(), scale = new Vector3(w, h, d);
  let parked = false;
  type Sound = Parameters<typeof driving>[0]['sound'];
  let distance: number | undefined;
  const sound: Pick<Sound, 'hit' | 'motor' | 'emit' | 'radio' | 'siren'> = {
    hit() {}, motor() {}, emit() {}, radio() {}, siren(metres) { distance = metres; },
  };
  const driver = cruise({
    ground, body, sound, blocks: {} as Parameters<typeof cruise>[0]['blocks'],
    active: () => true, room: () => null, changed() {}, notify() {},
    ride: {
      motion: () => parked ? undefined : traffic,
      returnToRoute() { parked = false; },
      reset() { parked = false; },
      pose(p, _pitch, _roll, spin, driven, door) {
        parked = true;
        car.root.position.set(p.x, p.y, p.z);
        car.root.rotation.y = p.yaw;
        car.update(spin, p.steer, p.lights, p.damage ?? 0, driven, door);
        matrix.makeRotationY(p.yaw).scale(scale).setPosition(p.x, p.y + y, p.z);
        ground.moveVehicle(ground.pieces[p.id], matrix);
      },
    },
  });
  const road = driving({
    scene, ground, mobile, body, driver, wallet, sound: sound as Sound,
    custody: hz===60 ? station=>station.id.startsWith('vega-oficina-policia') : undefined,
    notify() {}, ambient: () => [], withdraw: () => undefined, focus() {},
  });
  t.after(() => { road.dispose(); driver.dispose(); car.dispose(); });

  assert.ok(driver.enter());
  const vehicle = driver.vehicle;
  assert.ok(vehicle);
  const dt = 1 / hz;
  let brokenAt = -1, onFootAt = -1, caughtAt = -1, stoppedZ = 0;
  let patrol: Object3D | undefined, firstAlert = -1;
  for (let frame = 0; frame < 60 * hz; frame++) {
    const time = frame / hz, now = time * 1000;
    driver.step(dt, time < 1.5 ? 1 : 0, 0, time >= 1.5);
    driver.network(now, dt);
    road.update(dt, true, now);
    driver.frame(dt, true);
    if (road.wanted && firstAlert < 0) firstAlert = frame;
    if (frame === 5 * hz) {
      assert.ok(Number.isFinite(distance));
      road.update(dt, false, now);
      assert.equal(distance, undefined, 'La sirena se silencia al pausar');
    } else {
      assert.equal(Number.isFinite(distance), road.wanted, 'Solo suena mientras haya persecución');
    }

    if (frame === 3 * hz) stoppedZ = vehicle.z;
    if (frame < 3 * hz) continue;
    const cars = scene.children.filter(o => o.visible && o.getObjectByName('Carrocería'));
    assert.ok(firstAlert >= 0);
    const expected = Math.min(4, 1 + Math.floor((frame - firstAlert + 1) / (10 * hz)));
    assert.equal(cars.length, 1 + expected, 'Una patrulla adicional cada diez segundos, hasta cuatro');
    if (road.wanted) assert.equal(road.panel().pursuit?.count, expected);
    assert.ok(parked && cars.includes(car.root));
    patrol ??= cars.find(o => o !== car.root);
    assert.ok(patrol && cars.includes(patrol));
    assert.ok(Math.abs(car.root.position.z - stoppedZ) < .001, 'No debe empujar al coche detenido');
    assert.ok(stoppedZ - patrol.position.z >= (d + dimensions[3][0]) / 2 - .001, 'Los parachoques no se atraviesan');

    if (vehicle.damage === 1 && brokenAt < 0) brokenAt = time;
    if (road.detained && caughtAt < 0) caughtAt = time;
    const officer = scene.children.find(o => o instanceof SkinnedMesh && o.visible);
    if (officer && onFootAt < 0) onFootAt = time;
    if (brokenAt < 0) {
      assert.ok(driver.driving && road.wanted && !road.detained && !officer);
      assert.equal(wallet.balance, balance);
    }
    if (caughtAt >= 0) {
      assert.ok(officer && !driver.driving && !road.wanted);
      assert.equal(wallet.balance, balance - 100);
      if (time >= caughtAt + 5) break;
    }
  }
  assert.ok(brokenAt >= 40 && brokenAt <= 50, `Avería a los ${brokenAt} s`);
  assert.ok(onFootAt >= brokenAt && onFootAt < caughtAt);
  assert.ok(caughtAt - brokenAt >= 2 && caughtAt - brokenAt <= 6, 'El agente debe bajar y llegar hasta el conductor');
  assert.equal(fine.mock.callCount(), 1);
  assert.deepEqual(fine.mock.calls[0].arguments, [vehicle.id]);
  assert.ok(driver.parking().impounded?.includes(vehicle.id));
  assert.equal(driver.enter(), false);
  if(hz===60){
    assert.ok(road.panel().office);
    assert.ok(road.detained);
    road.command('bail');
    road.command('bail');
    assert.equal(road.detained,false);
    assert.equal(wallet.balance,balance-350);
  }
  assert.ok(ground.safe(body, true));
});
