import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, DoubleSide, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { readFileSync } from 'node:fs';
import { bodyAt, Ground, WALK_SPEED, works } from '../src/components/reflejo/ground';
import { district } from '../src/components/reflejo/expansion';
import { assembly } from '../src/components/reflejo/vehicles/assembly';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { foundations } from '../src/components/reflejo/vega/solid';
import { railCorridor, railPoint, railLength, stops } from '../src/components/reflejo/vega/rail-corridor';

test('IGR-RT · rail distance, return, south-side platforms and train clearance', () => {
  assert.ok(Math.abs(railLength - 4320.902) < 0.05);
  assert.ok(Math.abs(stops[1].distance - stops[0].distance - 1705.38) < 0.05);
  for (const platform of stops) {
    const { distance: d, x, z, yaw } = platform;
    assert.ok(platform.start < d - 28.85 && platform.end > d + 28.85);
    for (const s of [-28.85, 0, 28.85]) {
      const point = railPoint(d + s);
      assert.ok(Math.hypot(point.x - x - Math.sin(yaw) * s, point.z - z - Math.cos(yaw) * s) < 0.001);
    }
    for (const sign of [-1, 1]) {
      const f = railPoint(d, sign, 1.79);
      assert.ok(f.z > z && Math.abs(Math.hypot(f.x - x, f.z - z) - 1.79) < 0.00001);
    }
  }
  for (let d = -29; d < railLength + 29; d += 2) {
    const p = railPoint(d),
      q = railPoint(d + 2),
      r = railPoint(d, -1);
    assert.ok(q.x > p.x && Math.abs(Math.hypot(q.x - p.x, q.z - p.z) - 2) < 0.0005);
    assert.ok(Math.abs(q.yaw - p.yaw) < 0.004);
    assert.ok(p.x === r.x && p.z === r.z && Math.abs(r.yaw - p.yaw - Math.PI) < 1e-8);
  }
});

test('Montijo · walk and drive over all three road crossings in both directions', () => {
  const ground = new Ground([...district().parts, ...works()]),
    material = new MeshStandardMaterial();
  const line = railCorridor(new Group(), material, false);
  const streets = foundations(
    JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8')),
    ground,
  );
  const school = ground.pieces.find((o) => o.part.automobile === 'school');
  assert.ok(school);
  const spec = assembly(ground).spec(school.id);
  const clear = ground.fixtures(line.parts);
  try {
    for (const [x, z] of [
      [3446.17, -1292.94],
      [4436.12, -1293.48],
      [4534.96, -1295.56],
    ]) {
      for (const direction of [-1, 1]) {
        streets.focus(x, z);
        const p = bodyAt(x, z - direction * 7);
        let high = 0;
        for (let i = 0; i < 220; i++) {
          p.vz = direction * WALK_SPEED;
          ground.advance(p, 1 / 30);
          high = Math.max(high, p.y);
        }
        assert.ok(direction * (p.z - z) > 6, 'blocked at ' + x);
        assert.ok(high >= 0.22 && high < 0.25 && Math.abs(p.y - ground.floor(p.x, p.z)) < 0.002 && p.y < 0.09, 'deck at ' + x);
        const car = { ...spec.rest, x, y: 0, z: z - direction * 12, yaw: direction === 1 ? 0 : Math.PI };
        const drive = vehiclePhysics(ground, spec);
        for (let n = 0; n < 200 && (car.z - z) * direction < 8; n++) {
          drive.step(car, 1 / 60, 1, 0, false);
          assert.equal(drive.impact, 0);
        }
        assert.ok((car.z - z) * direction >= 8, 'car blocked at ' + x);
      }
    }
  } finally {
    clear();
    streets.dispose();
    line.dispose();
    material.dispose();
  }
});

test('Central tunnel · hidden spawn and streamed geometry with shared material', () => {
  for (const mobile of [false, true]) {
    const root = new Group(),
      material = new MeshStandardMaterial({ side: DoubleSide });
    const line = railCorridor(root, material, mobile);
    let disposed = 0;
    material.addEventListener('dispose', () => disposed++);
    const start = railPoint(0),
      pos = railPoint(100);
    line.update(start.x, start.z);
    root.updateMatrixWorld(true);
    for (const y of [0.35, 1.63, 3.54]) {
      const ray = new Raycaster(
        new Vector3(pos.x, y, pos.z),
        new Vector3(-Math.sin(pos.yaw), 0, -Math.cos(pos.yaw)),
        0,
        71,
      );
      assert.ok(ray.intersectObject(root, true).length);
    }
    for (const { x, z } of stops) {
      line.update(x, z);
      assert.ok(root.children.length > 0 && root.children.length <= (mobile ? 9 : 13));
      for (const mesh of root.children) {
        assert.ok(mesh instanceof Mesh && mesh.material === material);
        assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
      }
    }
    line.update(0, 0);
    assert.equal(root.children.length, 0);
    line.update(start.x, start.z);
    line.dispose();
    assert.equal(root.children.length, 0);
    assert.equal(disposed, 0);
    material.dispose();
  }
});
