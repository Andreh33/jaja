import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { type TestContext } from 'node:test';
import { createClient } from '@libsql/client';
import { voiceInbox } from '../src/lib/reflejo-red/voice-inbox';

const origin = 'https://reflejo.example';
const url = origin + '/api/reflejo/voces';
const filename = 'A01-ana_2-3.wav';

// 125 ms of synthetic PCM. The real container check runs against this sample.
function tone(hz = 440) {
  const rate = 8000, samples = rate / 8;
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write('RIFF');
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write('WAVEfmt ', 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++)
    bytes.writeInt16LE(Math.round(4096 * Math.sin(2 * Math.PI * hz * i / rate)), 44 + 2 * i);
  return bytes;
}

function setup(t: TestContext) {
  const client = createClient({ url: ':memory:' });
  t.after(() => client.close());
  const id = randomUUID(), authorization = 'Bearer ' + randomUUID();
  const visitor = voiceInbox(client, async () => false);
  const admin = voiceInbox(client, async () => true);
  function upload(extra: Record<string, string> = {}, body: BodyInit = tone()) {
    return visitor.upload(new Request(url, {
      method: 'POST', body,
      headers: { origin, authorization, 'x-voice-permission': 'review-v1', 'x-take-id': id, 'x-take-file': filename, ...extra },
    }));
  }
  function read(range?: string) {
    return new Request(url + '/' + id, { headers: range ? { range } : {} });
  }
  function remove(extra: Record<string, string> = {}) {
    return new Request(url + '/' + id, { method: 'DELETE', headers: { origin, ...extra } });
  }
  return { client, id, authorization, visitor, admin, upload, read, remove };
}

test('Cabina · exige consentimiento, origen propio, identificadores y audio válidos', async t => {
  const { upload, admin } = setup(t);
  assert.equal((await upload({ origin: 'https://otro.example' })).status, 403);
  assert.equal((await upload({ 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal((await upload({ 'x-voice-permission': '' })).status, 403);
  assert.equal((await upload({ authorization: '' })).status, 400);
  assert.equal((await upload({ 'x-take-id': 'desconocido' })).status, 400);
  for (const name of ['Z99-ana-1.wav', 'A01-ana-0.wav', '../A01-ana-1.wav'])
    assert.equal((await upload({ 'x-take-file': name })).status, 400);
  assert.equal((await upload({ 'x-take-file': 'A01-ana-1.ogg' })).status, 415);
  assert.equal((await upload({}, new Uint8Array(100))).status, 415);
  assert.equal((await upload({}, new Uint8Array(2 * 1024 * 1024 + 1))).status, 413);
  assert.deepEqual(await (await admin.list()).json(), { takes: [] });
});

test('Cabina · los reintentos simultáneos guardan una sola toma que persiste entre instancias', async t => {
  const { id, upload, visitor, admin, authorization } = setup(t);
  const responses = await Promise.all([upload(), upload()]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 201]);
  for (const r of responses) assert.deepEqual(await r.json(), { id });
  assert.equal((await upload({ authorization: 'Bearer ' + randomUUID() })).status, 409);
  assert.equal((await upload({ 'x-take-file': 'A01-ana_2-4.wav' })).status, 409);
  assert.equal((await upload({}, tone(880))).status, 409);

  assert.equal((await visitor.list()).status, 403);
  assert.equal((await visitor.audio(new Request(url + '/' + id, { headers: { authorization } }), id)).status, 403);
  const listing = await admin.list();
  assert.equal(listing.status, 200);
  assert.equal(listing.headers.get('cache-control'), 'private, no-store');
  const { takes } = await listing.json();
  assert.equal(takes.length, 1);
  const { created, ...publicFields } = takes[0];
  assert.ok(Number.isSafeInteger(created) && created > 0);
  assert.deepEqual(publicFields, { id, line: 'A01', alias: 'ana_2', number: 3, ext: 'wav', size: tone().length });
});

test('Cabina · el administrador puede escuchar la toma original y pedir rangos de bytes', async t => {
  const { id, upload, read, admin } = setup(t);
  assert.equal((await upload()).status, 201);
  const original = tone(), size = original.length;
  const full = await admin.audio(read(), id);
  assert.equal(full.status, 200);
  assert.equal(full.headers.get('content-type'), 'audio/wav');
  assert.equal(full.headers.get('content-length'), String(size));
  assert.equal(full.headers.get('accept-ranges'), 'bytes');
  assert.equal(full.headers.get('content-disposition'), 'inline; filename="' + filename + '"');
  assert.deepEqual(Buffer.from(await full.arrayBuffer()), original);
  for (const [range, start, end] of [
    ['bytes=0-1', 0, 1], ['bytes=44-', 44, size - 1], ['bytes=-8', size - 8, size - 1],
    ['bytes=15-99999', 15, size - 1],
  ] as const) {
    const r = await admin.audio(read(range), id);
    assert.equal(r.status, 206);
    assert.equal(r.headers.get('content-range'), `bytes ${start}-${end}/${size}`);
    assert.equal(r.headers.get('content-length'), String(end - start + 1));
    assert.deepEqual(Buffer.from(await r.arrayBuffer()), original.subarray(start, end + 1));
  }
  for (const range of ['bytes=6-1', 'bytes=' + size + '-', 'bytes=-0', 'bytes=0-1,4-5']) {
    const r = await admin.audio(read(range), id);
    assert.equal(r.status, 416);
    assert.equal(r.headers.get('content-range'), 'bytes */' + size);
    assert.equal(r.body, null);
  }
});

for (const who of ['autor', 'administrador']) test('Cabina · retirada por el ' + who + ' sin reaparición al reintentar', async t => {
  const { client, id, upload, read, visitor, admin, authorization, remove } = setup(t);
  assert.equal((await upload()).status, 201);
  assert.equal((await visitor.remove(remove(), id)).status, 403);
  assert.equal((await visitor.remove(remove({ authorization: 'Bearer ' + randomUUID() }), id)).status, 403);
  assert.equal((await admin.remove(remove({ origin: 'https://otro.example' }), id)).status, 403);
  assert.equal((await admin.audio(read(), id)).status, 200);

  const withdraw = () => who === 'autor' ? visitor.remove(remove({ authorization }), id) : admin.remove(remove(), id);
  for (let i = 0; i < 2; i++) {
    const response = await withdraw();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { id });
  }
  assert.equal((await upload()).status, 410);
  assert.equal((await admin.audio(read(), id)).status, 404);
  assert.deepEqual(await (await admin.list()).json(), { takes: [] });
  const { rows } = await client.execute('SELECT owner,digest,line,alias,number,ext,created,size,audio FROM reflejo_takes');
  assert.equal(rows.length, 1);
  assert.ok(Object.values(rows[0]).every(value => value === null));
});
