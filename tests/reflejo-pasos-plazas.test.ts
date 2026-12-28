import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector2 } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { type Valley, plazaPaving } from '../src/components/reflejo/vega/data';
import { alignStreets } from '../src/components/reflejo/vega/replanteo';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { foundations } from '../src/components/reflejo/vega/solid';
import { Yard } from '../src/components/reflejo/vega/puebla';
import { plazaLights, streams } from '../src/components/reflejo/vega/puebla-agua';
import { sueloPuebla } from '../src/components/reflejo/vega/puebla-suelo';
import { rosarioPaving, rosarioDeck, rosarioWalls } from '../src/components/reflejo/vega/rosario';
import {
  angle,
  localPoint,
  northBay,
  paving,
  sueloMontijo,
} from '../src/components/reflejo/vega/montijo-suelo';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
supplement(data);
alignStreets(data);
const at = plazaPaving(data);

test('Rosario · la banda central, las juntas y las losas conservan una rasante hasta el extremo este', () => {
  const [x0, z0] = data.plazas[1].at;
  const yard = new Yard();
  rosarioPaving(yard);
  const surface = new Mesh(yard.finish(), new MeshBasicMaterial({ side: DoubleSide }));
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  for (const [x, z] of [
    [30.5, 15.38],
    [34.3, 16.2],
    [42.91, 18.42],
    [50.3, 20.31],
    [54.51, 22.29],
    [55.2, 22.57],
    [60, 23.41],
    [69, 23.8],
    [78, 23.04],
    [84.36, 22.19],
  ]) {
    for (const delta of [-2.08, -1.7, -1.14, 0, 0.92, 1.71, 2.14]) {
      const v = z + delta;
      assert.equal(at(x + x0, v + z0), rosarioDeck);
      assert.equal(sueloPuebla(x, v), rosarioDeck);
      ray.ray.origin.set(x, 1, v);
      const hit = ray.intersectObject(surface)[0];
      assert.ok(hit && Math.abs(hit.point.y - rosarioDeck) < 0.0001, x + ' ' + v + ' ' + hit?.point.y);
      if (!delta) assert.equal(surface.geometry.attributes.coat.getX(hit.face!.a), 23);
    }
  }
  assert.equal(at(x0 + 73, z0 + 28.88), 0);
  assert.equal(at(x0 + 73, z0 + 18.11), 0);
  surface.material.dispose();
  surface.geometry.dispose();
});

test('Rosario · el eje se recorre en ambos sentidos y las bases de los bolardos se apoyan en el suelo', () => {
  const [x, z] = data.plazas[1].at;
  const ground = new Ground([]),
    base = foundations(data, ground);
  base.focus(x + 58, z + 20);
  for (const p of rosarioWalls(x, z)) {
    assert.ok(Math.abs(p.y - p.h / 2 - at(p.x, p.z)) < 1e-6);
  }
  const route = [
    [28, 15.2],
    [31.56, 15.53],
    [34.83, 16.37],
    [42.92, 18.37],
    [48.94, 19.78],
    [54.86, 22.48],
    [59.96, 23.42],
    [70.56, 23.83],
    [85.55, 21.98],
  ];
  for (const path of [route, [...route].reverse()]) {
    const body = bodyAt(x + path[0][0], z + path[0][1], rosarioDeck);
    for (const [a, b] of path.slice(1)) {
      const dx = x + a - body.x,
        dz = z + b - body.z;
      const n = Math.ceil(Math.hypot(dx, dz) * 20);
      body.vx = (60 * dx) / n;
      body.vz = (60 * dz) / n;
      for (let j = 0; j < n; j++) {
        ground.advance(body, 1 / 60);
        assert.ok(body.grounded);
        assert.ok(Math.abs(body.y - rosarioDeck) < 1e-5);
      }
      assert.ok(Math.hypot(body.x - x - a, body.z - z - b) < 0.001, body.x + ' ' + body.z);
    }
  }
  base.dispose();
});

test('Montijo · se suben los dos peldaños del norte y la rampa contigua sigue libre', () => {
  const [x, z] = data.plazas[0].at;
  const ground = new Ground([]),
    base = foundations(data, ground);
  base.focus(x, z);
  for (const u of [northBay.u, 0]) {
    const [a, b] = localPoint(u, -paving.halfDepth - 3.1);
    const body = bodyAt(x + a, z + b, sueloMontijo(a, b));
    const heights = new Set<number>();
    for (const sign of [1, -1]) {
      body.vx = 3 * sign * Math.sin(angle);
      body.vz = 3 * sign * Math.cos(angle);
      for (let j = 0; j < 111; j++) {
        const prev = body.y;
        ground.advance(body, 1 / 60);
        heights.add(body.y);
        assert.ok(body.grounded && Math.abs(body.y - prev) < 0.135, body.x + ' ' + body.z + ' ' + body.y);
        assert.ok(Math.abs(body.y - at(body.x, body.z)) < 0.0001);
      }
      assert.equal(body.y, sign > 0 ? paving.walk : paving.cobbles);
    }
    assert.equal(heights.has(northBay.upper), u === northBay.u);
    assert.equal(heights.has(northBay.lower), u === northBay.u);
    assert.ok(Math.hypot(body.x - x - a, body.z - z - b) < 0.001);
  }
  base.dispose();
});

test('Puebla · las luces se apagan de día y los surtidores no exigen otra captura', () => {
  const lights = plazaLights(
    [
      [0, 0],
      [1, 1],
    ],
    4.86,
  );
  assert.ok(!lights.mesh.visible);
  lights.update(1, 0.5);
  assert.ok(lights.mesh.visible);
  const mat = lights.mesh.material;
  assert.ok(!mat.depthWrite && mat.transparent);
  lights.update(0, 1);
  assert.ok(!lights.mesh.visible);
  mat.dispose();
  lights.mesh.geometry.dispose();
  const clock = { value: new Vector2() };
  const yard = new Yard();
  yard.rod([0, 0, 0], [0, 2, 0], 0.042, 0xeeeeff);
  const jets = streams(yard.finish(), clock);
  assert.equal(jets.material.uniforms.uPuebla, clock);
  assert.ok(jets.material.forceSinglePass && !jets.material.depthWrite);
  jets.geometry.dispose();
  jets.material.dispose();
});
