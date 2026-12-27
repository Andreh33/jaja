import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { Matrix4, Mesh, Vector3 } from 'three';
import { checkpoint, readBookmark, slot, type Parking } from '../src/components/reflejo/checkpoint';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { activeLayout, compatibleSave, layoutKey, registerLayout, roomLayout } from '../src/components/reflejo/network/layout';
import { MAX_PARTS, MAX_VEHICLES } from '../src/components/reflejo/network/wire';
import type { VehiclePose, RoomClient } from '../src/components/reflejo/network/types';
import { cruise } from '../src/components/reflejo/vehicles/cruise';
import { account, trunkCapacity, racePrize } from '../src/components/reflejo/vehicles/account';
import { trafficSize, trafficSpec, modelIndex } from '../src/components/reflejo/vehicles/traffic-physics';
import {
  calipers,
  decodeStyle,
  dimensions,
  encodeStyle,
  models,
  order,
  prices,
  neon,
  options,
  paint,
  withLayers,
} from '../src/components/reflejo/vehicles/custom/catalog';
import { customCar } from '../src/components/reflejo/vehicles/custom/model';
import { showroomSlots } from './reflejo-model-slots';

// Node can also expose localStorage behind a throwing getter. Replace its
// descriptor without reading or writing a real browser profile.
function memory(t: TestContext) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = {
    raw: null as string | null,
    readable: true,
    writable: true,
    getItem(key: string) {
      if (!this.readable) throw new DOMException('Denied', 'SecurityError');
      return key === slot ? this.raw : null;
    },
    setItem(key: string, raw: string) {
      if (!this.writable) throw new DOMException('Full', 'QuotaExceededError');
      if (key === slot) this.raw = raw;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  return store;
}

function saveData(fleet: Parking): Parameters<typeof checkpoint>[0] {
  return {
    fleet,
    pose: { x: 3045.6139, y: 0, z: -703.3559, yaw: 0.13, pitch: -0.07, action: 0 },
    avatar: { kind: 2, color: 4 },
    night: true,
    rain: false,
    bridge: 1,
    perk: '',
    timer: 0,
    broken: [9, 17],
  };
}

// Only the streamed terrain and visual/audio outputs are doubles. Mounting,
// oriented collisions, the handover slots and ownership use the game code.
function street(t: TestContext, slots = showroomSlots, room: () => RoomClient | null = () => null) {
  const traffic: VehiclePose[] = slots.map((_, id) => ({
    id,
    x: id * 10,
    y: 0,
    z: 0,
    yaw: 0,
    speed: 5,
    steer: 0.12,
    lights: 0,
    damage: 0.25,
  }));
  const ground = new Ground(
    traffic.map((p) => ({
      ...trafficSize(slots[p.id]),
      x: p.x,
      z: p.z,
      traffic: slots[p.id],
      automobile: 'occasion',
      fixed: true,
      surface: 'steel',
      color: '#386491',
    })),
  );
  ground.extension = { blocked: () => false, roof: () => 0 };
  const body = bodyAt(-2, 0);
  const parked = new Map<number, VehiclePose>();
  const matrix = new Matrix4(),
    scale = new Vector3();
  const api = cruise({
    ground,
    body,
    blocks: {} as Parameters<typeof cruise>[0]['blocks'],
    active: () => true,
    room,
    changed() {},
    notify() {},
    sound: { hit() {}, motor() {}, emit() {} },
    ride: {
      motion: (id) => (parked.has(id) ? undefined : traffic[id]),
      returnToRoute(id) {
        parked.delete(id);
      },
      pose(p) {
        parked.set(p.id, { ...p });
        const { w, h, d, y } = trafficSize(slots[p.id]);
        matrix
          .makeRotationY(p.yaw)
          .scale(scale.set(w, h, d))
          .setPosition(p.x, p.y + y, p.z);
        ground.moveVehicle(ground.pieces[p.id], matrix);
      },
      reset() {
        parked.clear();
      },
    },
  });
  t.after(() => api.dispose());
  return { api, ground, body, parked };
}

test('Un choque desplaza y abolla el coche aparcado, sin arrancarle el motor', t => {
  const { api, parked } = street(t, [5, 6]);
  const cars = [0, 1].map(id=>({
    id,x:id*.7,y:0,z:id*8,yaw:0,speed:0,steer:0,lights:0,damage:0,
  }));
  api.loadGarage({active:0,special:false,outside:false,cars});
  api.vehicle!.speed=15;
  for(let i=0;i<180;i++){
    api.step(1/60,0,0,false);
    api.frame(1/60,true);
  }
  const target=parked.get(1)!;
  assert.ok(target.z>8.5&&target.z<15);
  assert.ok(Math.abs(target.yaw)>.05);
  assert.ok((target.damage??0)>0);
  assert.equal(target.speed,0);
  assert.ok(api.vehicle!.z<target.z-3.5);
});

const ids = [
  'paint',
  'wheels',
  'kit',
  'stripe',
  'roof',
  'spoiler',
  'trim',
  'glass',
  'calipers',
  'stance',
  'lights',
  'grille',
  'bonnet',
  'skirt',
  'exhaust',
  'front',
  'rear',
  'diffuser',
  'mirror',
  'neon',
];
test('the 20-character garage code adds 25 paints without moving any mechanical choice', () => {
  assert.deepEqual(
    options.map((x) => x.id),
    ids,
  );
  assert.equal(models.length, 11);
  assert.equal(new Set(models).size, 11);
  for (let slot = 5; slot < 29; slot++) assert.equal(modelIndex(slot), (slot - 5) % 7);
  assert.deepEqual(paint.slice(0, 5), [0x304256, 0xb02f36, 0x327761, 0xf5f2e7, 0xf1a62f]);
  assert.equal(new Set(paint).size, 25);
  for (const colours of [calipers, neon]) assert.equal(new Set(colours).size, 5);
  for (const [index, { id, values }] of options.entries()) {
    const count = id === 'paint' ? 25 : 5;
    assert.equal(values.length, count);
    assert.equal(new Set(values).size, count);
    for (let n = 0; n < count; n++) {
      const code = '0'.repeat(index) + n.toString(25) + '0'.repeat(19 - index);
      const style = decodeStyle(code);
      assert.equal(style[id], n);
      assert.equal(encodeStyle(style), code);
      assert.equal(encodeStyle({ ...style, [id]: n + count }), '0'.repeat(20));
    }
  }
  for (const [m, base] of [1, 3, 0, 2, 4, 18, 9, 21, 10, 12].entries()) {
    const fallback = decodeStyle(undefined, m);
    assert.equal(encodeStyle(fallback), base.toString(25) + '0'.repeat(19));
    for (const bad of ['', '0'.repeat(19), '4'.repeat(21), '5'.repeat(20), 'p' + '0'.repeat(19), 'tinted'])
      assert.deepEqual(decodeStyle(bad, m), fallback);
  }
});

test('all ten traffic bodies can preview each kit and wheel family with finite geometry', () => {
  for (const [m, name] of models.entries()) {
    assert.equal(modelIndex(showroomSlots[m]), m);
    const car = customCar(m, m % 2 === 0);
    try {
      assert.equal(car.root.name, name);
      const size = trafficSpec({ id: m, x: 0, z: 0, y: 0, yaw: 0, lights: 0, speed: 0, steer: 0 }, showroomSlots[m]);
      assert.deepEqual([size.length, size.width, size.height, size.radius], dimensions[m]);
      for (let option = 0; option < 5; option++) {
        car.tune(decodeStyle(String(option).repeat(20), m));
        car.update(0.55, -0.37, 3, 0.2, false, 0.37);
        for (const label of ['Ruedas', 'Accesorios', 'Carrocería', 'Retrovisor']) {
          const mesh = car.root.getObjectByName(label);
          assert.ok(mesh instanceof Mesh);
          const coords = mesh.geometry.getAttribute('position');
          assert.ok(coords.count > 0 && coords.array.every(Number.isFinite), name + ' · ' + label);
        }
      }
    } finally {
      car.dispose();
    }
    assert.equal(car.root.children.length, 0);
  }
});

for (const [m, name] of models.entries()) {
  test(name + ' can be claimed, delivered to Autos RS, tuned and reloaded in a fresh solo world', (t) => {
    memory(t);
    const { api, body, parked } = street(t);
    assert.deepEqual(api.parking().cars, []);
    body.x = m * 10 - 2;
    assert.ok(api.enter());
    assert.equal(api.drivingId, m);
    assert.equal(api.model, m);
    assert.equal(api.panel()?.name, name);
    assert.ok(api.deliver(m));
    assert.ok(Math.hypot(body.x - 3046.92, body.z + 702.12) < 30);
    assert.equal(api.speed, 0);
    const code = ids.map((_, i) => (i + m) % 5).join('');
    const style = decodeStyle(code, m);
    assert.equal(api.tune(m, style, m + 1), false);
    assert.equal(api.tune((m + 1) % models.length, style, m), false);
    assert.equal(parked.get(m)?.tuning, undefined);
    assert.ok(api.tune(m, style, m));
    assert.equal(parked.get(m)?.tuning, code);
    api.control('grab', true);
    api.control('hello', true);
    const fleet = api.parking();
    assert.equal(fleet.active, m);
    assert.equal(fleet.cars.length, 1);
    assert.equal(fleet.cars[0].lights, 5);
    assert.equal(fleet.cars[0].tuning, code);
    const date = checkpoint(saveData(fleet));
    assert.equal(typeof date, 'number');
    assert.equal(fleet.cars[0].lights, 5);
    const saved = readBookmark();
    assert.ok(saved);
    assert.equal(saved.date, date);
    assert.equal(saved.layout, activeLayout());
    assert.equal(saved.fleet.cars[0].lights, 1);
    const restored = street(t);
    restored.api.loadGarage(saved.fleet);
    assert.deepEqual(restored.api.parking(), saved.fleet);
    assert.equal(restored.api.panel()?.exterior, true);
    assert.equal(restored.api.panel()?.damage, 0.25);
    assert.equal(restored.api.drivingId, m);
    assert.deepEqual(restored.api.style(m), style);
    assert.equal(restored.parked.get(m)?.tuning, code);
    restored.api.exit();
    assert.equal(restored.api.parking().active, null);
    assert.equal(restored.api.tune(m, style, m), false);
    assert.ok(restored.api.enter());
    assert.equal(restored.api.drivingId, m);
    assert.deepEqual(restored.api.style(m), style);
  });
}

test('parked stock keeps each preparation separate and can be retrieved on foot', (t) => {
  const { api } = street(t, [5, 6]);
  const style = decodeStyle('44024100240342003141');
  assert.ok(api.tune(1, style, null));
  assert.equal(api.drivingId, 1);
  api.exit();
  assert.ok(api.tune(0, decodeStyle('1'.repeat(20)), null));
  assert.equal(api.drivingId, 0);
  api.exit();
  const parked = api.parking();
  assert.equal(parked.active, null);
  assert.equal(parked.cars.length, 2);
  const [a, b] = parked.cars;
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 4.8);
  const { api: restored } = street(t, [5, 6]);
  restored.loadGarage(parked);
  assert.equal(restored.driving, false);
  assert.deepEqual(restored.style(1), style);
  assert.deepEqual(restored.style(0), decodeStyle('1'.repeat(20)));
  assert.ok(restored.tune(1, { ...style, wheels: 3 }, null));
  assert.equal(restored.drivingId, 1);
  assert.equal(restored.parking().cars.length, 2);
  assert.equal(restored.parking().cars[0].tuning, a.tuning);
  assert.deepEqual(restored.style(1), { ...style, wheels: 3 });
});

test('no delivery overwrites the active car when the kerb is blocked, and buses cannot be tuned', (t) => {
  const { api, ground } = street(t);
  assert.ok(api.enter());
  const before = api.parking();
  ground.fixtures([
    { x: 3046.92, z: -702.12, y: 1.5, w: 50, d: 50, h: 3, color: '#112233', surface: 'stone' },
  ]);
  assert.equal(api.deliver(0), false);
  assert.deepEqual(api.parking(), before);
  const { api: bus } = street(t, [2]);
  assert.ok(bus.enter());
  assert.equal(bus.model, -1);
  assert.equal(bus.deliver(0), false);
  assert.equal(bus.tune(0, decodeStyle(), 0), false);
});

const sample: VehiclePose = {
  id: 3,
  x: 3046.92,
  y: 0,
  z: -702.12,
  yaw: -0.764,
  speed: 14,
  steer: 0.25,
  lights: 15,
  tuning: 'o1324103201240104101',
  damage: 0.12,
};
const fleet: Parking = { active: 3, special: false, outside: false, cars: [sample] };

test('saving stops moving vehicles without modifying the running game, and failed saves preserve the slot', (t) => {
  const storage = memory(t);
  assert.equal(readBookmark(), undefined);
  const data = saveData(fleet);
  const date = checkpoint(data);
  assert.equal(typeof date, 'number');
  const serialized = storage.raw;
  const saved = readBookmark();
  assert.ok(saved);
  assert.deepEqual(saved.fleet.cars, [{ ...sample, speed: 0, lights: 1 }]);
  assert.equal(saved.pose.x, 3045.614);
  assert.equal(saved.pose.z, -703.356);
  assert.equal(data.fleet.cars[0].speed, 14);
  assert.equal(data.fleet.cars[0].lights, 15);
  assert.equal(checkpoint({ ...data, broken: [MAX_PARTS] }), false);
  assert.equal(storage.raw, serialized);
  storage.writable = false;
  assert.equal(checkpoint({ ...data, rain: true }), false);
  assert.equal(storage.raw, serialized);
  assert.deepEqual(readBookmark(), saved);
  storage.readable = false;
  assert.equal(readBookmark(), undefined);
});

test('malformed, oversized or incompatible bookmark contents fail closed', (t) => {
  const storage = memory(t);
  assert.ok(checkpoint(saveData(fleet)));
  const valid = readBookmark();
  assert.ok(valid);
  for (const raw of ['', 'null', '{', '{"fleet":', JSON.stringify(valid) + ' '.repeat(500001)]) {
    storage.raw = raw;
    assert.equal(readBookmark(), undefined);
  }
  for (const change of [
    { version: 2 },
    { bridge: 0.5 },
    { perk: 'constructor' },
    { timer: -1 },
    { date: 0 },
    { pose: { ...valid.pose, x: 19555 } },
    { avatar: { kind: 9, color: 2 } },
    { broken: [-1] },
    { fleet: null },
    { fleet: { ...fleet, active: 5 } },
    { fleet: { ...fleet, impounded: [3] } },
    { fleet: { ...fleet, active: null, impounded: [7] } },
    { fleet: { ...fleet, active: null, recent: [3], impounded: [3] } },
    { fleet: { ...fleet, cars: [sample, sample] } },
    { fleet: { ...fleet, cars: Array.from({ length: MAX_VEHICLES + 1 }, (_, id) => ({ ...sample, id })) } },
    ...[
      { damage: 1.01 },
      { tuning: '1'.repeat(19) },
      { tuning: '5'.repeat(20) },
      { id: MAX_PARTS },
      { lights: 16 },
    ].map((car) => ({ fleet: { ...fleet, active: null, cars: [{ ...sample, ...car }] } })),
  ]) {
    storage.raw = JSON.stringify({ ...valid, ...change });
    assert.equal(readBookmark(), undefined, JSON.stringify(change));
  }
});

test('two instances of the same model retain separate styles, including when the active id is zero', (t) => {
  const { api, body } = street(t, [5, 12]);
  const a = decodeStyle('22111230314034202311');
  const b = decodeStyle('33343140123340202320');
  body.x = 8;
  assert.ok(api.enter());
  assert.ok(api.tune(0, b, 1));
  api.exit();
  body.x = -2;
  assert.ok(api.enter());
  assert.ok(api.tune(0, a, 0));
  const saved = api.parking();
  assert.equal(saved.active, 0);
  const { api: restored, parked } = street(t, [5, 12]);
  restored.loadGarage(saved);
  assert.equal(restored.drivingId, 0);
  assert.deepEqual(restored.style(0), a);
  assert.equal(parked.get(0)?.tuning, encodeStyle(a));
  assert.equal(parked.get(1)?.tuning, encodeStyle(b));
  api.exit();
  const onFoot = street(t, [5, 12]).api;
  onFoot.loadGarage(api.parking());
  assert.equal(onFoot.driving, false);
  assert.deepEqual(onFoot.style(0), a);
  restored.reset();
  assert.equal(restored.driving, false);
  assert.deepEqual(restored.parking().cars, []);
  assert.deepEqual(restored.style(0), decodeStyle(undefined, 0));
});

test('layered wraps leave the bay on all catalogue cars and survive a solo checkpoint', (t) => {
  memory(t);
  const { api, parked } = street(t);
  const chosen = models.map((_, model) => {
    const style = withLayers(
      { ...decodeStyle(undefined, model), heightMm: -46 + 13 * (model % 10), wheels: model % 5, rim: 3, glow: 8 },
      [
        { pattern: 2, color: model, width: 3, offset: 1 },
        { pattern: 1 + (model % 10), color: 24 - model, width: 1, offset: 6 },
      ],
    );
    assert.ok(api.tune(model, style, null));
    assert.equal(parked.get(api.drivingId!)?.tuning, encodeStyle(style));
    api.exit();
    return style;
  });
  assert.ok(checkpoint(saveData(api.parking())));
  const fresh = street(t);
  fresh.api.loadGarage(readBookmark()!.fleet);
  for (const [model, style] of chosen.entries()) {
    assert.deepEqual(fresh.api.style(model), style);
  }
});

test('Autos RS can hand over the complete range on foot without overlapping other deliveries', (t) => {
  memory(t);
  const { api } = street(t);
  const wallet = account();
  assert.equal(order.length, 11);
  assert.deepEqual(order.map(i => prices[i]), [1200, 3000, 5000, 8000, 9500, 12000, 14500, 16000, 20000, 25000, 34000]);
  wallet.pass();
  for (const model of order) {
    const before = wallet.balance;
    const wins = Math.max(0, Math.ceil((prices[model] - before) / racePrize));
    for (let n = 0; n < wins; n++) wallet.win();
    const style = decodeStyle(undefined, model);
    assert.ok(wallet.canBuy(model));
    assert.ok(api.tune(model, style, null), models[model]);
    assert.equal(api.model, model);
    assert.ok(wallet.buy(model, style, api.drivingId!));
    assert.equal(wallet.balance, before + wins * racePrize - prices[model]);
    api.exit();
  }
  const fleet = api.parking();
  assert.equal(fleet.cars.length, 11);
  assert.equal(fleet.recent?.length, 11);
  for (const a of fleet.cars) for (const b of fleet.cars)
    if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 4.8);
  assert.ok(checkpoint(saveData(fleet)));
  assert.equal(readBookmark()?.fleet.cars.length, 11);
});

test('an arrest after fleeing only confiscates the physical car involved, even when two match', (t) => {
  memory(t);
  const { api, body, parked } = street(t, [10, 17]);
  const wallet = account();
  const m = 5, s = decodeStyle(undefined, m);
  assert.ok(api.tune(m, s, null));
  assert.ok(wallet.buy(m, s, api.drivingId!));
  assert.equal(wallet.ownedId(m), 0);
  api.exit();
  body.x = 8; body.z = 0;
  assert.ok(api.enter());
  assert.equal(api.drivingId, 1);
  assert.equal(api.tune(m, s, 1, wallet.ownedId(m)), false);
  api.exit();
  wallet.award(3, 'patos-1');
  wallet.store(1, trunkCapacity(m));
  api.impound(1);
  wallet.fine(1);
  assert.equal(wallet.cargo(1), 0);
  assert.equal(wallet.balance, 700);
  assert.equal(wallet.owns(m), true);
  assert.deepEqual([...parked.keys()], [0, 1]);
  assert.deepEqual(api.parking().impounded, [1]);
  assert.equal(api.enter(), false);
  assert.ok(api.tune(m, s, null, wallet.ownedId(m)));
  assert.equal(api.drivingId, 0);
  api.impound(0);
  wallet.fine(0);
  assert.equal(api.driving, false);
  assert.equal(api.parking().cars.length, 2);
  assert.deepEqual(api.parking().impounded, [1, 0]);
  assert.deepEqual(api.parking().recent, []);
  assert.equal(wallet.owns(m), true);
  assert.ok(wallet.title(0)?.depot);
  assert.equal(wallet.balance, 600);
});

test('a wreck stays in its own parking slot, locked with the same paint and damage through save and load', (t) => {
  memory(t);
  const { api, parked } = street(t, [5]);
  const style = decodeStyle('4'.repeat(20));
  assert.ok(api.tune(0, style, null));
  api.damageFromPatrol(1);
  const wreck = { ...api.vehicle! };
  api.impound(0);
  assert.equal(api.driving, false);
  assert.deepEqual(parked.get(0), wreck);
  assert.equal(api.prompt(), undefined);
  assert.equal(api.tune(0, style, null, 0), false);
  const saved = api.parking();
  assert.ok(checkpoint(saveData(saved)));
  const next = street(t, [5]);
  Object.assign(next.body, bodyAt(wreck.x + 2, wreck.z));
  next.api.loadGarage(readBookmark()!.fleet);
  next.api.network(0, 1 / 60);
  assert.deepEqual(next.api.parking().impounded, [0]);
  assert.deepEqual(next.api.parking().recent, []);
  assert.deepEqual(next.parked.get(0), saved.cars[0]);
  assert.equal(next.api.enter(), false);
  assert.equal(next.api.tune(0, style, null), false);
  assert.equal(next.ground.safe(bodyAt(wreck.x, wreck.z)), false);
  next.body.x += 120;
  next.api.network(30_000, 1 / 30);
  assert.ok(next.parked.has(0));
  next.body.x += 80;
  next.api.network(31_000, 1 / 30);
  assert.equal(next.parked.has(0), false);
  assert.equal(next.api.parking().impounded, undefined);
  assert.ok(next.api.tune(0, style, null));
});

test('the room keeps the only parked car after a fine, even if a different player takes it', async (t) => {
  let pose: VehiclePose | undefined;
  let owner: string | null = null;
  const session: Partial<RoomClient> = {
    playerId: 'me',
    get driving() { return owner === 'me' ? 0 : null; },
    async takeVehicle(car) {
      pose = { ...car };
      owner = 'me';
      return { ...pose, driver: owner };
    },
    park(car) { pose = { ...car }; owner = null; },
    vehicles() { return pose ? [{ ...pose, driver: owner }] : []; },
  };
  const { api, body, parked } = street(t, [5], () => session as RoomClient);
  assert.ok(api.enter());
  await new Promise(resolve => setImmediate(resolve));
  api.damageFromPatrol(1);
  api.impound(0);
  api.network(0, 1 / 60);
  assert.equal(api.driving, false);
  assert.equal(pose?.damage, 1);
  assert.equal(api.enter(), false);
  owner = 'peer';
  pose!.z = 12;
  api.network(100, 1 / 60);
  assert.equal(parked.get(0)?.z, 12);
  body.x = 250;
  api.network(200, 1 / 60);
  assert.equal(parked.get(0)?.z, 12);
  assert.equal(api.driving, false);
  assert.equal(api.parking().impounded, undefined);
});

test('patrol contact has a solid collider but uses metered damage and interrupts repairs', (t) => {
  const { api } = street(t, [5]);
  assert.ok(api.enter());
  api.frame(1, true);
  assert.equal(api.vehicleLength, dimensions[0][0]);
  assert.equal(api.vehicleWidth, dimensions[0][1]);
  const car = api.vehicle!;
  const patrol = { ...car, id: -3, yaw: Math.PI, z: 5.2, speed: 9 };
  api.opponents([patrol], true);
  car.speed = 15;
  api.step(.1, 0, 0, false);
  assert.ok(api.speed < .1);
  assert.ok(patrol.z - car.z >= (dimensions[0][0] + dimensions[3][0]) * .5);
  assert.equal(car.damage, .25);
  for (const amount of [0, -1, NaN, Infinity]) api.damageFromPatrol(amount);
  assert.equal(car.damage, .25);
  assert.equal(api.panel()?.repairBlocked, true);
  api.control('repair', true);
  assert.equal(api.panel()?.repair, 0);
  api.opponents([{ ...patrol, z: car.z + 13 }], true);
  assert.equal(api.panel()?.repairBlocked, false);
  api.control('repair', true);
  assert.ok(api.panel()!.repair > 0);
  api.opponents([patrol], true);
  assert.equal(api.panel()?.repair, 0);
  api.opponents([patrol], false);
  assert.equal(api.panel()?.repairBlocked, false);
  api.control('repair', true);
  assert.ok(api.panel()!.repair > 0);
  api.damageFromPatrol(.125);
  assert.equal(api.panel()?.repair, 0);
  assert.equal(car.damage, .375);
  car.speed = 8;
  api.damageFromPatrol(.5);
  assert.equal(car.speed, 8);
  assert.equal(api.panel()?.broken, false);
  api.damageFromPatrol(.2);
  assert.equal(car.damage, 1);
  assert.equal(api.speed, 0);
  assert.equal(api.panel()?.broken, true);
  api.opponents([]);
  api.step(.1, 1, 0, false);
  assert.equal(api.speed, 0);
});

test('the previous five traffic sizes migrate only in solo saves with the very same part IDs', (t) => {
  const { ground } = street(t, [5, 9, 10, 11, 12, 16, 25]);
  const old = ground.pieces.map(({ id, part }) => ({
    id, part: { ...part, ...trafficSize(5 + (part.traffic! - 5) % 5) },
  }));
  registerLayout(old);
  const previous = activeLayout(), room = roomLayout();
  registerLayout(ground.pieces);
  assert.notEqual(activeLayout(), previous);
  assert.notEqual(roomLayout(), room);
  assert.ok(compatibleSave(previous));
  old[0].part.x += 1;
  assert.equal(compatibleSave(layoutKey(old)), false);
});

test('joining a room prevents solo imports and unclaimed workshop requests', (t) => {
  const { api: solo } = street(t);
  assert.ok(solo.tune(1, decodeStyle('4'.repeat(20)), null));
  const session = {} as RoomClient;
  const { api: online, parked } = street(t, [5, 6], () => session);
  online.loadGarage(solo.parking());
  assert.equal(online.driving, false);
  assert.equal(online.tune(1, decodeStyle(), null), false);
  assert.equal(parked.size, 0);
  assert.deepEqual(online.parking().cars, []);
});

test('La grúa entrega el coche exacto sin desplazar a otro y recupera incluso un siniestro', t=>{
  const {api,body,ground,parked}=street(t,[32,5]);
  const wallet=account();
  api.configureGarage(wallet,()=>true);
  const style={...decodeStyle(undefined,10),paint:5};
  wallet.buy(10,style,0,true);
  assert.equal(api.manageCar(0,'plate','ANDRES'),undefined);
  assert.ok(api.manageCar(1,'deliver'));
  const slot={x:7,y:0,z:13,yaw:0};
  assert.ok(api.manageCar(0,'deliver','',{...slot,x:body.x,z:body.z}));
  assert.equal(api.manageCar(0,'deliver','',slot),undefined);
  const delivered=parked.get(0)!;
  assert.equal(delivered.x,7);assert.equal(delivered.z,13);
  assert.equal(delivered.plate,'ANDRES');
  assert.equal(delivered.tuning,encodeStyle(style));
  assert.equal(api.manageCar(0,'lock'),undefined);
  Object.assign(body,{x:slot.x+1.79,z:slot.z});
  assert.equal(api.prompt(),'Abrir con llaves');
  assert.ok(api.enter());assert.equal(api.driving,false);
  assert.ok(api.enter());assert.equal(api.drivingId,0);
  api.impound(0);wallet.fine(0);
  assert.ok(wallet.title(0)?.depot);
  assert.equal(api.locate(0,10),undefined);
  ground.set(0,true);
  assert.equal(api.manageCar(0,'deliver'),undefined);
  assert.equal(ground.pieces[0].dead,false);
  assert.equal(api.locate(0,10)?.plate,'ANDRES');
  assert.equal(api.locate(0,10)?.damage,0);
  assert.equal(!!wallet.title(0)?.depot,false);
  wallet.mud(0,.5,true);
  assert.equal(api.manageCar(0,'wash'),undefined);
  assert.equal(wallet.title(0)?.mud,0);
});

test('Depósito de Montijo · dos solicitudes simultáneas sólo entregan una matrícula y conservan la pintura', async t=>{
 let owner:string|null=null,claims=0;
 const output:VehiclePose[]=[];
 function session(name:string):Partial<RoomClient>{
  return {playerId:name,get driving(){return owner===name?0:null},vehicles(){return []},
   async takeVehicle(car){
    if(owner)return null;
    owner=name;claims++;
    return {...car,driver:name};
   },
   drive(){},park(car){assert.equal(owner,name);output.push({...car});owner=null}
  };
 }
 const parties=['one','two'].map(name=>{
  const room=session(name) as RoomClient;
  const {api,body}=street(t,[32,5],()=>room);
  const wallet=account();
  api.configureGarage(wallet,()=>false);
  wallet.buy(10,{...decodeStyle(undefined,10),paint:5},0,true);
  wallet.setPlate(0,'HOLA');
  wallet.fine(0);
  Object.assign(body,{x:4740,y:0,z:-799});
  return {api,wallet};
 });
 const result=await Promise.all(parties.map(p=>p.api.collect(0)));
 assert.equal(claims,1,result.join(' / '));
 assert.equal(output.length,1);assert.equal(output[0].plate,'HOLA');
 assert.equal(output[0].tuning,parties[0].wallet.title(0)?.style);
 assert.equal(output[0].x,4745.6);assert.ok(!parties[0].wallet.title(0)?.depot);
 assert.ok(parties[1].wallet.title(0)?.depot);
 await parties[0].api.collect(0);
 assert.equal(output.length,1);
});

test('Una colisión deja la marca en su panel, sobrevive al guardado y se elimina al reparar',t=>{
 memory(t);
 const {api}=street(t,[5]);
 assert.ok(api.enter());
 api.frame(1,true);
 const v=api.vehicle!;
 api.damageFromPatrol(.35,{x:v.x+1,z:v.z});
 const snapshot=api.parking(),code=snapshot.panels?.[0][1]??0;
 assert.ok(code>0);assert.equal(code&0xff0fff,0);
 assert.ok(checkpoint(saveData(snapshot)));
 const stored=readBookmark();
 assert.deepEqual(stored?.fleet.panels,snapshot.panels);
 const next=street(t,[5]);
 next.api.loadGarage(stored!.fleet);
 assert.deepEqual(next.api.parking().panels,snapshot.panels);
 next.api.vehicle!.speed=0;
 next.api.control('repair',true);
 for(let i=0;i<70;i++)next.api.step(.1,0,0,false);
 assert.equal(next.api.parking().panels,undefined);
 assert.ok(!checkpoint(saveData({...snapshot,panels:[[0,0xffffff+1]]})));
 assert.ok(!checkpoint(saveData({...snapshot,panels:[[0,1],[0,2]]})));
});
