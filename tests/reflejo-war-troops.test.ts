import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { troops, type UnitPose } from '../src/components/reflejo/war/troops';
import { pattern } from '../src/components/reflejo/war/troops/pattern';
import { articulation, boneCount, bones } from '../src/components/reflejo/war/troops/rig';
import { combatCloth } from '../src/components/reflejo/war/troops/cloth';

const unit = (kind: UnitPose['kind'] = 0, id = 11): UnitPose => ({
  id,
  kind,
  x: 0,
  y: 0,
  z: 0,
  pitch: 0,
  yaw: 0,
  vx: 0,
  vz: 0,
  speed: 0,
  fall: 0,
  shot: 0,
  hurt: 0,
});
const groups = [0, 1, 2] as const;
const rig = articulation();
function sample(o: UnitPose, phase = 0) {
  const data = new Float32Array(16 * boneCount);
  rig(o, phase, 1.3, data, 0);
  assert.ok(data.every(Number.isFinite));
  return Array.from({ length: boneCount }, (_, i) => new T.Matrix4().fromArray(data, 16 * i));
}
const position = (a: T.Matrix4) => new T.Vector3().setFromMatrixPosition(a);

test('Cooperative compact clients accept all 32 actors, even in one batch', () => {
  for (const compact of [false, true]) {
    const scene = new T.Scene(),
      render = troops(scene, compact);
    const children = scene.children[0].children;
    assert.equal(children.length, 3);
    const meshes = children.map((c) => {
      assert.ok(c instanceof T.InstancedMesh);
      return c;
    });
    let disposed = 0;
    for (const mesh of meshes) {
      assert.equal(mesh.count, 0);
      assert.ok(mesh.castShadow && mesh.receiveShadow);
      assert.ok(mesh.customDepthMaterial);
      mesh.geometry.addEventListener('dispose', () => disposed++);
    }
    for (const kind of groups) {
      const rows = Array.from({ length: 32 }, (_, i) =>
        Object.freeze({ ...unit(kind, 100 + i), x: i * 0.5, hurt: i / 31 }),
      );
      render.update(1 / 90, 0.335, rows);
      assert.equal(meshes[kind].count, 32);
      assert.ok(meshes[kind].visible);
      assert.equal(meshes[kind].geometry.getAttribute('response').getX(31), 1);
      assert.ok(meshes.every((m, i) => i === kind || !m.visible));
    }
    const mixed = Array.from({ length: 32 }, (_, i) => unit(groups[i % 3], i));
    render.update(1 / 70, 0.48, mixed);
    assert.deepEqual(
      meshes.map((m) => m.count),
      [11, 11, 10],
    );
    render.update(1 / 60, 0.5, []);
    assert.ok(meshes.every((m) => !m.visible && !m.count));
    render.dispose();
    render.dispose();
    render.update(0.02, 1, [unit()]);
    assert.equal(disposed, 3);
    assert.equal(scene.children.length, 0);
  }
});

test('All joint matrices fit in one RGBA32F row, including the final slot', () => {
  const stamp = combatCloth(32);
  try {
    assert.equal(stamp.transforms.image.width, 4 * boneCount);
    assert.equal(stamp.transforms.image.height, 32);
    rig({ ...unit(2), x: -142.451, z: 69.346 }, 1.6, 4.4, stamp.data, 31);
    assert.equal(stamp.data[31 * boneCount * 16 + 12], Math.fround(-142.451));
    assert.equal(stamp.data.at(-1), 1);
    assert.ok(stamp.data.subarray(0, 31 * 16 * boneCount).every((n) => n === 0));
    assert.ok(stamp.data.every(Number.isFinite));
  } finally {
    stamp.dispose();
  }
});

test('Geometry has complete palettes, finite normals and bounded mobile cost', () => {
  for (const kind of groups)
    for (const compact of [true, false]) {
      const geo = pattern(kind, compact);
      try {
        const total = geo.index!.count / 3;
        assert.ok(total > 1800 && total < (compact ? 5500 : 11000));
        const p = geo.getAttribute('position'),
          n = geo.getAttribute('normal'),
          j = geo.getAttribute('joint');
        assert.ok(p.count === n.count && n.count === j.count);
        const usage = new Set<number>();
        for (let i = 0; i < p.count; i++) {
          usage.add(j.getX(i));
          assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)));
          const length = Math.hypot(n.getX(i), n.getY(i), n.getZ(i));
          assert.ok(length > 0.98 && length < 1.02);
        }
        assert.deepEqual(
          Array.from(usage).sort((a, b) => a - b),
          Array.from({ length: boneCount }, (_, i) => i),
        );
        assert.ok(geo.index!.array.every((v) => v >= 0 && v < p.count));
      } finally {
        geo.dispose();
      }
    }
});

test('Weapon and visor follow the agreed yaw and positive pitch points upwards', () => {
  for (const kind of groups) {
    for (const yaw of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) {
      const forward = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const matrices = sample({ ...unit(kind), yaw });
      for (const pivot of [bones.gun, bones.head]) {
        const facing = new T.Vector3(0, 0, -1).transformDirection(matrices[pivot]);
        assert.ok(facing.dot(forward) > 0.96);
        const elevated = sample({ ...unit(kind), yaw, pitch: 0.68 });
        assert.ok(new T.Vector3(0, 0, -1).transformDirection(elevated[pivot]).y > 0.39);
      }
      const head = position(matrices[bones.head]);
      assert.ok(head.y > 1.55 && head.y < 1.68);
      assert.ok(Math.hypot(head.x, head.z) < 0.147);
      const fire = sample({ ...unit(kind), yaw, shot: 1 });
      assert.ok(Math.abs(matrices[bones.spark].determinant()) < 1e-7);
      assert.ok(fire[bones.spark].determinant() > 0.51);
      assert.ok(position(fire[bones.gun]).sub(position(matrices[bones.gun])).dot(forward) < -0.012);
    }
  }
});

test('Gait raises one boot at a time and keeps both hands attached to the rifle', () => {
  for (const kind of groups) {
    const step = { ...unit(kind), speed: 3.14, vz: -3.14 };
    const left = sample(step, -Math.PI / 2),
      right = sample(step, Math.PI / 2);
    assert.ok(position(left[bones.boot]).y - position(left[bones.boot + 1]).y > 0.075);
    assert.ok(position(right[bones.boot + 1]).y - position(right[bones.boot]).y > 0.075);
    for (const phase of [-2.121, 0, 0.8, 1.88])
      for (const pitch of [-0.61, 0, 0.72]) {
        const limbs = sample({ ...step, pitch, shot: 0.47 }, phase);
        const local = limbs[bones.gun].clone().invert();
        for (let k = 0; k < 2; k++) {
          const grip = position(limbs[bones.palm + k]);
          const coords = grip.clone().applyMatrix4(local);
          assert.ok(Math.abs(coords.z - (k === 0 ? 0.009 : -0.268)) < 1e-5);
          const offset = new T.Vector3(0, 0.294, 0).applyMatrix4(limbs[bones.elbow + k]);
          assert.ok(offset.distanceTo(grip) < 1e-5);
        }
      }
  }
});

test('Blast arc follows impulse, separates the weapon and settles on the local floor', () => {
  for (const kind of groups)
    for (let k = 0; k < 8; k++) {
      const theta = Math.PI * k * 0.25;
      const dir = new T.Vector3(Math.sin(theta), 0, Math.cos(theta));
      const o = {
        ...unit(kind, k + 21),
        x: -178.125,
        y: 4.71,
        z: 137.81,
        hurt: 1,
        vx: dir.x * 7.55,
        vz: dir.z * 7.55,
      };
      const initial = sample(o),
        flight = sample({ ...o, fall: 0.28 }),
        down = sample({ ...o, fall: 0.994 });
      const base = position(initial[bones.root]),
        finish = position(down[bones.root]);
      assert.ok(position(flight[bones.root]).y > base.y + 0.106);
      assert.ok(finish.clone().sub(base).dot(dir) > 1.27);
      assert.ok(finish.y > o.y + 0.12 && finish.y < o.y + 0.384);
      assert.ok(position(down[bones.gun]).y < o.y + 0.17);
      for (const part of [bones.boot, bones.boot + 1, bones.palm, bones.palm + 1, bones.gun, bones.head]) {
        assert.ok(position(down[part]).y > o.y + 0.032);
      }
      const palm = position(down[bones.palm]).applyMatrix4(down[bones.gun].clone().invert());
      assert.ok(palm.distanceTo(new T.Vector3(-0.008, -0.074, 0.009)) > 0.061);
    }
});
