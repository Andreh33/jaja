import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createClient } from '@libsql/client';
import { createRoomService } from '../src/lib/reflejo-red/service';
import { RoomError } from '../src/lib/reflejo-red/validation';
import { checkpoint, readBookmark, slot } from '../src/components/reflejo/checkpoint';
import { Changes, readWorld, validPiece, validSnapshot } from '../src/components/reflejo/network/changes';
import { activeLayout, layoutKey, registerLayout, roomLayout } from '../src/components/reflejo/network/layout';
import { FIRST_HOUSE, HOUSE_LIMIT, MAX_PARTS, MAX_PATCH, type RoomReply } from '../src/components/reflejo/network/wire';

const start = FIRST_HOUSE, last = HOUSE_LIMIT - 1;
const pose = { x: 3478, y: 1.65, z: -686, pitch: 0, yaw: Math.PI, action: 0 };
const avatar = { kind: 2, color: 3 } as const;
const guest = (i: number) => ({
  token: i.toString(16).padStart(64, '0'),
  connection: i.toString(16).padStart(24, '0'),
  ip: '192.0.2.1', layout: roomLayout(),
});
const invite = '2'.repeat(48);

function fixture(t: TestContext) {
  const db = createClient({ url: ':memory:' });
  t.after(() => db.close());
  const service = createRoomService(db);
  const enter = (i: number, layout = roomLayout()) => service({
    action: i === 1 ? 'create' : 'join', invite, avatar, pose, rtc: true, connection: guest(i).connection,
  }, { ...guest(i), layout }) as Promise<RoomReply>;
  const sync = (id: string, i: number, frame: number, command?: unknown, revision = 0) => service({
    action: 'sync', id, frame, command, revision, connection: guest(i).connection,
  }, guest(i)) as Promise<RoomReply>;
  return { enter, sync };
}

test('Reflejo · town-aware rooms do not admit legacy clients or invalidate solo layouts', async t => {
  const parts = [{ id: 0, part: { x: 1, y: 1, z: 5, w: 1, h: 2, d: 1, surface: 'brick' } }];
  registerLayout(parts);
  assert.equal(activeLayout(), layoutKey(parts));
  assert.match(roomLayout(), /^[a-f0-9]{16}$/);
  assert.notEqual(activeLayout(), roomLayout());
  const { enter } = fixture(t);
  const original = await enter(1);
  assert.equal(original.layout, roomLayout());
  await assert.rejects(enter(2, activeLayout()), (e: unknown) => e instanceof RoomError && e.status === 409);
  assert.equal((await enter(2)).peers.length, 2);
});

test('Reflejo · concurrent wall hits merge within one word, repair survives retries and late arrivals', async t => {
  const { enter, sync } = fixture(t);
  const { id } = await enter(1);
  await enter(2);
  const a = { seq: 1, changes: [
    { kind: 'break', ids: [last, start + 31, 31, start + 32, start + 3].map(String) },
    { kind: 'repair', ids: [String(start + 3)] },
    { kind: 'sky', sky: { rain: true } },
  ] };
  const b = { seq: 1, changes: [
    { kind: 'break', ids: [start, start + 32, 27042].map(String) },
    { kind: 'bridge', value: 1 },
  ] };
  await Promise.all([sync(id, 1, 1, a), sync(id, 2, 1, b)]);
  const ready = await enter(3);
  assert.equal(ready.revision, 2);
  assert.equal(ready.snapshot?.damage.length, MAX_PARTS / 32);
  assert.deepEqual(ready.snapshot?.houses, [start >>> 5, 0x80000001, (start >>> 5) + 1, 1, last >>> 5, 0x80000000]);
  assert.deepEqual(ready.snapshot?.sky, { rain: true });
  assert.equal(ready.snapshot?.cranes, undefined);
  const broken = [31, 27042, start, start + 31, start + 32, last].map(String);
  assert.deepEqual(readWorld(ready)?.broken, broken);
  const baseline = { ...ready.snapshot!, broken };
  assert.equal(readWorld(ready, 0, baseline)?.damageUnchanged, true);
  assert.equal((await sync(id, 3, 1, undefined, ready.revision)).snapshot, undefined);
  const repair = { seq: 2, changes: [{ kind: 'repair', ids: [start + 31, last].map(String) }] };
  const fixed = await sync(id, 2, 2, repair);
  const changed = readWorld(fixed, 0, baseline);
  assert.equal(changed?.damageUnchanged, undefined);
  assert.deepEqual(changed?.broken, [31, 27042, start, start + 32].map(String));
  assert.deepEqual(fixed.snapshot?.houses, [start >>> 5, 1, (start >>> 5) + 1, 1]);
  assert.equal((await sync(id, 1, 2, a)).revision, 3);
  assert.deepEqual(readWorld(await enter(4))?.broken, changed?.broken);
  const done = await sync(id, 2, 3, {
    seq: 3, changes: [{ kind: 'repair', ids: [start, start + 32].map(String) }],
  });
  assert.equal(done.snapshot?.houses, undefined);
  assert.deepEqual(readWorld(done, 0, baseline)?.broken, ['31', '27042']);
});

test('Reflejo · wall changes survive a pending queue reload and 256 sparse masks in one action', async t => {
  const { enter, sync } = fixture(t);
  const { id } = await enter(1);
  const keys = Array.from({ length: MAX_PATCH + 1 }, (_, i) => String(start + 31 + 799 * i));
  const pending = new Changes();
  pending.push({ kind: 'break', ids: keys });
  const sent = pending.command(0);
  assert.ok(sent);
  const restored = new Changes();
  restored.restore(pending.save(), 0);
  assert.deepEqual(restored.command(0), sent);
  const first = await sync(id, 1, 1, sent);
  assert.equal(first.snapshot?.houses?.length, 2 * MAX_PATCH);
  restored.ack(first.seq);
  assert.deepEqual(restored.overlay(readWorld(first)!).broken, keys);
  await sync(id, 1, 2, restored.command(first.seq));
  assert.deepEqual(readWorld(await enter(2))?.broken, keys);
});

test('Reflejo · malformed house masks, reserved IDs and out-of-range keys are rejected', async t => {
  const { enter, sync } = fixture(t);
  const { id, snapshot } = await enter(1);
  assert.ok(snapshot);
  for (const bad of [String(MAX_PARTS), String(start - 1), String(HOUSE_LIMIT), '065536', '+65536', '65536.0', '6e5']) {
    assert.equal(validPiece(bad), false);
    await assert.rejects(sync(id, 1, 1, { seq: 1, changes: [{ kind: 'break', ids: [bad] }] }),
      (e: unknown) => e instanceof RoomError && e.status === 400);
  }
  const word = start >>> 5;
  for (const houses of [[word], [word, -1], [word, 0], [word, 2 ** 32], [word, 1, word, 2],
    [word - 1, 1], [HOUSE_LIMIT >>> 5, 1], [word + .5, 1], [word, .5]]) {
    assert.equal(validSnapshot({ ...snapshot, houses }), false);
  }
});

test('Reflejo · solo games retain old saves and a large town collapse fits a compact local slot', t => {
  registerLayout([]);
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let raw = '';
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => key === slot ? raw : null,
    setItem: (key: string, value: string) => { if (key === slot) raw = value; },
  } });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  const saved = { avatar, pose, night: false, rain: true, bridge: 0, timer: 0, perk: '', broken: [0, 5, 27042],
    fleet: { outside: true, active: null, special: false, cars: [] } };
  assert.ok(checkpoint(saved));
  assert.equal(JSON.parse(raw).houses, undefined);
  assert.deepEqual(readBookmark()?.broken, saved.broken);
  const walls = Array.from({ length: 100000 }, (_, i) => start + i);
  const broken = [...saved.broken, ...walls, last];
  assert.ok(checkpoint({ ...saved, broken }));
  assert.ok(raw.length < 64000);
  assert.deepEqual(readBookmark()?.broken, broken);
  assert.equal(checkpoint({ ...saved, broken: [HOUSE_LIMIT] }), false);
  assert.deepEqual(readBookmark()?.broken, broken);
  raw = JSON.stringify({ ...JSON.parse(raw), houses: [start >>> 5, 0] });
  assert.equal(readBookmark(), undefined);
});
