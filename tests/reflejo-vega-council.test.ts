import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { bodyAt, Ground, dist } from '../src/components/reflejo/ground';
import { mapArrival } from '../src/components/reflejo/rendezvous';
import { validPose } from '../src/components/reflejo/network/movement';
import { addresses, type Valley } from '../src/components/reflejo/vega/data';
import {
  halls,
  insideHall,
  approach,
  civicLevel,
  councilSolids,
  threshold,
} from '../src/components/reflejo/vega/council';
import { foundations } from '../src/components/reflejo/vega/solid';
import { interiorPuebla } from '../src/components/reflejo/vega/consistorio-puebla';
import { interiorMontijo } from '../src/components/reflejo/vega/consistorio-montijo';
import { panorama } from '../src/components/reflejo/vega/street-view';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const places = addresses(data);
test('Each surveyed local branch has a separate, optional street comparison', () => {
  const views = places.filter((p) => p.project).map((p) => panorama(p));
  assert.equal(views.length, 11);
  assert.equal(new Set(views).size, 11);
  for (const uri of views) {
    assert.ok(uri);
    const u = new URL(uri);
    assert.equal(u.hostname, 'www.google.com');
    assert.equal(u.searchParams.get('map_action'), 'pano');
    assert.match(u.searchParams.get('viewpoint') ?? '', /^38\.\d+,-6\.\d+$/);
  }
  for (const p of places) {
    const url = new URL(panorama(p)!);
    assert.equal(url.searchParams.get('map_action'), 'pano');
    assert.equal(url.searchParams.has('pano'), false);
  }
});
for (const [i, h] of halls.entries()) {
  test(h.name + ' provides five safe arrival and return points on desktop and mobile', () => {
    const entry = places.find((p) => p.name === h.name)!;
    assert.equal(approach({ ...entry, y: 0 }, entry.yaw), h);
    assert.equal(approach({ ...entry, y: 0 }, entry.yaw + Math.PI), undefined);
    const ground = new Ground([]),
      base = foundations(data, ground);
    base.focus(entry.x, entry.z);
    for (const mobile of [false, true]) {
      const room = (i ? interiorPuebla : interiorMontijo)(mobile);
      const clear = ground.fixtures(councilSolids(h, room.userData.solids));
      for (const enter of [true, false]) {
        const target = threshold(h, entry, enter);
        const group = Array.from({ length: 5 }, (_, seat) => mapArrival(ground, target, seat));
        for (const [index, v] of group.entries()) {
          const feet = bodyAt(v.x, v.z, v.y ?? 0);
          ground.recover(feet, v);
          assert.equal(insideHall(feet.x, feet.z, feet.y), enter ? h : undefined);
          assert.ok(Math.abs(feet.y - (enter ? civicLevel : 0)) < 0.4);
          assert.ok(ground.safe(feet, true), v.id + ' ' + index);
          assert.ok(validPose({ ...feet, yaw: v.yaw, pitch: 0, action: 0 }));
          for (const other of group.slice(0, index))
            assert.ok(dist(feet, other) > 0.91, JSON.stringify(group));
        }
      }
      clear();
    }
    base.dispose();
  });
}
