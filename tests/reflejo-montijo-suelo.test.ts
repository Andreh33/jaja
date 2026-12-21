import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { montijo } from '../src/components/reflejo/vega/montijo';
import { angle, gardens, localPoint, paving, sueloMontijo } from '../src/components/reflejo/vega/montijo-suelo';
import { foundations } from '../src/components/reflejo/vega/solid';
import { approach, halls, threshold } from '../src/components/reflejo/vega/council';
import { addresses, type Valley } from '../src/components/reflejo/vega/data';
import { mapArrival } from '../src/components/reflejo/rendezvous';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const [ox, oz] = data.plazas[0].at;
const spawn = addresses(data).find((p) => p.id === 'vega-plaza-0')!;
function setup() {
  const ground = new Ground([]);
  const base = foundations(data, ground);
  base.focus(ox, oz);
  return { ground, base };
}

test('Montijo bandstand is reachable on foot from both staircases, with rails along the closed sides', () => {
  const { ground, base } = setup();
  const [x, z] = localPoint(-6.7, 0);
  const body = bodyAt(ox + x, oz + z, paving.walk);
  for (const sign of [1, -1]) {
    const seen: number[] = [];
    body.vx = 3 * sign * Math.cos(angle);
    body.vz = -3 * sign * Math.sin(angle);
    for (let j = 0; j < 268; j++) {
      const previous = body.y;
      ground.advance(body, 1 / 60);
      assert.ok(body.grounded);
      assert.ok(Math.abs(body.y - previous) < 0.18);
      const level = Number(body.y.toFixed(3));
      if (seen.at(-1) !== level) seen.push(level);
    }
    assert.deepEqual(seen, [0.072, 0.246, 0.42, 0.593, 0.767, 0.76, 0.767, 0.593, 0.42, 0.246, 0.072]);
    assert.ok(Math.hypot(body.x - ox + sign * x, body.z - oz + sign * z) < 0.001);
  }
  for (const [x, z] of gardens) assert.ok(!ground.safe(bodyAt(ox + x, oz + z, paving.walk), true));
  for (const side of [-1, 1]) {
    const [x, z] = localPoint(0, 4.055 * side);
    assert.ok(!ground.safe(bodyAt(ox + x, oz + z, 0.76), true));
  }
  base.dispose();
});

test('All five Montijo arrivals and the town hall porch stay accessible', () => {
  const { ground, base } = setup();
  const places = Array.from({ length: 5 }, (_, i) => mapArrival(ground, spawn, i));
  for (const [i, p] of places.entries()) {
    assert.equal(p.y, sueloMontijo(p.x - ox, p.z - oz));
    assert.ok(ground.safe(bodyAt(p.x, p.z, p.y), true));
    for (const q of places.slice(0, i)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.93);
  }
  const hall = halls[0];
  const landing = threshold(hall, spawn, false);
  assert.equal(ground.floor(landing.x, landing.z), paving.porch);
  const body = bodyAt(landing.x, landing.z, paving.porch);
  assert.equal(approach(body, hall.yaw), hall);
  assert.ok(ground.safe(body, true));
  body.vx = 3 * hall.s;
  body.vz = 3 * hall.c;
  for (let i = 0; i < 80; i++) ground.advance(body, 1 / 60);
  assert.ok(Math.hypot(body.x - landing.x, body.z - landing.z) > 3.99);
  assert.equal(body.y, paving.cobbles);
  base.dispose();
});

test('Both levels of detail match the eight stair treads, promenade, kerb ramps, lanes and arcade', () => {
  for (const mobile of [false, true]) {
    const plaza = montijo(mobile);
    const surface = plaza.getObjectByName('Solería')!;
    const ray = new Raycaster();
    ray.ray.direction.set(0, -1, 0);
    function check(x: number, z: number, level = sueloMontijo(x, z)) {
      ray.ray.origin.set(x, 2, z);
      const hit = ray.intersectObject(surface)[0];
      if (!level) return assert.ok(!hit);
      assert.ok(hit, `Missing surface at ${x},${z}`);
      assert.ok(Math.abs(hit.point.y - level) < 0.0001, `Surface at ${x},${z} is ${hit.point.y}, floor ${level}`);
    }
    for (let x = -32.116; x < 35; x += 0.75) {
      for (let z = -31.907; z < 26; z += 0.75) if (Math.hypot(x, z) > 6) check(x, z);
    }
    check(0, 0, 0.76);
    const steps = data.plazas[0].walls.filter(([x, z]) => Math.hypot(x - ox, z - oz) < 6);
    assert.equal(steps.length, 8);
    for (const [x, z, , , level] of steps) check(x - ox, z - oz, level);
    for (const side of [-1, 1]) for (const cross of [-2.7, 0.41, 5]) {
      for (let t = -0.07; t < 1.65; t += 0.05) {
        check(...localPoint(cross, side * (paving.halfDepth + t)));
        check(...localPoint(side * (paving.halfWidth + t), cross));
      }
    }
  }
});
