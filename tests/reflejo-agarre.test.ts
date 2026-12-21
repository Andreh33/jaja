import { readFileSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { createRoomService } from '../src/lib/reflejo-red/service';
import { compactPose, Motion, moved, validPose } from '../src/components/reflejo/network/movement';
import { HOLD_LIFETIME } from '../src/components/reflejo/network/street';
import type { Player, Pose } from '../src/components/reflejo/network/types';
import type { Peer, RoomReply } from '../src/components/reflejo/network/wire';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { grip } from '../src/components/reflejo/paseantes/grip';
import type { Person } from '../src/components/reflejo/paseantes/rig';
import type { CrowdHit } from '../src/components/reflejo/paseantes';
import { compactHit, StreetInbox, validHit } from '../src/components/reflejo/network/street';
import { neighbours } from '../src/components/reflejo/vega/neighbours';
import { foundations } from '../src/components/reflejo/vega/solid';
import { plazaBarbano } from '../src/components/reflejo/vega/barbano';
import type { Valley } from '../src/components/reflejo/vega/data';
const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const [mx, mz] = plazaBarbano.at;
const local = (x: number, z: number, y = 1.154) =>
  new Vector3(
    mx + x * Math.cos(0.343) - z * Math.sin(0.343),
    y,
    mz + z * Math.cos(0.343) + x * Math.sin(0.343),
  );
const target = local(4.04, 1.17);
const stamp = 1800000000000;
const velocity = new Vector3(-0.25, 0.25, 1).normalize();

function client(mobile: boolean) {
  const scene = new Scene(),
    ground = new Ground([]),
    walls = foundations(data, ground);
  walls.focus(mx, mz);
  const camera = new PerspectiveCamera(73, 1.8, 0.05, 1100);
  camera.position.copy(local(4.04, -3.18, 1.487));
  camera.lookAt(target);
  const crowd = neighbours(scene, ground, mobile);
  const sent: CrowdHit[] = [];
  crowd.onHit(
    (h) => sent.push(h),
    () => true,
  );
  let time = stamp;
  function frames(count: number, peers: Player[] = []) {
    for (let i = 0; i < count; i++) crowd.update((time += 1000 / 60), camera, peers);
  }
  frames(1);
  const dir = camera.getWorldDirection(new Vector3());
  function hold() {
    assert.ok(Number.isFinite(crowd.trace(camera.position, dir, 6)));
    assert.ok(crowd.grasp.grab(camera.position, dir));
    const person = crowd.grasp.person!;
    assert.ok(person);
    frames(34);
    assert.equal(crowd.grasp.person, person);
    assert.equal(person.body.grounded, false);
    assert.ok(person.body.y > 0.18);
    assert.ok(
      Math.abs(Math.hypot(person.body.x - camera.position.x, person.body.z - camera.position.z) - 2.12) <
        0.02,
    );
    return person;
  }
  function dispose() {
    crowd.dispose();
    walls.dispose();
  }
  return { hold, scene, ground, crowd, camera, sent, frames, dir, dispose };
}

test('Barbaño: a charged throw moves the actual rigid body, settles, then walks back without a position jump', () => {
  const a = client(false);
  try {
    const actor = a.hold();
    assert.ok(a.crowd.grasp.fling(velocity, 0.88));
    assert.equal(a.crowd.grasp.person, undefined);
    assert.equal(a.crowd.grasp.fling(velocity), false);
    assert.equal(a.sent.length, 1);
    const event = a.sent[0];
    assert.ok(validHit(event) && event.id === actor.id + 256);
    assert.ok(Math.abs(event.vx - velocity.x * 23.8 * 1.2) < 0.00001);
    assert.ok(Math.abs(event.vy - velocity.y * 23.8 - 5.4) < 0.00001);
    assert.ok(Math.abs(event.vz - velocity.z * 23.8 * 1.2) < 0.00001);
    let maxY = 0,
      maxTravel = 0,
      stood = false;
    for (let i = 0; i < 398; i++) {
      const { x, z } = actor.body;
      a.frames(1);
      const p = actor.body;
      assert.ok(Number.isFinite(p.y) && Math.hypot(p.x - x, p.z - z) < 0.76, 'large jump at ' + i);
      maxTravel = Math.max(maxTravel, Math.hypot(event.x - p.x, event.z - p.z));
      maxY = Math.max(maxY, p.y);
      if (!actor.stunned) stood = true;
    }
    assert.ok(stood && maxY > 2 && maxTravel > 16);
    assert.ok(Math.hypot(actor.body.x - target.x, actor.body.z - target.z) < maxTravel - 3);
    assert.equal(a.sent.length, 1);
  } finally {
    a.dispose();
  }
});

test('Barbaño: PC throws once and a second mobile client can strike the same pedestrian in flight', () => {
  const a = client(false),
    b = client(true);
  try {
    const actor = a.hold();
    b.frames(34);
    assert.ok(a.crowd.grasp.fling(velocity, 0.64));
    const hit = compactHit(a.sent[0]),
      inbox = new StreetInbox();
    const packet = { by: 'PC', seq: 7, at: stamp, hits: [hit] };
    let launches = 0;
    for (let i = 0; i < 3; i++)
      inbox.accept([packet], false, (event) => {
        assert.ok(b.crowd.remoteHit(event));
        launches++;
      });
    assert.equal(launches, 1);
    assert.equal(b.crowd.remoteHit({ ...hit }), false);
    assert.equal(b.sent.length, 0);
    a.frames(8);
    b.frames(8);
    const p = actor.body;
    assert.ok(p.y > hit.y + 0.4);
    const air = new Vector3(p.x, p.y + 0.63, p.z);
    assert.equal(b.crowd.impact(air, 0.81, 0.93, new Vector3(1, 0.12, 0)), 1);
    assert.equal(b.sent.length, 1);
    const rebound = compactHit(b.sent[0]);
    assert.equal(rebound.id, hit.id);
    assert.ok(rebound.y > hit.y + 0.3 && rebound.vx > 0);
    assert.ok(a.crowd.remoteHit(rebound));
    a.frames(10);
    b.frames(10);
    assert.equal(a.sent.length, 1);
    assert.equal(b.sent.length, 1);
    assert.equal(a.crowd.remoteHit({ ...hit, id: 14 }), false);
    assert.equal(a.crowd.remoteHit({ ...hit, id: 511 }), false);
    assert.equal(a.crowd.remoteHit({ ...hit, x: NaN }), false);
    a.crowd.reset();
    a.frames(1);
    assert.ok(a.crowd.remoteHit(hit));
    a.crowd.dispose();
    assert.equal(a.crowd.remoteHit(hit), false);
  } finally {
    a.dispose();
    b.dispose();
  }
});

test('Barbaño: pulse hits a standing pedestrian and a release drops them without a horizontal blast', () => {
  const a = client(true);
  try {
    assert.equal(a.crowd.impact(target, 0.329, 1, a.dir), 1);
    assert.equal(a.sent.length, 1);
    assert.ok(validHit(a.sent[0]) && a.sent[0].vy > 4);
    a.crowd.reset();
    a.frames(2);
    const actor = a.hold();
    assert.ok(a.crowd.grasp.fling());
    assert.equal(a.sent.length, 2);
    assert.equal(a.sent[1].id, 256 + actor.id);
    assert.equal(Math.hypot(a.sent[1].vx, a.sent[1].vz), 0);
    assert.ok(a.sent[1].vy < 0);
  } finally {
    a.dispose();
  }
});

test('A wall prevents a grab and a sharp turn cannot drag a held walker through a thin wall', () => {
  const ground = new Ground([]),
    camera = new PerspectiveCamera();
  camera.position.set(0, 1.53, 0);
  const actor: Person = {
    id: 1,
    body: bodyAt(0, -3, 0),
    yaw: 0,
    scale: 1,
    speed: 0,
    distance: 0,
    look: 0,
    talk: 0,
    stunned: false,
  };
  const sent: Vector3[] = [];
  const hand = grip(ground, [actor], (_p, v) => sent.push(v.clone()));
  const wall = { x: 0, y: 1, z: -1, w: 1, d: 0.08, h: 2.5, color: '#232145', surface: 'stone' as const };
  const clear = ground.fixtures([wall]);
  const aim = new Vector3(0, 0, -1);
  assert.equal(hand.grab(camera.position, aim), false);
  clear();
  assert.equal(hand.grab(camera.position, aim), true);
  for (let i = 0; i < 31; i++) hand.update(camera, 1 / 60);
  assert.ok(hand.person && actor.body.z < -2);
  const remove = ground.fixtures([{ ...wall, x: 1, z: -1.08, w: 0.035, d: 0.265 }]);
  camera.lookAt(3, 1.53, 0);
  hand.update(camera, 0.12);
  assert.equal(hand.person, undefined);
  assert.ok(actor.body.z < -2 && Math.abs(actor.body.x) < 0.001);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].y < 0);
  remove();
});

test('Barbaño: sustained carry, a direct turn and a real throw on the second screen', () => {
  const a = client(false),
    b = client(true);
  try {
    a.hold();
    const { x, z } = a.camera.position;
    const pose = compactPose({ x, y: 0, z, yaw: 0, pitch: 0, action: 16, hold: a.crowd.grasp.carried! });
    const hold = pose.hold!;
    const peer: Peer = {
      id: 'a',
      seat: 0,
      online: true,
      avatar: { kind: 0, color: 0 },
      pose,
      rtc: false,
      connection: 'b',
      frame: 1,
      trace: { at: 50, frames: [] },
    };
    const motion = new Motion();
    motion.players([peer], 'self', 100);
    b.frames(24, motion.sample(200));
    const body = b.crowd.grasp.mirrored(hold.id)!;
    assert.ok(body && !body.body.grounded && !body.stunned);
    assert.ok(Math.hypot(body.body.x - hold.x, body.body.z - hold.z) < 0.02);
    assert.equal(b.crowd.grasp.grab(b.camera.position, b.dir), false);
    const next = { ...pose, hold: { ...hold, x: hold.x + 0.45 } };
    assert.ok(moved(pose, next));
    motion.direct('a', 'b', next, 350, 300);
    b.frames(20, motion.sample(355));
    assert.ok(Math.abs(body.body.x - next.hold.x) < 0.01);
    assert.ok(a.crowd.grasp.fling(velocity, 0.7));
    assert.ok(b.crowd.remoteHit(compactHit(a.sent[0])));
    b.frames(10, motion.sample(370));
    assert.ok(body.stunned && body.body.y > hold.y + 0.3);
    assert.equal(b.crowd.grasp.mirrored(hold.id), undefined);
    motion.direct('a', 'b', { ...pose, action: 0, hold: undefined }, 400, 350);
    assert.equal(motion.sample(401)[0].pose.hold, undefined);
    assert.equal(b.sent.length, 0);
  } finally {
    a.dispose();
    b.dispose();
  }
});

test('A disconnect or timeout drops the pedestrian without generating a second throw', () => {
  for (const disconnect of [true, false]) {
    const a = client(false),
      b = client(true);
    try {
      a.hold();
      const { x, z } = a.camera.position;
      const pose = compactPose({ x, y: 0, z, yaw: 0, pitch: 0, action: 16, hold: a.crowd.grasp.carried! });
      const peer: Peer = {
        id: 'a',
        seat: 0,
        online: true,
        avatar: { kind: 0, color: 0 },
        pose,
        rtc: false,
        connection: 'b',
        frame: 1,
      };
      const motion = new Motion();
      motion.players([peer], 'self', 100);
      b.frames(22, motion.sample(200));
      const body = b.crowd.grasp.mirrored(pose.hold!.id)!;
      if (disconnect) motion.players([], 'self', 220);
      const peers = motion.sample(disconnect ? 225 : 101 + HOLD_LIFETIME);
      assert.equal(peers[0]?.pose.hold, undefined);
      b.frames(3, peers);
      assert.ok(body.stunned);
      assert.equal(b.crowd.grasp.mirrored(pose.hold!.id), undefined);
      b.frames(320, peers);
      assert.equal(body.stunned, false);
      assert.equal(b.sent.length, 0);
    } finally {
      a.dispose();
      b.dispose();
    }
  }
});

test('HTTP stores only live holds, clears them on release and rejects impossible bindings', async (t) => {
  const db = createClient({ url: ':memory:' });
  t.after(() => db.close());
  let now = stamp;
  const service = createRoomService(db, () => now);
  const guest = (key: string) => ({ token: key.repeat(64), connection: key.repeat(24), ip: '192.0.2.1' });
  const base: Pose = { x: 1, y: 0, z: 0, pitch: 0, yaw: 0, action: 0 };
  const hold = { id: 1, x: 1, y: 0.3, z: -2, yaw: 0 };
  const pose = { ...base, action: 16, hold };
  const enter = (k: string, action: string) =>
    service(
      {
        action,
        invite: 'e'.repeat(48),
        connection: guest(k).connection,
        avatar: { kind: 0, color: 0 },
        pose: base,
        rtc: false,
      },
      guest(k),
    ) as Promise<RoomReply>;
  const { id, playerId } = await enter('a', 'create');
  await enter('b', 'join');
  const sync = (k: string, frame: number, p?: Pose) =>
    service(
      { id, action: 'sync', revision: 0, connection: guest(k).connection, frame, pose: p },
      guest(k),
    ) as Promise<RoomReply>;
  const read = async (frame: number) => (await sync('b', frame)).peers.find((q) => q.id === playerId)!.pose;
  await sync('a', 1, pose);
  assert.deepEqual(await read(1), pose);
  await sync('a', 2, base);
  assert.deepEqual(await read(2), base);
  await sync('a', 3, pose);
  now += HOLD_LIFETIME + 1;
  assert.equal((await read(3)).hold, undefined);
  for (const bad of [
    { ...pose, action: 0 },
    { ...pose, hold: { ...hold, x: 50 } },
    { ...pose, hold: { ...hold, id: 131 } },
    { ...pose, hold: { ...hold, id: 257 } },
  ]) {
    assert.equal(validPose(bad), false);
    await assert.rejects(sync('a', 4, bad));
  }
});
