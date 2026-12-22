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
  assert.equal(validPose({ ...peer.pose, x: 2450, z: -1723 }), true);
  assert.equal(validPose({ ...peer.pose, x: 18651 }), false);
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
    { shape: 'disc' }, { solid: false }, { x: 7.1 }, { ry: Math.PI }, { automobile: 'occasion' }, { traffic: 0 }]) {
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

test('Reflejo · a late stop after two lost HTTP packets eases back at 30 Hz', () => {
  const motion = new Motion();
  const shot = (at:number) => ({...peer.pose,x: Math.min(at,760) * .00668});
  let packet = 0, prior = 0, farthest = 0;
  for (let frame=0; frame<97; frame++) {
    const now = frame*1000/30;
    while (packet*190 <= now) {
      const at = packet++ * 190;
      if (at===950 || at===1140) continue;
      const frames: [number, number, number, number, number, number, number][] = [];
      for (let t=Math.max(0,at-600); t<at; t+=60)
        frames.push([t,shot(t).x,1,0,peer.pose.yaw,0,0]);
      motion.players([{...peer,frame:packet,pose:shot(at),trace:{at,frames}}],'mine',now);
    }
    const x = motion.sample(now)[0].pose.x;
    assert.ok(prior-x <= 5/30+.001, 'overshoot recovery in one frame '+(prior-x));
    farthest = Math.max(x,farthest);
    prior = x;
  }
  assert.ok(farthest > shot(760).x+1);
  assert.ok(Math.abs(prior-shot(760).x)<.002);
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

test('Reflejo · HTTP checkpoints for damage even over RTC, no phantom traffic when parking', async () => {
  const fleet = new Fleet('self', () => undefined);
  const car = { id: 32101, x: 4, y: .11, z: 9, yaw: 0, speed: 0, steer: 0, lights: 0 };
  assert.deepEqual(fleet.vehicles(performance.now()), []);
  for (const damage of [NaN, Infinity, -.1, 1.001]) assert.equal(validCar({ ...car, damage }), false);
  assert.equal(compactCar({ ...car, damage: .99998 }).damage, .99998);
  const promise = fleet.take(car);
  const now = performance.now();
  const take = fleet.request(10, now, true);
  const state = { ...car, driver: 'self', lease: 7000, tick: 10 };
  fleet.update([state], [peer], now, 0, take);
  assert.equal((await promise)?.driver, 'self');
  fleet.drive({ ...car, damage: .64 });
  const write = fleet.request(100, now + 90, false);
  assert.equal(write?.car.damage, .64);
  fleet.update([{ ...state, tick: 100, damage: .64 }], [peer], now + 130, 0, write);
  assert.equal(fleet.request(200, now + 160, false), undefined);
  fleet.drive({ ...car, damage: 0 });
  fleet.drive({ ...car, damage: .12 });
  const secondImpact = fleet.request(215, now + 173, false);
  assert.equal(secondImpact?.car.damage, .12);
  assert.equal(secondImpact?.repaired, true);
  fleet.update([{ ...state, tick: 215, damage: .12 }], [peer], now + 190, 0, secondImpact);
  fleet.drive({ ...car, damage: 1, z: 110 });
  fleet.park({ ...car, z: 111 });
  const park = fleet.request(300, now + 290, false);
  assert.equal(park?.car.damage, 1);
  assert.equal(park?.repaired, undefined);
  const parked = { ...state, driver: null, lease: 0, z: 111, damage: 1, tick: 300 };
  fleet.update([parked], [peer], now + 320, 0, park);
  fleet.update([], [peer], now + 400, 0);
  assert.equal(fleet.vehicles(now + 440)[0].z, 111);
  assert.equal(fleet.vehicles(now + 440)[0].damage, 1);
  fleet.update([{ ...state, driver: peer.id, z: 111, damage: 1, tick: 5 }], [peer], now + 470, 0);
  fleet.direct(peer.id, peer.connection, { ...car, z: 111, damage: 0 }, 6, now + 483);
  assert.equal(fleet.vehicles(now + 490)[0].damage, 0);
  fleet.direct(peer.id, peer.connection, { ...car, z: 111, damage: .54 }, 7, now + 510);
  assert.equal(fleet.vehicles(now + 530)[0].damage, .54);
});

test('Reflejo · remote turns cross ±π continuously with jitter and a missing HTTP frame', () => {
  for (const angular of [2.85, -3.64]) {
    const motion = new Motion();
    const shot = (at: number) => compactPose({
      ...peer.pose, yaw: Math.PI - .056 + angular * Math.min(4.5, at / 1000),
      pitch: .76 * Math.sin(2.4 * Math.min(4.5, at / 1000)),
    });
    let packet = 0;
    let previous = 0;
    let frozen = 0;
    for (let now = 150; now <= 6250; now += 10) {
      const at = 190 * packet;
      const delay = 140 + [0, 68, 6, 70, 5][packet % 5];
      if (now >= at + delay) {
        packet++;
        if (packet !== 12) {
          const frames: [number, number, number, number, number, number, number][] = [];
          for (let t = Math.max(0, at - 540); t < at; t += 60) {
            const pose = shot(t);
            frames.push([t, 0, 1, 0, pose.yaw, pose.pitch, 0]);
          }
          motion.players([{ ...peer, frame: packet, pose: shot(at), trace: { at, frames } }], 'mine', now);
        }
      }
      const { yaw, pitch } = motion.sample(now)[0].pose;
      if (now > 1020 && now < 4590) {
        const velocity = 100 * (yaw - previous);
        if (Math.abs(velocity) < .01) frozen++;
        assert.ok(velocity * angular >= 0, 'unwrapped rotation must never reverse');
        assert.ok(Math.abs(velocity) < 1.53 * Math.abs(angular), 'a late packet must not snap the heading');
      }
      assert.ok(pitch >= -1.22 && pitch <= 1.19);
      previous = yaw;
    }
    assert.equal(frozen, 0);
    const final = motion.sample(7120)[0].pose;
    const error = final.yaw - shot(4600).yaw;
    assert.ok(Math.abs(Math.atan2(Math.sin(error), Math.cos(error))) < .0005);
    assert.ok(Math.abs(final.pitch - shot(4600).pitch) < .0005);
  }
});

test('Reflejo · a direct-link dropout blends its final heading back to the shared trace', () => {
  const motion = new Motion();
  const shot = (at: number) => compactPose({ ...peer.pose, yaw: -2.95 - .0028 * at });
  motion.players([{ ...peer, pose: shot(0), trace: { at: 0, frames: [] } }], 'me', 0);
  let previous = 0;
  for (let t = 0; t <= 4800; t += 10) {
    if (t % 50 === 0 && (t < 1450 || t >= 3250)) {
      motion.direct(peer.id, peer.connection, shot(t), t, t);
    }
    if (t >= 200 && t % 200 === 0) {
      const at = t - 160;
      const frames: [number, number, number, number, number, number, number][] = [];
      for (let tick = Math.max(0, at - 540); tick < at; tick += 60) {
        frames.push([tick, 0, 1, 0, shot(tick).yaw, 0, 0]);
      }
      motion.players([{ ...peer, frame: t / 200, pose: shot(at), trace: { at, frames } }], 'me', t);
    }
    const p = motion.sample(t)[0].pose;
    if (t > 400) assert.ok(Math.abs(previous - p.yaw) < .19, 'transport handoff should stay continuous');
    previous = p.yaw;
  }
});

test('Reflejo · crane payloads get priority during a long fracture and survive a reload', () => {
  const edits = new Changes();
  const ids = Array.from({ length: 510 }, (_, i) => String(i));
  const arm = { kind: 'crane', id: 'este', turn: .5, hoist: .7, load: 509 } as const;
  const west = { ...arm, id: 'oeste', load: 508 } as const;
  edits.push({ kind: 'break', ids });
  edits.push(arm);
  edits.push(west);
  const batch = edits.command(0, 40);
  const first = batch?.changes.find(c => c.kind === 'break');
  assert.ok(first && 'ids' in first);
  assert.equal(first.ids.length, 256);
  assert.deepEqual(first.ids.slice(0, 2), ['508','509']);
  const resumed = new Changes();
  resumed.restore(edits.save(), 0);
  const world = { version: ROOM_VERSION, revision: 1, bridge: 0, broken: [] };
  const predicted = resumed.overlay(world);
  assert.equal(predicted.cranes?.este?.load, 509);
  assert.equal(predicted.cranes?.oeste?.load, 508);
  assert.equal(predicted.broken.length, 510);
  assert.deepEqual(resumed.command(0, 50), batch);
  const localRepair = new Changes();
  localRepair.push({ kind: 'repair', ids: ['508'] });
  const freed = localRepair.overlay(predicted);
  assert.equal(freed.cranes?.oeste?.load, undefined);
  assert.equal(freed.cranes?.este?.load, 509);
  assert.equal(predicted.cranes?.oeste?.load, 508);
  resumed.ack(1);
  const rest = resumed.command(1, 150);
  const last = rest?.changes.find(c => c.kind === 'break');
  assert.ok(last && 'ids' in last);
  assert.equal(last.ids.length, 254);
  assert.equal(new Set([...last.ids, ...first.ids]).size, 510);
  resumed.ack(2);
  assert.equal(resumed.waiting, false);
});

test('Reflejo · steering does not erase pending release and pagehide cannot resurrect cargo', () => {
  const edits = new Changes();
  const arm = { kind: 'crane', id: 'oeste', turn: .5, hoist: .7 } as const;
  const world = { version: ROOM_VERSION, revision: 1, bridge: 0, broken: ['31'] };
  edits.push({ ...arm, throw: true, spin: -.5 });
  edits.push({ ...arm, turn: .7 });
  const throwNow = edits.command(0, 5);
  assert.deepEqual(throwNow?.changes, [{ ...arm, turn: .7, throw: true, spin: -.5 }]);
  edits.ack(1);
  edits.push({ ...arm, load: 31 });
  edits.command(1, 280);
  edits.push({ ...arm, load: 31, turn: -.2 });
  edits.dropLoads();
  const restored = new Changes();
  restored.restore(edits.save(), 1);
  assert.deepEqual(restored.overlay(world).cranes?.oeste, { turn: -.2, hoist: .7 });
});

test('Reflejo · one final HTTP update during direct dropout is visible after the grace period', () => {
  const view = new Motion();
  view.players([peer], 'self', 0);
  view.direct(peer.id, peer.connection, { ...peer.pose, x: 2 }, 130, 130);
  const last = { ...peer, frame: 4, pose: { ...peer.pose, x: 8 }, trace: { at: 348, frames: [] } };
  view.players([last], 'self', 460);
  assert.equal(view.sample(461)[0].pose.x, 2);
  view.players([last], 'self', 760);
  assert.equal(view.sample(1220)[0].pose.x, 8);
  view.players([{ ...last, frame: 5, online: false }], 'self', 1500);
  assert.equal(view.sample(1520).length, 0);
  view.players([{ ...last, frame: 6, pose: { ...peer.pose, x: 28 } }], 'self', 1680);
  assert.equal(view.sample(1690)[0].pose.x, 28);
});
