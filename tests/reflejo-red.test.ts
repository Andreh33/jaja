import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from 'drizzle-kit/api';
import { reflejoRooms, reflejoSeats, reflejoMotion } from '../drizzle/schema';
import { createRoomService } from '../src/lib/reflejo-red/service';
import { createRoomHandler } from '../src/lib/reflejo-red/handler';
import { RoomError } from '../src/lib/reflejo-red/validation';
import { roomTables } from '../src/lib/reflejo-red/schema';
import { Changes, readWorld } from '../src/components/reflejo/network/changes';
import { ROOM_VERSION, type RoomReply } from '../src/components/reflejo/network/wire';

const invite = 'e'.repeat(48);
const pose = { x: 0, y: 1.65, z: 8, yaw: Math.PI, pitch: 0, action: 0 };
const avatar = { kind: 2, color: 3 };
const guest = (i: number) => ({
  token: i.toString(16).padStart(64, '0'),
  connection: i.toString(16).padStart(24, '0'),
  ip: '192.0.2.1',
});
function entrance(i: number, action = 'join') {
  return { action, invite, pose, avatar, rtc: true, connection: guest(i).connection };
}

function fixture(t: { after(f: () => void): void }) {
  // Explicit local databases only. Do not import the application's production db.
  const client = createClient({ url: ':memory:' });
  t.after(() => client.close());
  let now = 1_800_000_000_000;
  const service = createRoomService(client, () => now);
  const connect = (i: number, action = 'join') => service(entrance(i, action), guest(i)) as Promise<RoomReply>;
  const sync = (id: string, i: number, frame: number, options = {}) =>
    service({ action: 'sync', connection: guest(i).connection, id, revision: 0, frame, ...options }, guest(i)) as Promise<RoomReply>;
  const wait = (ms: number) => { now += ms; };
  return { service, connect, sync, wait, client };
}
const fails = (promise: Promise<unknown>, status: number) =>
  assert.rejects(promise, (e: unknown) => e instanceof RoomError && e.status === status);

test('Reflejo · private waiting room, concurrent fifth and sixth, owner leaves without stopping the room', async t => {
  const { connect, sync, service, client } = fixture(t);
  const room = await connect(1, 'create');
  assert.equal(room.peers.length, 1);
  assert.equal(room.peers[0].seat, 0);
  assert.deepEqual(readWorld(room), { revision: 0, version: ROOM_VERSION, bridge: 0, broken: [] });
  assert.equal((await connect(1, 'create')).playerId, room.playerId);
  assert.equal((await connect(1)).peers.length, 1);
  const joined = await Promise.allSettled([2, 3, 4, 5, 6].map(i => connect(i)));
  assert.equal(joined.filter(r => r.status === 'fulfilled').length, 4);
  const rejected = joined.findIndex(r => r.status === 'rejected');
  assert.ok(rejected >= 0);
  assert.equal((joined[rejected] as PromiseRejectedResult).reason.status, 409);
  const state = await sync(room.id, 1, 1);
  assert.deepEqual(state.peers.map(s => s.seat), [0, 1, 2, 3, 4]);
  assert.equal(new Set(state.peers.map(s => s.id)).size, 5);
  assert.equal(state.snapshot, undefined);
  const persisted = await client.execute('SELECT * FROM reflejo_seats');
  assert.ok(!JSON.stringify(persisted.rows).includes(guest(1).token));
  assert.ok(!JSON.stringify(persisted.rows).includes(guest(1).ip));
  assert.ok(!JSON.stringify(state).includes(invite));
  await service({ action: 'leave', id: room.id, connection: guest(1).connection }, guest(1));
  assert.equal((await connect(rejected + 2)).peers.length, 5);
  await fails(sync(room.id, 1, 2), 410);
});

test('Reflejo · merges changes concurrently, deduplicates retries after repair, sends current bridge to a late arrival', async t => {
  const { connect, sync } = fixture(t);
  const { id } = await connect(1, 'create');
  await connect(2);
  const first = { command: { seq: 1, changes: [{ kind: 'break', ids: ['0','31','32','63','8191','8192','32767'] }] } };
  const second = { command: { seq: 1, changes: [{ kind: 'break', ids: ['24','33'] }, { kind: 'bridge', value: 0.75 }] } };
  await Promise.all([sync(id, 1, 1, first), sync(id, 2, 1, second)]);
  const ready = await sync(id, 1, 2);
  assert.equal(ready.seq, 1);
  assert.equal(ready.revision, 2);
  assert.deepEqual(readWorld(ready)?.broken, ['0','24','31','32','33','63','8191','8192','32767']);
  await sync(id, 2, 2, { command: { seq: 2, changes: [{ kind: 'repair', ids: ['31','32'] }] } });
  assert.equal((await sync(id, 1, 3, first)).revision, 3);
  assert.deepEqual(readWorld(await connect(3)), {
    version: ROOM_VERSION, revision: 3, broken: ['0','24','33','63','8191','8192','32767'], bridge: 0.75, bridgePosition: 0,
  });
  const clean = await sync(id, 1, 4, { revision: 3 });
  assert.equal(clean.snapshot, undefined);
  await fails(sync(id, 1, 5, { command: { seq: 3, changes: [{ kind: 'bridge', value: 1 }] } }), 409);
});

test('Reflejo · covers every bit and 256 sparse updates per request including bit 31', async t => {
  const { connect, sync } = fixture(t);
  const { id } = await connect(1, 'create');
  const ids = Array.from({ length: 256 }, (_, i) => String(i * 128 + 127));
  const result = await sync(id, 1, 1, { command: { seq: 1, changes: [{ kind: 'break', ids }] } });
  assert.deepEqual(readWorld(result)?.broken, ids);
  const queue = new Changes();
  const all = Array.from({ length: 32768 }, (_, i) => String(i));
  queue.push({ kind: 'break', ids: all });
  queue.push({ kind: 'bridge', value: 1 });
  queue.push({ kind: 'repair', ids: ['12'] });
  let seq = 1;
  let latest = result;
  while (queue.waiting) {
    const command = queue.command(seq);
    assert.ok(command);
    assert.equal(queue.command(seq), command);
    latest = await sync(id, 1, seq + 1, { command });
    seq = latest.seq;
    queue.ack(seq);
    assert.ok(seq <= 129);
  }
  assert.equal(seq, 129);
  assert.equal(readWorld(latest)?.bridge, 1);
  assert.deepEqual(readWorld(latest)?.broken, all.filter(part => part !== '12'));
});

test('Reflejo · departing connections cannot reclaim a resumed seat and its 45-second clock is strict', async t => {
  const { connect, service, sync, wait } = fixture(t);
  const { id } = await connect(1, 'create');
  const user = await connect(2);
  const first = guest(2);
  const next = guest(20).connection;
  await service({ action: 'pause', id, connection: first.connection, frame: 1 }, first);
  assert.equal((await sync(id, 1, 1)).peers[1].online, false);
  wait(44_999);
  const resume = { action: 'resume', id, connection: next, previous: first.connection, rtc: false };
  const returned = await service(resume, first) as RoomReply;
  assert.equal(returned.playerId, user.playerId);
  assert.equal(returned.peers[1].online, true);
  assert.equal(returned.peers[1].rtc, false);
  await fails(sync(id, 2, 5), 410);
  await service({ action: 'leave', id, connection: first.connection }, first);
  await sync(id, 2, 1, { connection: next });
  wait(45_000);
  await fails(service({ ...resume, previous: next, connection: guest(21).connection }, first), 410);
  await fails(connect(3), 410);
});

test('Reflejo · schema creation is repeatable and clean-up is confined to the room tables', async t => {
  const { connect, wait, client } = fixture(t);
  const file = readFileSync('scripts/sql/reflejo.sql', 'utf8');
  assert.deepEqual(file.replaceAll('\r\n', '\n').split(';').map(s => s.trim()).filter(Boolean), roomTables);
  await client.executeMultiple(file);
  await client.executeMultiple(file);
  const generated = await generateSQLiteMigration(
    await generateSQLiteDrizzleJson({}), await generateSQLiteDrizzleJson({ reflejoRooms, reflejoSeats, reflejoMotion }),
  );
  const reference = createClient({ url: ':memory:' });
  t.after(() => reference.close());
  for (const statement of generated) await reference.execute(statement);
  for (const table of ['reflejo_rooms', 'reflejo_seats', 'reflejo_motion']) {
    const query = 'PRAGMA table_info(' + table + ')';
    const columns = (await client.execute(query)).rows;
    assert.deepEqual(columns, (await reference.execute(query)).rows);
  }
  await client.execute('CREATE TABLE unrelated (value TEXT)');
  await client.execute("INSERT INTO unrelated VALUES ('still here')");
  const { id } = await connect(1, 'create');
  wait(7200000);
  const another = await connect(2, 'create');
  assert.equal(another.id, id);
  assert.equal((await client.execute('SELECT COUNT(*) AS n FROM reflejo_seats')).rows[0].n, 1);
  assert.equal((await client.execute('SELECT value FROM unrelated')).rows[0].value, 'still here');
});

test('Reflejo · idle polls never reserve a seat or advertise local signals to another network', async t => {
  const { connect, service, wait, sync } = fixture(t);
  const room = await connect(1, 'create');
  await service(entrance(2), { ...guest(2), ip: '192.0.2.2' });
  await connect(3);
  const peek = () => service({
    action: 'peek', id: room.id, connection: guest(1).connection, revision: 0,
  }, guest(1)) as Promise<RoomReply>;
  wait(3100);
  const first = await peek();
  assert.equal(first.heldUntil, room.heldUntil);
  assert.deepEqual(first.peers.map(peer => peer.rtc), [true, false, true]);
  wait(41_899);
  await sync(room.id, 3, 1);
  assert.equal((await peek()).heldUntil, room.heldUntil);
  wait(1);
  await fails(peek(), 410);
});

test('Reflejo · a stale pause cannot hide a moving avatar, final repair persists for later arrivals', async t => {
  const { connect, service, sync } = fixture(t);
  const { id } = await connect(1, 'create');
  await connect(2);
  await sync(id, 1, 3, {
    pose: { ...pose, x: 7 }, command: { seq: 1, changes: [{ kind: 'break', ids: ['0','27'] }] },
  });
  const credentials = { id, connection: guest(1).connection };
  await service({ ...credentials, action: 'pause', frame: 2, pose }, guest(1));
  const state = await sync(id, 2, 1);
  assert.ok(state.peers[0].online);
  assert.equal(state.peers[0].pose.x, 7);
  await service({ ...credentials, action: 'leave', frame: 4, command: {
    seq: 2, changes: [{ kind: 'repair', ids: ['27'] }],
  } }, guest(1));
  assert.deepEqual(readWorld(await connect(3))?.broken, ['0']);
});

test('Reflejo · HTTP guards enforce same origin, version, body size, finite pose and canonical IDs', async t => {
  const { client } = fixture(t);
  const handle = createRoomHandler(client);
  const origin = 'http://127.0.0.1:3028';
  const request = (body: object, extra = {}) => handle(new Request(origin + '/api/distrito/sala', {
    method: 'POST', headers: {
      origin, 'content-type': 'application/json', 'x-reflejo-version': ROOM_VERSION,
      authorization: 'Bearer ' + guest(9).token, ...extra,
    }, body: JSON.stringify(body),
  }));
  const start = entrance(9, 'create');
  assert.equal((await request(start, { origin: 'https://example.com' })).status, 403);
  assert.equal((await request(start, { 'x-reflejo-version': 'old' })).status, 409);
  assert.equal((await request(start, { authorization: '' })).status, 401);
  assert.equal((await request(start, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await request({ ...start, padding: 'x'.repeat(41000) })).status, 413);
  assert.equal((await request({ ...start, avatar: { ...avatar, color: 8 } })).status, 400);
  const response = await request(start);
  assert.equal(response.status, 201);
  const { id } = await response.json();
  const check = { action: 'sync', id, connection: guest(9).connection, revision: 0, frame: 1 };
  for (const bad of ['00','-1','1.0','+12','32768','09999','hello']) {
    assert.equal((await request({ ...check, command: { seq: 1, changes: [{ kind: 'break', ids: [bad] }] } })).status, 400);
  }
  assert.equal((await request({ ...check, pose: { ...pose, action: 256 } })).status, 400);
  assert.equal((await request({ ...check, pose: { ...pose, x: -600, y: 180, z: 600 } })).status, 200);
  for (const bad of [{x:-12450.01},{y:180.01},{z:600.01}]) {
    assert.equal((await request({ ...check, pose: { ...pose, ...bad } })).status, 400);
  }
  assert.equal((await request({ ...check, signals: { [guest(10).connection]: {
    type: 'offer', call: guest(11).connection, to: guest(12).connection, sdp: 'v=0\r\nm=audio 9\r\n',
  } } })).status, 400);
});

test('Reflejo · deployments with incompatible layouts cannot enter, apply changes, revive or remove a seat', async t => {
  const { client, service, connect } = fixture(t);
  const old = 'reflejo2';
  assert.notEqual(ROOM_VERSION, old);
  const layout = 'fb4e6f760da2de3e';
  const user = { ...guest(1), layout };
  const stranger = { ...user, layout: 'f0123456789abcde' };
  const room = await service(entrance(1, 'create'), user) as RoomReply;
  assert.equal(room.layout, layout);
  const auth = { id: room.id, connection: user.connection };
  const command = { seq: 1, changes: [{ kind: 'bridge', value: 1 }, { kind: 'break', ids: ['1'] }] };
  const peek = { action: 'peek', ...auth, revision: 0 };
  const sync = { ...peek, action: 'sync', frame: 1, command };
  const resume = { action: 'resume', id: room.id, connection: guest(99).connection, previous: auth.connection, rtc: true };
  for (const invalid of ['', 'abcdef0123456789']) {
    await fails(service(entrance(2), { ...guest(2), layout: invalid }), 409);
  }
  await fails(service(entrance(2), { ...guest(2), layout: 'not a signature' }), 400);
  for (const request of [sync, peek, resume]) await fails(service(request, stranger), 409);
  for (const action of ['pause', 'leave']) await service({ ...auth, action, frame: 2, command }, stranger);
  const valid = await service(peek, user) as RoomReply;
  assert.equal(valid.peers.length, 1);
  assert.ok(valid.peers[0].online);
  assert.equal(valid.revision, 0);
  await client.execute({ sql: 'UPDATE reflejo_rooms SET version=? WHERE id=?', args: [old, room.id] });
  await fails(connect(2), 409);
  for (const request of [sync, peek, resume]) await fails(service(request, guest(1)), 409);
  assert.equal(readWorld({ ...room, version: old as typeof ROOM_VERSION }), undefined);
  for (const damage of [[1], Array(1024).fill(-1), Array(1024).fill(2 ** 32), Array(1024).fill(null)]) {
    assert.equal(readWorld({ ...room, snapshot: { bridge: 0, damage } }), undefined);
  }
});

test('Reflejo · timeline is limited and ordered, hidden from the sender and restarted on a new connection', async t => {
  const { service, connect, sync } = fixture(t);
  const { id } = await connect(1, 'create');
  await connect(2);
  const sample = [1450, 3, 0, 8, 0, .1, 8];
  const trace = { at: 1600, frames: [sample] };
  const move = { pose: { ...pose, x: 4 }, trace };
  const owner = await sync(id, 1, 1, move);
  assert.equal(owner.peers[0].trace, undefined);
  const seen = await sync(id, 2, 1);
  assert.deepEqual(seen.peers[0].trace, trace);
  assert.deepEqual(seen.peers[0].pose, move.pose);
  await sync(id, 1, 2, { pose, trace: { at: 1900, frames: [] } });
  await sync(id, 1, 1, move);
  assert.equal((await sync(id, 2, 2)).peers[0].trace?.at, 1900);
  for (const frames of [[sample, sample], [[1600, ...sample.slice(1)]], [[1, ...sample.slice(1)]],
    [[1450, -12451, ...sample.slice(2)]], [[...sample.slice(0, 6), 256]],
    Array.from({ length: 11 }, (_, i) => [1200 + i, ...sample.slice(1)])]) {
    await fails(sync(id, 1, 3, { pose, trace: { ...trace, frames } }), 400);
  }
  await service({ action: 'resume', id, connection: guest(19).connection, previous: guest(1).connection, rtc: true }, guest(1));
  assert.equal((await sync(id, 2, 3)).peers[0].trace, undefined);
});


test('Reflejo · bridge keeps its trajectory on late join, quick reversal, retry and departure', async t => {
  const { connect, sync, service, client, wait } = fixture(t);
  const { id } = await connect(1, 'create');
  const move = (value: number, seq: number) => ({ command: { seq, changes: [{ kind: 'bridge', value }] } });
  const first = await sync(id, 1, 1, move(1, 1));
  assert.equal(readWorld(first)?.bridgePosition, 0);
  assert.equal(readWorld(first, 100)?.bridgePosition, .062);
  await sync(id, 1, 2, move(1, 1));
  wait(500);
  assert.equal(readWorld(await connect(2))?.bridgePosition, .31);
  await sync(id, 1, 3, move(1, 2));
  wait(500);
  const reversed = await sync(id, 2, 1, move(0, 1));
  assert.equal(readWorld(reversed)?.bridgePosition, .62);
  assert.equal(readWorld(reversed)?.bridge, 0);
  wait(500);
  await sync(id, 1, 4, move(1, 2));
  const midway = await connect(3);
  assert.equal(readWorld(midway)?.bridgePosition, .31);
  assert.equal(readWorld(midway, 510)?.bridgePosition, undefined);
  wait(500);
  assert.equal(readWorld(await connect(4))?.bridgePosition, undefined);
  for (const i of [1,2,3,4]) {
    await service({ action: 'leave', id, connection: guest(i).connection }, guest(i));
  }
  assert.equal((await client.execute('SELECT COUNT(*) AS n FROM reflejo_motion')).rows[0].n, 0);
});

test('Reflejo · opposite cranes commute with bridge and breakage, retries leave other arms untouched', async t => {
  const { connect, sync, service } = fixture(t);
  const { id } = await connect(1, 'create');
  await connect(2);
  const a = { kind: 'crane', id: 'oeste', turn: -1, hoist: .73 };
  const b = { kind: 'crane', id: 'este', turn: .23, hoist: -1 };
  const first = { command: { seq: 1, changes: [a, { kind: 'break', ids: ['0','31'] }] } };
  const second = { command: { seq: 1, changes: [b, { kind: 'bridge', value: 1 }] } };
  await Promise.all([sync(id, 1, 1, first), sync(id, 2, 1, second)]);
  const world = readWorld(await connect(3));
  assert.deepEqual(world?.cranes, { oeste: { turn: -1, hoist: .73 }, este: { turn: .23, hoist: -1 } });
  assert.deepEqual(world?.broken, ['0','31']);
  assert.equal(world?.bridge, 1);
  const third = { command: { seq: 2, changes: [{ ...a, turn: 0, hoist: 0 }] } };
  await sync(id, 2, 2, third);
  await sync(id, 1, 3, first);
  const after = readWorld(await connect(4));
  assert.deepEqual(after?.cranes, { oeste: { turn: 0, hoist: 0 }, este: { turn: .23, hoist: -1 } });
  assert.equal(after?.revision, 3);
  const both = [{ ...a, turn: .55 }, { ...b, hoist: .45 }];
  await service({ action: 'leave', id, frame: 4, connection: guest(1).connection, command: {
    seq: 2, changes: [...both, { kind: 'break', ids: ['32'] }, { kind: 'repair', ids: ['31'] }, { kind: 'bridge', value: 0 }],
  } }, guest(1));
  const final = readWorld(await connect(5));
  assert.deepEqual(final?.cranes, { oeste: { turn: .55, hoist: .73 }, este: { turn: .23, hoist: .45 } });
  assert.equal(final?.bridge, 0);
  assert.deepEqual(final?.broken, ['0','32']);
  for (const invalid of [{ turn: -1.01 }, { hoist: 1.01 }, { id: 'west' }, { turn: null }]) {
    await fails(sync(id, 2, 3, { command: { seq: 3, changes: [{ ...a, ...invalid }] } }), 400);
  }
});

test('Reflejo · one driver per car and one car per driver, stolen state and expired leases rejected', async t => {
  const { connect, sync, service, wait } = fixture(t);
  const a = await connect(1, 'create');
  const { id } = a;
  const b = await connect(2);
  const car = { id: 21, x: 7, y: 1.1, z: 8, yaw: .1, speed: 0, steer: 0, lights: 0 };
  const action = (kind: string, tick: number, patch = {}) => ({ drive: { car: { ...car, ...patch }, kind, tick } });
  const take = action('take', 1);
  const [first, second] = await Promise.all([sync(id, 1, 1, take), sync(id, 2, 1, take)]);
  const driver = first.vehicles![0].driver;
  assert.equal(second.vehicles![0].driver, driver);
  const i = driver === a.playerId ? 1 : 2;
  const j = i === 1 ? 2 : 1;
  assert.equal((await sync(id, i, 2, action('take', 2, { id: 110 }))).vehicles?.length, 1);
  const stolen = await sync(id, j, 2, action('drive', 2, { x: 501 }));
  assert.equal(stolen.vehicles![0].x, 7);
  await sync(id, i, 5, action('drive', 50, { x: 101, speed: -13.6, lights: 7 }));
  await sync(id, i, 4, action('park', 40, { x: 301 }));
  const late = await connect(3);
  assert.equal(late.vehicles![0].x, 101);
  assert.equal(late.vehicles![0].speed, -13.6);
  wait(6999);
  assert.equal((await sync(id, j, 3, take)).vehicles![0].driver, driver);
  wait(1);
  const expired = await sync(id, i, 6, action('drive', 51, { x: 61 }));
  assert.equal(expired.vehicles![0].driver, null);
  assert.equal(expired.vehicles![0].speed, 0);
  assert.equal(expired.vehicles![0].lights, 1);
  const acquired = await sync(id, j, 4, take);
  assert.equal(acquired.vehicles![0].driver, i === 1 ? b.playerId : a.playerId);
  assert.equal(acquired.vehicles![0].x, 101);
  await service({ action: 'leave', connection: guest(j).connection, id }, guest(j));
  const parked = (await sync(id, i, 7)).vehicles![0];
  assert.equal(parked.driver, null);
  assert.equal(parked.x, 101);
  for (const bad of [{ id: 32768 }, { speed: -23 }, { lights: 16 }, { steer: -1.1 }]) {
    await fails(sync(id, i, 8, action('take', 70, bad)), 400);
  }
});

test('Reflejo · traffic becomes persistent on first use, keeping damage on park, theft and lease expiry', async t => {
  const { connect, sync, wait } = fixture(t);
  const a = await connect(1, 'create');
  const b = await connect(2);
  assert.equal(a.vehicles, undefined);
  const car = { id: 32007, x: -18, y: .29, z: 92, yaw: .47, speed: 0, steer: 0, lights: 0 };
  const action = (kind: string, tick: number, patch = {}) => ({ drive: { car: { ...car, ...patch }, kind, tick } });
  const first = await sync(a.id, 1, 1, action('take', 1));
  assert.equal(first.vehicles![0].driver, a.playerId);
  const position = { x: 8, y: .61, z: -140, yaw: 2.98 };
  await sync(a.id, 1, 2, action('drive', 2, { ...position, damage: .43, speed: 5 }));
  assert.equal((await sync(a.id, 2, 1)).vehicles![0].damage, .43);
  const failed = await sync(a.id, 1, 3, action('drive', 3, { ...position, damage: 1 }));
  assert.equal(failed.vehicles![0].damage, 1);
  // A legacy parking command which omits damage is not a repair.
  const exit = await sync(a.id, 1, 4, action('park', 4, position));
  const parked = exit.vehicles![0];
  assert.equal(parked.damage, 1);
  assert.equal(parked.driver, null);
  const second = await sync(a.id, 2, 2, action('take', 2, { x: -180, damage: 0 }));
  assert.deepEqual(second.vehicles![0], { ...parked, driver: b.playerId, tick: 2, lease: 7000 });
  const attack = await sync(a.id, 1, 5, action('drive', 5, { damage: 0 }));
  assert.equal(attack.vehicles![0].damage, 1);
  const late = await connect(3);
  assert.equal(late.vehicles![0].damage, 1);
  const stale = await sync(a.id, 2, 3, action('drive', 3, { ...position, damage: .4 }));
  assert.equal(stale.vehicles![0].damage, 1);
  const coalesced = action('drive', 4, { ...position, damage: .12 });
  const afterRepair = await sync(a.id, 2, 4, { drive: { ...coalesced.drive, repaired: true } });
  assert.equal(afterRepair.vehicles![0].damage, .12);
  await sync(a.id, 2, 5, action('drive', 5, { ...position, damage: 0 }));
  assert.equal((await sync(a.id, 1, 6)).vehicles![0].damage, 0);
  await sync(a.id, 2, 6, action('drive', 6, { ...position, damage: .77, speed: 19 }));
  wait(7001);
  const expiry = (await sync(a.id, 3, 1, action('take', 1))).vehicles![0];
  assert.equal(expiry.damage, .77);
  assert.equal(expiry.driver, late.playerId);
  assert.equal(expiry.speed, 0);
  assert.equal(expiry.x, position.x);
  for (const damage of [1.01, -.001, '0', null, NaN]) {
    await fails(sync(a.id, 3, 2, action('drive', 2, { damage })), 400);
  }
});

test('Reflejo · all traffic and authored vehicles fit in a room with their real, stable collider IDs', async t => {
  const { connect, sync, wait } = fixture(t);
  const { id } = await connect(1, 'create');
  const { district } = await import('../src/components/reflejo/expansion');
  const { works } = await import('../src/components/reflejo/ground');
  const { trafficParts } = await import('../src/components/reflejo/traffic/route');
  const parts = [...district().parts, ...works(), ...trafficParts()];
  const cars = parts.map((part, id) => ({ part, id })).filter(o => o.part.automobile);
  assert.deepEqual(cars.filter(o => o.part.traffic !== undefined).map(o => o.part.traffic), Array.from({length: 13}, (_, k) => k));
  assert.ok(cars.length >= 15);
  for (let k = 0; k < cars.length; k++) {
    const { id: index, part } = cars[k];
    const car = { id: index, x: part.x, y: part.y, z: part.z, yaw: part.ry ?? 0, speed: 0, steer: 0, lights: 0 };
    const tick = k * 2 + 1;
    await sync(id, 1, tick, { drive: { kind: 'take', car, tick } });
    wait(380);
    await sync(id, 1, tick + 1, { drive: { kind: 'park', car: { ...car, damage: k / cars.length }, tick: tick + 1 } });
    wait(380);
  }
  const fleet = (await connect(2)).vehicles!;
  assert.equal(fleet.length, cars.length);
  for (const entry of fleet) {
    assert.equal(entry.damage, cars.findIndex(o => o.id === entry.id) / cars.length);
    assert.equal(entry.driver, null);
  }
});

test('Reflejo · crane payload is unique, persistent and released on repair or drop', async t => {
  const { connect, sync } = fixture(t);
  const { id } = await connect(1, 'create');
  await connect(2);
  const issue = async (seq: number, changes: unknown[]) =>
    readWorld(await sync(id, 1, seq, { command: { seq, changes } }));
  const arm = { kind: 'crane', id: 'oeste', turn: .5, hoist: .7 };
  const full = { ...arm, load: 32767 };
  const east = { ...arm, id: 'este', load: 0 };
  assert.equal((await issue(1, [full]))?.cranes?.oeste?.load, undefined);
  const lifted = await issue(2, [full, east, { kind: 'break', ids: ['0','32767'] }]);
  assert.equal(lifted?.cranes?.oeste?.load, 32767);
  assert.equal(lifted?.cranes?.este?.load, 0);
  assert.deepEqual(readWorld(await connect(3))?.cranes, lifted?.cranes);
  const conflict = await issue(3, [{ ...full, id: 'este' }]);
  assert.equal(conflict?.cranes?.oeste?.load, 32767);
  assert.equal(conflict?.cranes?.este?.load, undefined);
  const restored = readWorld(await sync(id, 2, 1, {
    command: { seq: 1, changes: [{ kind: 'repair', ids: ['32767'] }] },
  }));
  assert.deepEqual(restored?.broken, ['0']);
  assert.deepEqual(restored?.cranes?.oeste, { turn: .5, hoist: .7 });
  const stale = await issue(4, [full]);
  assert.equal(stale?.cranes?.oeste?.load, undefined);
  const holding = await issue(5, [{ ...full, load: 0 }]);
  assert.equal(holding?.cranes?.oeste?.load, 0);
  const dropped = await issue(6, [arm]);
  assert.equal(dropped?.cranes?.oeste?.load, undefined);
  assert.deepEqual(dropped?.broken, ['0']);
  await issue(5, [{ ...full, load: 0 }]);
  assert.deepEqual(readWorld(await connect(4))?.cranes, dropped?.cranes);
  for (const load of [-1, 32768, 0.3, null, '32']) {
    await fails(sync(id, 2, 2, { command: { seq: 2, changes: [{ ...arm, load }] } }), 400);
  }
});

test('Reflejo · magnet release preserves throw impulse, pause or leave frees only that seat', async t => {
  const { connect, sync, service } = fixture(t);
  const { id } = await connect(1, 'create');
  await connect(2);
  await connect(3);
  const arm = { kind: 'crane', id: 'oeste', turn: .5, hoist: .7 };
  const full = { ...arm, load: 31 };
  const east = { ...arm, id: 'este', load: 32 };
  const issue = async (slot: number, seq: number, changes: unknown[]) =>
    readWorld(await sync(id, slot, seq, { command: { seq, changes } }));
  await issue(1, 1, [full, { kind: 'break', ids: ['31', '32'] }]);
  await issue(2, 1, [east]);
  const fly = await issue(1, 2, [{ ...arm, throw: true, spin: -.42 }]);
  assert.deepEqual(fly?.cranes?.oeste, { turn: .5, hoist: .7, throw: true, spin: -.42 });
  const held = await issue(1, 3, [{ ...arm, turn: .65 }]);
  assert.equal(held?.cranes?.oeste?.throw, true);
  assert.equal(held?.cranes?.oeste?.spin, -.42);
  const second = await issue(1, 4, [full]);
  assert.deepEqual(second?.cranes?.oeste, { turn: .5, hoist: .7, load: 31 });
  const idle = (frame: number) => service({ action: 'pause', id, frame, connection: guest(1).connection }, guest(1));
  await idle(2);
  const running = readWorld(await sync(id, 3, 1));
  assert.equal(running?.cranes?.oeste?.load, 31);
  assert.equal(running?.cranes?.este?.load, 32);
  await idle(5);
  const paused = readWorld(await sync(id, 3, 2));
  assert.equal(paused?.cranes?.oeste?.load, undefined);
  assert.equal(paused?.cranes?.este?.load, 32);
  await service({ action: 'leave', id, connection: guest(2).connection }, guest(2));
  const final = readWorld(await sync(id, 3, 3));
  assert.equal(final?.cranes?.este?.load, undefined);
  assert.deepEqual(final?.broken, ['31', '32']);
  assert.equal(final?.revision, 7);
  for (const invalid of [{ spin: -1.01 }, { throw: 'true' }, { spin: 0, load: 31 }]) {
    await fails(sync(id, 3, 4, { command: { seq: 1, changes: [{ ...arm, ...invalid }] } }), 400);
  }
});

function army(tick = 1, match = 420) {
  return {
    tick, match, round: 7, pending: 6, wait: 0, kills: 42, health: 99,
    units: Array.from({ length: 32 }, (_, id) => [id, 1200, 40, -700, 160, -80, 320, 95, 2, 0, 0, 0]),
    ack: [0,0,0,0,0],
  };
}
const event = (seq: number) => ({ seq, match: 420, gun: 3, x: 1200, y: 80, z: -700, hits: [[0, 220],[6,30]] });

test('Reflejo · one squad leader, authenticated shots, late join and independent city revision', async t => {
  const { connect, sync, service } = fixture(t);
  const { id } = await connect(1, 'create');
  await connect(2);
  const start = { squad: { previous: 0, state: army() } };
  assert.equal((await sync(id, 2, 1, start)).squad, undefined);
  const opened = await sync(id, 1, 1, start);
  assert.deepEqual(opened.squad, { host: 0, state: army(), events: [] });
  assert.equal(opened.revision, 0);
  const hits = { previous: 420, events: [event(1),event(2)] };
  const attack = await sync(id, 2, 2, { squad: hits, command: { seq: 1, changes: [
    { kind: 'break', ids: ['33'] }, { kind: 'crane', id: 'este', turn: .3, hoist: .5, load: 33 },
  ] } });
  assert.equal(attack.revision, 1);
  assert.equal(attack.squad?.events.length, 2);
  await sync(id, 2, 3, { squad: hits });
  const denied = await sync(id, 2, 4, { squad: { previous: 420, state: null }, pose: { ...pose, x: 2 } });
  assert.deepEqual(denied.squad?.state, army());
  const late = await connect(3);
  assert.deepEqual(late.squad?.events, hits.events.map(event => ({ seat: 1, event })));
  assert.deepEqual(late.peers[1].pose, { ...pose, x: 2 });
  assert.deepEqual(late.snapshot?.cranes, { este: { turn: .3, hoist: .5, load: 33 } });
  assert.deepEqual(readWorld(late)?.broken, ['33']);
  await sync(id, 1, 2, { squad: { previous: 420, state: army(3) } });
  assert.equal((await sync(id, 1, 3, { squad: { previous: 420, state: army(2) } })).squad?.state?.tick, 3);
  await service({ action: 'pause', id, frame: 4, connection: guest(1).connection }, guest(1));
  const handed = await sync(id, 2, 5, { squad: { previous: 420, state: army(4) } });
  assert.equal(handed.squad?.host, 1);
  assert.equal(handed.squad?.state?.tick, 4);
  const resumed = await sync(id, 1, 5, { pose });
  assert.deepEqual(resumed.squad, { ...handed.squad, host: 0 });
  const restart = await sync(id, 1, 6, { squad: { previous: 420, state: army(1, 777) } });
  assert.deepEqual(restart.squad?.events, []);
  const stale = await sync(id, 1, 7, { squad: { previous: 420, state: null } });
  assert.equal(stale.squad?.state?.match, 777);
  const ended = await sync(id, 1, 8, { squad: { previous: 777, state: null }, revision: 0 });
  assert.equal(ended.squad, undefined);
  assert.equal(ended.revision, 1);
  assert.deepEqual(ended.snapshot?.cranes, late.snapshot?.cranes);
});

test('Reflejo · reject duplicate units, impossible coordinates, forged seats and oversized hit streams', async t => {
  const { connect, sync } = fixture(t);
  const { id } = await connect(1, 'create');
  const malformed = [
    { state: { ...army(), units: [army().units[0],army().units[0]] } },
    { state: { ...army(), units: [...army().units, army().units[0]] } },
    { state: { ...army(), ack: [0,0,0,-1,0] } },
    { state: { ...army(), units: [[1,1900001,0,0,0,0,0,0,0,0,0,0]] } },
    { events: [{ ...event(1), seat: 3 }] },
    { events: [{ ...event(1), hits: [[1,5001]] }] },
    { events: [event(2),event(1)] },
    { events: Array.from({ length: 13 }, (_, i) => event(i+1)) },
    { events: [{ ...event(1), match: 421 }] },
  ];
  for (const invalid of malformed) await fails(sync(id, 1, 1, { squad: { previous: 420, ...invalid } }), 400);
  const room = await sync(id, 1, 1, { squad: { previous: 0, state: army() } });
  assert.equal(room.squad?.state?.match, 420);
});

test('Reflejo · last 16 impacts survive loss, reload, late joins, crane control and concurrent players', async t => {
  const { connect, sync } = fixture(t);
  const { id } = await connect(1,'create');
  await connect(2);
  const changes = new Changes();
  const strike = (key: number) => ({
    key, x: key + .25, y: 0, z: 8, power: .7, kind: key % 3 === 0 ? 'repair' as const : 'hand' as const,
  });
  const put = (key: number) => changes.push({ kind: 'strike', strike: strike(key) });
  for (let i=1;i<=19;i++) put(i);
  put(19);
  changes.push({ kind: 'crane', id: 'este', turn: .18, hoist: .7 });
  changes.push({ kind: 'break', ids: ['31'] });
  const command = changes.command(0);
  assert.equal(command?.changes.length,18);
  const first = await sync(id,1,1,{ command, squad: { previous: 0, state: army() } });
  assert.equal(first.squad?.state?.match,420);
  assert.deepEqual(first.snapshot?.cranes,{ este: { turn:.18,hoist:.7 } });
  assert.deepEqual(first.snapshot?.impacts,Array.from({ length: 16 },(_,i)=>strike(i+4)));
  const retry = await sync(id,1,2,{ command });
  assert.deepEqual(retry.snapshot,first.snapshot);
  put(20);
  const restored = new Changes();
  restored.restore(changes.save(),1);
  assert.deepEqual(restored.overlay(readWorld(first)!).impacts,Array.from({length:16},(_,i)=>strike(i+5)));
  await sync(id,1,3,{ command: restored.command(1) });
  const rocket = { kind: 'strike', strike: { ...strike(21), kind: 'rocket' } };
  const last = await sync(id,2,1,{ command: { seq: 1, changes: [rocket] } });
  assert.equal(last.revision,3);
  assert.deepEqual(last.snapshot?.impacts?.slice(-2),[strike(20),rocket.strike]);
  assert.deepEqual(last.snapshot?.impacts?.[0],strike(6));
  const joining = await connect(3);
  assert.deepEqual(readWorld(joining)?.impacts,last.snapshot?.impacts);
  assert.equal(joining.squad?.state?.match,420);
  assert.deepEqual(joining.snapshot?.cranes,first.snapshot?.cranes);
  assert.deepEqual(readWorld(joining)?.broken,['31']);
  assert.equal((await sync(id,3,1,{ revision:3 })).snapshot,undefined);
  for (const bad of [{ key:0 },{ power:1.1 },{ kind:'arm' },{ x:18651 }]) {
    const invalid = { ...rocket, strike: { ...rocket.strike, ...bad } };
    await fails(sync(id,3,2,{command:{seq:1,changes:[invalid]}}),400);
  }
  await fails(sync(id,3,3,{command:{seq:1,changes:[rocket,rocket]}}),400);
});

test('Reflejo · shared sky preserves independent concurrent switches, launch events go to peers only, once, and expire', async t => {
  const { service, connect, sync, wait } = fixture(t);
  const a = await service({...entrance(1,'create'),sky:{night:true,rain:false}},guest(1)) as RoomReply;
  const { id } = a;
  const b = await connect(2);
  assert.deepEqual(readWorld(b)?.sky,{night:true,rain:false});
  const h={id:129,x:1,y:.3,z:-2,yaw:2,vx:2,vy:7,vz:3,dx:0,dy:.6,dz:.1};
  const command = (seq:number, sky:object, hit=h) => ({command:{seq,changes:[{kind:'sky',sky},{kind:'crowd',hits:[hit]}]}});
  await Promise.all([sync(id,1,1,command(1,{night:false})),sync(id,2,1,command(1,{rain:true},{...h,id:0}))]);
  const first=await sync(id,1,2,command(1,{night:true}));
  const second=await sync(id,2,2);
  assert.deepEqual(readWorld(first)?.sky,{night:false,rain:true});
  assert.deepEqual(readWorld(first)?.volleys,[{by:b.playerId,at:a.now,seq:1,hits:[{...h,id:0}]}]);
  assert.deepEqual(readWorld(second)?.volleys,[{by:a.playerId,at:a.now,seq:1,hits:[h]}]);
  const third=await connect(3);
  assert.deepEqual(readWorld(third)?.sky,{night:false,rain:true});
  assert.equal(readWorld(third)?.volleys,undefined);
  assert.equal(readWorld(third)?.cranes,undefined);
  await fails(sync(id,1,3,command(2,{night:1})),400);
  await fails(sync(id,1,3,command(2,{night:false},{...h,vx:200})),400);
  await fails(sync(id,1,3,command(2,{night:false},{...h,id:130})),400);
  wait(2500);
  assert.equal(readWorld(await sync(id,2,3))?.volleys,undefined);
});

test('Reflejo · a pending time change never undoes a remote shower, transient launches do not replay on reload', () => {
  const queue=new Changes();
  const sky={night:false,rain:true};
  const world={version:ROOM_VERSION,revision:1,bridge:0,broken:[],sky};
  queue.push({kind:'sky',sky:{night:true}});
  queue.push({kind:'crowd',hits:[{id:30,x:1,y:.3,z:-2,yaw:2,vx:2,vy:7,vz:3,dx:0,dy:.6,dz:.1}]});
  assert.equal(queue.command(0)?.changes.length,2);
  assert.deepEqual(queue.overlay(world).sky,{night:true,rain:true});
  queue.push({kind:'sky',sky:{rain:false}});
  const restored=new Changes();
  restored.restore(queue.save(),0);
  assert.deepEqual(restored.command(0)?.changes,[{kind:'sky',sky:{night:true,rain:false}}]);
});

test('Reflejo · las llaves solo bloquean para terceros mientras el propietario siga en sala', async t=>{
  const {connect,sync}=fixture(t);
  const {id,playerId}=await connect(1,'create');
  const b=await connect(2);
  const car={id:21,x:7,y:1.1,z:8,yaw:.1,speed:0,steer:0,lights:0};
  const action=(kind:string,tick:number,patch={})=>({drive:{kind,tick,car:{...car,...patch}}});
  await sync(id,1,1,action('take',1));
  const parked=await sync(id,1,2,action('park',2,{lockedBy:b.playerId,plate:'ANDRES'}));
  assert.equal(parked.vehicles![0].lockedBy,playerId);
  const locked=await sync(id,2,1,action('take',1));
  assert.equal(locked.vehicles![0].driver,null);
  assert.equal(locked.vehicles![0].plate,'ANDRES');
  assert.equal((await sync(id,1,3,action('take',3))).vehicles![0].driver,playerId);
  await sync(id,1,4,action('park',4,{plate:'ANDRES'}));
  assert.equal((await sync(id,2,2,action('take',2))).vehicles![0].driver,b.playerId);
  await fails(sync(id,2,3,action('drive',3,{plate:'XXXXYYYYZZ'})),400);
});
