import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inviteFromHash } from '../src/components/reflejo/network/client';
import { Changes } from '../src/components/reflejo/network/changes';
import { onlyLocal } from '../src/components/reflejo/network/local-sdp';
import { Motion, compactPose, validPose } from '../src/components/reflejo/network/movement';
import { savedRoom, canResumeRoom, forgetRoom, rememberRoom } from '../src/components/reflejo/network/session';
import { ROOM_GRACE_MS, ROOM_VERSION, type Peer } from '../src/components/reflejo/network/wire';

const invite = '2'.repeat(48);
const base = {
  id: 'a'.repeat(64), invite, connection: 'f'.repeat(24), token: 'c'.repeat(64),
};
const peer: Peer = {
  id: 'e'.repeat(24), seat: 1, online: true, connection: '9'.repeat(24), frame: 0, rtc: true,
  pose: { x: 0, y: 1, z: 0, yaw: Math.PI - 0.1, pitch: 0, action: 0 }, avatar: { kind: 1, color: 2 },
};

test('Reflejo · accepts only the private room fragment and never a URL or mixed fragment', () => {
  assert.equal(inviteFromHash('#sala=' + invite), invite);
  for (const invalid of ['?sala=' + invite, '#sala=' + invite + '&x=1', '#sala=1', 'https://example.com/#sala=' + invite]) {
    assert.equal(inviteFromHash(invalid), null);
  }
});

test('Reflejo · session storage is optional and its reservation expires at 45 seconds', t => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true, value: {
      getItem: (name: string) => storage.get(name),
      removeItem: (name: string) => storage.delete(name),
      setItem: (name: string, value: string) => storage.set(name, value),
    },
  });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'sessionStorage', prior);
    else Reflect.deleteProperty(globalThis, 'sessionStorage');
  });
  const start = 1_800_000_000_000;
  let now = start;
  t.mock.method(Date, 'now', () => now);
  const credentials = { ...base, until: start + ROOM_GRACE_MS };
  rememberRoom(credentials);
  now += 44_999;
  assert.equal(canResumeRoom(), true);
  assert.deepEqual(savedRoom(), credentials);
  forgetRoom('wrong');
  assert.equal(canResumeRoom(), true);
  now++;
  assert.equal(canResumeRoom(), false);
  assert.equal(storage.size, 0);
  rememberRoom({ ...base, until: now + ROOM_GRACE_MS });
  forgetRoom(base.token);
  assert.equal(canResumeRoom(), false);
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('disabled'); } });
  assert.doesNotThrow(() => rememberRoom(credentials));
  assert.equal(canResumeRoom(), false);
});

test('Reflejo · groups local edits without hiding unrelated world updates or replaying confirmed edits', () => {
  const edits = new Changes();
  const server = { version: ROOM_VERSION, revision: 3, bridge: 0, broken: ['3','7','11'] };
  edits.push({ kind: 'break', ids: ['0','31','0','-1','1.2','32768'] });
  edits.push({ kind: 'repair', ids: ['31','3'] });
  edits.push({ kind: 'bridge', value: 0.5 });
  const request = edits.command(3);
  assert.deepEqual(request, { seq: 4, changes: [
    { kind: 'break', ids: ['0'] }, { kind: 'repair', ids: ['31','3'] }, { kind: 'bridge', value: 0.5 },
  ] });
  edits.push({ kind: 'repair', ids: ['7'] });
  edits.push({ kind: 'bridge', value: 1 });
  assert.equal(edits.command(3), request);
  assert.deepEqual(edits.overlay(server), { ...server, broken: ['11','0'], bridge: 1 });
  const recovered = new Changes();
  recovered.restore(edits.save(), 4);
  assert.deepEqual(recovered.command(4), { seq: 5, changes: [
    { kind: 'repair', ids: ['7'] }, { kind: 'bridge', value: 1 },
  ] });
  recovered.ack(5);
  assert.equal(recovered.waiting, false);
  assert.equal(recovered.overlay(server), server);
});

test('Reflejo · angle interpolation crosses ±π by the short arc and map jumps are instantaneous', () => {
  const motion = new Motion();
  const mine = { ...peer, id: 'mine' };
  const walk = { ...peer, frame: 1, pose: { ...peer.pose, x: 1, yaw: -Math.PI + 0.1 } };
  motion.players([peer, mine], mine.id, 0);
  motion.players([walk], mine.id, 200);
  const sample = motion.sample(311);
  assert.equal(sample.length, 1);
  assert.ok(sample[0].pose.x > 0.35 && sample[0].pose.x < 0.65);
  assert.ok(Math.abs(sample[0].pose.yaw - Math.PI) < 0.025);
  motion.players([{ ...walk, frame: 2, pose: { ...walk.pose, x: 90 } }], mine.id, 400);
  assert.equal(motion.sample(401)[0].pose.x, 90);
  motion.players([{ ...walk, frame: 3, online: false }], mine.id, 500);
  assert.equal(motion.sample(501).length, 0);
  assert.ok(validPose(compactPose({ ...peer.pose, yaw: Math.PI * 37 })));
  assert.equal(validPose({ ...peer.pose, action: 256 }), false);
  assert.equal(validPose({ ...peer.pose, pitch: Number.NaN }), false);
  assert.equal(validPose({ ...peer.pose, x: 600, y: 180, z: -600 }), true);
  assert.equal(validPose({ ...peer.pose, x: 601 }), false);
  assert.equal(validPose({ ...peer.pose, y: 181 }), false);
});

test('Reflejo · stale HTTP poses cannot override the direct link or another player in a reused seat', () => {
  const motion = new Motion();
  motion.players([peer], 'mine', 100);
  motion.direct(peer.id, peer.connection, { ...peer.pose, x: 3 }, 180);
  motion.players([{ ...peer, frame: 5 }], 'mine', 230);
  assert.equal(motion.sample(500)[0].pose.x, 3);
  const replacement = { ...peer, id: 'a'.repeat(24), connection: '4'.repeat(24) };
  motion.players([replacement], 'mine', 640);
  motion.direct(peer.id, peer.connection, { ...peer.pose, x: 88 }, 650);
  assert.equal(motion.sample(800)[0].pose.x, 0);
});

test('Reflejo · only local data candidates survive signaling', () => {
  const header = 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\nc=IN IP4 0.0.0.0\r\n';
  const candidate = (ip: string, kind = 'host') => 'a=candidate:1 1 udp 210 ' + ip + ' 4321 typ ' + kind + '\r\n';
  const good = candidate('10.0.0.2') + candidate('192.168.1.10') + candidate('ffbe12ff.local');
  assert.equal(onlyLocal(header + good), header + good);
  assert.equal(onlyLocal(header + good + candidate('198.51.100.2')), header + good);
  assert.equal(onlyLocal(header + candidate('203.0.113.1', 'relay')), null);
  assert.equal(onlyLocal(header + good + 'm=audio 9\r\n'), null);
  assert.equal(onlyLocal(header + good + 'm=video 9\r\n'), null);
});
