import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { survey, inside, type Valley } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { entry, opening, portals, thresholdOffset } from '../src/components/reflejo/vega/access';
import { failure, lots, partition } from '../src/components/reflejo/vega/fracture';
import { muebles } from '../src/components/reflejo/vega/hogar';
import { storeys } from '../src/components/reflejo/vega/hogar-planta';
import { foundations } from '../src/components/reflejo/vega/solid';

test('Four off-centre thresholds clear neighbouring walls with the same furniture before and after a roof hit', () => {
  const load = (name: string) =>
    JSON.parse(readFileSync('public/district/reflejo/vega/' + name + '.json', 'utf8'));
  const v: Valley = load('valle');
  survey(v, load('alturas-v1'));
  supplement(v);
  portals(v);
  const list = lots(v),
    g = new Ground([]),
    base = foundations(v, g);
  assert.deepEqual(
    list.rows.filter((row) => row && thresholdOffset(row[4])).map((row) => row[4]),
    [6481, 7033, 11426, 17237],
  );
  for (const [id, face, shift] of [
    [6481, 2, 3.22],
    [17237, 3, -1],
    [7033, 6, -1],
    [11426, 3, 0.61],
  ]) {
    const r = list.rows[id],
      door = entry(r)!;
    assert.equal(door.face, face);
    assert.deepEqual(opening(r, face), [shift - door.half, shift + door.half, 2.29]);
    const p = partition(r, list.starts[id]),
      s = Math.sin(door.yaw),
      c = Math.cos(door.yaw);
    const layout = storeys(p);
    base.focus(door.x, door.z);
    const empty = failure(p, new Set()),
      lost = failure(p, new Set([p.first]));
    assert.deepEqual(muebles(p, lost, v), muebles(p, empty, v));
    for (const hit of [false, true]) {
      const clear = hit ? () => base.change(id) : g.fixtures(muebles(p, empty, v));
      if (hit) base.change(id, { plan: p, state: lost });
      for (const side of [0, 0.16, -0.16, 0.27, -0.27, 0.32, -0.32]) {
        const x = door.x + c * (shift + side) + s * 1.71,
          z = door.z - s * (shift + side) + c * 1.71;
        const b = bodyAt(x, z, g.floor(x, z, 0));
        assert.ok(g.safe(b), id + ' start');
        for (const sign of [-1, 1]) {
          for (let i = 0; i < 64; i++) {
            b.vx = sign * 3 * s;
            b.vz = sign * 3 * c;
            g.advance(b, 1 / 60);
            assert.ok(g.safe(b), id + ' blocked');
          }
          assert.equal(inside(r, b.x, b.z), sign === -1, id + ' passage');
          assert.ok(Math.abs(Math.hypot(b.x - x, b.z - z) - (sign === -1 ? 3.2 : 0)) < 0.01);
        }
      }
      clear();
    }
    assert.deepEqual(storeys(p), layout);
  }
  base.dispose();
});
