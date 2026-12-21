import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inside, type Shell, type Valley } from '../src/components/reflejo/vega/data';
import { Batch } from '../src/components/reflejo/vega/geometry';
import { partition, breakable, failure, type Plan } from '../src/components/reflejo/vega/fracture';
import { caidas, golpesMuebles, hogar, muebles } from '../src/components/reflejo/vega/hogar';
import { storeys, world } from '../src/components/reflejo/vega/hogar-planta';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { entry } from '../src/components/reflejo/vega/access';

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
      assert.ok(b.pts[i + 1] >= 0.085 - 1e-8 && b.pts[i + 1] < row[0] / 100);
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
    assert.ok(hits.length && hits.every((k) => plan.cells.some((c) => c.key === k)));
    const state = failure(plan, new Set([...intact.gone, ...hits]));
    assert.ok(muebles(plan, state, v).length < parts.length);
  }
  const collapse = new Set(plan.base.map((c) => c.key));
  assert.deepEqual(muebles(plan, failure(plan, collapse), v), []);
  const debris = render(plan, collapse);
  assert.ok(debris.pts.length > 60);
  assert.ok(debris.pts.every((v, i) => i % 3 !== 1 || v < 0.25));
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

test('A player can enter the stairwell, turn on each landing and walk up three floors', () => {
  const villa: Shell = [
    1364,
    0,
    0,
    4,
    43,
    [4],
    [300000, 0, 300860, 0, 300860, 1240, 300000, 1240],
    [],
    [[0, -1]],
  ];
  const plan = partition(villa, 2100);
  const ground = new Ground([]);
  ground.extension = { blocked: () => false, roof: () => 0 };
  const rooms = storeys(plan);
  assert.equal(rooms.levels, 4);
  assert.ok(rooms.dividers.length);
  const s = rooms.stair!;
  assert.ok(s && !s.straight);
  const state = failure(plan, new Set());
  const clear = ground.fixtures(muebles(plan, state, v));
  const start = -s.d * 0.5 - 0.51,
    u0 = -s.w * 0.25,
    end = -s.d * 0.5 + s.run + s.pad * 0.5;
  const body = { ...bodyAt(), ...world(s, u0, start) };
  function reach(u: number, v: number) {
    const q = world(s, u, v);
    for (let i = 0; i < 200; i++) {
      const dx = q.x - body.x,
        dz = q.z - body.z,
        dist = Math.hypot(dx, dz);
      if (dist < 0.041) return;
      body.vx = (2.28 * dx) / dist;
      body.vz = (2.28 * dz) / dist;
      ground.advance(body, 1 / 60);
    }
    assert.fail('Blocked stair flight');
  }
  for (let floor = 1; floor < rooms.levels; floor++) {
    reach(u0, end);
    reach(-u0, end);
    reach(-u0, start);
    assert.ok(Math.abs(body.y - (0.085 + rooms.rise * floor)) < 0.04);
    reach(u0, start);
  }
  clear();
});

test('Newly lost storeys animate once, leave rubble and remove the matching collisions', () => {
  const p = layout();
  const nil = failure(p, new Set());
  const full = failure(p, new Set(p.base.map((part) => part.key)));
  const falls = caidas(p, nil, full, false, v);
  const roofOnly = failure(p, new Set([p.first]));
  assert.deepEqual(caidas(p, nil, roofOnly, false, v), []);
  assert.deepEqual(muebles(p, roofOnly, v), muebles(p, nil, v));
  const standing = new Batch(),
    rubble = new Batch();
  hogar(p, full, false, v, standing, false, rubble);
  assert.equal(standing.ids.length, 0);
  assert.ok(rubble.ids.length > 0);
  assert.ok(falls.length === row[3]);
  assert.ok(falls[0].y > 3 && falls[1].y < 0.09);
  assert.ok(falls.every(({ batch }) => batch.ids.length && batch.pts.every(Number.isFinite)));
  assert.deepEqual(caidas(p, full, full, false, v), []);
  const light = new Batch();
  hogar(p, nil, false, v, light, true);
  assert.ok(light.pts.length < render(p, new Set()).pts.length);
  const slab = muebles(p, nil, v).find((o) => Math.abs(o.h - 0.173) < 1e-6 && o.y > 2.9)!;
  assert.ok(slab);
  const lost = golpesMuebles(p, nil, v, slab, 0.1);
  const next = failure(p, new Set(lost));
  assert.ok(caidas(p, nil, next, false, v).some((d) => d.y > 3));
  assert.ok(!muebles(p, next, v).some((o) => o.x === slab.x && o.y === slab.y && o.z === slab.z));
});
test('Street doors and internal openings are clear of furniture and steps', () => {
  const p = layout(),
    state = failure(p, new Set());
  const d = entry(row)!;
  const solids = muebles(p, state, v);
  function free(x: number, z: number) {
    for (const part of solids) {
      if (part.y - part.h * 0.5 > 1.68) continue;
      const c = Math.cos(part.ry!),
        s = Math.sin(part.ry!);
      const dx = x - part.x,
        dz = z - part.z;
      assert.ok(
        Math.abs(dx * c - dz * s) > part.w * 0.5 + 0.32 || Math.abs(dx * s + dz * c) > part.d * 0.5 + 0.32,
      );
    }
  }
  for (let dist = 0.1; dist < 2; dist += 0.2)
    free(d.x - Math.sin(d.yaw) * dist, d.z - Math.cos(d.yaw) * dist);
  for (const divider of storeys(p).dividers) {
    const q = world(divider, divider.gap, 0);
    free(q.x, q.z);
  }
});

test('Large homes have a living space, sleeping area and a walk-in bathroom without a door', () => {
  for (const levels of [1, 2, 3]) {
    const shell: Shell = [
      levels * 328,
      0,
      0,
      levels,
      44,
      [4],
      [300000, 0, 301060, 0, 301060, 1470, 300000, 1470],
      [],
      [[0, -1]],
    ];
    const plan = partition(shell, 3000);
    const state = failure(plan, new Set());
    const parts = muebles(plan, state, v);
    assert.ok(parts.some((p) => p.w === 2.26 && p.y < 1));
    assert.ok(parts.some((p) => p.d === 2.12 && (levels === 1 || p.y > 3)));
    assert.ok(storeys(plan).dividers.length);
    const wall = parts.find((p) => p.w === 1.86 && p.surface === 'tile' && p.y < 2)!;
    assert.ok(wall);
    const s = Math.sin(wall.ry!),
      c = Math.cos(wall.ry!);
    for (let d = 1.22; d < 2.66; d += 0.08) {
      const x = wall.x + s * d - c * 0.27,
        z = wall.z + c * d + s * 0.27;
      for (const p of parts) {
        if (p.y - p.h * 0.5 > 1.78 || p.y + p.h * 0.5 < 0.19) continue;
        const dx = x - p.x,
          dz = z - p.z,
          C = Math.cos(p.ry!),
          S = Math.sin(p.ry!);
        assert.ok(
          Math.abs(dx * C - dz * S) > p.w * 0.5 + 0.32 || Math.abs(dx * S + dz * C) > p.d * 0.5 + 0.32,
        );
      }
    }
    const broken = failure(plan, new Set(golpesMuebles(plan, state, v, wall, 0.1)));
    assert.ok(!muebles(plan, broken, v).some((p) => p.x === wall.x && p.z === wall.z && p.y === wall.y));
  }
});
