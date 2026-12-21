import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Ground, bodyAt, height, RUN_SPEED } from '../src/components/reflejo/ground';
import {
  combatEye,
  combatKeyboard,
  combatMovement,
  combatPosture,
  postureKeys,
  postureMask,
} from '../src/components/reflejo/posture';
import { compactPose, validPose, PoseHistory } from '../src/components/reflejo/network/movement';
import { localPerformance } from '../src/components/reflejo/figures/performance';
import { figure } from '../src/components/reflejo/figures';
import { ally } from '../src/components/reflejo/war/ally';

function rig() {
  const b = bodyAt(5, 5);
  const g = new Ground([]);
  const posture = combatMovement(b, g);
  function walk(speed = 0, frames = 120) {
    for (let i = 0; i < frames; i++) {
      posture.step(1 / 120);
      b.vx = posture.speed(speed);
      g.advance(b, 1 / 120);
      assert.ok(posture.eyes < (b.tall ?? height));
    }
  }
  return { b, g, posture, walk };
}

test('Only distinct left Ctrl presses count, game chords keep moving and firing', () => {
  const keys = postureKeys();
  const press = (code: string, repeat = false, inBattle = true) =>
    keys.down(
      {
        code,
        repeat,
        ctrlKey: true,
        altKey: false,
        metaKey: false,
      },
      inBattle,
    );
  assert.equal(press('ControlLeft', false, false), 'native');
  assert.equal(press('ControlRight'), 'native');
  assert.equal(press('ControlLeft'), 'lower');
  assert.equal(press('ControlLeft', true), 'held');
  assert.equal(press('ControlLeft'), 'held');
  for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyX', 'ArrowUp', 'Space']) {
    assert.equal(press(code), 'game');
    assert.equal(press(code, false, false), 'native');
  }
  assert.equal(press('KeyT'), 'native');
  keys.up('ControlLeft');
  assert.equal(press('ControlLeft'), 'lower');
  keys.reset();
  assert.equal(press('KeyA'), 'native');
  const log: string[] = [];
  const lock = combatKeyboard({
    async lock(codes) {
      log.push(codes.join(','));
    },
    unlock() {
      log.push('release');
    },
  });
  lock(true);
  lock(true);
  lock(false);
  lock(false);
  assert.deepEqual(log, ['KeyW,KeyA,KeyS,KeyD', 'release']);
  assert.doesNotThrow(() => combatKeyboard()(true));
});

test('Single, slow, fast and mobile taps; Space rises one stage at a time', () => {
  const { b, posture, walk } = rig();
  assert.equal(posture.rise(), 'jump');
  assert.equal(posture.lower(10), true);
  assert.equal(posture.posture, 'crouching');
  posture.step(1 / 120);
  assert.ok(posture.eyes > 1.055 && posture.eyes < 1.578);
  walk();
  assert.equal(posture.eyes, 1.055);
  assert.ok(posture.speed(RUN_SPEED) < 1.6);
  posture.lower(600);
  assert.equal(posture.posture, 'crouching');
  posture.clearTap();
  posture.lower(700);
  assert.equal(posture.posture, 'crouching');
  posture.lower(920);
  walk();
  assert.equal(posture.posture, 'prone');
  assert.equal(posture.eyes, 0.42);
  assert.ok(posture.speed(RUN_SPEED) < 0.85);
  assert.equal(posture.rise(), 'rise');
  walk();
  assert.equal(posture.eyes, 1.055);
  assert.equal(posture.rise(), 'rise');
  walk();
  assert.equal(posture.eyes, 1.578);
  assert.equal(b.tall, undefined);
  assert.equal(posture.rise(), 'jump');
  posture.lower(1500, true);
  posture.lower(5900, true);
  assert.equal(posture.posture, 'prone');
  b.swimming = true;
  posture.step(1 / 120);
  assert.equal(posture.lower(6000), false);
  assert.equal(posture.bits, 0);
  assert.equal(b.tall, undefined);
  b.swimming = false;
  b.grounded = false;
  assert.equal(posture.lower(6200), false);
});

test('A crawler fits through the opening, cannot stand inside it, and clears both lintels', () => {
  const { b, g, posture, walk } = rig();
  g.fixtures([
    { x: 7, y: 0.86, z: 5, w: 1.8, h: 0.2, d: 4, color: '#fff', surface: 'steel' },
    { x: 9, y: 1.46, z: 5, w: 1.8, h: 0.2, d: 4, color: '#fff', surface: 'steel' },
  ]);
  walk(RUN_SPEED);
  assert.ok(b.x < 5.79);
  posture.lower(0);
  walk(RUN_SPEED);
  assert.ok(b.x < 5.79);
  posture.lower(230);
  walk(RUN_SPEED);
  assert.ok(b.x > 6.4 && b.x < 7);
  assert.equal(posture.rise(), 'blocked');
  assert.equal(posture.posture, 'prone');
  walk(RUN_SPEED, 270);
  assert.equal(posture.rise(), 'rise');
  assert.equal(posture.rise(), 'blocked');
  assert.equal(posture.posture, 'crouching');
  walk(RUN_SPEED, 195);
  assert.ok(b.x > 10.3);
  assert.equal(posture.rise(), 'rise');
  assert.equal(posture.posture, 'standing');
});

test('A streamed ceiling only stops upward movement under it and prevents clearance onto a step', () => {
  const { b, g, walk } = rig();
  b.x = 1000;
  let cap = 2.45;
  g.extension = { roof: () => 0, blocked: () => false, ceiling: (_x, _z, y) => (y < 2.55 ? cap : Infinity) };
  assert.ok(g.safe(b));
  assert.equal(g.safe({ ...b, y: 1 }), false);
  assert.ok(g.safe({ ...b, y: 2.55 }));
  b.vy = 7.8;
  b.grounded = false;
  let max = 0;
  for (let i = 0; i < 120; i++) {
    walk(0, 1);
    max = Math.max(max, b.y);
  }
  assert.ok(Math.abs(max - (cap - height)) < 1e-5);
  assert.ok(b.grounded);
  cap = 2.02;
  g.fixtures([
    { x: 1002, y: 0.15, z: 5, w: 3, h: 0.3, d: 4, color: '#fff', surface: 'steel' },
    { x: 1003, y: 0.3, z: 5, w: 2, h: 0.6, d: 4, color: '#fff', surface: 'steel' },
  ]);
  walk(2.28);
  assert.ok(b.x < 1001.69);
  assert.ok(Math.abs(b.y - 0.3) < 1e-5);
  cap = Infinity;
  walk(2.28, 40);
  assert.ok(b.x > 1002);
  assert.ok(Math.abs(b.y - 0.6) < 1e-5);
});

test('Co-op pose history carries posture without changing feet or charging a free-play power', () => {
  const { b, posture } = rig();
  const history = new PoseHistory();
  const now = performance.now() + 100;
  for (const [i, expected] of [1.578, 1.055, 0.42, 1.055, 1.578].entries()) {
    if (i === 1 || i === 2) posture.lower(i * 100);
    if (i >= 3) posture.rise();
    const action = (33 & ~postureMask) | posture.bits;
    const pose = compactPose({ x: b.x, y: b.y, z: b.z, yaw: 0, pitch: 0, action });
    assert.ok(validPose(pose));
    assert.equal(combatPosture(action), posture.posture);
    assert.equal(combatEye(action), expected);
    assert.equal(pose.y, 0);
    assert.equal(action & ~postureMask, 33);
    history.record(pose, now + i * 12);
  }
  assert.deepEqual(
    history.trace(now + 50).frames.map((f) => combatEye(f[6])),
    [1.578, 1.055, 0.42, 1.055],
  );
});

test('The ally skeleton bends without changing limb lengths, with boots on the floor and wrists on each weapon', () => {
  const { b, g } = rig();
  const p = new Vector3(),
    q = new Vector3();
  for (const compact of [false, true]) {
    const player = figure({ kind: 1, color: 2 }, 3, compact);
    const gun = ally(player),
      root = player.root;
    const node = (name: string) => root.getObjectByName(name)!;
    for (const posture of ['crouching', 'prone', 'crouching', 'standing'] as const) {
      for (let frame = 0; frame < 60; frame++) {
        const motion = localPerformance(b, 0, 0, 0, frame / 60, 0, 0, g);
        motion.posture = posture;
        player.animate(1 / 60, motion);
        gun.update(0, false, 0);
        root.updateMatrixWorld(true);
        for (const side of [-1, 1]) {
          const foot = node('Pie ' + side),
            knee = node('Rodilla ' + side);
          foot.getWorldPosition(p);
          knee.getWorldPosition(q);
          assert.ok(Math.abs(p.distanceTo(q) - 0.414) < 1e-5);
          assert.ok(q.y > 0.08, 'knee above ground');
          for (const [a, z] of [
            [-0.085, -0.194],
            [-0.073, -0.214],
            [-0.085, 0.072],
          ]) {
            p.set(0, a, z).applyMatrix4(foot.matrixWorld);
            assert.ok(p.y > -0.025, 'shoe above ground ' + p.y);
          }
        }
      }
      const expected = posture === 'prone' ? 0.42 : posture === 'crouching' ? 1.055 : 1.578;
      assert.ok(Math.abs(node('Cabeza').getWorldPosition(p).y - expected) < 0.05);
      for (const id of [0, 1, 2, 3] as const) {
        gun.update(id, false, 0);
        root.updateMatrixWorld(true);
        const tool = root.children.find((o) => o.visible && o.name.startsWith('Compañero'))!;
        for (const side of [-1, 1]) {
          p.set(0, -0.071, 0).applyMatrix4(node('Guante ' + side).matrixWorld);
          tool.worldToLocal(p);
          q.set(0, id === 3 ? -0.109 : -0.068, side === 1 ? 0 : id === 3 ? -0.196 : -0.227);
          assert.ok(p.distanceTo(q) < 0.061, 'wrist clearance ' + p.distanceTo(q));
        }
      }
    }
    gun.dispose();
    player.dispose();
  }
});
