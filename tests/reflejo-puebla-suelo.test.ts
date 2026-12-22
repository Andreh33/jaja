import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { Yard } from '../src/components/reflejo/vega/puebla';
import { parkingPuebla, streetEdge } from '../src/components/reflejo/vega/puebla-calle';
import { roadInk } from '../src/components/reflejo/road-wear';
import {
  townHall,
  churchDoor,
  plazaLevel,
  sueloPuebla,
  plazaPaving,
  thresholdSteps,
} from '../src/components/reflejo/vega/puebla-suelo';
import { floorY } from '../src/components/reflejo/vega/hogar-pisos';
import { foundations } from '../src/components/reflejo/vega/solid';
import { addresses, type Valley } from '../src/components/reflejo/vega/data';
import { mapArrival } from '../src/components/reflejo/rendezvous';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const [ox, oz] = data.plazas[1].at;
const entrances = [
  [15.3, -17.2, 19.1, -13.1, 1.135, 7.3],
  [15.3, -17.2, 19.1, -13.1, 3.8, 1.26],
  [16.3, 14.4, 12.3, 18.75, 2.4, 1.26],
  [-15.1, 15.8, -19.7, 10.8, 4, 1.26],
  [-16.81, -16.87, -13.7, -20.4, 1.32, 1.26],
].map(([a, b, x, z, u, run]) => {
  const angle = Math.atan2(z - b, x - a);
  const s = Math.sin(angle),
    c = Math.cos(angle);
  return { s, c, run, point: (depth: number) => [a + c * u - s * depth, b + s * u + c * depth] as const };
});
test('La pintura de Puebla se apoya en el asfalto y deja libres las escaleras', () => {
  for (const mobile of [false, true]) {
    const yard = new Yard();
    plazaPaving(yard, mobile);
    parkingPuebla(yard);
    yard.lift = plazaLevel - .07;
    streetEdge(yard, mobile);
    const surface = new Mesh(yard.finish(), new MeshBasicMaterial({side:DoubleSide}));
    const ray = new Raycaster();
    ray.ray.direction.set(0,-1,0);
    const height = (x:number,z:number) => {
      ray.ray.origin.set(x,1.8,z);
      return ray.intersectObject(surface).map(h=>h.point.y);
    };
    const ink = yard.material.flatMap((k,i)=>k===roadInk?[i]:[]);
    assert.ok(ink.length>=64);
    for (const i of ink) {
      const [x,y,z] = yard.pos.slice(i*3,i*3+3);
      assert.ok(y<.032 && height(x,z).some(base=>base>.02&&y-base>.002&&y-base<.009));
    }
    for (const {point,run} of entrances) {
      for (let d=.06;d<run;d+=.14) {
        const [x,z]=point(d);
        assert.ok(Math.abs(height(x,z)[0]-sueloPuebla(x,z))<.0001);
      }
    }
    surface.material.dispose();
    surface.geometry.dispose();
  }
});
test('Puebla has four accessible corners and a guarded, step-free ramp', () => {
  const ground = new Ground([]);
  const base = foundations(data, ground);
  base.focus(ox, oz);
  for (const { point, s, c, run } of entrances) {
    const [x, z] = point(-0.6);
    const body = bodyAt(ox + x, oz + z);
    const ticks = Math.round((run + 1.2) / 0.05);
    for (const sign of [1, -1]) {
      body.vx = -3 * s * sign;
      body.vz = 3 * c * sign;
      let changes = 0;
      for (let j = 0; j < ticks; j++) {
        const last = body.y;
        ground.advance(body, 1 / 60);
        assert.ok(body.grounded);
        assert.ok(Math.abs(body.y - last) < (run > 2 ? 0.055 : 0.2));
        if (Math.abs(body.y - last) > 0.001) changes++;
        assert.ok(Math.abs(body.y - sueloPuebla(body.x - ox, body.z - oz)) < 0.0001);
      }
      assert.ok(run > 2 ? changes > 130 : changes === 4);
      assert.ok(Math.abs(body.y - (sign === 1 ? plazaLevel : 0)) < 0.00001);
    }
    assert.ok(Math.hypot(body.x - x - ox, body.z - z - oz) < 0.001);
  }
  assert.equal(ground.floor(ox + 9.04, oz - 0.16), plazaLevel);
  assert.equal(sueloPuebla(0, 50), 0);
  // This control point is inside the doorway of cadastral lot 16689.
  assert.equal(ground.floor(ox, oz + 50), floorY);
  base.dispose();
});
test('All five arrival slots stay on the raised plaza without overlapping', () => {
  const ground = new Ground([]);
  const base = foundations(data, ground);
  const spawn = addresses(data).find((p) => p.id === 'vega-plaza-1')!;
  base.focus(ox, oz);
  const places = Array.from({ length: 5 }, (_, i) => mapArrival(ground, spawn, i));
  for (const [i, p] of places.entries()) {
    assert.equal(p.y, plazaLevel);
    assert.ok(ground.safe(bodyAt(p.x, p.z, p.y), true));
    for (const q of places.slice(0, i)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.93);
  }
  base.dispose();
});
test('Puebla collision height matches the visible access slabs, pavements and doorsteps', () => {
  const yard = new Yard();
  plazaPaving(yard);
  thresholdSteps(yard, townHall);
  thresholdSteps(yard, churchDoor);
  const surface = new Mesh(yard.finish(), new MeshBasicMaterial({ side: DoubleSide }));
  const ray = new Raycaster();
  function check(x: number, z: number) {
    ray.ray.origin.set(x, 3, z);
    ray.ray.direction.set(0, -1, 0);
    const hit = ray.intersectObject(surface)[0];
    assert.ok(hit, `Missing pavement at ${x},${z}`);
    assert.ok(
      Math.abs(hit.point.y - sueloPuebla(x, z)) < 0.0001,
      `Surface at ${x},${z} is ${hit.point.y}, floor ${sueloPuebla(x, z)}`,
    );
  }
  for (const entry of [townHall, churchDoor])
    for (const [, depth] of entry.steps) check(...entry.point(0, depth - 0.08));
  check(...townHall.point(0, 1.36));
  for (const { point, run } of entrances) {
    if (run > 2) for (let d = 0.05; d < run; d += 0.1) check(...point(d));
    else for (const d of [0.09, 0.57, 1.07, 1.47]) check(...point(d));
  }
  check(9.04, -0.16);
  surface.material.dispose();
  surface.geometry.dispose();
});
