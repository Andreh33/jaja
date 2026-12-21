import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Mesh, Raycaster, Scene, Texture, Vector3 } from 'three';
import { district } from '../src/components/reflejo/expansion';
import { bodyAt, Ground, radius, WALK_SPEED, works } from '../src/components/reflejo/ground';
import { trafficParts } from '../src/components/reflejo/traffic/route';
import { assembly } from '../src/components/reflejo/vehicles/assembly';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { compactPose, validPose } from '../src/components/reflejo/network/movement';
import { compactCar, validCar } from '../src/components/reflejo/network/fleet';
import { parseRequest, roomRequest } from '../src/lib/reflejo-red/validation';
import {
  field,
  sector,
  edge,
  addresses,
  shopLink,
  getValley,
  type Valley,
} from '../src/components/reflejo/vega/data';
import { foundations } from '../src/components/reflejo/vega/solid';
import { roofHeight } from '../src/components/reflejo/vega/cubiertas';
import { frontage } from '../src/components/reflejo/vega/geometry';
import { mapArrival } from '../src/components/reflejo/rendezvous';
import { Surface } from '../src/components/reflejo/navigation/surface';
import { extension } from '../src/components/reflejo/vega';

const text = readFileSync('public/district/reflejo/vega/valle.json', 'utf8');
const data: Valley = JSON.parse(text);
const roadZ = 87;
const from = 212;
const to = 957;

test('Puente de Levante joins the district to the valley in both directions on foot and in a real district car', () => {
  const ground = new Ground([...district().parts, ...works(), ...trafficParts()]);
  const initial = ground.pieces.length;
  const streets = foundations(data, ground);
  try {
    const rider = bodyAt(from, roadZ);
    assert.ok(ground.safe(rider, true));
    const school = ground.pieces.find((o) => o.part.automobile === 'school');
    assert.ok(school);
    const spec = assembly(ground).spec(school.id);
    const drive = vehiclePhysics(ground, spec);
    const car = { ...spec.rest, x: from, z: roadZ, y: 0 };
    // Accelerate in engine steps. Reverse the heading at rest on the mainland.
    for (const direction of [1, -1]) {
      const target = direction === 1 ? to : from;
      const underway = (x: number) => direction * (target - x) > 1e-6;
      const dt = 1 / 60;
      for (let i = 0; i < Math.ceil((to - from + 1) / (dt * WALK_SPEED)) && underway(rider.x); i++) {
        const last = rider.x;
        streets.focus(rider.x, rider.z);
        rider.vx = direction * WALK_SPEED;
        ground.advance(rider, dt);
        assert.ok((rider.x - last) * direction > 0, 'blocked walking at ' + rider.x);
        assert.ok(rider.grounded && !rider.swimming && Math.abs(rider.y) < 0.2);
      }
      assert.ok(Math.abs(rider.x - target) < 0.05);
      car.yaw = (direction * Math.PI) / 2;
      car.speed = 0;
      for (let i = 0; i < 4800 && underway(car.x); i++) {
        streets.focus(car.x, car.z);
        const last = car.x;
        drive.step(car, dt, 1, 0, false);
        assert.equal(drive.impact, 0, 'unexpected collision at ' + car.x);
        assert.ok(Math.abs(car.x - last) < 0.7 && Math.abs(car.y) < 0.24);
        assert.ok(validCar(compactCar(car)));
      }
      assert.ok(Math.abs(car.x - target) < 0.7, 'car stopped at ' + car.x);
      assert.ok(Math.abs(car.z - roadZ) < 0.02);
    }
    // A car cannot use the water on either side of the bridge as a shortcut.
    for (const [x, z, yaw, barrier, normal] of [
      [212, 63, Math.PI / 2, 222, 1],
      [367, 63, -Math.PI / 2, 350, -1],
      [268, roadZ, 0, 93.2, 1],
      [268, roadZ, Math.PI, 80.8, -1],
      [18538, 400, Math.PI / 2, 18550, 1],
    ]) {
      const wall = vehiclePhysics(ground, spec);
      const approach = { ...spec.rest, x, y: 0, z, yaw };
      let impact = 0;
      streets.focus(x, z);
      for (let i = 0; i < 240; i++) {
        wall.step(approach, 1 / 60, 1, 0, false);
        impact = Math.max(impact, wall.impact);
        const coordinate = Math.abs(Math.sin(yaw)) > 0.5 ? approach.x : approach.z;
        assert.ok((barrier - coordinate) * normal >= spec.length / 2 - 0.01);
      }
      assert.ok(impact > 0);
    }
    assert.equal(ground.pieces.length, initial);
    assert.equal(ground.revision, 0);
    assert.equal(ground.broken.size, 0);
  } finally {
    streets.dispose();
  }
});

test('port remains closed away from the access road, bridge rails and valley limits confine motion', () => {
  const ground = new Ground([]);
  const go = (x: number, z: number, vx: number, vz: number, y = 0) => {
    const body = bodyAt(x, z, y);
    for (let i = 0; i < 90; i++) {
      body.vx = vx;
      body.vz = vz;
      ground.advance(body, 1 / 30, y > 1);
    }
    return body;
  };
  assert.ok(go(212, roadZ, 8, 0).x <= 222 - radius);
  const streets = foundations(data, ground);
  try {
    assert.ok(go(212, roadZ, 8, 0).x > 222);
    assert.ok(go(212, 61, 8, 0).x <= 222 - radius);
    assert.ok(go(360, 62, -8, 0).x >= 350 + radius);
    assert.ok(go(280, roadZ, 0, -8).z > 80.8 + radius);
    assert.ok(go(280, roadZ, 0, 8).z < 93.2 - radius);
    assert.ok(go(280, roadZ, 0, 8, 7).z <= 94 - radius);
    assert.ok(go(352, roadZ, -8, 0).x < 350);
    assert.ok(go(18547, 1200, 8, 0).x <= 18550 - radius);
    assert.ok(go(4000, -15796, 0, -8).z >= -15800 + radius);
    assert.ok(go(4000, 15996, 0, 8).z <= 16000 - radius);
    assert.ok(go(-220, 0, -8, 0).x >= -222 + radius);
  } finally {
    streets.dispose();
  }
  assert.ok(go(212, roadZ, 8, 0).x <= 222 - radius);
});

test('client and room API agree on distant player, trace and car coordinates', () => {
  const base = { action: 'sync', id: 'a'.repeat(64), connection: 'b'.repeat(24), revision: 0, frame: 1 };
  function compare(x: number, z: number, accepted: boolean) {
    const pose = compactPose({ x, y: 0.123, z, yaw: 3.26, pitch: -0.241, action: 13 });
    const car = compactCar({
      x,
      y: 0.123,
      z,
      yaw: -3.24,
      id: 27,
      steer: 0.24,
      speed: 14,
      lights: 1,
      damage: 0.72,
    });
    const drive = { kind: 'drive', car, tick: 1 };
    const trace = { at: 110, frames: [[90, pose.x, pose.y, pose.z, pose.yaw, pose.pitch, pose.action]] };
    assert.equal(validPose(pose), accepted);
    assert.equal(validCar(car), accepted);
    for (const part of [{ pose }, { drive }, { trace }])
      assert.equal(roomRequest.safeParse({ ...base, ...part }).success, accepted);
    if (accepted) {
      const packet = parseRequest({ ...base, pose, drive, trace });
      assert.ok(packet.action === 'sync');
      assert.deepEqual(packet.pose, pose);
      assert.deepEqual(packet.drive?.car, car);
      assert.deepEqual(packet.trace, trace);
    }
  }
  for (const {
    arrival: [x, z],
  } of data.plazas)
    compare(x, z, true);
  for (const [x, z] of [
    [220, 87],
    [280, 87],
    [to, 87],
    [11999.999, -14999.998],
    [351, 5399.9], [-12000, 25], [18400, 0], [2700,15900],
  ])
    compare(x, z, true);
  for (const [x, z] of [
    [-12451, 0],
    [0, 601],
    [299, -760],
    [18651, 0],
    [360, -15901],
    [700, 16101],
    [Infinity, 0],
    [0, NaN],
  ])
    compare(x, z, false);
});

test('streamed walls and roofs follow their tile without duplicating fixtures or consuming room IDs', () => {
  const ground = new Ground([]);
  const streets = foundations(data, ground);
  const [x, z] = data.plazas[0].at;
  const [otherX, otherZ] = data.plazas[1].at;
  // Probe an ordinary, rectangular building from the compiled release map.
  const row = data.tiles[sector(field(x), field(z))][0].find(
    (r) => r[1] === 0 && r[5].length === 1 && r[6].length === 8,
  );
  assert.ok(row);
  const a = edge(row, 0, 1),
    b = edge(row, 2, 3);
  const inside = bodyAt((a.x + b.x) / 2, (a.z + b.z) / 2);
  const nearby = () => ground.local(a.x, a.z, 1).filter((p) => p.id === -1).length;
  const base = nearby();
  try {
    let loaded = 0;
    for (let k = 0; k < 3; k++) {
      streets.focus(x, z);
      assert.ok(!ground.safe(inside));
      assert.ok(!ground.safe(bodyAt(a.x, a.z)));
      assert.equal(ground.floor(inside.x, inside.z, a.h + 3), roofHeight(row, inside.x, inside.z));
      if (!k) loaded = nearby();
      assert.ok(loaded > base);
      streets.focus(x + 0.002, z + 0.002);
      assert.equal(nearby(), loaded);
      streets.focus(otherX, otherZ);
      assert.equal(nearby(), base);
      assert.equal(ground.floor(inside.x, inside.z, a.h + 3), 0);
      assert.ok(ground.safe(inside));
    }
    streets.focus(x, z);
    assert.equal(nearby(), loaded);
    assert.equal(ground.pieces.length, 0);
  } finally {
    streets.dispose();
  }
  assert.equal(ground.extension, undefined);
  assert.equal(nearby(), 0);
  assert.equal(ground.local(280, roadZ, 12).length, 0);
});

test('bridge terrain renders across tile edges and disposes evicted geometry without dropping the shared texture', async (t) => {
  // Only the road sign needs a canvas on this stretch. Geometry and streaming
  // are the actual Three.js scene and the same JSON fetched by the browser.
  const canvas = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const nop = () => {};
  const ctx = {
    fillRect: nop,
    strokeRect: nop,
    fillText: nop,
    beginPath: nop,
    moveTo: nop,
    lineTo: nop,
    stroke: nop,
  };
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {
      createElement: (tag: string) => {
        assert.equal(tag, 'canvas');
        return { getContext: () => ctx };
      },
    },
  });
  t.after(() => {
    if (canvas) Object.defineProperty(globalThis, 'document', canvas);
    else Reflect.deleteProperty(globalThis, 'document');
  });
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    assert.match(path, /^\/district\/reflejo\/vega\/valle\.json\?v=/);
    return new Response(text);
  });
  await getValley();
  const scene = new Scene(),
    ground = new Ground([]),
    canopy = new Texture<HTMLImageElement>();
  let dropped = 0;
  canopy.addEventListener('dispose', () => {
    dropped++;
  });
  const atlasSet = {
    albedo: { value: new Texture() },
    normalSheet: { value: new Texture() },
    active: { value: 0 },
    heightActive: { value: 0 },
    dispose: nop,
  };
  const streets = extension(scene, ground, true, {
    canopy,
    atlasSet,
    wet: { value: 0 },
    sunset: { value: 0 },
  });
  try {
    streets.focus(from, roadZ);
    streets.update(280, roadZ, 0);
    assert.equal(streets.street(280, roadZ)?.name, 'Puente de Levante');
    const stores = addresses(data).filter((p) => p.project);
    assert.equal(stores.length, 11);
    const agora = stores.filter((p) => p.project === 'autoescuela-agora');
    assert.deepEqual(agora.map(shopLink).sort(), [
      '/distrito/reflejo?pueblo=montijo&local=autoescuela-agora-4',
      '/distrito/reflejo?pueblo=puebla&local=autoescuela-agora-2',
    ]);
    assert.match(agora.find((p) => p.zone === 'Montijo')!.hint, /^Calle Huerta de los Frailes, 4\b/);
    assert.equal(new Set(stores.map(shopLink)).size, stores.length);
    const fronts = Object.values(data.tiles)
      .flatMap(([s]) => frontage(s, data))
      .filter((f) => f.project);
    const surface = new Surface(ground);
    for (const p of stores) {
      streets.focus(p.x, p.z);
      assert.match(shopLink(p)!, /^\/distrito\/reflejo\?pueblo=(montijo|puebla)&local=[a-z0-9-]+$/);
      assert.equal(streets.facing({ ...p, y: 0 }, p.yaw)?.id, p.id);
      assert.equal(streets.facing({ ...p, y: 0 }, p.yaw + Math.PI), undefined);
      assert.equal(streets.street(p.x, p.z)?.id, p.id);
      for (const seat of [1, 2, 3, 4]) {
        const spawn = mapArrival(ground, p, seat);
        assert.equal(streets.facing({ ...spawn, y: 0 }, p.yaw)?.id, p.id, p.name + ' ' + seat);
      }
      assert.ok(fronts.some((f) => f.project === p.project && p.hint.startsWith(f.address!)));
      assert.ok(Number.isFinite(surface.find(p.x, p.z, 0)), p.name);
    }
    streets.focus(280, roadZ);
    const root = scene.getObjectByName('Vegas Bajas');
    assert.ok(root);
    const tiles = root.children.filter(
      (o): o is Mesh => o instanceof Mesh && 'surfaceRef' in o.geometry.attributes,
    );
    assert.ok(tiles.length > 0);
    // Physics can stay on an invisible mathematical plane. Check the actual
    // asphalt triangles too, including seams at the two ends of the bridge.
    root.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 1.08);
    for (let x = from; x <= 360; x += 0.5) {
      for (const z of [roadZ - 3, roadZ, roadZ + 3]) {
        ray.ray.origin.set(x, 1, z);
        const hits = ray.intersectObjects(tiles, false);
        assert.ok(
          hits.some((hit) => hit.point.y > 0.016 && hit.point.y < 0.05),
          'road gap at ' + x + ', ' + z,
        );
      }
    }
    const disposed = new Set<Mesh['geometry']>();
    for (const tile of tiles) {
      const geo = tile.geometry;
      const points = geo.getAttribute('position');
      assert.equal(points.count, geo.getAttribute('surfaceRef').count);
      assert.ok(points.count > 0);
      for (let i = 0; i < points.count; i++) {
        assert.ok([points.getX(i), points.getY(i), points.getZ(i)].every(Number.isFinite));
      }
      geo.addEventListener('dispose', () => disposed.add(geo));
    }
    streets.update(to, roadZ, 1);
    assert.equal(disposed.size, tiles.length);
    assert.ok(tiles.every((tile) => tile.parent === null));
    assert.ok(root.children.some((o) => o instanceof Mesh));
    streets.update(280, roadZ, 2);
    assert.ok(root.children.some((o) => o instanceof Mesh));
    assert.equal(dropped, 0);
  } finally {
    streets.dispose();
  }
  assert.equal(ground.extension, undefined);
  assert.equal(scene.children.length, 0);
  assert.equal(dropped, 0);
  canopy.dispose();
  atlasSet.albedo.value.dispose();
  atlasSet.normalSheet.value.dispose();
});
