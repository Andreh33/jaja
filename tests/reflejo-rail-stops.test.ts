import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { railPoint, stops } from '../src/components/reflejo/vega/rail-corridor';
import {
  railDeck,
  railEdge,
  railFixtures,
  railStops,
  railPlaces,
} from '../src/components/reflejo/vega/rail-stops';
import { foundations } from '../src/components/reflejo/vega/solid';
import { readFileSync } from 'node:fs';
import { type Valley } from '../src/components/reflejo/vega/data';

for (const stop of stops) {
  const at = (u: number, z: number) => railPoint(stop.distance + u, 1, z);
  test(stop.id + ' has clearance along the train, each door and the spawn point', () => {
    const g = new Ground([]);
    const release = g.fixtures(railFixtures());
    const place = railPlaces().find((e) => e.id === 'vega-tren-' + stop.id)!;
    assert.ok(place);
    assert.ok(g.safe({ x: place.x, y: place.y!, z: place.z }));
    assert.equal(g.peerHeight(place.x, place.z, 0.59, true), railDeck);
    for (let u = -29; u < 29; u += 0.25) {
      const train = at(u, 0);
      const lane = at(u, railEdge + 1.23);
      assert.ok(g.safe({ ...train, y: 0 }));
      assert.equal(g.peerHeight(lane.x, lane.z, 0.59, true), railDeck);
      assert.ok(g.safe({ ...lane, y: railDeck }), String(u));
    }
    for (const k of [-1, 0, 1])
      for (const dir of [-1, 1]) {
        for (let d = 1.47; d <= 4.03; d += 0.1)
          assert.ok(g.safe({ ...at(k * 17.82 + dir * 5.35, d), y: railDeck }));
      }
    release();
  });
  test(
    stop.id + ' can be reached from the town on foot with the surrounding cadastral parcels active',
    () => {
      const g = new Ground([]);
      const v: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
      const fixtures = foundations(v, g);
      fixtures.focus(stop.x, stop.z);
      const start = at(stop.id === 'montijo' ? -0.88 : 9, stop.id === 'montijo' ? 21 : 11);
      const body = bodyAt(start.x, start.z);
      body.y = 0;
      for (let n = 0; n < 570; n++) {
        body.vx = 2.2 * Math.cos(stop.yaw);
        body.vz = -2.2 * Math.sin(stop.yaw);
        g.advance(body, 1 / 60);
        if ((body.x - stop.x) * -Math.cos(stop.yaw) + (body.z - stop.z) * Math.sin(stop.yaw) < 3.54) break;
      }
      assert.ok(
        (body.x - stop.x) * -Math.cos(stop.yaw) + (body.z - stop.z) * Math.sin(stop.yaw) < 3.6,
        JSON.stringify(body),
      );
      assert.ok(Math.abs(body.y - railDeck) < 0.02);
      fixtures.dispose();
    },
  );
}
test('Both station batches use finite indexed geometry and keep the train loading gauge clear', () => {
  for (const mobile of [false, true]) {
    const root = railStops(mobile, { value: 0 });
    assert.equal(root.children.length, 2);
    for (const p of root.children) {
      const mesh = p.children[0] as T.Mesh;
      assert.equal(mesh.castShadow,true);
      assert.equal(mesh.receiveShadow,true);
      const geo = mesh.geometry,
        pos = geo.getAttribute('position');
      assert.ok(pos.count > 3000 && pos.count < 30000);
      assert.ok(geo.index?.array.every((n) => n < pos.count));
      for (const attr of Object.values(geo.attributes)) assert.ok(attr.array.every(Number.isFinite));
      for (let i = 0; i < pos.count; i++) assert.ok(pos.getZ(i) >= railEdge - 0.001);
      geo.dispose();
      (mesh.material as T.Material).dispose();
    }
  }
});
