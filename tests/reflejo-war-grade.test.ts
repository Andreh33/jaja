import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { localSight, sightline, aimedContact, shotEnd } from '../src/components/reflejo/war/grade';
import { duckDrop } from '../src/components/reflejo/war/rules';
test('Un disparo en una cuesta alcanza la cabeza visible y lo detiene la cobertura intermedia', () => {
  const eye = new Vector3(2710, 1.58, 860);
  const target = { x: 2750, y: 0, z: 860, crouch: 1, kind: 0 };
  const rise = (x: number) => (x - 2710) * 0.05;
  const g = new Ground([]);
  g.extension = { relativeRise: rise, roof: () => 0, blocked: () => false };
  const sight = new Vector3(40, 1.622 - duckDrop + rise(target.x) - eye.y, 0).normalize();
  const hit = aimedContact(g, eye, sight, target, 60, 0);
  assert.ok(hit?.head);
  const end = shotEnd(g, new Vector3(), eye, sight, hit.distance);
  assert.ok(Math.abs(end.y - 1.622 + duckDrop) < 0.02);
  const clear = g.fixtures([
    { x: 2730, y: 0.8, z: 860, w: 0.42, d: 8, h: 1.6, surface: 'stone', color: '#ffffff', fixed: true },
  ]);
  const covered = sightline(g, eye, sight, 60);
  assert.ok(covered.item);
  assert.ok(covered.length < 21 && covered.point.y < 1.6);
  assert.equal(aimedContact(g, eye, sight, target, covered.length, 0), undefined);
  clear();
  assert.equal(sightline(g, eye, sight, 60).length, 60);
  const groundHit = sightline(g, eye, new Vector3(1, 0, 0), 60);
  assert.equal(groundHit.terrain, true);
  assert.ok(Math.abs(groundHit.length - 31.6) < 0.00001);
  assert.equal(target.y, 0);
});

test('El bot y el jugador ven la misma cobertura a ambos lados de un cambio de rasante', () => {
  const g = new Ground([]);
  const a = new Vector3(2710, 1.55, 825),
    b = new Vector3(2750, 0.42, 825);
  const profile = (x: number) => -3 + 0.04 * (x - a.x) + 1.3 * Math.sin((Math.PI * (x - a.x)) / 40);
  g.extension = { relativeRise: profile, roof: () => 0, blocked: () => false };
  for (const [from, to] of [
    [a, b],
    [b, a],
  ]) {
    const ray = localSight(g, from, to, 0.22);
    assert.equal(ray.terrain, true);
    assert.ok(ray.length > 1 && ray.length < 38);
  }
  g.extension.relativeRise = (x) => -3 + 0.04 * (x - a.x);
  const clear = g.fixtures([
    { x: 2730, y: 1, z: 825, w: 0.2, d: 3, h: 2, surface: 'stone', color: '#ffffff', fixed: true },
  ]);
  assert.ok(localSight(g, b, a, 0.22).item);
  assert.equal(localSight(g, b, a, 0.22, () => false).item, undefined);
  clear();
  const contact = localSight(g, b, a, 0);
  assert.ok(!contact.terrain && !contact.item);
  assert.ok(contact.point.distanceTo(a) < 1e-6);
});
