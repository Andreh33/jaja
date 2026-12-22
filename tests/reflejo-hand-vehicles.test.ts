import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { bodyAt } from '../src/components/reflejo/ground';
import { Scene } from 'three';
import { workshop } from '../src/components/reflejo/workshop';
import type { Change } from '../src/components/reflejo/network/types';
import { Frame } from '../src/components/reflejo/city/kit';
import type { City } from '../src/components/reflejo/city';
import { showroomCar } from '../src/components/reflejo/vehicles/garage';
import { trafficParts } from '../src/components/reflejo/traffic/route';
import { townCars } from '../src/components/reflejo/traffic/avenues';
import { validDamageId, HOUSE_LIMIT, MAX_VEHICLES } from '../src/components/reflejo/network/wire';
import { lots } from '../src/components/reflejo/vega/fracture';
import { schedules, scheduleBatches } from '../src/components/reflejo/vega/rush-routes';
import {
  firstMotor,
  stride,
  commuterBase,
  powerTraffic,
  wear,
  terminal,
  type Target,
} from '../src/components/reflejo/vehicles/force-impact';

test('Vehicle damage reserve is above every current house and within the saved room bitmap', () => {
  const data = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
  assert.ok(lots(data).end < firstMotor);
  assert.ok(MAX_VEHICLES <= commuterBase);
  const routes = new Set([...schedules(data).values()].flat());
  const job = scheduleBatches(data);
  let step = job.next(), count = 0;
  while (!step.done) { count++; step = job.next(); }
  assert.ok(count > 8);
  const staggered = new Set([...step.value.values()].flat());
  assert.deepEqual([...staggered].map(t=>[t.id,t.bus,t.phase]),[...routes].map(t=>[t.id,t.bus,t.phase]));
  assert.ok(routes.size > 500);
  for (const trip of routes) {
    const n = trip.id + commuterBase;
    assert.ok(n < stride);
    const id = firstMotor + n + (terminal(trip.bus) - 1) * stride;
    assert.ok(validDamageId(id) && id < HOUSE_LIMIT);
  }
});
const aim = new Vector3(0, 0, -1);
test('Workshop dispatches a single hand break operation and restores the same regular vehicle', () => {
  const ground = new Ground([{ ...trafficParts()[0], x: 0, z: 0, ry: 0 }]);
  const scene = new Scene();
  type Host = Parameters<typeof workshop>[0];
  const events: Change[] = [];
  const tools = workshop({
    scene,
    ground,
    body: bodyAt(0, 12),
    blocks: {
      wet: { value: 0 },
      sunset: { value: 0 },
      beacon: { uniforms: {} },
      update() {},
    } as unknown as Host['blocks'],
    sound: { breakAt() {}, emit() {}, hit() {} } as unknown as Host['sound'],
    sparks: { burst() {} } as unknown as Host['sparks'],
    commit: (event) => events.push(event),
    record() {},
    notify() {},
  });
  const from = new Vector3(0, 1.58, 12);
  tools.destroy(from, aim, 1);
  assert.equal(ground.pieces[0].dead, true);
  const errors = events.filter((e) => e.kind === 'break');
  assert.equal(errors.length, 1);
  assert.ok('ids' in errors[0] && errors[0].ids.length === 4);
  tools.restore(from, aim);
  assert.equal(ground.pieces[0].dead, false);
  assert.deepEqual(
    events.filter((e) => e.kind === 'repair'),
    [{ ...errors[0], kind: 'repair' }],
  );
  tools.dispose();
});
test('A charged strike takes all attached bodywork with one effect on each authored model', () => {
  for (const model of ['school', 'kuga', 'occasion'] as const) {
    const city: City = { places: [], parts: [] };
    showroomCar(new Frame(city, 0, 0, 0), model);
    const ground = new Ground(city.parts);
    const damage = new Set<number>();
    const effects: boolean[] = [];
    const local = powerTraffic(ground, { ambient: () => [], motorDamage: () => damage }, (_, dead) =>
      effects.push(dead),
    );
    const from = new Vector3(0, 1, 7);
    const pick = local.nearest(from, aim, 68)!;
    const hit = local.strike(from.clone().addScaledVector(aim, pick.reach), 2, 1, pick.t);
    assert.equal(hit.panels.length, ground.pieces.length);
    assert.ok(hit.panels.every((id) => ground.set(id, true)));
    local.sync(false);
    assert.deepEqual(effects, [true]);
    assert.deepEqual(local.mend(from, aim, 68).panels, hit.panels);
  }
});
for (const bus of [false, true])
  test(
    'Hand hits on a moving commuter ' + (bus ? 'bus' : 'car') + ' survive despawn, remote replay and repair',
    () => {
      const ground = new Ground([]);
      const unit: Target = {
        id: commuterBase,
        bus,
        x: 4,
        y: 3,
        z: -3,
        yaw: Math.PI * 0.5,
        w: 2,
        d: bus ? 10 : 4,
        h: bus ? 3 : 1.55,
      };
      let visible = [unit];
      const damage = new Set<number>();
      const events: boolean[] = [],
        remote: boolean[] = [];
      const flow = { ambient: () => visible, motorDamage: () => damage };
      const local = powerTraffic(ground, flow, (_, dead) => events.push(dead));
      const peer = powerTraffic(ground, flow, (_, dead) => remote.push(dead));
      const from = new Vector3(4, 4, 0);
      for (let stage = 1; stage <= terminal(bus); stage++) {
        unit.x += 1;
        from.x += 1;
        assert.equal(local.nearest(from, aim, 1.9), undefined);
        const pick = local.nearest(from, aim, 68)!;
        assert.equal(pick.reach, 2);
        const hit = local.strike(from.clone().addScaledVector(aim, pick.reach), 2, 0.25, pick.t);
        assert.equal(hit.ids.length, 1);
        assert.equal(wear(damage, unit.id, bus), stage);
        local.sync(false);
        peer.sync(false);
        peer.sync(false);
        assert.equal(events.length, stage);
        assert.deepEqual(remote, events);
      }
      assert.equal(events.at(-1), true);
      assert.equal(local.nearest(from, aim, 68), undefined);
      assert.deepEqual(local.strike(new Vector3(unit.x, 4, -3), 4, 1).ids, []);
      visible = [];
      assert.equal(local.mend(from, aim, 68).ids.length, terminal(bus));
      peer.sync(false);
      visible = [unit];
      assert.ok(peer.nearest(from, aim, 68));
      assert.equal(damage.size, 0);
      assert.equal(local.strike(new Vector3(unit.x, 4, -3), 4, 1).ids.length, terminal(bus));
      peer.sync(true);
      assert.equal(remote.length, terminal(bus));
    },
  );
test('All regular cars and buses can break and be repaired, while fixed scenery stays fixed', () => {
  for (const part of [...trafficParts(), ...townCars()]) {
    const ground = new Ground([{ ...part, x: 0, z: 0, ry: 0 }]);
    const damage = new Set<number>();
    const local = powerTraffic(ground, { ambient: () => [], motorDamage: () => damage }, () => {});
    const from = new Vector3(0, 1, 13);
    const pick = local.nearest(from, aim, 68)!;
    const blast = local.strike(from.clone().addScaledVector(aim, pick.reach), 1, 1, pick.t);
    assert.deepEqual(blast.panels, [0]);
    assert.equal(ground.set(0, true)?.dead, true);
    assert.equal(ground.pieces[0].handDamage, 1);
    assert.deepEqual(local.mend(from, aim, 68).panels, [0]);
    assert.equal(ground.set(0, false)?.dead, false);
    assert.equal(ground.pieces[0].handDamage, 0);
  }
  const fixed = new Ground([{ ...trafficParts()[0], traffic: undefined, automobile: undefined }]);
  assert.equal(fixed.set(0, true), undefined);
});
