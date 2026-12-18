import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { projects } from '../src/lib/projects';
import { casePath } from '../src/lib/project-stories';
import { finishes } from '../src/components/district/brand-catalog';
import { cardUrl } from '../src/components/district/postcard';
import { block, catRoute, count, delta, localTime, newest, nextClue, shops, wrap } from '../src/components/district/street';
import { sampleTour, stay, cadence, tourLength } from '../src/components/district/tour';
import { manoeuvre } from '../src/components/district/vehicles-drive';

test('each Latech project has one address, its original artwork and both views of the shop', () => {
  assert.equal(shops.length, projects.length);
  assert.equal(new Set(shops.map((s) => s.id)).size, count);
  assert.deepEqual(new Set(shops.map((s) => s.id)), new Set(projects.map((p) => p.id)));
  assert.equal(newest, projects.at(-1)?.id);
  for (const shop of shops) {
    assert.equal(casePath(shop), '/proyectos/' + shop.id);
    assert.ok(shop.hint && shop.action && shop.undo && shop.pitch);
    assert.notEqual(shop.action, shop.undo);
    const brand = finishes[shop.id];
    assert.ok(brand.aspect > 0 && brand.photo && brand.photoAspect);
    for (const dir of ['', 'portrait', 'brands', 'backdrops', 'actions']) {
      const file = join('public', 'district', dir, shop.id + '.webp');
      const data = readFileSync(file);
      assert.equal(data.subarray(0, 4).toString('ascii'), 'RIFF', file);
      assert.equal(data.subarray(8, 12).toString('ascii'), 'WEBP', file);
      assert.equal(data.readUInt32LE(4), data.length - 8, file);
    }
  }
});

test('saved postcards point to the original public shop and contain no session data', () => {
  for (const [index, shop] of shops.entries()) {
    const url = new URL(cardUrl(index));
    assert.equal(url.origin, 'https://serviciosonlineweb.com');
    assert.equal(url.pathname, '/distrito');
    assert.equal(url.hash, '#' + shop.id);
    assert.equal(url.search, '');
  }
});

test('street travel is continuous in either direction, including across both ends', () => {
  for (let i = 0; i < count; i++)
    for (let j = -count; j < count * 2; j++) {
      const change = delta(i, j);
      assert.equal(wrap(i + change), wrap(j));
      assert.ok(Math.abs(change) <= count / 2);
      assert.equal(delta(i, j + count), change);
    }
  for (const n of [-count - 0.25, -0.25, count - 0.25, count + 0.75]) {
    assert.equal(delta(n, n + 1.25), 1.25);
    assert.equal(delta(n, n - 0.375), -0.375);
  }
  assert.equal(delta(0, count - 1), -1);
  assert.equal(delta(count - 1, 0), 1);
});

test('the local clock handles Madrid summer time, the holiday boundary and light changes', () => {
  const at = (s: string) => localTime(new Date(s));
  assert.deepEqual(at('2026-12-31T23:21:00Z'), {
    day: '2027-01-01',
    clock: '00:21',
    phase: 'Noche',
    season: 'invierno',
    holidays: true,
  });
  assert.equal(at('2027-01-06T22:59:59Z').holidays, true);
  assert.equal(at('2027-01-06T23:00:00Z').holidays, false);
  assert.equal(at('2027-07-12T05:10:00Z').phase, 'Amanecer');
  assert.equal(at('2027-07-12T18:55:00Z').phase, 'Atardecer');
  assert.equal(at('2027-07-12T18:55:00Z').clock, '20:55');
  assert.equal(at('2027-07-12T18:55:00Z').season, 'verano');
  assert.equal(at('2027-03-16T12:15:00Z').phase, 'Día');
  assert.equal(at('2027-03-16T12:15:00Z').season, 'primavera');
  assert.equal(at('2027-10-11T21:16:00Z').season, 'otoño');
});

test('three distinct cats every Madrid day, all clues resolve even when collected out of order', () => {
  const covered = new Set<number>();
  for (let i = 0; i < 366; i++) {
    const { day } = localTime(new Date(Date.UTC(2028, 0, 1 + i, 12)));
    const trail = catRoute(day);
    assert.equal(trail.length, 3);
    assert.equal(new Set(trail).size, 3);
    assert.deepEqual(catRoute(day), trail);
    for (const stop of trail) {
      assert.ok(stop >= 0 && stop < count);
      covered.add(stop);
    }
    const [a, b, c] = trail;
    assert.ok(nextClue(trail, []).includes(shops[a].hint));
    assert.ok(nextClue(trail, [c]).includes(shops[a].hint));
    assert.ok(nextClue(trail, [a, c]).includes(shops[b].hint));
    assert.match(nextClue(trail, [b, c, a]), /vuelto a casa/);
  }
  assert.equal(covered.size, count);
});

test('tour covers each stop exactly once, stays long enough for the practice car, then ends', () => {
  for (let origin = 0; origin < count; origin++) {
    const visited = new Set<number>();
    for (let i = 0; i < count; i++) {
      const start = i * cadence;
      const snapshot = sampleTour(start + 1, origin);
      assert.equal(snapshot.index, wrap(origin + i));
      assert.equal(snapshot.position, origin + i);
      assert.equal(snapshot.action, true);
      assert.equal(snapshot.done, false);
      visited.add(snapshot.index);
      assert.ok(sampleTour(start + 0.75 + manoeuvre.duration, origin).action);
      assert.ok(stay > 0.75 + manoeuvre.duration);
    }
    assert.equal(visited.size, count);
    assert.equal(sampleTour(tourLength, origin).done, true);
    assert.equal(sampleTour(tourLength + 17, origin).index, wrap(origin - 1));
  }
  const first = sampleTour(0, count - 2);
  let x = first.position * block + first.car,
    gaze = first.gaze;
  for (let frame = 1; frame <= 60 * tourLength; frame++) {
    const snapshot = sampleTour(frame / 60, count - 2);
    const next = snapshot.position * block + snapshot.car;
    const kmh = (next - x) * 60 * 3.6;
    assert.ok(kmh >= -1e-8 && kmh <= 30);
    assert.ok(snapshot.gaze >= 0 && snapshot.gaze <= 1);
    assert.ok(Math.abs(snapshot.gaze - gaze) < 0.03, 'no sudden movement when the camera turns towards a shop');
    x = next;
    gaze = snapshot.gaze;
  }
});
