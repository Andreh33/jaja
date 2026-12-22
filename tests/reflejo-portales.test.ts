import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mesh, Raycaster, Vector3 } from 'three';
import { Ground, WALK_SPEED, bodyAt } from '../src/components/reflejo/ground';
import { portals, entry, roomFor } from '../src/components/reflejo/vega/access';
import { survey, type Valley } from '../src/components/reflejo/vega/data';
import { facades, type Front } from '../src/components/reflejo/vega/facades';
import { frontage } from '../src/components/reflejo/vega/geometry';
import { cafes, taberna } from '../src/components/reflejo/vega/hosteleria';
import { foundations } from '../src/components/reflejo/vega/solid';
import { supplement } from '../src/components/reflejo/vega/supplement';

const read = (file: string) =>
  JSON.parse(readFileSync('public/district/reflejo/vega/' + file + '.json', 'utf8'));
const data: Valley = read('valle');
survey(data, read('alturas-v1'));
supplement(data);
const rows = new Map(
  Object.values(data.tiles).flatMap(([rows]) => rows.map((row) => [row[4], row] as const)),
);

function front(id: number, face: number, retail: boolean) {
  const row = rows.get(id);
  assert.ok(row, 'No building for ' + id);
  const found = frontage([row], data).filter((f) => f.edgeId === face && !!roomFor(f) === retail);
  assert.equal(found.length, 1, 'Expected a unique active front for ' + id);
  return found[0];
}

function release(g: ReturnType<typeof facades>) {
  g.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    o.geometry.dispose();
    for (const mat of Array.isArray(o.material) ? o.material : [o.material]) mat.dispose();
  });
}

function walk(g: Ground, f: Front, x: number, z: number, depth: number, bar: boolean) {
  const s = Math.sin(f.yaw),
    c = Math.cos(f.yaw);
  const label = f.project ?? f.shellId;
  const paving = (u: number, v: number) => g.extension?.paving?.(u, v) ?? 0;
  const at = (d: number, lateral = 0) => {
    const u = x - s * d + c * lateral, v = z - c * d - s * lateral;
    return bodyAt(u, v, paving(u, v));
  };
  const pedestrian = at(-1.5);
  const progress = () => -(pedestrian.x - x) * s - (pedestrian.z - z) * c;
  const advance = (direction: number) => {
    pedestrian.vx = -direction * s * WALK_SPEED;
    pedestrian.vz = -direction * c * WALK_SPEED;
    g.advance(pedestrian, 1 / 30);
    assert.ok(g.safe(pedestrian, true), label + ' · contact at ' + progress());
    assert.ok(Math.abs(pedestrian.y - paving(pedestrian.x, pedestrian.z)) < 0.05, label + ' · unexpectedly climbed a fixture');
  };
  assert.ok(g.safe(pedestrian, true), label + ' · blocked pavement');
  for (let i = 0; i < 180 && progress() < depth - 0.4; i++) {
    const before = progress();
    advance(1);
    if (progress() - before < 0.001) break;
  }
  // Reach the counter but do not pass through it. The two bars have
  // serving space behind the counter and a narrower centre aisle.
  const stop = depth - (bar ? 2.1 : 1.025);
  assert.ok(Math.abs(progress() - stop) < 0.065, label + ' · reached ' + progress() + ' instead of ' + stop);
  for (let i = 0; i < 180 && progress() > -1.5; i++) advance(-1);
  assert.ok(progress() <= -1.5, label + ' · could not return to the street');
  for (const side of [-1, 1]) {
    const jamb = (f.threshold ?? 1) + 0.115;
    assert.equal(g.safe(at(0, side * jamb)), false, label + ' · missing jamb');
  }
  // A door can be open in Ground while an ornamental shutter or a
  // neighbouring pane is still covering it on screen.
  for (const mobile of [false, true]) {
    const group = facades([f], mobile);
    group.updateMatrixWorld(true);
    try {
      for (const u of [-0.29, 0, 0.29]) {
        const p = at(-1.31, u);
        const ray = new Raycaster(new Vector3(p.x, p.y + 1.53, p.z), new Vector3(-s, 0, -c), 0, 1.9);
        assert.equal(ray.intersectObject(group, true).length, 0, label + ' · visual blockage at ' + u);
      }
    } finally {
      release(group);
    }
  }
}

test('Both branches of each chain and every other playable shop have a clear street entrance', () => {
  const ground = new Ground([]),
    fixtures = foundations(data, ground);
  try {
    const shops = portals(data);
    assert.deepEqual(
      shops.map((s) => s.id).sort((a, b) => a - b),
      [4446, 4455, 5054, 8616, 9088, 9826, 10700, 11681, 15695, 16697, 16985],
    );
    for (const shop of shops) {
      fixtures.focus(shop.x, shop.z);
      const f = front(shop.id, shop.face, true);
      assert.equal(f.project, shop.project);
      assert.equal(f.threshold, undefined, 'Shop cannot also have a residential door');
      walk(ground, f, shop.x, shop.z, shop.depth, false);
    }
  } finally {
    fixtures.dispose();
  }
});

test('Both Barbaño bars allow entry and exit with tables, seating and counters loaded', () => {
  const ground = new Ground([]),
    fixtures = foundations(data, ground);
  try {
    assert.deepEqual(
      cafes.map((site) => site.id).sort((a, b) => a - b),
      [13483, 13786],
    );
    for (const site of cafes) {
      const f = front(site.id, site.face, false);
      const door = entry(rows.get(site.id)!);
      assert.ok(door);
      assert.equal(door.face, site.face);
      assert.equal(f.threshold, door.half);
      assert.ok(Math.hypot(site.x - door.x, site.z - door.z) < 0.03, site.name);
      fixtures.focus(door.x, door.z);
      const bar = taberna(f, false);
      assert.ok(bar);
      const clear = ground.fixtures(bar.parts);
      try {
        walk(ground, f, door.x, door.z, site.d, true);
      } finally {
        clear();
        release(bar.group);
      }
    }
  } finally {
    fixtures.dispose();
  }
});
