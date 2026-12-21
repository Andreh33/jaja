import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inviteFromHash } from '../src/components/reflejo/network/client';
import { Fleet, compactCar, validCar } from '../src/components/reflejo/network/fleet';
import { Changes } from '../src/components/reflejo/network/changes';
import { onlyLocal } from '../src/components/reflejo/network/local-sdp';
import { layoutKey } from '../src/components/reflejo/network/layout';
import { Motion, PoseHistory, compactPose, validPose } from '../src/components/reflejo/network/movement';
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

test('Reflejo · stable layout identity ignores paint and floating point noise, detects structural changes', () => {
  const part = { x: 7.3405, y: 1.6, z: 0, w: 1, h: 2, d: .5, surface: 'wood', group: 'm', color: '#333' };
  const entry = { id: 2, part };
  const key = layoutKey([entry]);
  assert.match(key, /^[0-9a-f]{16}$/);
  const same = { ...part, x: part.x - 1e-10, y: part.y + 1e-11, ry: 0, color: '#000' };
  assert.equal(layoutKey([{ id: entry.id, part: same }]), key);
  for (const change of [{ w: 1.1 }, { fixed: true }, { group: 'n' }, { carrier: 0 },
    { shape: 'disc' }, { solid: false }, { x: 7.1 }, { ry: Math.PI }]) {
    assert.notEqual(layoutKey([{ id: entry.id, part: { ...part, ...change } }]), key);
  }
  assert.notEqual(layoutKey([{ ...entry, id: entry.id + 1 }]), key);
  assert.notEqual(layoutKey([entry, entry]), key);
});

test('Reflejo · walking speed survives jitter, repeated HTTP frames and a missed packet', () => {
  const motion = new Motion();
  const speed = 4.8;
  const shot = (at: number) => ({ ...peer.pose, x: at * speed / 1000 });
  const emitted = Array.from({ length: 32 }, (_, i) => {
    const at = i * 190;
    const delivery = at + 140 + [0, 68, 6, 70, 5][i % 5];
    const frames: [number, number, number, number, number, number, number][] = [];
    for (let t = Math.max(0, at - 540); t < at; t += 60) {
      frames.push([t, shot(t).x, 1, 0, peer.pose.yaw, 0, 0]);
    }
    return { delivery, packet: { ...peer, frame: i + 1, pose: shot(at), trace: { at, frames } } };
  });
  const speeds = [];
  let previous = 0;
  let index = 0;
  for (let t = 150; t <= 5590; t += 10) {
    while (index < emitted.length && emitted[index].delivery <= t) {
      const current = emitted[index++];
      if (index === 12) continue;
      motion.players([current.packet], 'mine', t);
      if (index >= 2) motion.players([emitted[index - 2].packet], 'mine', t + 1);
    }
    const p = motion.sample(t)[0].pose;
    if (t >= 1000) speeds.push((p.x - previous) * 100);
    previous = p.x;
  }
  assert.ok(speeds.filter(v => Math.abs(v - speed) > .65).length < .025 * speeds.length);
  assert.ok(speeds.every(v => v >= 0));
  assert.ok(previous <= shot(5590).x);
  assert.ok(motion.sample(8400)[0].pose.x <= shot(6000).x);
});

test('Reflejo · a late two-frame gesture is played once and old HTTP data cannot rewind direct poses', () => {
  const motion = new Motion();
  const stamp = (frame: number, x: number, at: number) => ({
    ...peer, frame, pose: { ...peer.pose, x }, trace: { at, frames: [] },
  });
  motion.players([stamp(1, 0, 0)], 'me', 100);
  motion.sample(100);
  motion.sample(610);
  const received: Peer = { ...stamp(2, 1.5, 460), trace: {
    at: 460, frames: [[160, .7, 1, 0, 0, 0, 8], [187, .8, 1, 0, 0, 0, 0]],
  } };
  motion.players([received], 'me', 615);
  assert.equal(motion.sample(620)[0].pose.action & 8, 8);
  assert.equal(motion.sample(710)[0].pose.action & 8, 0);
  motion.players([received], 'me', 735);
  assert.equal(motion.sample(740)[0].pose.action & 8, 0);
  motion.direct(peer.id, peer.connection, { ...peer.pose, x: 6 }, 812, 710);
  motion.direct(peer.id, peer.connection, { ...peer.pose, x: 6 }, 905, 803);
  motion.players([stamp(3, 0, 690)], 'me', 1480);
  assert.equal(motion.sample(1490)[0].pose.x, 6);
  motion.players([stamp(4, 125, 1600)], 'me', 1740);
  assert.equal(motion.sample(1750)[0].pose.x, 125);
});

test('Reflejo · local history is bounded, preserves a short gesture, and drops history on pause', () => {
  const history = new PoseHistory();
  const start = performance.now() + 50;
  for (let i = 0; i < 80; i++) {
    history.record({ ...peer.pose, x: i / 20, action: i === 68 ? 8 : 0 }, start + i * 12);
  }
  const trace = history.trace(start + 1050);
  assert.ok(trace.frames.length >= 9 && trace.frames.length <= 10);
  assert.ok(trace.frames.every(([tick]) => tick < trace.at));
  assert.ok(trace.frames.some(frame => frame[6] === 8));
  history.reset();
  assert.equal(history.trace(start + 1200).frames.length, 0);
});

test('Reflejo · arm queue sends at four Hz, merges independent final targets, flushes on hide', () => {
  const edits = new Changes();
  const arm = (turn: number) => ({ kind: 'crane', id: 'oeste', turn, hoist: -1 } as const);
  edits.push(arm(-.7));
  const initial = edits.command(0, 100);
  assert.deepEqual(initial?.changes, [arm(-.7)]);
  edits.push(arm(-.5));
  assert.equal(edits.command(0, 200), initial);
  edits.ack(1);
  edits.push(arm(-.3));
  assert.equal(edits.command(1, 220), undefined);
  assert.equal(edits.delay(220), 130);
  edits.push({ kind: 'break', ids: ['17'] });
  assert.deepEqual(edits.command(1, 240)?.changes, [{ kind: 'break', ids: ['17'] }]);
  edits.ack(2);
  edits.push(arm(.1));
  edits.push({ kind: 'crane', id: 'este', turn: .45, hoist: 1 });
  assert.equal(edits.command(2, 349), undefined);
  assert.equal(edits.command(2, 350)?.changes.length, 2);
  edits.push(arm(.3));
  edits.push(arm(.6));
  const recovered = new Changes();
  recovered.restore(edits.save(), 2);
  const world = recovered.overlay({ revision: 6, broken: [], version: ROOM_VERSION, bridge: 0 });
  assert.deepEqual(world.cranes, { oeste: { turn: .6, hoist: -1 }, este: { turn: .45, hoist: 1 } });
  edits.ack(3);
  assert.deepEqual(edits.command(3, 380, true)?.changes, [arm(.6)]);
  edits.ack(4);
  assert.equal(edits.waiting, false);
});

test('Reflejo · jump continues near the apex, never below takeoff height or after touchdown', () => {
  const motion = new Motion();
  const packet = (at: number, x: number, y: number, grounded = false) => ({
    ...peer, frame: at, pose: { ...peer.pose, x, y, action: grounded ? 0 : 1 }, trace: { at, frames: [] },
  });
  motion.players([packet(0, 0, 1, true)], 'me', 0);
  motion.players([packet(100, .25, 1.675)], 'me', 100);
  motion.players([packet(200, .5, 2.14)], 'me', 200);
  const apex = motion.sample(585)[0].pose;
  assert.ok(apex.y > 2.2 && apex.y < 2.46);
  motion.players([packet(600, 1.5, 1.9)], 'me', 610);
  motion.players([packet(710, 1.8, 1.24)], 'me', 720);
  assert.ok(motion.sample(1145)[0].pose.y >= 1);
  motion.players([packet(760, 1.84, 1, true)], 'me', 1150);
  assert.equal(motion.sample(1165)[0].pose.y, 1);
});

test('Reflejo · fleet requires a confirmed driver, rejects impostors, interpolates and expires on time', async () => {
  const car = compactCar({ id: 61, x: 26.1, y: 1.2, z: 8, yaw: Math.PI * 4, speed: 0, steer: 0, lights: 1 });
  assert.equal(car.yaw, 0);
  assert.ok(validCar(car));
  assert.equal(validCar({ ...car, speed: 73 }), false);
  assert.equal(validCar({ ...car, steer: -1.02 }), false);
  const fleet = new Fleet('self', () => undefined);
  const promise = fleet.take(car);
  const now = performance.now();
  assert.equal(fleet.driving, null);
  const take = fleet.request(10, now, true);
  assert.equal(take?.kind, 'take');
  fleet.update([{ ...car, driver: 'self', lease: 7000, tick: 10 }], [peer], now, 0, take);
  assert.equal((await promise)?.driver, 'self');
  assert.equal(fleet.driving, car.id);
  assert.equal(await fleet.take({ ...car, id: 102 }), null);
  const moved = { ...car, z: 18, speed: 6.4, steer: -.5, lights: 3 };
  fleet.drive(moved);
  assert.equal(fleet.request(225, now + 215, true)?.car.z, 18);
  assert.equal(fleet.request(225, now + 215, false), undefined);
  assert.equal(fleet.vehicles(now + 6999)[0].driver, 'self');
  assert.equal(fleet.vehicles(now + 7000)[0].driver, null);
  assert.equal(fleet.driving, null);
  const state = { ...car, driver: peer.id, lease: 7000, tick: 50 };
  fleet.update([state], [peer], now + 7200, 0);
  fleet.direct('self', peer.connection, moved, 100, now + 7310);
  fleet.direct(peer.id, 'old', moved, 100, now + 7310);
  assert.equal(fleet.vehicles(now + 7350)[0].z, 8);
  fleet.direct(peer.id, peer.connection, moved, 100, now + 7420);
  const midway = fleet.vehicles(now + 7430)[0];
  assert.ok(midway.z > 8 && midway.z < 18);
  fleet.direct(peer.id, peer.connection, { ...moved, z: -5 }, 99, now + 7450);
  assert.ok(fleet.vehicles(now + 7460)[0].z > midway.z);
  fleet.update([{ ...state, driver: null, lease: 0, z: 21, speed: 0 }], [peer], now + 7500, 0);
  assert.equal(fleet.vehicles(now + 7510)[0].z, 21);
  assert.equal(fleet.vehicles(now + 7510)[0].driver, null);
});
