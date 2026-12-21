import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, DoubleSide, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { readFileSync } from 'node:fs';
import { bodyAt, Ground, WALK_SPEED, works } from '../src/components/reflejo/ground';
import { district } from '../src/components/reflejo/expansion';
import { assembly } from '../src/components/reflejo/vehicles/assembly';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { molinoLevel, roadAxis, roadGrade } from '../src/components/reflejo/vega/molino-bridge';
import { schedules, sample, type Arrival } from '../src/components/reflejo/vega/rush-routes';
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

test('Montijo · cross the El Molino viaduct and both level crossings by car and on foot', () => {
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
    streets.focus(3446, -1303);
    for (const z of [-1312.2, -1292.94, -1332.52]) {
      const x = roadAxis(z);
      const underside = ground.ray(new Vector3(x, 1, z), new Vector3(0, 1, 0), 12, 'camera').length + 1;
      assert.ok(underside > (z < -1320 ? 3.5 : 6.4) && underside < roadGrade(z), 'underside ' + underside);
      const p = bodyAt(x - 8, z);
      for (let i = 0; i < 220; i++) {
        p.vx = WALK_SPEED;
        ground.advance(p, 1 / 30);
        assert.ok(p.y < 0.3);
      }
      assert.ok(p.x > x + 7, 'underpass ' + JSON.stringify(p));
    }
    for (const dir of [1, -1]) {
      const start = dir === 1 ? -1369 : -1243;
      const p = bodyAt(roadAxis(start), start);
      let high = 0;
      for (let i = 0; i < 1800 && dir * (p.z - start) < 127; i++) {
        p.vz = dir * WALK_SPEED;
        p.vx = (roadAxis(p.z + p.vz / 30) - p.x) * 30;
        ground.advance(p, 1 / 30);
        high = Math.max(p.y, high);
      }
      assert.ok(dir * (p.z - start) > 125 && high > 8 && p.y < 0.2, 'walker ' + JSON.stringify(p));
      for (const vehicle of [spec, trafficSpec(spec.rest, 0)]) {
        const z = dir === 1 ? -1329 : -1242;
        const car = { ...spec.rest, x: 3446.1, z, y: roadGrade(z), yaw: dir === 1 ? 0 : Math.PI };
        const drive = vehiclePhysics(ground, vehicle);
        high = 0;
        for (let i = 0; i < 680 && dir * (car.z - z) < 84; i++) {
          drive.step(car, 1 / 60, 1, 0, false);
          high = Math.max(high, car.y);
          assert.equal(drive.impact, 0, JSON.stringify(car));
        }
        assert.ok(dir * (car.z - z) > 83 && high > 7.95, 'car ' + JSON.stringify(car));
      }
    }
    for (const [x, z] of [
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
        assert.ok(
          high >= 0.22 && high < 0.25 && Math.abs(p.y - ground.floor(p.x, p.z)) < 0.002 && p.y < 0.09,
          'deck at ' + x,
        );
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
    line.update(3446, -1303);
    root.updateMatrixWorld(true);
    for (const z of [-1312.35, -1292.94]) {
      const ray = new Raycaster(new Vector3(roadAxis(z), 0.4, z), new Vector3(0, 1, 0), 0, 11);
      const hits = ray.intersectObject(root, true);
      assert.ok(hits[0].point.y > 6.48 && hits[0].point.y < 7.6);
      assert.ok(hits.some((hit) => Math.abs(hit.point.y - roadGrade(z)) < 0.04));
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

test('El Molino · scheduled cars take both lanes above the rail corridor', () => {
  const data = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
  const traffic = new Set([...schedules(data).values()].flat());
  const directions = new Set();
  for (const trip of traffic) {
    if (!trip.track.line.some((p) => Math.abs(p.x - 3446) < 4 && Math.abs(p.z + 1304) < 6)) continue;
    const pose = {} as Arrival;
    for (let i = 0; i < trip.track.period; i += 0.1) {
      sample(trip, i, pose);
      if (Math.abs(pose.z + 1303) > 10 || Math.abs(pose.x - 3446) > 5) continue;
      const dir = Math.sign(Math.cos(pose.yaw));
      assert.ok((molinoLevel(pose.x, pose.z) ?? 0) > 7.6);
      assert.ok((pose.x - roadAxis(pose.z)) * dir < -0.95);
      directions.add(dir);
    }
  }
  assert.equal(directions.size, 2);
});
