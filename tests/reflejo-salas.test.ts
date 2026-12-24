import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { createRoomHandler } from '../src/lib/reflejo-red/handler';
import { ROOM_VERSION, type RoomReply } from '../src/components/reflejo/network/wire';
import { inviteFromHash, inviteFromText, formatCode } from '../src/components/reflejo/network/invitations';

const origin = 'https://serviciosonlineweb.com';
const secret = 'e'.repeat(48);
const connection = (n: number) => String(n).padStart(24, '0');
const entry = (n: number, nickname: string, invite: string, create = false) => ({
  action: create ? 'create' : 'join', invite, nickname, rtc: true, connection: connection(n),
  pose: { x: 0, y: 1.65, z: 8, yaw: Math.PI, pitch: 0, action: 0 }, avatar: { kind: 2, color: 3 },
});
function fixture(t: { after(f: () => void): void }) {
  const db = createClient({ url: ':memory:' });
  t.after(() => db.close());
  let now = 1_800_000_000_000;
  const handle = createRoomHandler(db, () => now);
  const post = (n: number, body: object, layout = 'a'.repeat(16)) => handle(new Request(origin + '/api/distrito/sala', {
    method: 'POST', headers: {
      origin, 'x-real-ip': '192.0.2.12', 'content-type': 'application/json', 'x-reflejo-version': ROOM_VERSION,
      authorization: 'Bearer ' + String(n).padStart(64, '0'), 'x-reflejo-layout': layout,
    }, body: JSON.stringify(body),
  }));
  const browse = async (layout?: string) => {
    const res = await post(0, { action: 'browse' }, layout);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('cache-control')!, /no-store/);
    return (await res.json()).rooms;
  };
  return { db, post, browse, wait(ms: number){ now += ms; } };
}

test('Salas · solo se anuncian las públicas activas del mismo mapa, sin credenciales', async t => {
  const { post, browse, wait, db } = fixture(t);
  const first: RoomReply = await (await post(1, entry(1, 'Cristian', secret, true))).json();
  assert.deepEqual(await browse(), []);
  assert.equal((await post(2, entry(2, 'Luis', first.id.slice(0, 12)))).status, 410);
  const invited: RoomReply = await (await post(2, entry(2, 'Luis', secret))).json();
  assert.ok(invited.peers.every(p => p.rtc));
  assert.deepEqual(invited.peers.map(p => p.nickname), ['Cristian','Luis']);
  const other = 'b'.repeat(48);
  const room: RoomReply = await (await post(3, { ...entry(3, '  Andre\u0301s   8 ', other, true), listed: true })).json();
  assert.equal(room.listed, true);
  assert.equal(room.snapshot?.cranes, undefined);
  const code = room.id.slice(0, 12);
  const expected = { code, host: 'Andrés 8', occupied: 1, fighting: false };
  assert.deepEqual(await browse(), [expected]);
  assert.deepEqual(await browse('c'.repeat(16)), []);
  assert.ok(!JSON.stringify((await db.execute('SELECT * FROM reflejo_motion')).rows).includes(other));
  const guest = await post(4, entry(4, 'Iván', code));
  assert.equal(guest.status, 200);
  const joined: RoomReply = await guest.json();
  assert.deepEqual(joined.peers.map(p => p.nickname), ['Andrés 8', 'Iván']);
  assert.ok(joined.peers.every(p => !p.rtc && !p.signal));
  const id = room.id;
  const update = await post(3, { action:'sync', id, frame:1, revision:0, connection:connection(3), avatar:{ kind:4, color:5 } });
  assert.equal((await update.json()).peers[0].nickname, expected.host);
  assert.deepEqual(await browse(), [{ ...expected, occupied:2 }]);
  assert.equal((await post(3, { action:'leave', id, connection:connection(3) })).status, 200);
  assert.deepEqual(await browse(), [{ ...expected, host:'Iván' }]);
  wait(8000);
  assert.deepEqual(await browse(), []);
  assert.equal((await post(5, entry(5, 'Luis', code))).status, 410);
  const resumed = await post(4, {action:'resume', id, previous:connection(4), connection:connection(6), nickname:'Iván1', rtc:true});
  assert.equal((await resumed.json()).peers[0].nickname, 'Iván1');
  assert.deepEqual(await browse(), [{ ...expected, host:'Iván1' }]);
});

test('Salas · el aforo incluye plazas reservadas y la lista se actualiza al pausar y expirar', async t => {
  const { post, browse, wait } = fixture(t);
  const { id } = await (await post(1, { ...entry(1, 'Luis', secret, true), listed:true })).json();
  const code = id.slice(0, 12);
  for (let i=2; i<=5; i++) assert.equal((await post(i,entry(i,'Jugador '+i,code))).status, 200);
  assert.equal((await post(1, { action:'pause', connection:connection(1), id, frame:1 })).status, 200);
  assert.deepEqual(await browse(), [{ code, host:'Jugador 2', occupied:5, fighting:false }]);
  assert.equal((await post(6, entry(6, 'Cristian', code))).status, 409);
  wait(46000);
  assert.deepEqual(await browse(), []);
  assert.equal((await post(7, entry(7, 'Cristian', code))).status, 410);
});

test('Salas · validación de nombres y enlaces, incluidos acentos, códigos y enlaces privados', async t => {
  const { post } = fixture(t);
  for (const bad of ['  ', 'a'.repeat(17), '<script>', 'Ivan\u202Eabc', 'a\nb', '---']) {
    assert.equal((await post(1, entry(1, bad, secret, true))).status, 400);
  }
  const link = origin + '/distrito/reflejo#sala=' + secret;
  assert.equal(inviteFromText(link, origin), secret);
  assert.equal(inviteFromText(link.replace(origin, 'https://example.com'), origin), null);
  const code = 'a456789eff00';
  assert.equal(inviteFromText(formatCode(code), origin), code);
  assert.equal(inviteFromText(origin + '/distrito/reflejo#abierta=' + code, origin), code);
  assert.equal(inviteFromHash('#abierta=' + secret), null);
  assert.equal(inviteFromHash('#sala=' + code), null);
  assert.equal(inviteFromText(link + '&otro=1', origin), null);
});
