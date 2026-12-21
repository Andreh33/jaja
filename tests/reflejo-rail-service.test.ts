import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, MeshBasicMaterial } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { departure } from '../src/components/reflejo/metro';
import { firstStopMs, timetable, visitMs } from '../src/components/reflejo/metro-tags';
import { railPoint, stops } from '../src/components/reflejo/vega/rail-corridor';
import { regional, service } from '../src/components/reflejo/vega/rail-service';

// Times are relative to the arrival on Central track 1, in milliseconds.
const at = (ms: number) => service(firstStopMs + ms);
const calls = [
  { id: 'molino', arrive: 92000, leave: 102000 },
  { id: 'montijo', arrive: 148000, leave: 172000 },
  { id: 'molino', arrive: 218000, leave: 228000 },
] as const;

test('Regional · Central hands over at the tunnel, on the same clock for late joins and reconnects', () => {
  assert.equal(visitMs, 300000);
  for (const ms of [0, 19999, 20000, 42999, 43000, 92000, 150000, 160000, 220000, 277000, 277001, 299999]) {
    const state = at(ms);
    assert.equal(state.visible, ms >= 43000 && ms <= 277000);
    assert.equal(state.visible, departure(firstStopMs + ms, 0).stage === 4);
    if (!state.visible) {
      assert.equal(state.d, 0);
      assert.equal(state.open, 0);
      assert.equal(state.station, '');
    }
    for (const cycle of [-1, 1, 6000000]) {
      const epoch = firstStopMs + visitMs * cycle + ms;
      assert.equal(timetable(epoch, 0).age, ms);
      assert.deepEqual(service(epoch), state);
    }
  }
  // The other Central platform receives a separate train half a cycle later.
  assert.ok(timetable(firstStopMs + 150000, 1).here);
  assert.equal(at(150000).station, 'montijo');
  assert.deepEqual(at(visitMs), at(0));
});

test('Regional · El Molino (10 s), Montijo (24 s), El Molino (10 s) stop at the platform before opening', () => {
  for (const { id, arrive, leave } of calls) {
    const stop = stops.find((s) => s.id === id)!;
    assert.equal(at(arrive - 1).station, '');
    assert.equal(at(leave + 1).station, '');
    for (const ms of [arrive, leave]) {
      assert.equal(at(ms).d, stop.distance);
      assert.equal(at(ms).open, 0);
    }
    for (let ms = arrive + 1; ms < leave; ms += 20) {
      const state = at(ms);
      assert.equal(state.station, id);
      assert.equal(state.d, stop.distance);
      assert.ok(state.visible);
      const age = Math.min(ms - arrive, leave - ms);
      if (age <= 640) assert.equal(state.open, 0);
      else if (age >= 1850) assert.equal(state.open, 1);
      else assert.ok(state.open > 0 && state.open < 1);
    }
    const pose = railPoint(at(arrive).d);
    assert.ok(Math.hypot(pose.x - stop.x, pose.z - stop.z) < 0.001);
    assert.ok(stop.distance - 29 > stop.start && stop.distance + 29 < stop.end);
  }
});

test('Regional · a full cycle has no jumps, turns only at rest and keeps doors shut in motion', () => {
  const step = 20;
  const dt = step / 1000;
  let previous = at(0);
  let pose = railPoint(previous.d);
  let speed = 0;
  const changes = [];
  const visits = [];
  for (let ms = step; ms <= visitMs; ms += step) {
    const state = at(ms);
    const next = railPoint(state.d);
    const velocity = (state.d - previous.d) / dt;
    assert.ok(Math.abs(velocity) < 46 && Math.abs(velocity - speed) < 6 * dt);
    assert.ok(Math.hypot(next.x - pose.x, next.z - pose.z) < 46 * dt);
    assert.ok(Math.abs(next.yaw - pose.yaw) < 0.002);
    assert.ok(Math.abs(state.open - previous.open) <= 1.25 * dt);
    if (velocity !== 0) {
      assert.equal(Math.sign(velocity), state.heading);
      assert.equal(state.open, 0);
      assert.equal(previous.open, 0);
    }
    if (state.visible && previous.heading !== state.heading) {
      changes.push(ms);
      assert.equal(state.station, 'montijo');
      assert.equal(state.open, 1);
      assert.equal(velocity, 0);
    }
    if (state.station && state.station !== previous.station) visits.push(state.station);
    if (ms >= 43000 && ms < 160000) {
      const returning = at(320000 - ms);
      assert.ok(Math.abs(state.d - returning.d) < 1e-8);
      assert.ok(Math.abs(state.open - returning.open) < 1e-8);
      assert.equal(returning.heading, -state.heading);
    }
    pose = next;
    previous = state;
    speed = velocity;
  }
  assert.deepEqual(changes, [160000]);
  assert.deepEqual(visits, calls.map((c) => c.id));
});

test('Regional · the same model reappears after leaving the area, slides its doors and changes cab in place', (t) => {
  const root = new Group();
  const material = new MeshBasicMaterial();
  const cues: string[] = [];
  const line = regional(root, new Ground([]), material, true, { value: 0 }, (g) => g.removeFromParent(), {
    emit(cue) {
      cues.push(cue);
    },
  });
  t.after(() => {
    line.dispose();
    material.dispose();
    assert.equal(root.children.length, 0);
  });
  const [molino, montijo] = stops;
  const visit = (stop: (typeof stops)[number], ms: number) =>
    line.update(stop.x, stop.z, firstStopMs + ms);
  visit(molino, 92000);
  const train = root.getObjectByName('fenfe · Media Distancia')!;
  assert.ok(train?.visible);
  const leaves = train.children.filter((c) => Math.abs(c.position.x) === 0.85);
  assert.ok(leaves.length > 0);
  visit(molino, 94000);
  assert.ok(leaves.every((c) => c.position.x === 0));
  visit(molino, 96000);
  visit(molino, 102000);
  assert.ok(leaves.every((c) => Math.abs(c.position.x) === 0.85));
  assert.deepEqual(cues.filter((c) => c === 'door'), ['door', 'door']);
  line.update(0, 0, firstStopMs + 110000);
  assert.equal(train.visible, false);
  visit(montijo, 159999);
  assert.ok(train.visible);
  assert.ok(Math.hypot(train.position.x - montijo.x, train.position.z - montijo.z) < 0.001);
  const quaternion = train.quaternion.clone();
  const position = train.position.clone();
  visit(montijo, 160001);
  assert.ok(quaternion.equals(train.quaternion));
  assert.ok(position.equals(train.position));
  assert.ok(leaves.every((c) => c.position.x === 0));
  visit(molino, 220000);
  assert.ok(Math.hypot(train.position.x - molino.x, train.position.z - molino.z) < 0.001);
  visit(molino, visitMs);
  assert.equal(train.visible, false);
});
