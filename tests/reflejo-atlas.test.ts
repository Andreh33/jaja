import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addresses, type Valley } from '../src/components/reflejo/vega/data';
import {
  area,
  areas,
  gesture,
  label,
  localView,
  overview,
  project,
  scaleBar,
  unproject,
} from '../src/components/reflejo/vega/atlas';

const valley: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const places = addresses(valley);
const district = { id: 'estudio', name: 'Estudio', hint: '', zone: 'Plaza', x: 0, z: 9, yaw: 0 };
const village = places.find((p) => p.name === 'Plaza de España (Barbaño)')!;
const centres = [district, places[0], places[1], village];

test('La vista general encuadra los cuatro núcleos a la misma escala en ordenador y móvil', () => {
  assert.deepEqual(centres.map(area), areas);
  assert.equal(label(village), 'Plaza de España');
  for (const v of [
    { w: 1240, h: 755 },
    { w: 522, h: 271 },
    { w: 294, h: 202 },
  ]) {
    const cam = overview(v, centres);
    for (const p of centres) {
      const at = project(cam, v, p);
      assert.ok(at.x >= 60 && at.x <= v.w - 80);
      assert.ok(at.z > 55 && at.z < v.h - 39);
      const original = unproject(cam, v, at);
      assert.ok(Math.hypot(original.x - p.x, original.z - p.z) < 1e-8);
      assert.ok(localView(v, p, true).scale > cam.scale);
    }
    assert.ok(scaleBar(cam.scale) * cam.scale <= 78);
  }
});
test('Las calles de Barbaño se distinguen de los topónimos parecidos de Montijo', () => {
  const villageStreets = places.filter((p) => area(p) === 'barbano');
  assert.ok(villageStreets.length >= 25);
  assert.ok(villageStreets.some((p) => p.name === 'Lateral Ronda Sur'));
  assert.ok(villageStreets.some((p) => p.name === 'Calzada de Montijo'));
  for (const name of ['Calle Virgen de Barbaño', 'Camino Viejo Barbaño'])
    assert.equal(area(places.find((p) => p.name === name)!), 'montijo');
});
test('El zoom y el arrastre mantienen el punto que queda entre los dedos', () => {
  const v = { w: 860, h: 497 };
  const cam = overview(v, centres);
  const from = { x: 537, z: 224 },
    to = { x: 462, z: 281 };
  const world = unproject(cam, v, from);
  const pinched = gesture(cam, v, from, to, 2);
  const at = project(pinched, v, world);
  assert.ok(Math.abs(at.x - to.x) < 1e-8 && Math.abs(at.z - to.z) < 1e-8);
  const back = gesture(pinched, v, to, from, 0.5);
  assert.ok(Math.abs(cam.x - back.x) < 1e-8 && Math.abs(cam.z - back.z) < 1e-8);
  assert.equal(back.scale, cam.scale);
});
