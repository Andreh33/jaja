import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { generateSQLiteDrizzleJson, generateSQLiteMigration } from 'drizzle-kit/api';
import { reflejoRooms, reflejoSeats } from '../drizzle/schema';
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
    version: ROOM_VERSION, revision: 3, broken: ['0','24','33','63','8191','8192','32767'], bridge: 0.75,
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

test('Reflejo · schema creation is repeatable and clean-up is confined to the two room tables', async t => {
  const { connect, wait, client } = fixture(t);
  const file = readFileSync('scripts/sql/reflejo.sql', 'utf8');
  assert.deepEqual(file.split(';').map(s => s.trim()).filter(Boolean), roomTables);
  await client.executeMultiple(file);
  await client.executeMultiple(file);
  const generated = await generateSQLiteMigration(
    await generateSQLiteDrizzleJson({}), await generateSQLiteDrizzleJson({ reflejoRooms, reflejoSeats }),
  );
  const reference = createClient({ url: ':memory:' });
  t.after(() => reference.close());
  for (const statement of generated) await reference.execute(statement);
  for (const table of ['reflejo_rooms', 'reflejo_seats']) {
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
  for (const bad of [{x:-600.01},{y:180.01},{z:600.01}]) {
    assert.equal((await request({ ...check, pose: { ...pose, ...bad } })).status, 400);
  }
  assert.equal((await request({ ...check, signals: { [guest(10).connection]: {
    type: 'offer', call: guest(11).connection, to: guest(12).connection, sdp: 'v=0\r\nm=audio 9\r\n',
  } } })).status, 400);
});
