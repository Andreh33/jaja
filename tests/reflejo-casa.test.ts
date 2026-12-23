import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { houseService } from '../src/lib/reflejo-red/houses';
import { createRoomService } from '../src/lib/reflejo-red/service';
import type { RoomReply } from '../src/components/reflejo/network/wire';
import {
  initial,
  world,
  local,
  plots,
  validPlan,
  problems,
  cost,
  stock,
  addToPlan,
  placeObject,
} from '../src/components/reflejo/casa/plan';
import { applyBrush, furnishSample } from '../src/components/reflejo/casa/decorate';
import { roaming } from '../src/components/reflejo/casa/pets';
import { build } from '../src/components/reflejo/casa/model';
import { account } from '../src/components/reflejo/vehicles/account';

test('Parcelas y paseos de las mascotas en una casa amueblada', () => {
  for (let i = 0; i < plots.length; i++) {
    const p = local(i, world(i, 5, 12));
    assert.ok(Math.hypot(p.x - 5, p.z - 12) < 0.00001);
  }
  const p = initial();
  assert.equal(furnishSample(p), '');
  assert.ok(validPlan(p));
  assert.equal(problems(p), '');
  assert.ok(cost(undefined, p) < 30000);
  const home = build(p);
  assert.ok(home.parts.length > 60 && home.parts.every((o) => o.fixed));
  assert.equal(home.pets.length, 3);
  for (const pet of home.pets) {
    const o = p.objects.find((o) => o.kind === pet.kind)!;
    assert.ok(roaming(p, o).route.length > 2);
    const loc = new Set();
    for (let i = 0; i < 35; i++) {
      pet.tick(i);
      loc.add(pet.root.position.toArray().join());
    }
    assert.ok(loc.size > 3);
  }
  home.dispose();
});
test('Obra libre con accesos protegidos y muebles físicos', () => {
  const p = initial();
  assert.ok(applyBrush(p, 'wall', 1, 5.5, 12));
  assert.equal(applyBrush(p, 'window', 2, 3, 6.6), '');
  assert.equal(p.walls['3/6/1'].kind, 'window');
  assert.ok(addToPlan(p, placeObject(p, 'bed', 3, 6)));
  assert.ok(!validPlan({ ...p, plot: 6 }));
});
test('Ayuda única y almacén sin cobrar dos veces', (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let json = '';
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => json || null,
      setItem: (key: string, s: string) => {
        json = s;
      },
    },
  });
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  const a = account(),
    base = a.balance;
  assert.ok(a.welcomeCredit());
  assert.equal(a.balance, base + 30000);
  const p = initial();
  assert.equal(addToPlan(p, placeObject(p, 'sofa', 2, 10)), '');
  assert.equal(a.furnish(p), '');
  const balance = a.balance;
  p.objects = [];
  assert.equal(a.furnish(p), '');
  const b = account();
  assert.ok(!b.welcomeCredit());
  assert.equal(b.balance, balance);
  const saved = b.house!;
  assert.equal(stock(saved, 'sofa'), 1);
  assert.equal(addToPlan(saved, placeObject(saved, 'sofa', 2, 10, 6)), '');
  assert.equal(b.furnish(saved), '');
  assert.equal(b.balance, balance);
});
test('Una sala comparte el plano solo con invitados y solo transmite cambios', async (t) => {
  const db = createClient({ url: ':memory:' });
  t.after(() => db.close());
  const service = createRoomService(db, Date.now),
    sync = houseService(db);
  const guest = (i: number) => ({
    token: String(i).repeat(64),
    connection: String(i).repeat(24),
    ip: '192.0.2.1',
  });
  const join = (i: number) =>
    service(
      {
        action: i === 1 ? 'create' : 'join',
        invite: 'e'.repeat(48),
        pose: { x: 0, y: 1.65, z: 8, yaw: 0, pitch: 0, action: 0 },
        avatar: { kind: 2, color: 3 },
        rtc: true,
        connection: guest(i).connection,
      },
      guest(i),
    ) as Promise<RoomReply>;
  const room = (await join(1)).id;
  await join(2);
  const request = (i: number) => ({ room, connection: guest(i).connection, seen: [] });
  const p = initial();
  await sync({ ...request(1), plan: p }, guest(1).token);
  const [first] = await sync(request(2), guest(2).token);
  assert.deepEqual(first.plan, p);
  const [same] = await sync({ ...request(2), seen: [first.code] }, guest(2).token);
  assert.equal(same.plan, undefined);
  await assert.rejects(sync(request(3), guest(3).token));
});
import { readFileSync } from 'node:fs';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { foundations } from '../src/components/reflejo/vega/solid';
import { handover } from '../src/components/reflejo/vehicles/recovery';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
test('Cada parcela tiene entrada, patio y dos plazas para el Sierra en el mapa real', () => {
  const g = new Ground([]),
    base = foundations(JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8')), g);
  const spec = trafficSpec({ id: 0, x: 0, y: 0, z: 0, yaw: 0, lights: 0, steer: 0, speed: 0 }, 32);
  for (let i = 0; i < plots.length; i++) {
    const p = initial(i);
    furnishSample(p);
    const home = build(p);
    const gate = world(i, 5.5, 17),
      driver = bodyAt(gate.x, gate.z);
    base.focus(gate.x, gate.z);
    const clear = g.fixtures(home.parts);
    for (let z = 17; z >= 2; z -= 0.25) {
      const at = world(i, 5.5, z);
      assert.ok(
        g.safe(bodyAt(at.x, at.z, z > 12.4 ? g.footHeight(at.x, at.z, 0) : 0.12), true),
        plots[i][1] + ' acceso ' + z,
      );
    }
    for (const x of [12, 16]) {
      const bay = { ...world(i, x, 8.2), y: 0.12 };
      assert.ok(handover(g, driver, spec, [], bay), plots[i][1] + ' plaza ' + x);
    }
    clear();
    home.dispose();
  }
});

import { living } from '../src/components/reflejo/casa/living';
test('Sentarse, usar el mando, levantarse y acariciar un gato con nombre', () => {
  const plan = initial(1);
  addToPlan(plan, placeObject(plan, 'sofa', 2, 11.3, 12));
  addToPlan(plan, placeObject(plan, 'tv', 2, 8.5));
  addToPlan(plan, { ...placeObject(plan, 'cat', 7, 10), name: 'Miso' });
  const model = build(plan),
    sites = new Map([[1, { plan, model }]]);
  const b = bodyAt();
  Object.assign(b, world(1, 2, 10.12));
  let angle = plots[1][4] + Math.PI,
    voice = '',
    notice = '';
  const life = living(sites, b, {
    owner: () => 1,
    angle: () => angle,
    pitch: () => -0.3,
    home: () => structuredClone(plan),
    say: (x) => (notice = x),
    pet: (k) => (voice = k),
    hit() {},
    menu() {},
    save: (p) => {
      Object.assign(plan, p);
      return '';
    },
  });
  assert.match(life.cue()!, /Sentarse/);
  life.start();
  assert.ok(life.active);
  assert.equal(life.button, 'Pantalla');
  assert.ok(Number.isFinite(life.guest({ ...life.placement!, action: 6 })));
  life.pulse(true);
  assert.equal(plan.objects[1].off, true);
  life.stop();
  assert.ok(!life.active);
  Object.assign(b, world(1, 7, 11));
  angle = plots[1][4];
  assert.equal(life.cue(), 'Acariciar a Miso');
  life.start();
  assert.equal(voice, 'cat');
  assert.match(notice, /Miso/);
  plan.objects[2].name = '<img>';
  assert.ok(!validPlan(plan));
  model.dispose();
});
test('Las paredes bloquean interacciones incluso cuando el objeto está cerca', () => {
  const plan = initial();
  addToPlan(plan, placeObject(plan, 'lamp', 3.55, 5));
  const model = build(plan),
    sites = new Map([[0, { plan, model }]]);
  const b = bodyAt();
  Object.assign(b, world(0, 4.55, 5));
  const life = living(sites, b, {
    owner: () => 0,
    angle: () => plots[0][4] + Math.PI / 2,
    pitch: () => 0,
    home: () => plan,
    say() {},
    pet() {},
    hit() {},
    menu() {},
    save: () => '',
  });
  assert.equal(life.cue(), undefined);
  model.dispose();
});
