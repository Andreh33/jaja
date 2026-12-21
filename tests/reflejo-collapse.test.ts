import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Frame, p, Q } from '../src/components/reflejo/city/kit';
import { panelFactory } from '../src/components/reflejo/city/panelfactory';
import { studio } from '../src/components/reflejo/city/studio';
import { market } from '../src/components/reflejo/city/market';
import type { City } from '../src/components/reflejo/city';
import { Ground } from '../src/components/reflejo/ground';
import { Support } from '../src/components/reflejo/structure';

function setup(build: (f: Frame) => void) {
  const city: City = { parts: [], places: [] };
  build(new Frame(city));
  const ground = new Ground(city.parts);
  const support = new Support(ground);
  function cut(ids: number[]) {
    for (const id of ids) ground.set(id, true);
    const detected = support.unstable(ids);
    assert.equal(new Set(detected).size, detected.length);
    for (const id of detected) assert.ok(ground.set(id, true));
    return new Set(detected);
  }
  return { ground, support, cut };
}

test('two distributed hits destabilise a four-column floor towards the missing supports', () => {
  for (const yaw of [0, Q, -Q, 2 * Q]) {
    const { ground, support, cut } = setup((root) => {
      const f = new Frame(root.city, 0, 0, 0, yaw);
      for (const x of [-3, 3]) for (const z of [-2, 2]) f.box(x, 2, z, 0.36, 4, 0.36, p.stone);
      f.box(0, 4.2, 0, 8, 0.4, 6, p.brick);
      f.box(0, 5.1, 0, 3, 1.4, 1, p.stone);
      f.box(0, 2, 2, 0.19, 4, 0.07, p.glass);
      f.box(0, 2, 0, 2, 4, 4, p.steel, { automobile: 'school' });
      f.box(0, 2, 0, 0.4, 4, 0.4, p.steel, { carrier: 7 });
      f.box(0, 2, 0, 0.6, 4, 0.6, p.steel, { fixed: true });
    });
    assert.equal(cut([6]).size, 0);
    assert.equal(cut([0]).size, 0);
    const lost = cut([1]);
    assert.deepEqual(lost, new Set([4, 5]));
    const bias = support.bias(5)!;
    assert.ok(bias.x * -Math.cos(yaw) + bias.z * Math.sin(yaw) > 0.99);
    const rebuild = support.connected([5]);
    for (const id of [0, 1, 4, 5]) assert.ok(rebuild.includes(id));
    for (const id of rebuild) ground.set(id, false);
    assert.equal(cut([1]).size, 0);
    assert.equal(support.bias(5), undefined);
  }
});

test('Paneléx: a single lateral post cannot hang a 24 m roof, five cross beams or disconnected landing', () => {
  const { ground, support, cut } = setup((root) => panelFactory(root.at(92, 0, 1)));
  const west = ground.pieces.filter((o) => o.part.x >= 70.5 && o.part.x < 91.95);
  const retained = west.find(
    (o) => Math.abs(o.part.x - 71.22) < 0.01 && Math.abs(o.part.z + 10.525) < 0.01 && o.part.h > 7,
  )!;
  const bypass = west.filter((o) => o !== retained && o.box.min.y < 4.69 && o.box.max.y > 4.69);
  const steps = ground.pieces.filter((o) => o.part.x === 92 && o.part.tread && o.part.h > 3.1);
  const landing = ground.pieces.find((o) => o.part.x === 92 && o.part.w === 4.54)!;
  const roof = west.filter((o) => o.part.d > 24 && o.part.h === 0.25);
  const trusses = west.filter((o) => o.part.w === 17.746);
  const sister = ground.pieces.filter((o) => o.part.x > 95 && o.part.d > 24 && o.part.h === 0.25);
  assert.equal(roof.length, 14);
  assert.equal(sister.length, 14);
  assert.equal(trusses.length, 5);
  assert.equal(steps.length, 14);
  const lost = cut([...bypass, ...steps].map((o) => o.id));
  assert.ok(!retained.dead);
  assert.ok(lost.has(landing.id));
  for (const beam of [...roof, ...trusses]) {
    assert.ok(lost.has(beam.id));
    assert.ok(support.bias(beam.id)!.x > 0.92);
  }
  for (const r of sister) assert.ok(!r.dead);
  for (const q of ground.pieces.filter((o) => o.part.w === 8.06 && o.part.d === 0.093))
    assert.ok(lost.has(q.id));
  const restore = support.connected([roof[0].id, landing.id]);
  assert.ok(restore.includes(steps.at(-1)!.id));
  for (const id of restore) ground.set(id, false);
  assert.equal(ground.pieces[roof[0].id].dead, false);
});

test('JDC: breakage of the glass does not flatten the shop, then loss of wall area drops the upper storey locally', () => {
  const { ground, support, cut } = setup(market);
  const shop = ground.pieces.filter(
    (o) => Math.abs(o.part.x + 104) < 9.71 && o.part.z >= -14.68 && o.part.z < 2.25,
  );
  const panels = shop.filter((o) => o.part.y === 4.73 && o.part.h === 0.33);
  assert.equal(panels.length, 3);
  const window = shop.find((o) => o.part.surface === 'glass' && o.part.y < 3)!;
  cut([window.id]);
  for (const panel of panels) assert.ok(!panel.dead);
  const walls = shop.filter((o) => !o.dead && o.box.min.y < 2.2 && o.box.max.y > 2.2 && o.part.x > -112.5);
  const lost = cut(walls.map((o) => o.id));
  for (const panel of panels) {
    assert.ok(lost.has(panel.id));
    assert.ok(support.bias(panel.id)!.x > 0.8);
  }
  assert.ok(ground.pieces.every((o) => !o.dead || o.part.x < -90));
  assert.ok(Array.from(lost).some((id) => ground.pieces[id].part.y > 8));
});

test('two surviving diagonal pins still lose a broad roof and a simple two-ended beam remains independent', () => {
  const { ground, cut } = setup((f) => {
    for (const x of [-4, 0, 4]) for (const z of [-3, 3]) f.box(x, 2, z, 0.24, 4, 0.24, p.steel);
    f.box(0, 4.2, 0, 10, 0.4, 7, p.stone);
    f.box(15, 1.8, 0, 0.4, 3.6, 0.4, p.stone);
    f.box(19, 1.8, 0, 0.4, 3.6, 0.4, p.stone);
    f.box(17, 3.8, 0, 4.5, 0.4, 0.48, p.steel);
  });
  assert.equal(cut([1, 4]).size, 0);
  assert.equal(cut([7]).size, 0);
  assert.ok(cut([2, 3]).has(6));
  assert.equal(ground.pieces[9].dead, false);
});

test('Paneléx: lost bearings in an older room only affect the next hit to the damaged bay', () => {
  const { ground, support, cut } = setup(panelFactory);
  const roof = ground.pieces.filter((o) => o.part.x < 0 && o.part.d > 24 && o.part.h === 0.25);
  for (const o of ground.pieces) {
    if (o.part.x < 0 && o.part.x > -20 && o.box.min.y < 4.69 && o.box.max.y > 4.69) ground.set(o.id, true);
  }
  const elsewhere = ground.pieces.find((o) => o.part.x > 7 && o.part.text)!;
  cut([elsewhere.id]);
  assert.ok(roof.every((o) => !o.dead));
  cut([roof[3].id]);
  assert.ok(roof.every((o) => o.dead));
  assert.ok(support.bias(roof[0].id)!.x > 0.9);
});

test('F5: clearing the façade drops the cantilever, trusses, clock tower and furniture but keeps the rear span', () => {
  const { ground, support, cut } = setup(studio);
  const front = ground.pieces.filter(
    ({ part: p }) => Math.abs(p.x) < 11.95 && p.z > -3.72 && p.z < -1.5 && p.y > 0 && p.y < 7,
  );
  const floor = ground.pieces.filter(({ part: p }) => p.y === 7 && p.h === 0.24);
  const trusses = ground.pieces.filter(({ part: p }) => p.w === 23.24);
  const terrace = ground.pieces.filter(({ part: p }) => p.foliage && p.y > 7);
  const tower = ground.pieces.filter(({ part: p }) => p.y > 8 && Math.abs(p.x) < 3);
  const left = front.filter((o) => o.part.x < -1.4);
  const right = front.filter((o) => o.part.x >= -1.4);
  cut(left.map((o) => o.id));
  assert.ok(floor.every((o) => !o.dead));
  const lost = cut(right.map((o) => o.id));
  assert.equal(floor.length, 24);
  assert.equal(terrace.length, 2);
  assert.equal(trusses.length, 3);
  assert.ok(tower.length > 10);
  for (const o of [...tower, ...trusses, ...terrace]) {
    assert.ok(o.dead, 'floating ' + o.id);
    if (lost.has(o.id)) assert.ok(support.bias(o.id)!.z > 0.99);
  }
  assert.equal(floor.filter((o) => o.dead).length, 18);
  assert.ok(floor.every((o) => o.dead === o.part.z > -14));
  const repair = support.connected([floor.at(-1)!.id]);
  for (const post of front.filter((o) => o.part.h === 7.08)) assert.ok(repair.includes(post.id));
});

test('Opposing shop rows: the back wall cannot hold the full span after the front piers are removed', () => {
  for (const [x, z, sign] of [
    [-104, 2.1, 1],
    [-80, 2.1, 1],
    [-104, 17.74, -1],
  ]) {
    const { ground, support, cut } = setup(market);
    const bay = ground.pieces.filter(
      ({ part: p }) => Math.abs(p.x - x) < 9.59 && Math.abs(p.z - z) < 0.7 && p.y < 4.2,
    );
    const slab = ground.pieces.filter(
      ({ part: p }) => Math.abs(p.x - x) < 9.55 && Math.abs(p.z - z) < 9.2 && p.y === 4.73 && p.h === 0.33,
    );
    const neighbor = ground.pieces.filter(
      ({ part: p }) => Math.abs(p.x - x) > 15 && p.y === 4.73 && p.h === 0.33,
    );
    assert.equal(slab.length, 3);
    assert.ok(neighbor.length >= 3);
    const lost = cut(bay.map((o) => o.id));
    for (const o of slab) {
      assert.ok(lost.has(o.id), JSON.stringify({ x, z, sign, bay: bay.length }));
      assert.ok(support.bias(o.id)!.z * sign > 0.99);
    }
    assert.ok(neighbor.every((o) => !o.dead));
  }
});
