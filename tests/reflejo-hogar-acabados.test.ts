import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { edge, inside, survey, type Valley } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { entry, portals } from '../src/components/reflejo/vega/access';
import { failure, lots, partition } from '../src/components/reflejo/vega/fracture';
import { hogar, muebles } from '../src/components/reflejo/vega/hogar';
import { homeFloor, jacquard, lining, opal, screen, sheer, upholstery } from '../src/components/reflejo/vega/hogar-acabados';
import { Batch } from '../src/components/reflejo/vega/geometry';
import { flooring } from '../src/components/reflejo/vega/remains';
import { storeys } from '../src/components/reflejo/vega/hogar-planta';

const load = (name: string) => JSON.parse(readFileSync('public/district/reflejo/vega/' + name + '.json', 'utf8'));
const data: Valley = load('valle');
survey(data, load('alturas-v1'));
supplement(data);
portals(data);
const index = lots(data);
const house = (id: number) => partition(index.rows[id], index.starts[id]);
const ids = [15486, 2331, 16549, 6431];

test('Los acabados se mantienen en móvil y escritorio y dejan la puerta libre en las dos localidades', () => {
  for (const id of ids) {
    const p = house(id);
    const intact = failure(p, new Set());
    const door = entry(p.row)!;
    const batches = [false, true].map(mobile => {
      const b = new Batch();
      hogar(p, intact, mobile, data, b);
      const materials = new Set<number>();
      for (let i = 0; i < b.pts.length; i += 3) {
        const x = b.pts[i], y = b.pts[i + 1], z = b.pts[i + 2], map = b.uv[i + 2];
        materials.add(map);
        assert.ok(inside(p.row, x, z) && y >= .085 - 1e-8 && y < p.row[0] / 100);
        if (map === sheer && y < 2.4) {
          const along = (x - door.x) * Math.cos(door.yaw) - (z - door.z) * Math.sin(door.yaw);
          assert.ok(Math.abs(along) > door.half + .3);
        }
      }
      for (const map of [jacquard, upholstery, sheer, opal, screen, lining]) {
        assert.ok(materials.has(map), 'vivienda ' + id + ', material ' + map);
      }
      assert.equal(b.pts.length, b.uv.length);
      assert.ok(b.ids.every(n => n >= 0 && n < b.pts.length / 3));
      assert.ok(b.uv.every(Number.isFinite));
      return b;
    });
    assert.ok(batches[1].ids.length < batches[0].ids.length);
    const light = new Batch();
    hogar(p, intact, false, data, light, true);
    assert.ok(light.ids.length < batches[0].ids.length);
    assert.ok(!light.uv.some((n, k) => k % 3 === 2 && n === sheer));
    const collapse = failure(p, new Set(p.base.map(part => part.key)));
    const open = new Batch();
    hogar(p, collapse, false, data, open, false, new Batch());
    assert.equal(open.ids.length, 0);
  }
});

test('Tarima, baldosa y terrazo siguen la fachada y la escala también en parcelas oblicuas', () => {
  const seen = new Set<number>();
  for (const row of index.rows) {
    if (!row || !entry(row)) continue;
    const finish = homeFloor(row, 0);
    if (!finish || seen.has(finish.map)) continue;
    const b = new Batch();
    flooring(b, row, false);
    const i = row[8][0][0], j = (i + 1) % row[5][0];
    assert.ok(Math.abs((b.uv[j * 3] - b.uv[i * 3]) * 1.76 - edge(row, i, j).w) < 1e-6);
    assert.ok(Math.abs(b.uv[j * 3 + 1] - b.uv[i * 3 + 1]) < 1e-6);
    assert.ok(b.uv.every((n, k) => k % 3 !== 2 || n === finish.map));
    seen.add(finish.map);
  }
  assert.equal(seen.size, 3);
});

test('El bazar conserva su escalera y la planta superior sin tabiques ni muebles domésticos abajo', () => {
  const p = house(7146), rooms = storeys(p);
  assert.equal(rooms.levels, 2);
  const parts = muebles(p, failure(p, new Set()), data);
  assert.ok(parts.some(part => part.tread));
  assert.ok(parts.some(part => part.y > rooms.rise + .3));
  assert.ok(parts.filter(part => part.y < rooms.rise - .3 && !part.tread).every(part => part.h === .173));
});
