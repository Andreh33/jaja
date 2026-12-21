import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MeshStandardMaterial } from 'three';
import { Batch } from '../src/components/reflejo/vega/geometry';
import type { Shell } from '../src/components/reflejo/vega/data';
import { deckFace, deckPanel } from '../src/components/reflejo/vega/forjados';
import { floorY, soffitDepth } from '../src/components/reflejo/vega/hogar-pisos';
import { flooring } from '../src/components/reflejo/vega/remains';
import { soffit } from '../src/components/reflejo/vega/reveal';
import { partition } from '../src/components/reflejo/vega/fracture';
import { claim, masking, type Slice } from '../src/components/reflejo/vega/masking';

const row: Shell = [
  652,
  0,
  0,
  2,
  53,
  [4, 8],
  [
    310000, -10100, 311900, -10100, 311900, -8000, 310000, -8000, 310600, -9500, 310600, -8900, 311000, -8900,
    311000, -9500,
  ],
  [0, 1, 7, 0, 7, 4, 0, 4, 5, 0, 5, 3, 3, 5, 6, 3, 6, 2, 2, 6, 7, 2, 7, 1],
  [[0, -1]],
];

test('Subdividing the floor and soffit preserves the patio, UVs and the damage mask', () => {
  const b = new Batch(),
    slices: Slice[] = [];
  flooring(b, row, false);
  const end = b.ids.length,
    vertices = b.pts.length / 3,
    plan = partition(row, 0);
  assert.ok(end > row[7].length);
  claim(slices, row[4], 0, end);
  soffit(b, plan);
  const x = (i: number) => b.pts[i * 3],
    z = (i: number) => b.pts[i * 3 + 2];
  let area = 0;
  for (let k = 0; k < end; k += 3) {
    const [a, c, d] = b.ids.slice(k, k + 3);
    const twice = (z(c) - z(a)) * (x(d) - x(a)) - (x(c) - x(a)) * (z(d) - z(a));
    assert.ok(twice > 0);
    area += twice * 0.5;
    const u = (x(a) + x(c) + x(d)) / 3,
      v = (z(a) + z(c) + z(d)) / 3;
    assert.ok(u <= 3106 || u >= 3110 || v <= -95 || v >= -89);
    for (const [j, l] of [
      [a, c],
      [c, d],
      [d, a],
    ]) {
      assert.ok(Math.hypot(x(j) - x(l), z(j) - z(l)) < 6);
      assert.equal(b.uv[3 * j], x(j) / 1.76);
      assert.equal(b.pts[3 * j + 1], floorY);
      assert.equal(b.pts[3 * (j + vertices) + 1], row[0] * 0.01 - soffitDepth);
    }
    assert.deepEqual(b.ids.slice(end + k, end + k + 3), [a + vertices, d + vertices, c + vertices]);
  }
  assert.ok(Math.abs(area - (19 * 21 - 4 * 6)) < 1e-6);
  const paint = new MeshStandardMaterial(),
    mesh = b.build(paint),
    m = masking();
  const index = mesh.geometry.index!.array;
  assert.equal(index.length, b.ids.length);
  m.indexed(mesh, slices);
  m.set(row[4], true);
  assert.ok(index.slice(0, end).every((i) => i === index[0]));
  assert.deepEqual(Array.from(index.slice(end)), b.ids.slice(end));
  m.set(row[4], false);
  assert.deepEqual(Array.from(index), b.ids);
  mesh.geometry.dispose();
  paint.dispose();
});

test('Rotated slab edges are closed on their top and bottom; a small slab remains two triangles per face', () => {
  for (const size of [1.25, 5.2]) {
    const b = new Batch(),
      angle = 0.37;
    const p = { x: 1700, z: 1000, w: size, d: size * 0.85, s: Math.sin(angle), c: Math.cos(angle) };
    deckPanel(b, p, 3.55, 0.173, 0xb59171);
    if (size < 2) assert.equal(b.ids.length, 12 * 3);
    else assert.ok(b.ids.length > 12 * 3);
    let area = 0,
      under = 0;
    const edges = new Map<string, number>();
    for (let i = 0; i < b.ids.length; i += 3) {
      const ids = b.ids.slice(i, i + 3);
      const points = ids.map((j) => b.pts.slice(j * 3, j * 3 + 3));
      const [a, c, d] = points;
      const twice = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]);
      if (twice > 0) area += twice * 0.5;
      else under -= twice * 0.5;
      const key = points.map((pt) => pt.map((n) => n.toFixed(7)).join(','));
      for (let j = 0; j < 3; j++) {
        const pair = [key[j], key[(j + 1) % 3]].sort().join('/');
        edges.set(pair, (edges.get(pair) ?? 0) + 1);
      }
    }
    assert.ok(Math.abs(area - p.w * p.d) < 1e-6);
    assert.ok(Math.abs(under - area) < 1e-6);
    assert.ok([...edges.values()].every((n) => n === 2));
  }
});

test('Tiny rooms stay untouched and a large industrial shed has bounded density', () => {
  for (const w of [2, 445]) {
    const b = new Batch(),
      d = w < 3 ? 1.7 : 110;
    const r: Shell = [
      500,
      1,
      0,
      1,
      79,
      [4],
      [0, 0, w * 100, 0, w * 100, d * 100, 0, d * 100],
      [0, 1, 2, 0, 2, 3],
      [[0, -1]],
    ];
    deckFace(b, r, 0.085, 0xffffff, 4, 0.78);
    assert.ok(b.pts.every(Number.isFinite));
    if (w === 2) assert.equal(b.ids.length, 6);
    else assert.ok(b.ids.length / 3 < 11000);
  }
});
