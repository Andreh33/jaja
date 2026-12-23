import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { field, sector, type Valley, type Shell } from '../src/components/reflejo/vega/data';
import { failure, partition, breakable, lots } from '../src/components/reflejo/vega/fracture';
import { masking } from '../src/components/reflejo/vega/masking';
import { foundations } from '../src/components/reflejo/vega/solid';
import { demolition } from '../src/components/reflejo/vega/demolition';
import { ruins } from '../src/components/reflejo/vega/remains';
import { FIRST_HOUSE, HOUSE_LIMIT } from '../src/components/reflejo/network/wire';
import { compatibleSave, registerLayout, activeLayout } from '../src/components/reflejo/network/layout';
import { townCars } from '../src/components/reflejo/traffic/avenues';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';

const v: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const { Vector3 } = T;
const tile = sector(field(1000), field(200));
const row: Shell = [
  610,
  0,
  0,
  2,
  0,
  [4],
  [99500, 20000, 100500, 20000, 100500, 20900, 99500, 20900],
  [0, 2, 1, 0, 3, 2],
  [[0, -1]],
];
const home = { ...v, tiles: { [tile]: [[row], []] } } as Valley;
const plan = partition(row, FIRST_HOUSE);
function house() {
  const ground = new Ground([]),
    fixtures = foundations(home, ground),
    root = new T.Group();
  const main = new T.MeshStandardMaterial(),
    masks = masking();
  const image = new T.Texture<HTMLImageElement>();
  const view = ruins(
    root,
    main,
    home,
    {
      sunset: { value: 0 },
      wet: { value: 0 },
      canopy: image,
      atlasSet: {
        albedo: { value: image },
        normalSheet: { value: image },
        active: { value: 0 },
        heightActive: { value: 0 },
        dispose() {},
      },
    },
    false,
    undefined,
    (g) => {
      g.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.material.dispose();
          o.geometry.dispose();
        }
      });
      g.removeFromParent();
    },
  );
  const scene = demolition(home, fixtures, masks, view);
  fixtures.focus(1000, 200);
  scene.mount(tile);
  return {
    scene,
    ground,
    fixtures,
    masks,
    root,
    dispose() {
      scene.dispose();
      image.dispose();
      main.dispose();
      fixtures.dispose();
    },
  };
}
test('Both villages and Barbaño retain stable addresses for all ordinary roofs and wall lifts', () => {
  const index = lots(v);
  assert.ok(index.end < HOUSE_LIMIT);
  const counts = [0, 0, 0];
  for (const r of index.rows) {
    if (!breakable(r)) continue;
    const i = r[4];
    assert.equal(index.find(index.starts[i]), r);
    assert.equal(index.find(index.starts[i + 1] - 1), r);
    counts[r[6][0] > 560000 && r[6][0] < 666000 && r[6][1] > 251000 && r[6][1] < 349000 ? 2 : r[2]]++;
  }
  assert.ok(counts[0] > 9000 && counts[1] > 3500 && counts[2] > 500);
  assert.equal(index.find(FIRST_HOUSE - 1), undefined);
  assert.equal(index.find(index.end), undefined);
});
test('Unsupported walls fail progressively and a roof falls towards its missing supports', () => {
  const unhurt = failure(plan, new Set());
  assert.equal(unhurt.roof, false);
  assert.equal(unhurt.gone.size, 0);
  const opening = failure(plan, new Set(plan.base.filter((c) => c.face === 0).map((c) => c.key)));
  assert.ok(opening.tiltZ < -0.9);
  assert.ok(opening.gone.size > plan.n * 0.5);
  assert.equal(opening.roof, false);
  for (const pair of [
    [0, 2],
    [1, 2],
  ]) {
    const gap = new Set(plan.base.filter((c) => pair.includes(c.face)).map((c) => c.key));
    assert.equal(failure(plan, gap).roof, true);
  }
  for (const left of [0, 1, 2]) {
    const loss = new Set(plan.base.slice(left).map((c) => c.key));
    const state = failure(plan, loss);
    assert.ok(state.roof);
    assert.equal(state.gone.size, plan.cells.length);
    assert.deepEqual(failure(plan, new Set([...loss].reverse())), state);
  }
});
test('Un lanzamiento perfora solo la fachada tocada y conserva el hueco en otros clientes', () => {
  const a = house(), b = house();
  const dir = new Vector3(0, 0, 1);
  const eye = new Vector3(998.1, 1.3, 194);
  try {
    const { point, item } = a.ground.ray(eye, dir, 15);
    const part = item!.part;
    assert.deepEqual(a.scene.strike(part, point, 1.4, 0), []);
    assert.deepEqual(a.scene.strike(part, point, NaN, 1), []);
    assert.deepEqual(a.scene.strike({ ...part }, point, 1.4, 1), []);
    const ids = a.scene.strike(part, point, 1.4, .77);
    assert.ok(ids.length > 0);
    assert.ok(ids.every(id => plan.cells[id - plan.first - 1]?.face === 0));
    assert.deepEqual(a.scene.strike(part, new Vector3(996, 1, 200), 2, 1), [],
      'A second frame cannot use a removed hull');
    b.scene.sync(new Set(ids), true);
    for (const client of [a, b]) {
      assert.ok(client.ground.ray(eye, dir, 15).length > 8);
      // The centre of the gap is clear. The inner partition at x=998.35
      // is a separate wall and should not be struck through the facade.
      assert.ok(client.ground.safe(bodyAt(997.7, 200)));
      assert.equal(client.ground.safe(bodyAt(998.35, 200.3)), false);
      assert.equal(client.masks.has(0), true);
      assert.ok(client.root.getObjectByName('Mampostería · 0'));
      assert.equal(client.ground.ray(new Vector3(998.1, 5, 194), dir, 15).item?.part.group, 'vega-casa');
    }
    // Strike the rebuilt wall by its corner. The perpendicular wall is
    // within the blast radius but was never in contact with the projectile.
    const corner = a.ground.ray(new Vector3(995.4, 1, 194), dir, 15);
    const more = a.scene.strike(corner.item!.part, corner.point, 2, 1);
    assert.ok(more.length > 0);
    assert.ok(more.every(id => !ids.includes(id) && plan.cells[id - plan.first - 1]?.face === 0));
    assert.equal(a.ground.ray(new Vector3(990, 1, 200.4), new Vector3(1, 0, 0), 10).item?.part.group, 'vega-casa');
    assert.deepEqual(new Set(a.scene.restore(eye, dir)), new Set([...ids, ...more]));
    assert.equal(a.masks.has(0), false);
    assert.ok(a.ground.ray(eye, dir, 15).length < 7);
  } finally { a.dispose(); b.dispose(); }
});
test('Breach is passable, remains in sync through unload and restore, roof removes floor and debris survives', () => {
  const a = house(),
    b = house();
  const point = new Vector3(998.1, 1.3, 200),
    direction = new Vector3(0, 0, 1),
    from = new Vector3(998.1, 1.3, 194);
  try {
    const roof = new Vector3(1000, 12, 204),
      down = new Vector3(0, -1, 0);
    assert.equal(a.ground.ray(from, direction, 30).item?.part.group, 'vega-casa');
    assert.ok(Math.abs(a.ground.ray(roof, down, 20).point.y - 6.1) < 0.01);
    const hit = a.scene.damage(point, 1.71, 0.5);
    assert.ok(hit.length > 0 && hit.length < plan.cells.length);
    assert.ok(a.masks.has(0));
    b.scene.sync(new Set(hit), true);
    for (const client of [a, b]) {
      assert.ok(client.ground.ray(from, direction, 30).length > 14);
      assert.ok(client.ground.safe(bodyAt(998.1, 200)));
      const walker = bodyAt(998.1, 199);
      walker.vz = 4;
      client.ground.advance(walker, 0.58);
      assert.ok(walker.z > 201);
      assert.ok(Math.abs(client.ground.floor(1000, 204, 8) - 6.1) < 1e-6);
      client.scene.unload(tile);
      client.fixtures.focus(0, 0);
      assert.equal(client.root.children.length, 0);
      client.fixtures.focus(1000, 200);
      client.scene.mount(tile);
      assert.ok(client.ground.safe(bodyAt(998.1, 200)));
    }
    const whole = new Set(plan.base.map((c) => c.key));
    const pulses: number[] = [];
    a.scene.listen((_, __, drop) => {
      if (drop) pulses.push(1);
    });
    a.scene.sync(whole, false);
    assert.equal(a.ground.floor(1000, 204, 8), 0);
    a.scene.update(0.46);
    a.scene.update(1.48);
    a.scene.update(10);
    assert.equal(pulses.length, 1);
    const rubble = a.root.getObjectByName('Escombros de la casa') as T.InstancedMesh;
    assert.ok(rubble.count > 100);
    assert.ok(Array.from(rubble.instanceMatrix.array).every(Number.isFinite));
    const debris = Array.from(rubble.instanceMatrix.array);
    a.scene.unload(tile);
    a.scene.mount(tile);
    assert.deepEqual(
      Array.from((a.root.getObjectByName('Escombros de la casa') as T.InstancedMesh).instanceMatrix.array),
      debris,
    );
    assert.deepEqual(new Set(a.scene.restore(from, direction)), whole);
    assert.equal(a.root.children.length, 0);
    assert.equal(a.masks.has(0), false);
    assert.equal(a.ground.safe(bodyAt(998.1, 200)), false);
    assert.ok(a.ground.safe(bodyAt(1000,200)), "The street door stays open on repair");
  } finally {
    a.dispose();
    b.dispose();
  }
});
test('Speed and impact angle gate a real vehicle breach, and old saves remain compatible with the new traffic', () => {
  const cars = townCars().map((part, id) => ({ part, id }));
  registerLayout(cars.slice(0, 8));
  const previous = activeLayout();
  registerLayout(cars);
  assert.equal(compatibleSave(previous), true);
  for (const speed of [4, 23]) {
    const { scene, ground, dispose } = house();
    const pose = { id: 1, x: 1000, y: 0, z: 196, yaw: 0, speed, steer: 0, lights: 0, damage: 0 };
    const wall: number[] = [];
    const motor = vehiclePhysics(ground, trafficSpec(pose, 5), false, (p, r, e, piece) => {
      const broken = scene.damage(p, r, e, true);
      if (broken.length) piece.dead = true;
      wall.push(...broken);
      return broken.length;
    });
    for (let i = 0; i < 60; i++) motor.step(pose, 1 / 60, 0, 0, false);
    assert.equal(wall.length > 0, speed > 10);
    if (speed > 10) {
      assert.ok(pose.z > 200);
      assert.ok(pose.damage > 0.2);
    } else assert.ok(pose.z < 198);
    dispose();
  }
});

test('Remote repair returns a visitor to the nearest street, even inside a large shed', () => {
  const ground = new Ground([]);
  const inside = (x: number, z: number) => Math.abs(x - 3020) < 20 && Math.abs(z - 270) < 12;
  ground.extension = { blocked: inside, roof: () => 0 };
  const visitor = bodyAt(3020, 270, 0);
  ground.reconcile(visitor);
  assert.ok(ground.safe(visitor, true));
  assert.ok(Math.hypot(visitor.x - 3020, visitor.z - 270) < 15);
});

test('Roof trim follows the slab, disappears on impact and stays gone on streaming or sync', () => {
  const a = house(), b = house();
  const trim = 'Cubierta · remates en caída';
  const empty = (root: T.Group) => {
    assert.equal(root.getObjectByName(trim), undefined);
    const shell = root.getObjectByName('Vegas Bajas · Alzados');
    assert.ok(shell);
    assert.equal(shell.children.length, 0, 'No cornices, chimneys, antennae or tiles above the debris');
  };
  try {
    const broken = new Set(plan.base.map(c => c.key));
    a.scene.sync(broken, false);
    const cap = a.root.getObjectByName(trim)!;
    assert.ok(cap.children.length);
    const at = () => cap.getWorldPosition(new T.Vector3()).y;
    const before = at();
    a.scene.update(0.58);
    assert.ok(at() < before - 0.4);
    a.scene.update(3);
    empty(a.root);
    a.scene.unload(tile);
    a.scene.mount(tile);
    empty(a.root);
    b.scene.sync(broken, true);
    empty(b.root);
    b.scene.sync(new Set(), true);
    assert.equal(b.root.children.length, 0);
    b.scene.sync(new Set([plan.first]), true);
    const front = b.root.getObjectByName('Vegas Bajas · Alzados')!;
    assert.ok(front.children.length);
    front.traverse(child => {
      if (!(child instanceof T.InstancedMesh)) return;
      const m = new T.Matrix4();
      for(let i=0;i<child.count;i++){
        child.getMatrixAt(i,m);
        assert.ok(m.elements[13] < row[0]/100);
      }
    });
  } finally { a.dispose(); b.dispose(); }
});
