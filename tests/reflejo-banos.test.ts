import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ground, bodyAt, height } from '../src/components/reflejo/ground';
import { survey, type Valley } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { entry, portals } from '../src/components/reflejo/vega/access';
import { failure, lots, partition } from '../src/components/reflejo/vega/fracture';
import { muebles, hogar, golpesMuebles } from '../src/components/reflejo/vega/hogar';
import {
  bathroomOpening,
  clearHeight,
  floorY,
  soffitDepth,
} from '../src/components/reflejo/vega/hogar-pisos';
import { storeys } from '../src/components/reflejo/vega/hogar-planta';
import { foundations } from '../src/components/reflejo/vega/solid';
import { Batch } from '../src/components/reflejo/vega/geometry';
const load = (name: string) =>
  JSON.parse(readFileSync('public/district/reflejo/vega/' + name + '.json', 'utf8'));
const data: Valley = load('valle');
survey(data, load('alturas-v1'));
supplement(data);
portals(data);
const index = lots(data);
const near = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-5, x + ' vs ' + y);
const houses = [15451, 8619, 13763, 13129];

test('La altura de los tabiques sigue los forjados y el techo de la última planta', () => {
  let bathrooms = 0;
  for (const id of houses) {
    const row = index.rows[id],
      p = partition(row, index.starts[id]);
    const rooms = storeys(p),
      intact = failure(p, new Set());
    const parts = muebles(p, intact, data);
    const baths = parts.filter((o) => o.surface === 'tile' && o.d === 0.09 && o.w === 1.86);
    assert.ok(baths.length > 0, 'Vivienda ' + id);
    for (const wall of baths) {
      bathrooms++;
      const base = wall.y - wall.h * 0.5,
        level = Math.round((base - floorY) / rooms.rise);
      near(base, floorY + level * rooms.rise);
      near(wall.h, clearHeight(rooms, level));
      near(
        base + wall.h,
        level === rooms.levels - 1
          ? row[0] * 0.01 - soffitDepth
          : floorY + (level + 1) * rooms.rise - 0.173,
      );
      const c = Math.cos(wall.ry!),
        s = Math.sin(wall.ry!);
      const beam = parts.find(
        (b) =>
          b.surface === 'tile' &&
          b.w === 1.14 &&
          Math.hypot(b.x - wall.x + 0.27 * c - 1.99 * s, b.z - wall.z - 0.27 * s - 1.99 * c) < 0.01 &&
          Math.abs(b.y + b.h * 0.5 - base - wall.h) < 0.001,
      );
      assert.ok(beam);
      near(beam.y - beam.h * 0.5, base + bathroomOpening(wall.h));
      assert.ok(beam.y - beam.h * 0.5 - base > height + 0.24);
      const high = golpesMuebles(
        p,
        intact,
        data,
        { x: wall.x, y: base + wall.h - 0.034, z: wall.z },
        0.095,
      );
      assert.ok(high.length);
      const broken = failure(p, new Set(high));
      assert.ok(!muebles(p, broken, data).some((q) => q.x === wall.x && q.z === wall.z && q.y === wall.y));
    }
  }
  assert.ok(bathrooms >= 6);
});

test('El suelo interior, el techo y los saltos coinciden en las plantas superiores', () => {
  const ground = new Ground([]),
    stream = foundations(data, ground);
  try {
    for (const id of houses.slice(0, 3)) {
      const row = index.rows[id],
        door = entry(row)!;
      const p = partition(row, index.starts[id]),
        rooms = storeys(p);
      const x = door.x - Math.sin(door.yaw) * 0.83,
        z = door.z - Math.cos(door.yaw) * 0.83;
      stream.focus(x, z);
      near(ground.floor(x, z), floorY);
      const top = floorY + (rooms.levels - 1) * rooms.rise;
      const y = row[0] * 0.01 - soffitDepth;
      near(ground.extension!.ceiling!(x, z, top), y);
      const b = bodyAt(x, z, top);
      b.grounded = false;
      b.vy = 11;
      for (let j = 0; j < 20; j++) {
        ground.advance(b, 1 / 60, true);
        assert.ok(b.y + height <= y + 0.0001);
      }
      near(b.y + height, y);
      const state = failure(p, new Set([p.first]));
      stream.change(id, { plan: p, state });
      assert.equal(ground.extension!.ceiling!(x, z, top), Infinity);
      stream.change(id);
      near(ground.extension!.ceiling!(x, z, top), y);
    }
  } finally {
    stream.dispose();
  }
});

test('Sanitarios y espejo tienen materiales propios en las dos calidades y no aparecen en la ermita', () => {
  for (const id of [15451, 17697]) {
    const p = partition(index.rows[id], index.starts[id]);
    const intact = failure(p, new Set());
    for (const mobile of [true, false]) {
      const b = new Batch();
      hogar(p, intact, mobile, data, b, false);
      const patterns = new Set(b.uv.filter((_, i) => i % 3 === 2));
      for (const finish of [19, 20, 21, 22, 23, 24]) assert.equal(patterns.has(finish), id === 15451);
      assert.ok(b.pts.every(Number.isFinite));
    }
  }
});
