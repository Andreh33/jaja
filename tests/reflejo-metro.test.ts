import test from 'node:test';
import assert from 'node:assert/strict';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { Frame } from '../src/components/reflejo/city/kit';
import { undergroundStation } from '../src/components/reflejo/station';
import { metro, departure } from '../src/components/reflejo/metro';
import { subwayCar, turnback, visitMs, lines, firstStopMs } from '../src/components/reflejo/metro-tags';
import { booking } from '../src/components/reflejo/fare';
import { Support } from '../src/components/reflejo/structure';
import { timetable } from '../src/components/reflejo/metro-tags';
import { checkpoint, readBookmark } from '../src/components/reflejo/checkpoint';
import { stationOriginals } from '../src/components/reflejo/metro-tags';
import { registerLayout, activeLayout, compatibleSave } from '../src/components/reflejo/network/layout';
import { Box3, Scene } from 'three';
import { service, trainPoint } from '../src/components/reflejo/vega/rail-service';
import { stops } from '../src/components/reflejo/vega/rail-corridor';
import { railFixtures, railPlaces } from '../src/components/reflejo/vega/rail-stops';
import { fenfeTrain } from '../src/components/reflejo/fenfe';

test('fenfe · the surface train stays centred, rides the rail heads and opens both leaves', () => {
  const scene = new Scene();
  const { root, update, dispose } = fenfeTrain();
  scene.add(root);
  const { min, max } = new Box3().setFromObject(root);
  assert.ok(Math.abs(min.x + max.x) < 0.001 && Math.abs(max.x - 28.95) < 0.05);
  assert.ok(Math.abs(min.z + max.z) < 0.001 && max.z < 1.8);
  assert.ok(Math.abs(min.y - 0.245) < 0.015 && max.y < 3.5);
  const leaves = root.children.filter((c) => Math.abs(c.position.x) === 0.85);
  assert.deepEqual(new Set(leaves.map((c) => c.position.x)), new Set([-0.85, 0.85]));
  update(1, -1);
  assert.ok(leaves.every((c) => c.position.x === 0));
  update(0.5, 1);
  assert.ok(leaves.every((c) => Math.abs(c.position.x) === 0.425));
  dispose();
  assert.equal(scene.children.length, 0);
});

test('A pre-tunnel solo save keeps its damage mask, garage and location in the new station', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let saved = '';
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      setItem(_k: string, v: string) {
        saved = v;
      },
      getItem() {
        return saved;
      },
    },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  const { ground } = setup();
  registerLayout(ground.pieces.map(({ id, part }) => ({ id, part: stationOriginals.get(part) ?? part })));
  const old = activeLayout();
  const pose = { x: 1, y: -10.544, z: -116, yaw: 0, pitch: 0, action: 0 };
  const car = { id: 41, x: 1, y: 0, z: 0, yaw: 0, speed: 0, steer: 0, lights: 0 };
  assert.ok(
    checkpoint({
      pose,
      avatar: { kind: 0, color: 0 },
      bridge: 0,
      night: false,
      rain: false,
      broken: [30, 731, 65539],
      perk: '',
      timer: 0,
      fleet: { active: null, special: false, outside: false, cars: [car] },
    }),
  );
  registerLayout(ground.pieces);
  const read = readBookmark()!;
  assert.notEqual(activeLayout(), old);
  assert.ok(compatibleSave(read.layout));
  assert.deepEqual(read.broken, [30, 731, 65539]);
  assert.deepEqual(read.pose, pose);
  assert.equal(read.fleet.cars[0].id, 41);
});

function setup() {
  const f = new Frame({ parts: [], places: [] });
  undergroundStation(f);
  const ground = new Ground(f.city.parts);
  const sounds: string[] = [];
  const sound = {
    emit(cue: string) {
      sounds.push(cue);
    },
    hit() {},
    note() {},
  };
  const train = metro(ground, { update() {} }, sound);
  const fare = booking(
    ground,
    [...f.city.places, { id: 'faro', x: 0, z: 93, yaw: 0, name: 'Faro', zone: 'Ría', hint: '' }],
    sound,
    () => {},
  );
  return { ground, train, fare, sounds };
}

test('Station service alternates every 150s, with separate tunnels for arrival and departure', () => {
  assert.equal(visitMs, 300000);
  assert.doesNotThrow(() => new Support(setup().ground));
  for (let event = 0; event < 8; event++) {
    const at = firstStopMs + 150000 * event,
      i = event % 2;
    assert.equal(timetable(at, i).here, true);
    assert.equal(timetable(at, 1 - i).seconds, 150);
    assert.equal(timetable(at - 5000, i).arrival, at);
    assert.equal(timetable(at - 5000, i).seconds, 5);
    assert.equal(timetable(at + 2000, i).seconds, 18);
    assert.ok(departure(at - 10000, i).x * lines[i].direction < 0);
    assert.ok(departure(at + 30000, i).x * lines[i].direction > 0);
  }
  for (const index of [0, 1]) {
    const stops = new Set<number>();
    for (let t = 0; t < visitMs * 2; t += 50) {
      const state = departure(t, index);
      assert.deepEqual(departure(t + visitMs * 20000, index).stage, state.stage);
      if (state.open) stops.add(state.x);
      if (departure(t + 1, index).x !== state.x) assert.equal(state.open, 0);
      assert.ok(Math.abs(state.x) <= turnback);
    }
    assert.deepEqual([...stops], [0]);
    const first = firstStopMs - lines[index].delay * 1000;
    assert.equal(departure(first + 60000, index).x, lines[index].direction * turnback);
    assert.equal(departure(first + visitMs - 60000, index).x, -lines[index].direction * turnback);
  }
});

test('Board at the open door, ride through a portal, punch a ticket and exit at Central', () => {
  const { ground, train, fare, sounds } = setup();
  const b = bodyAt(5.35, -116.5, -10.544);
  train.update(19000, b);
  const gate = ground.pieces.find((o) => o.part.text?.startsWith('BILLETES'))!.part;
  assert.ok(fare.use(bodyAt(gate.x, gate.z + 1.276, -5.4)));
  for (let i = 0; i < 110; i++) {
    b.vz = -2.39;
    train.update(19000 + (i * 1000) / 60, b);
    ground.advance(b, 1 / 60);
  }
  assert.ok(Math.abs(b.z + 120.88) < 0.05, JSON.stringify(b));
  b.vz = 0;
  for (let t = 21000; t <= visitMs + 19000; t += 100) {
    train.update(t, b);
    ground.advance(b, 1 / 60);
    assert.ok(ground.safe(b, true), JSON.stringify({ t, b }));
  }
  assert.ok(Math.abs(b.x - 5.35) < 0.001, JSON.stringify(b));
  assert.equal(fare.cue(b), 'Picar billete');
  assert.ok(sounds.includes('door') && sounds.includes('train'));
  for (let i = 0; i < 110; i++) {
    b.vz = 2.39;
    train.update(visitMs + 19000 + (i * 1000) / 60, b);
    ground.advance(b, 1 / 60);
  }
  assert.ok(Math.abs(b.z + 116.5) < 0.05, JSON.stringify(b));
});

test('Carriage solids, damaged parts and the spatial index follow the same live pose', () => {
  const { ground, train } = setup();
  const b = bodyAt(5.35, -118.4, -10.544);
  train.update(36900, b);
  for (let i = 0; i < 75; i++) {
    b.vz = -2.4;
    ground.advance(b, 1 / 60);
  }
  assert.ok(b.z > -119.2, JSON.stringify(b));
  const doors = ground.pieces.filter((o) => subwayCar.get(o.part)?.leaf);
  assert.equal(doors.length, 48);
  const o = doors[0];
  const x = o.matrix.elements[12];
  ground.set(o.id, true);
  train.update(60900, b);
  assert.ok(o.dead);
  assert.ok(Math.abs(o.matrix.elements[12] - x - turnback) < 0.001);
  ground.set(o.id, false);
  assert.ok(ground.local(o.matrix.elements[12], o.part.z, 0.1).includes(o));
  assert.ok(!ground.local(x, o.part.z, 0.1).includes(o));
});

test('Closing doors do not pin passengers or drag people waiting on the platform', () => {
  for (const delta of [1.32, 1.58, 2.13]) {
    const { ground, train } = setup();
    const b = bodyAt(5.35, -116.5, -10.544);
    train.update(19000, b);
    Object.assign(b, bodyAt(5.35, -120.88 + delta, -10.214));
    for (let t = 35000; t <= 62000; t += 100) {
      train.update(t, b);
      ground.advance(b, 1 / 60);
      assert.ok(ground.safe(b), JSON.stringify({ delta, t, b }));
    }
    assert.equal(train.passenger.active, delta < 1.46);
    const p = trainPoint(service(62000));
    if (delta < 1.46)
      assert.ok(Math.hypot(b.x - p.x - 5.35 * Math.sin(p.yaw), b.z - p.z - 5.35 * Math.cos(p.yaw)) < 0.001);
    else assert.ok(Math.abs(b.x - 5.35) < 0.001);
  }
});

test('A late arrival inside a carriage keeps the room position and rides back on line two', () => {
  const { train, ground } = setup();
  const b = bodyAt();
  train.update(1000, b);
  Object.assign(b, bodyAt(0, -140.41, -10.214));
  train.update(169000, b);
  assert.ok(Math.abs(b.x) < 0.001);
  for (let t = 169100; t <= 212000; t += 100) {
    train.update(t, b);
    assert.ok(ground.safe(b, true));
  }
  const p = trainPoint(service(212000, 1));
  assert.ok(train.passenger.active && Math.hypot(b.x - p.x, b.z - p.z) < 0.001, JSON.stringify(b));
});

test('Fenfe · through ride, missed frames, off and back on at both stops and return to Central', () => {
  for (const i of [0, 1]) {
    const { ground, train } = setup();
    ground.fixtures(railFixtures());
    const b = bodyAt(5.35, lines[i].z + 2.83, -10.544);
    const tick = (age: number) => train.update(firstStopMs + 150000 * i + age * 1000, b, true, 3);
    const use = () => train.passenger.use(b, 3);
    tick(4);
    assert.equal(train.passenger.cue(b), 'Subir al tren');
    assert.ok(use());
    tick(34);
    assert.ok(train.passenger.cabin?.tunnel);
    assert.ok(train.passenger.cabin!.speed > 1);
    tick(43);
    assert.ok(train.passenger.cabin!.speed < .2);
    assert.ok(!use());
    tick(66);
    assert.ok(train.passenger.inCoach(b));
    assert.ok(train.passenger.cabin!.speed > 30 && !train.passenger.cabin!.tunnel);
    assert.ok(b.x > 2000 && b.y > 0);
    for (const [age, id] of [
      [96, 0],
      [158, 1],
      [224, 0],
    ] as const) {
      tick(age);
      assert.equal(train.passenger.cabin?.speed,0);
      assert.equal(train.passenger.cabin?.open,1);
      const stop = stops[id];
      assert.ok(Math.hypot(b.x - stop.x, b.z - stop.z) < 4);
      assert.equal(train.passenger.cue(b), 'Bajar del tren');
      assert.ok(use());
      assert.ok(ground.safe(b));
      assert.equal(b.y, 0.608);
      tick(age + 0.2);
      assert.equal(train.passenger.active, false);
      assert.equal(train.passenger.inCoach(b), false);
      assert.ok(use());
      assert.equal(train.passenger.active, true);
    }
    tick(290);
    assert.ok(b.y < -9);
    tick(304);
    assert.ok(use());
    assert.equal(train.passenger.cabin,undefined);
    assert.ok(ground.safe(b));
    assert.ok(Math.abs(b.z - lines[i].z - 2.83) < 0.001);
  }
});
test('Fenfe · station links start in reach and a waiting player stays on the platform', () => {
  for (const [i, p] of railPlaces().entries()) {
    const { train } = setup();
    const body = bodyAt(p.x, p.z, p.y);
    train.update(firstStopMs + (i ? 154000 : 96000), body);
    assert.equal(train.passenger.active, false);
    assert.equal(train.passenger.cue(body), 'Subir al tren');
    assert.ok(train.passenger.use(body, 0));
  }
});
test('Fenfe · opposing consists clear each other through the passing loop', () => {
  for (let t = 0; t < 150000; t += 50) {
    const a = service(firstStopMs + t),
      b = service(firstStopMs + t, 1);
    if (!a.visible || !b.visible || Math.abs(a.d - b.d) > 59) continue;
    const p = trainPoint(a),
      q = trainPoint(b);
    const separation = Math.abs((p.x - q.x) * Math.cos(p.yaw) - (p.z - q.z) * Math.sin(p.yaw));
    assert.ok(separation > 3.5, JSON.stringify({ t, separation }));
  }
});
