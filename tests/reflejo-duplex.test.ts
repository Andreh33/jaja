import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createClient } from '@libsql/client';
import {
  initial,
  world,
  validPlan,
  addToPlan,
  placeObject,
  problems,
  plots,
  rise,
  cost,
  suite,
  stair,
} from '../src/components/reflejo/casa/plan';
import { build } from '../src/components/reflejo/casa/model';
import { living } from '../src/components/reflejo/casa/living';
import { applyBrush, furnishSample, extendHome } from '../src/components/reflejo/casa/decorate';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { foundations } from '../src/components/reflejo/vega/solid';
import { center, houseOrigin, plots as farms } from '../src/components/reflejo/farm/land';
import { homestead } from '../src/components/reflejo/farm/yard';
import { houseService } from '../src/lib/reflejo-red/houses';
import { createRoomService } from '../src/lib/reflejo-red/service';
import type { RoomReply } from '../src/components/reflejo/network/wire';

test('Un plano anterior sigue siendo habitable y se amplía sin alterar los muebles ni cobrarlos otra vez', () => {
  const one = initial(1);
  delete one.upper;
  assert.equal(addToPlan(one, placeObject(one, 'bed', 1.8, 6)), '');
  assert.ok(validPlan(one));
  assert.equal(problems(one), '');
  const original = build(one);
  assert.equal(
    original.parts.some((p) => p.y > 4),
    false,
  );
  original.dispose();
  const two = { ...structuredClone(one), upper: suite() };
  assert.equal(cost(one, two), 0);
  assert.equal(addToPlan(two, placeObject(two, 'bed', 1.8, 6, 0, 6, 1)), '');
  assert.equal(cost(one, two), 720);
  assert.deepEqual(one.objects, [two.objects[0]]);
  assert.equal(applyBrush(two, 'tile', 3, 1.5, 6.1, true), '');
  assert.equal(two.upper.tiles[37], 3);
  assert.deepEqual(two.tiles, one.tiles);
  assert.equal(applyBrush(two, 'window', 2, 3, 6.6, true), '');
  assert.equal(two.upper.walls['3/6/1'].kind, 'window');
  assert.equal(two.walls['3/6/1'], undefined);
  assert.ok(applyBrush(two, 'wall', 4, 10, 6.5, true));
  assert.ok(applyBrush(two, 'wall', 4, 14, 9.5, true));
  assert.ok(validPlan(two));
  assert.ok(!validPlan({ ...two, upper: undefined }));
  assert.ok(!validPlan({ ...two, upper: { ...two.upper, tiles: [0] } }));
  assert.ok(
    !validPlan({ ...two, upper: { ...two.upper, walls: { '10/9/1': { kind: 'glass', color: 1 } } } }),
  );
  const blocked = initial();
  assert.match(addToPlan(blocked, placeObject(blocked, 'armchair', 13, 4.87)), /escalera/);
  assert.match(addToPlan(initial(), placeObject(two, 'lamp', 12, 4.88, 0, 1, 1)), /escalera/);
  addToPlan(one, placeObject(one, 'bench', 11.52, 4.55));
  addToPlan(one, placeObject(one, 'tool', 13.22, 4.55));
  const adapted = extendHome(one);
  assert.equal(one.objects[1].x, 11.52);
  assert.equal(adapted.objects[1].x, 10.45);
  assert.equal(cost(one, adapted), 0);
  assert.equal(problems(adapted), '');
});

test('El garaje, la terraza y la sala alta están conectados en las cinco parcelas y las quince fincas', () => {
  const g = new Ground([]);
  const map = foundations(JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8')), g);
  const locations = [{ name: 'Distrito', farm: -1 }, ...farms.map(({ name }, farm) => ({ name, farm }))];
  for (const { name, farm } of locations) {
    for (let plot = 0; plot < plots.length; plot++) {
      const plan = initial(plot);
      assert.equal(furnishSample(plan), '');
      const point = farm >= 0 ? center(farm, plot) : undefined;
      const origin = point ? houseOrigin(point) : undefined;
      const at = (x: number, z: number) =>
        origin ? { x: origin.x + x, z: origin.z + z } : world(plot, x, z);
      const model = point ? homestead(point, farm, plan, 'stables') : build(plan);
      assert.equal(model.parts.filter((part) => part.tread).length, stair.steps);
      const start = at(17.42, 8.5);
      map.focus(start.x, start.z);
      const body = bodyAt(start.x, start.z, 0.12);
      const clear = g.fixtures(model.parts);
      function walk(x: number, z: number, y: number) {
        const target = at(x, z);
        for (let frame = 0; frame < 285; frame++) {
          const dx = target.x - body.x,
            dz = target.z - body.z,
            distance = Math.hypot(dx, dz);
          if (distance < 0.045) break;
          const previous = body.y;
          body.vx = (2.28 * dx) / distance;
          body.vz = (2.28 * dz) / distance;
          g.advance(body, 1 / 60);
          assert.ok(Math.abs(body.y - previous) < 0.19);
          assert.ok(body.grounded);
        }
        assert.ok(Math.hypot(body.x - target.x, body.z - target.z) < 0.05, name + ' · ' + plots[plot][1]);
        assert.ok(Math.abs(body.y - y - 0.12) < 0.001);
        assert.ok(g.safe(body, true));
      }
      walk(17.42, 4.82, 0);
      walk(10.8, 4.82, rise);
      walk(10.8, 6.5, rise);
      walk(8.95, 6.5, rise);
      walk(10.8, 6.5, rise);
      walk(10.8, 4.82, rise);
      walk(17.42, 4.82, 0);
      const lip = at(16.3, 12);
      assert.equal(g.safe(bodyAt(lip.x, lip.z, rise + 0.12), true), false);
      clear();
      model.dispose();
    }
  }
});

test('El mando y la postura de los invitados se quedan en la planta del asiento', () => {
  const plan = initial();
  for (const floor of [undefined, 1] as const) {
    for (const [kind, z] of [
      ['sofa', 11.3],
      ['tv', 8.5],
    ] as const) {
      assert.equal(addToPlan(plan, placeObject(plan, kind, 2, z, kind === 'sofa' ? 12 : 0, 2, floor)), '');
    }
  }
  const model = build(plan),
    where = world(0, 2, 10.12);
  const life = living(new Map([[0, { plan, model }]]), bodyAt(where.x, where.z, rise + 0.12), {
    owner: () => 0,
    angle: () => plots[0][4] + Math.PI,
    pitch: () => -0.3,
    home: () => structuredClone(plan),
    say() {},
    pet() {},
    hit() {},
    menu() {},
    save: (p) => {
      Object.assign(plan, p);
      return '';
    },
  });
  assert.match(life.cue()!, /Sentarse/);
  life.start();
  assert.equal(life.placement?.index, 2);
  assert.ok(life.placement!.y > rise + 1);
  assert.ok(Number.isFinite(life.guest({ ...life.placement!, action: 6 })));
  life.pulse(true);
  assert.equal(plan.objects[1].off, undefined);
  assert.equal(plan.objects[3].off, true);
  life.dispose();
  model.dispose();
});

test('La sala conserva los dos planos, filtra los campos privados y respeta el límite de red', async (t) => {
  const db = createClient({ url: ':memory:' });
  t.after(() => db.close());
  const service = createRoomService(db, Date.now),
    sync = houseService(db);
  const credentials = (i: number) => ({
    token: String(i).repeat(64),
    connection: String(i).repeat(24),
    ip: '192.0.2.1',
  });
  const join = (i: number) =>
    service(
      {
        action: i === 1 ? 'create' : 'join',
        invite: 'f'.repeat(48),
        pose: { x: 0, y: 1.65, z: 8, yaw: 0, pitch: 0, action: 0 },
        avatar: { kind: 2, color: 3 },
        rtc: true,
        connection: credentials(i).connection,
      },
      credentials(i),
    ) as Promise<RoomReply>;
  const room = (await join(1)).id;
  await join(2);
  const req = (i: number) => ({ room, connection: credentials(i).connection, seen: [] });
  const plan = initial();
  assert.equal(furnishSample(plan), '');
  assert.ok(JSON.stringify(plan).length < 31000);
  const payload = {
    ...plan,
    upper: { ...plan.upper, private: 'inventario' },
    stock: { ...plan.stock, bench: 9 },
  };
  await sync({ ...req(1), plan: payload }, credentials(1).token);
  const [shared] = await sync(req(2), credentials(2).token);
  assert.deepEqual(shared.plan, plan);
  assert.ok(validPlan(shared.plan));
});
