import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { Ground, works, bodyAt } from '../src/components/reflejo/ground';
import { routes } from '../src/components/reflejo/paseantes/routes';
import { district } from '../src/components/reflejo/expansion';
import { Pose } from '../src/components/reflejo/paseantes/motionPose';
import { gestures } from '../src/components/reflejo/paseantes/motionGestures';
import { populate, type Walker } from '../src/components/reflejo/paseantes/route-cast';
import { festival } from '../src/components/reflejo/paseantes/party';

test('mayor: the public takes the plaza, stays above pavement, salutes the balcony and resumes walking', () => {
  const ground = new Ground([...district().parts, ...works()]);
  const crowd = routes(ground),
    target = { x: 0, y: 6.52, z: -103 };
  const camera = new PerspectiveCamera(65, 1.8, 0.031, 880);
  camera.position.set(0, 8, -103);
  camera.lookAt(0, 0, -87);
  const initial = structuredClone(crowd.people);
  const original = crowd.people.map((o) => o.body);
  for (let i = 0; i < 388; i++) {
    crowd.party('mayor', target);
    crowd.update(1 / 30, i / 30, camera);
    if (i % 45 === 0)
      for (const person of crowd.people) {
        assert.ok(ground.safe(person.body, true));
        assert.ok(person.speed < 6.4);
      }
  }
  const crowdNear = crowd.people.filter((p) => (p.applause ?? 0) > 0.87);
  assert.ok(crowdNear.length > 100, crowdNear.length + ' near');
  let facing = 0;
  for (const p of crowdNear) {
    const b = p.body,
      dx = target.x - b.x,
      dz = target.z - b.z;
    if (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz > 0.97 * Math.hypot(dx, dz)) facing++;
    assert.equal(p.body, original[p.id]);
  }
  assert.ok(facing > 93, 'facing ' + facing);
  const freeze = structuredClone(crowd.people);
  crowd.update(0, 60, camera);
  assert.deepEqual(crowd.people, freeze);
  crowd.party('normal', target);
  assert.ok(crowd.people.every((p) => !p.applause && !p.admire));
  crowd.reset();
  assert.deepEqual(crowd.people, initial);
});

test('chase needs line of sight, then follows around a wall even when the player disappears behind it', () => {
  const ground = new Ground([
    { x: 0, z: 0, y: 1.55, w: 5, h: 3.1, d: 0.52, color: '#ffffff', surface: 'stone' },
  ]);
  const cast: Walker[] = [];
  populate(ground, cast);
  cast.length = 2;
  const [chaser, hidden] = cast;
  Object.assign(chaser.person, { body: bodyAt(0, 4), yaw: 0 });
  Object.assign(hidden.person, { body: bodyAt(0, -4), yaw: Math.PI });
  const party = festival(ground, cast, (w, x, z) => {
    if (!ground.safe({ x, y: 0, z })) return false;
    w.person.body.x = x;
    w.person.body.z = z;
    return true;
  });
  const camera = new PerspectiveCamera();
  for (let i = 0; i < 6; i++) {
    party.party('chase', { x: 0, y: 0, z: 1 });
    party.prepare(1 / 30, i / 30, camera);
  }
  assert.equal(party.active(0), true);
  assert.equal(party.active(1), false);
  hidden.person.stunned = true;
  let around = false;
  for (let i = 0; i < 218; i++) {
    party.party('chase', { x: 0, y: 0, z: -5 });
    party.prepare(1 / 30, i / 30, camera);
    const old = chaser.person.body;
    const x = old.x,
      z = old.z;
    party.follow(chaser, 1 / 30, i / 30, cast);
    assert.ok(ground.safe(old, true));
    assert.ok(Math.hypot(old.x - x, old.z - z) < 0.22);
    if (Math.abs(old.x) > 2.79) around = true;
  }
  assert.equal(around, true);
  assert.ok(chaser.person.body.z < -2, 'z ' + chaser.person.body.z);
  assert.equal(party.active(1), false);
  party.party('normal', camera.position);
  assert.ok(!party.active(0));
});

test('applause synchronises both hands and leaves an articulated elbow', () => {
  const person = routes(new Ground([])).people[0];
  person.applause = 1;
  person.admire = 0.29;
  person.yaw = 0;
  const pose = new Pose();
  let open = 0,
    contact = 1;
  for (let i = 0; i < 161; i++) {
    gestures(pose, person, i / 60, 0, 0, 0, 0, 0);
    const gap = pose.point[5].distanceTo(pose.point[8]);
    open = Math.max(open, gap);
    contact = Math.min(contact, gap);
    for (const arm of [3, 6]) {
      assert.ok(Math.abs(pose.point[arm].distanceTo(pose.point[arm + 1]) - 0.296) < 0.0001);
      assert.ok(Math.abs(pose.point[arm + 1].distanceTo(pose.point[arm + 2]) - 0.251) < 0.0001);
    }
    assert.ok(new Vector3(0, 0, -1).applyQuaternion(pose.rotation[2]).y > 0);
  }
  assert.ok(open > 0.35 && contact < 0.064);
});
