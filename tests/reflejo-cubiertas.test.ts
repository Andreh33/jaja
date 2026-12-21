import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { type Shell, type Valley, survey, field, sector } from '../src/components/reflejo/vega/data';
import { roofHeight, roofDistance, roofPoints } from '../src/components/reflejo/vega/cubiertas';
import { Batch, building } from '../src/components/reflejo/vega/geometry';
import { holes, failure, partition } from '../src/components/reflejo/vega/fracture';
import { foundations } from '../src/components/reflejo/vega/solid';
import { soffitDepth } from '../src/components/reflejo/vega/hogar-pisos';

const down = new Vector3(0, -1, 0),
  up = new Vector3(0, 1, 0);
const roof = (id = 97): Shell => [
  360,
  0,
  0,
  1,
  id,
  [4],
  [0, 0, 800, 0, 800, 1600, 0, 1600],
  [2, 3, 0, 2, 0, 1],
  [],
];
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-7, a + ' expected ' + b);

test('Both faces, diagonal and gables agree with the exact six roof triangles', () => {
  const row = roof();
  const top = 3.6 + 1.35 + 0.02,
    eave = 3.6 + 0.013;
  for (const z of [0.01, 3, 8, 15.99]) {
    for (const x of [0.02, 2, 3.8, 4, 4.2, 6, 7.99]) {
      const y = eave + (top - eave) * (1 - Math.abs(x - 4) / 4);
      near(roofHeight(row, x, z), y);
      near(roofDistance(row, new Vector3(x, 10, z), down, 10), 10 - y);
      near(roofDistance(row, new Vector3(x, 1, z), up, 10), 3.6 - soffitDepth - 1);
    }
  }
  const front = new Vector3(4, 4.5, -1),
    back = new Vector3(4, 4.5, 17);
  near(roofDistance(row, front, new Vector3(0, 0, 1), 20), 1);
  near(roofDistance(row, back, new Vector3(0, 0, -1), 20), 1);
  near(roofDistance(row, new Vector3(-1, (eave + top) / 2, 4), new Vector3(1, 0, 0), 20), 3);
  assert.equal(roofDistance(row, front, new Vector3(0, 0, 1), 0.6), 0.6);
  assert.equal(roofDistance(row, new Vector3(4, top + 0.001, -1), new Vector3(0, 0, 1), 20), 20);
  assert.equal(roofDistance(row, new Vector3(9, 8, 3), down, 20), 20);
  const old = roofPoints(row);
  assert.equal(old, roofPoints(row));
  row[0] += 300;
  assert.notEqual(old, roofPoints(row));
  near(roofHeight(row, 4, 8), top + 3);
});

test('Flat terraces, courtyards, concave lots and industrial roof pitches', () => {
  const row = roof(95);
  near(roofHeight(row, 4, 8), 3.6);
  near(roofDistance(row, new Vector3(4, 10, 8), down, 20), 6.4);
  near(roofDistance(row, new Vector3(4, 1, 8), up, 20), 3.6 - soffitDepth - 1);
  const court = roof();
  court[5].push(8);
  court[6].push(300, 600, 300, 1000, 500, 1000, 500, 600);
  assert.equal(roofPoints(court), undefined);
  near(roofDistance(court, new Vector3(2, 10, 8), down, 20), 6.4);
  assert.equal(roofDistance(court, new Vector3(4, 10, 8), down, 20), 20);
  assert.equal(roofDistance(court, new Vector3(4, 1, 8), up, 20), 20);
  const odd = roof();
  odd[6] = [0, 0, 800, 0, 200, 200, 0, 1600];
  assert.equal(roofPoints(odd), undefined);
  const shed = roof();
  shed[1] = 1;
  shed[6] = [0, 0, 2500, 0, 2500, 1500, 0, 1500];
  near(roofHeight(shed, 12.5, 7.5), 3.6 + 2 + 0.02);
});

test('A strike on the ridge, a gable, the soffit or the old slab has one stable shared address', () => {
  const row = roof(),
    plan = partition(row, 12_345);
  const damage = (point: Vector3, known = new Set<number>()) => holes(plan, point, 0.16, 1, false, known);
  for (const point of [
    new Vector3(4, 4.97, 8),
    new Vector3(4, 4.6, 0),
    new Vector3(4, 4.6, 16),
    new Vector3(4, 3.6, 8),
    new Vector3(4, 3.6 - soffitDepth, 8),
  ]) {
    const keys = damage(point);
    assert.ok(keys.includes(plan.first));
    assert.equal(failure(plan, new Set(keys)).roof, true);
    assert.ok(!damage(point, new Set(keys)).includes(plan.first));
  }
  assert.ok(!damage(new Vector3(4, 5.4, 8)).includes(plan.first));
  assert.ok(!damage(new Vector3(0.1, 4.75, 16)).includes(plan.first));
});

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));

test('Every sloped lot in the cadastral map supports the centre of each rendered incline', () => {
  const batch = new Batch(),
    p = new Vector3(),
    v = new Vector3();
  let checked = 0;
  for (const [rows] of Object.values(data.tiles))
    for (const row of rows) {
      if (!roofPoints(row)) continue;
      batch.pts.length = batch.uv.length = batch.ids.length = batch.tint.length = 0;
      building(batch, row, true);
      assert.equal(batch.ids.length, 24);
      for (const i of [9, 12, 18, 21]) {
        p.set(0, 0, 0);
        for (let j = 0; j < 3; j++) p.add(v.fromArray(batch.pts, batch.ids[i + j] * 3));
        p.multiplyScalar(1 / 3);
        near(roofHeight(row, p.x, p.z), p.y);
        p.y += 4;
        near(roofDistance(row, p, down, 8), 4);
      }
      checked++;
    }
  assert.ok(checked > 8000);
});

test('A streamed Montijo ridge stops a shot and supports the player until it is destroyed', () => {
  const ground = new Ground([]),
    streets = foundations(data, ground);
  const [x, z] = data.plazas[0].at;
  const row = data.tiles[sector(field(x), field(z))][0].find((r) => r[4] === 8601)!;
  const points = roofPoints(row)!;
  const center = points[4].clone().lerp(points[5], 0.5);
  const eye = center.clone().addScaledVector(up, 3);
  try {
    streets.focus(x, z);
    assert.ok(center.y > row[0] * 0.01 + 0.4);
    near(ground.floor(center.x, center.z, eye.y), center.y);
    const ray = ground.ray(eye, down, 5);
    near(ray.length, 3);
    const plan = partition(row, 12_345);
    const state = failure(plan, new Set(holes(plan, ray.point, 0.1, 1, false, new Set())));
    assert.ok(state.roof);
    streets.change(row[4], { plan, state });
    assert.ok(ground.floor(center.x, center.z, eye.y) < center.y - 0.3);
    assert.ok(ground.ray(eye, down, 5).length > 3.3);
    streets.change(row[4]);
    near(ground.ray(eye, down, 5).length, 3);
  } finally {
    streets.dispose();
  }
});

test('El lateral de un tejado alto bloquea el salto desde la casa contigua sin atravesarlo', () => {
  const map: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
  survey(map, JSON.parse(readFileSync('public/district/reflejo/vega/alturas-v1.json', 'utf8')));
  const row = Object.values(map.tiles)
    .flatMap((t) => t[0])
    .find((r) => r[4] === 14932)!;
  const points = roofPoints(row)!;
  const center = points[4].clone().lerp(points[5], 0.5);
  const ground = new Ground([]),
    streets = foundations(map, ground);
  try {
    streets.focus(center.x, center.z);
    const walker = bodyAt(center.x, center.z, center.y);
    for (let i = 0; i < 48; i++) {
      walker.vx = 0;
      walker.vz = 6.7;
      ground.advance(walker, 1 / 30);
      assert.ok(
        ground.safe(walker),
        'Intersección en paso ' + i + ' a ' + walker.z + ' m, altura ' + walker.y,
      );
      assert.ok(walker.y > 7, 'Cayó al interior del tejado');
    }
    assert.ok(walker.z > center.z + 4);
  } finally {
    streets.dispose();
  }
});
