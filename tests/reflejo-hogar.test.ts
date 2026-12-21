import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inside, type Shell, type Valley } from '../src/components/reflejo/vega/data';
import { Batch } from '../src/components/reflejo/vega/geometry';
import { partition, breakable, failure, type Plan } from '../src/components/reflejo/vega/fracture';
import { golpesMuebles, hogar, muebles } from '../src/components/reflejo/vega/hogar';

const v: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const row: Shell = [
  624,
  0,
  0,
  2,
  14,
  [4, 8],
  [0, 0, 1000, 0, 1000, 1000, 0, 1000, 350, 380, 350, 620, 650, 620, 650, 380],
  [],
  [[0, -1]],
];
const layout = () => partition(row, 100);
function render(p: Plan, loss: Set<number>, mobile = false) {
  const b = new Batch();
  hogar(p, failure(p, loss), mobile, v, b);
  return b;
}

test('Room batches avoid the courtyard, remain in their shell and are stable after reload', () => {
  const plan = layout(),
    opening = new Set([plan.base[3].key]);
  for (const mobile of [false, true]) {
    const b = render(plan, opening, mobile);
    assert.ok(b.pts.length > 600);
    assert.equal(b.pts.length, b.uv.length);
    assert.equal(b.pts.length, b.tint.length);
    assert.ok(b.ids.every((n) => n >= 0 && n < b.pts.length / 3));
    for (let i = 0; i < b.pts.length; i += 3) {
      assert.ok(inside(row, b.pts[i], b.pts[i + 2]));
      assert.ok(b.pts[i + 1] >= 0.022 && b.pts[i + 1] < row[0] / 100);
    }
    assert.deepEqual(render(layout(), opening, mobile).pts, b.pts);
  }
});
test('Furniture breaks with support or direct hits and fragments survive a total collapse', () => {
  const plan = layout();
  const intact = failure(plan, new Set([plan.base[3].key]));
  const parts = muebles(plan, intact, v);
  assert.ok(parts.length > 1);
  assert.deepEqual(golpesMuebles(plan, intact, v, { x: 92, y: 1, z: 0 }, 1), []);
  for (const part of parts) {
    const hits = golpesMuebles(plan, intact, v, part, 0.1);
    assert.ok(hits.length && hits.every((k) => plan.base.some((c) => c.key === k)));
    const state = failure(plan, new Set([...intact.gone, ...hits]));
    assert.ok(muebles(plan, state, v).length < parts.length);
  }
  const collapse = new Set(plan.base.map((c) => c.key));
  assert.deepEqual(muebles(plan, failure(plan, collapse), v), []);
  const debris = render(plan, collapse);
  assert.ok(debris.pts.length > 60);
  assert.ok(debris.pts.every((v, i) => i % 3 !== 1 || v < 0.2));
  assert.deepEqual(render(layout(), collapse).pts, debris.pts);
});
test('Public premises keep their authored layouts and ordinary rooms have reachable collisions', () => {
  let excluded = 0,
    furnished = 0;
  for (const [shells] of Object.values(v.tiles)) {
    for (const row of shells) {
      if (!breakable(row)) continue;
      const p = partition(row, 1000);
      const state = failure(p, new Set());
      const parts = muebles(p, state, v);
      if (row[8].some(([, index]) => v.places[index]?.[6])) {
        assert.equal(parts.length, 0);
        assert.equal(render(p, new Set()).pts.length, 0);
        excluded++;
        continue;
      }
      if (parts.length) furnished++;
      for (const part of parts) {
        const c = Math.cos(part.ry!),
          s = Math.sin(part.ry!);
        for (const i of [-0.5, 0.5])
          for (const j of [-0.5, 0.5]) {
            const x = part.x + c * i * part.w + s * j * part.d,
              z = part.z - s * i * part.w + c * j * part.d;
            assert.ok(inside(row, x, z));
          }
      }
    }
  }
  assert.equal(excluded, 11);
  assert.ok(furnished > 18500);
});
