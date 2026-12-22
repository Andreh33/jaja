import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { PerspectiveCamera, Scene } from 'three';
import { checkpoint, readBookmark, type Parking } from '../src/components/reflejo/checkpoint';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { account } from '../src/components/reflejo/vehicles/account';
import { cruise } from '../src/components/reflejo/vehicles/cruise';
import { consume, dieselPrice, filler, forecourt, priceLabel, pumps, tankSize } from '../src/components/reflejo/vehicles/fuel';
import { trafficSize, trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';

function storage(t: TestContext) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const entries = new Map<string, string>();
  const value = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, raw: string) => entries.set(key, raw),
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
}

const funds = (wallet: ReturnType<typeof account>) => 1000 * wallet.balance + wallet.dieselChange;
const pose = (id: number, x: number, z: number) => ({ id, x, y: 0, z, speed: 0, yaw: 0, steer: 0, lights: 0 });

function station(wallet: ReturnType<typeof account>, litres: number, site = pumps[0]) {
  const scene = new Scene(), camera = new PerspectiveCamera(), messages: string[] = [];
  const body = bodyAt(site.x - .9, site.z);
  const car = pose(0, site.x - 3.8, site.z + 1);
  const entry = { car, spec: trafficSpec(car, 5) };
  const pump = forecourt(scene, body, camera, wallet, () => entry, text => messages.push(text));
  pump.tanks.set(car.id, litres);
  function start() {
    assert.ok(pump.cue().includes(priceLabel));
    assert.ok(pump.use());
    pump.frame(.1, true);
    assert.ok(scene.getObjectByName('Manguera de gasóleo'));
    assert.equal(pump.level(car.id), litres);
    Object.assign(body, filler(entry), { y: 0 });
    assert.match(pump.cue(), /Repostar/);
    assert.ok(pump.use());
  }
  return { pump, body, scene, messages, start };
}

test('el consumo aumenta con la velocidad, el gas, los trompos y el nitro', () => {
  const cost = (v: number, gas = 0, burnout = false, nitro = false) => consume(v, gas, burnout, nitro, 1);
  assert.equal(cost(0), 0);
  assert.equal(cost(-5), cost(5));
  assert.ok(cost(25) > cost(10) && cost(10) > cost(2) && cost(2) > 0);
  assert.ok(cost(10, 1) > cost(10));
  assert.ok(cost(10, 1, false, true) > cost(10, 1));
  assert.ok(cost(0, 1, true) > cost(0, 1));
  assert.equal(consume(25, 1, false, false, .5) * 2, cost(25, 1));
});

test('repostar a mano cuesta lo indicado y mantiene el caudal a distintas tasas de fotogramas', t => {
  storage(t);
  const wallet = account();
  assert.equal(Number(priceLabel.split(' ')[0].replace(',', '.')) * 1000, dieselPrice);
  for (const [index, site] of pumps.entries()) {
    const fps = [30, 60, 1][index] ?? 24;
    const { pump, scene, start } = station(wallet, 40, site);
    const before = funds(wallet);
    start();
    assert.match(pump.cue(), /Parar/);
    for (let frame = 0; frame < fps; frame++) pump.frame(1 / fps, true);
    assert.ok(Math.abs(pump.level(0) - 44) < 1e-8, '4 l en un segundo a ' + fps + ' fps');
    assert.equal(pump.level(1), tankSize);
    assert.equal(before - funds(wallet), dieselPrice * 4);
    assert.ok(pump.use());
    assert.equal(pump.holding, false);
    assert.equal(scene.children.length, 0);
    assert.equal(funds(account()), funds(wallet));
  }
});

test('el último tramo solo cobra lo que cabe y el depósito lleno rechaza otra carga', t => {
  storage(t);
  const wallet = account(), before = funds(wallet);
  for (const litres of [tankSize - .27, tankSize]) {
    const { pump, messages, start } = station(wallet, litres);
    start();
    pump.frame(.5, true);
    assert.equal(pump.level(0), tankSize);
    assert.equal(pump.holding, false);
    assert.equal(before - funds(wallet), Math.round(.27 * dieselPrice));
    if (litres === tankSize) assert.match(messages.at(-1)!, /lleno/);
  }
});

test('la manguera tiene alcance limitado y corta el cobro al salir de la zona o perder el control', t => {
  storage(t);
  const wallet = account();
  for (const allowed of [true, false]) {
    const { pump, body, start } = station(wallet, 20);
    start();
    pump.frame(.1, true);
    const before = funds(wallet);
    if (allowed) body.x -= 9;
    pump.frame(.5, allowed);
    assert.equal(pump.holding, false);
    assert.equal(funds(wallet), before);
    if (allowed) assert.equal(pump.use(), false);
  }
});

test('sin saldo se detiene antes del siguiente tramo sin cobrar de más ni regalar gasóleo', t => {
  storage(t);
  const wallet = account(), one = Math.round(dieselPrice * .2);
  assert.ok(wallet.payDiesel(funds(wallet) - one));
  const { pump, messages, start } = station(wallet, 0);
  start();
  pump.frame(.2, true);
  assert.equal(funds(account()), 0);
  assert.equal(pump.level(0), .2);
  assert.equal(pump.holding, false);
  assert.match(messages.at(-1)!, /Saldo insuficiente/);
});

function drive(t: TestContext, fuel: number) {
  const player = pose(0, 0, 0), bot = { ...pose(1, 25, 0), speed: 12 };
  const ground = new Ground([player, bot].map(p => ({
    ...trafficSize(5), x: p.x, z: p.z, traffic: 5, automobile: 'occasion', fixed: true,
    surface: 'steel', color: '#386491',
  })));
  const body = bodyAt(-2, 0), parked = new Set<number>();
  const driver = cruise({
    ground, body, blocks: {} as Parameters<typeof cruise>[0]['blocks'],
    active: () => true, room: () => null, changed() {}, notify() {},
    sound: { emit() {}, motor() {}, hit() {} },
    ride: {
      motion: id => parked.has(id) ? undefined : [player, bot][id],
      pose(p) { parked.add(p.id); },
      returnToRoute(id) { parked.delete(id); },
      reset() { parked.clear(); },
    },
  });
  t.after(() => driver.dispose());
  driver.loadGarage({ active: 0, special: false, outside: false, cars: [player], tanks: [[0, fuel]] });
  return { driver, body, bot };
}

function save(fleet: Parking) {
  return checkpoint({
    fleet, pose: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, action: 0 },
    avatar: { kind: 2, color: 4 }, night: false, rain: false, bridge: 0, perk: '', timer: 0, broken: [],
  });
}

test('solo gasta el conductor local, conserva los litros al cargar y deja de gastar al bajarse', t => {
  storage(t);
  const { driver, bot } = drive(t, 12);
  for (let i = 0; i < 60; i++) {
    bot.z += bot.speed / 60;
    driver.step(1 / 60, 1, 0, false);
    driver.frame(1 / 60, true);
  }
  const left = driver.panel()!.fuel!;
  assert.ok(left > 0 && left < 12);
  assert.deepEqual([...driver.tanks], [[0, left]]);
  assert.ok(save(driver.parking()));
  driver.reset();
  driver.loadGarage(readBookmark()!.fleet);
  assert.equal(driver.panel()!.fuel, left);
  driver.exit();
  driver.step(1 / 60, 1, 0, false);
  assert.equal(driver.tanks.get(0), left);
  assert.equal(driver.lastCar()?.car.id, 0);
});

test('al agotarse el depósito no se puede acelerar, usar nitro ni iniciar una carrera', t => {
  const { driver } = drive(t, .00001);
  assert.ok(driver.triggerNitro());
  driver.step(1 / 60, 1, 0, false);
  assert.equal(driver.panel()!.fuel, 0);
  assert.equal(driver.panel()!.nitro, 0);
  assert.equal(driver.triggerNitro(), false);
  for (let i = 0; i < 120; i++) driver.step(1 / 60, 1, 0, false);
  assert.equal(driver.speed, 0);
  assert.equal(driver.stage({ x: 30, z: 60, yaw: 0 }), false);
});

test('la partida se puede guardar cuando el coche confiscado vuelve al tráfico', t => {
  storage(t);
  const { driver, body } = drive(t, 12);
  driver.impound(0);
  body.x += 250;
  driver.network(0, 1 / 60);
  assert.equal(driver.parking().cars.length, 0);
  assert.ok(save(driver.parking()));
});
