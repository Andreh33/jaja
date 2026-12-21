import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Vector3 } from 'three';
import { sculpt } from '../src/components/reflejo/city/geometry';
import {
  buildCity,
  cranes,
  craneTravel,
  type CraneId,
  type CraneInput,
} from '../src/components/reflejo/city';
import { lots, plotSize } from '../src/components/reflejo/city/lots';
import { beacon } from '../src/components/reflejo/city/lighthouse';
import { mechanisms } from '../src/components/reflejo/city/motion';
import {
  bodyAt,
  motionBounds,
  bounds,
  canal,
  Ground,
  height,
  pieceAt,
  works,
  yard,
} from '../src/components/reflejo/ground';
import { projects } from '../src/lib/projects';

const { parts, places } = buildCity();
const ground = new Ground([...parts, ...works()]);
const city = ground.pieces.slice(0, parts.length);
type Point = [number, number];

function walk(start: Point, targets: Point[]) {
  const body = bodyAt(...start);
  for (const [x, z] of targets) {
    const distance = Math.hypot(body.x - x, body.z - z);
    const frames = Math.ceil((distance * 90) / 4.5) + 8;
    for (let i = 0; i < frames; i++) {
      const remaining = Math.hypot(body.x - x, body.z - z);
      if (remaining < 0.035) break;
      body.vx = ((x - body.x) / remaining) * 4.5;
      body.vz = ((z - body.z) / remaining) * 4.5;
      ground.advance(body, 1 / 90);
      assert.equal(body.swimming, false);
      assert.ok(body.y >= 0);
    }
    assert.ok(
      Math.hypot(body.x - x, body.z - z) < 0.04,
      'Obstruction on the way to ' + [x, z] + ', last position ' + [body.x, body.z, body.y],
    );
  }
  return body;
}

test('the 18 real portfolio entries each have one address and the same city is built on every client', () => {
  assert.deepEqual(buildCity(), { parts, places });
  assert.equal(new Set(places.map((p) => p.id)).size, places.length);
  assert.deepEqual(
    places.flatMap((p) => (p.project ? [p.project] : [])).sort(),
    projects.map((p) => p.id).sort(),
  );
  for (const { id, name } of projects) {
    assert.equal(places.find((p) => p.project === id)?.name, name);
    const primary = parts.filter((p) => p.brand === id && p.entrance);
    assert.equal(primary.length, 1, id);
    assert.ok(primary[0].text && !primary[0].decal, id);
    assert.equal(primary[0].ry ?? 0, places.find((p) => p.project === id)?.yaw, id);
    const panels = parts.filter((p) => p.showroom?.project === id);
    const count = ['granja-orea', 'colegio-santo-tomas', 'zonasport'].includes(id) ? 5 : 4;
    assert.deepEqual(
      panels.map((p) => p.showroom?.slot ?? 0).sort(),
      Array.from({ length: count }, (_, i) => i),
      id,
    );
    for (const panel of panels) assert.ok(!panel.text && !panel.brand && !panel.motion, id);
  }
  for (const id of ['estudio', 'maqueta', 'alameda', 'puente', 'faro'])
    assert.ok(places.find((p) => p.id === id));
  for (const place of places) {
    assert.match(place.id, /^[a-z0-9-]+$/);
    assert.ok(place.name && place.hint && place.zone);
    assert.ok(Number.isFinite(place.yaw));
    assert.ok(ground.safe(bodyAt(place.x, place.z)), place.id);
    assert.equal(yard(place.x, place.z), false, place.id);
    if (place.project)
      walk(
        [place.x, place.z],
        [[place.x - 9.8 * Math.sin(place.yaw), place.z - 9.8 * Math.cos(place.yaw)]],
      );
  }
});

test('server IDs, text atlas and all shapes fit their budgets and stay on land', () => {
  assert.ok(parts.length <= 18500);
  assert.ok(ground.pieces.length <= 32768);
  assert.equal(parts.filter((p) => p.screen).length, 1);
  assert.ok(ground.pieces.filter((o) => o.part.text).length <= 310);
  for (const { part, box, id } of city) {
    const { w, h, d, x, y, z } = part;
    assert.ok([w, h, d, x, y, z].every(Number.isFinite), 'invalid part ' + id);
    assert.ok(w > 0 && h > 0 && d > 0);
    assert.match(part.color, /^#[a-f0-9]{6}$/i);
    if (part.text) assert.ok(part.text.length <= 22, part.text);
    assert.ok(box.min.x >= bounds.west && box.max.x <= bounds.east, 'east/west ' + id);
    assert.ok(box.min.z >= bounds.north && box.max.z <= bounds.south, 'north/south ' + id);
    assert.ok(
      box.max.z <= canal.near + 1e-6 ||
        box.min.z >= canal.far - 1e-6 ||
        box.min.x >= canal.x ||
        box.max.x <= -canal.x,
      'canal ' + id,
    );
  }
  for (const members of ground.groups.values()) assert.ok(members.length <= 5);
});

test('the two bypasses remain open without the bridge and the north-south route is clear', () => {
  const strips = [
    [-2.5, -3, 2.5, canal.near],
    [-2.5, canal.far, 2.5, 86],
    [-67.5, 32, -62.5, 63],
    [62.5, 32, 67.5, 63],
  ];
  for (const [x0, z0, x1, z1] of strips) {
    const area = new Box3(new Vector3(x0, 0, z0), new Vector3(x1, height, z1));
    for (const piece of city) {
      if (piece.part.solid !== false)
        assert.equal(area.intersectsBox(piece.box), false, 'route ' + piece.id);
    }
  }
  walk([0, -3], [[0, 86]]);
  ground.opening = 1;
  try {
    for (const x of [-65, 65])
      walk(
        [0, 35],
        [
          [x, 35],
          [x, 62],
          [0, 62],
        ],
      );
  } finally {
    ground.opening = 0;
  }
});

test('studio, warehouse, hardware shop, tram and vessel are accessible without jumping', () => {
  const routes: [Point, Point[], number][] = [
    [
      [-13.68, 0],
      [
        [-13.68, -16.1],
        [-9, -16.1],
      ],
      7.12,
    ],
    [
      [62.24, 5],
      [
        [62.24, -8],
        [58, -8],
      ],
      4.89,
    ],
    [
      [92, 5],
      [
        [92, -15.65],
        [103.8, -15.65],
      ],
      8.62,
    ],
    [
      [41.44, 91],
      [
        [41.44, 98.46],
        [44.08, 98.46],
        [45.3, 98.46],
      ],
      3.15,
    ],
    [[6.07, -55], [[6.07, -59.9]], 0.821],
    [
      [28.839, -38],
      [
        [28.839, -58.96],
        [33, -58.96],
      ],
      12.27,
    ],
    [
      [62.31, -38],
      [
        [62.31, -55.53],
        [58, -55.53],
      ],
      8.58,
    ],
    [
      [-69.57, 3],
      [
        [-69.57, -8.04],
        [-95.81, -8.04],
      ],
      8.58,
    ],
  ];
  for (const [start, targets, y] of routes) {
    const body = walk(start, targets);
    assert.ok(Math.abs(body.y - y) < 0.03, 'Expected ' + y + ', got ' + body.y);
  }
});

test('eight flights lead to the lantern gallery without a jump or collision', () => {
  const { side: s, z } = beacon;
  const circuit: Point[] = [
    [-s, z + s],
    [s, z + s],
    [s, z - s],
    [-s, z - s],
  ];
  const body = walk([-3.12, z - 8], [[-3.12, z - s], [-s, z - s], ...circuit, ...circuit, [-s, z]]);
  assert.ok(Math.abs(body.y - 25.6) < 0.005);
});

test('the inaugural pulse lands on the enamel mobile from either camera width', () => {
  for (const x of [0.81, 0.385]) {
    const from = new Vector3(x, 2.14, 12.5);
    const dir = new Vector3(0, 1.4, -7.5).sub(from).normalize();
    const hit = ground.ray(from, dir, 68);
    assert.ok(hit.item);
    assert.ok(!hit.item.part.fixed);
    assert.ok(Math.abs(hit.point.x) < 0.12 && Math.abs(hit.point.z + 7.5) < 0.85);
  }
});

test('empty commercial plots remain disjoint, on land and separately addressable', () => {
  assert.equal(lots.length, 8);
  assert.equal(new Set(lots.map((p) => p.id)).size, lots.length);
  for (const [i, lot] of lots.entries()) {
    for (const other of lots.slice(i + 1)) {
      assert.ok(
        Math.abs(lot.x - other.x) >= plotSize - 1e-6 || Math.abs(lot.z - other.z) >= plotSize - 1e-6,
      );
    }
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        assert.equal(yard(lot.x + dx * plotSize * 0.5, lot.z + dz * plotSize * 0.5), false);
      }
  }
});

test('moving details use the same live hit boxes as the renderer and stay detached when broken', () => {
  const local = new Ground(buildCity().parts);
  const links = local.pieces.filter((piece) => piece.part.motion);
  const authored = links.map(motionBounds);
  assert.ok(links.length);
  let updates = 0;
  const moving = mechanisms(local, {
    update(piece) {
      assert.equal(piece.part.solid, false);
      updates++;
    },
  });
  for (const t of [0, 0.5, 2, 3, 7, 10, 14, 24, 47, 83, 205]) {
    moving.update(t);
    for (const [i, o] of links.entries()) {
      const center = new Vector3().setFromMatrixPosition(o.matrix);
      assert.ok(o.box.containsPoint(center));
      assert.ok(local.local(center.x, center.z, 0.01).includes(o));
      assert.ok(authored[i].containsBox(o.box), 'motion bounds ' + o.id);
      assert.ok(center.applyMatrix4(o.inverse).length() < 1e-6);
    }
  }
  assert.equal(updates, links.length * 11);
  const first = links[0];
  local.set(first.id, true);
  const detached = first.matrix.clone();
  moving.update(301);
  assert.ok(first.matrix.equals(detached));
  local.set(first.id, false);
  moving.update(304);
  assert.ok(!first.matrix.equals(detached));
});

test('dependent details use positive sizes, fit on land and need no independent live state', () => {
  let count = 0;
  for (const [id, parent] of parts.entries()) {
    if (!parent.extra) continue;
    assert.equal(parent.motion, undefined);
    for (const detail of parent.extra) {
      count++;
      const { x, y, z, w, h, d, motion, extra, foliage, text } = detail;
      assert.ok([x, y, z, w, h, d].every(Number.isFinite));
      assert.ok(w > 0 && h > 0 && d > 0);
      assert.match(detail.color, /^#[a-f0-9]{6}$/i);
      assert.ok(!motion && !extra && !foliage && !text && !detail.brand && !detail.showroom);
      const { box } = pieceAt(detail, -1);
      assert.ok(box.min.x >= bounds.west && box.max.x <= bounds.east, 'attachment east/west ' + id);
      assert.ok(box.min.z >= bounds.north && box.max.z <= bounds.south, 'attachment north/south ' + id);
      assert.ok(
        box.max.z <= canal.near + 1e-6 ||
          box.min.z >= canal.far - 1e-6 ||
          box.min.x >= canal.x ||
          box.max.x <= -canal.x ||
          // The submerged quay facing lies over its dry permanent support.
          // Keep the entire swimming line and both approach paths clear.
          (parent.fixed &&
            parent.solid === false &&
            parent.y < 0 &&
            box.max.y <= 0.08 &&
            (box.max.z <= canal.near + 0.15 ||
              box.min.z >= canal.far - 0.15 ||
              box.min.x >= canal.x - 0.15 ||
              box.max.x <= -canal.x + 0.15)),
        'attachment canal ' + id,
      );
    }
  }
  assert.ok(count > 0 && count <= 79500);
});

test('sculpted base meshes have finite normals and fit the unit physics envelope', () => {
  const models = new Set(parts.flatMap((p) => [p, ...(p.extra ?? [])]).map((p) => p.shape ?? 'box'));
  let count = 0;
  for (const model of models) {
    const geometry = sculpt(model);
    if (!geometry) continue;
    try {
      count++;
      geometry.computeBoundingBox();
      const bounds = geometry.boundingBox!;
      const position = geometry.getAttribute('position');
      const normal = geometry.getAttribute('normal');
      assert.ok(position.count > 2);
      assert.equal(normal.count, position.count);
      for (const k of ['x', 'y', 'z'] as const) {
        assert.ok(bounds.min[k] >= -0.5001 && bounds.max[k] <= 0.5001, model + ' ' + k);
      }
      for (let j = 0; j < position.count; j++) {
        const length = Math.hypot(normal.getX(j), normal.getY(j), normal.getZ(j));
        assert.ok(Number.isFinite(length) && length > 0.02, model + ' normal ' + j);
      }
    } finally {
      geometry.dispose();
    }
  }
  assert.ok(count > 0);
});

test('operator inputs slew each crane independently and keep cable ends attached', () => {
  const world = new Ground(buildCity().parts);
  const lifts = mechanisms(world, { update() {} });
  const idle: CraneInput = { oeste: { lift: 0, yaw: 0 }, este: { lift: 0, yaw: 0 } };
  for (const id of Object.keys(cranes) as CraneId[]) {
    const mobile = world.pieces.filter((o) => o.part.crane === id && o.part.motion);
    const hook = mobile.find((o) => o.part.hook);
    const anchors = world.pieces.filter((o) => o.part.crane === id && !o.part.motion);
    const controls = world.pieces.filter((o) => o.part.control === id);
    const cables = mobile.filter((o) => o.part.lift === 'cable');
    const station = cranes[id];
    assert.equal(anchors.length, 1);
    assert.equal(controls.length, 1);
    assert.equal(controls[0].part.x, station.console.x);
    assert.equal(controls[0].part.z, station.console.z);
    assert.equal(cables.length, 2);
    assert.ok(hook);
    lifts.update(0, idle);
    const envelopes = mobile.map(motionBounds);
    const tops = cables.map((o) => o.box.max.y);
    const other = world.pieces.find((o) => o.part.hook && o.part.crane !== id)!;
    const rest = other.matrix.clone();
    for (const [yaw, lift] of [
      [-5, 10],
      [5, -10],
      [0.01, -0.04],
      [0, 0],
    ]) {
      const angle = Math.max(-craneTravel.turn, Math.min(craneTravel.turn, yaw));
      const dy = Math.max(-craneTravel.down, Math.min(craneTravel.up, lift));
      lifts.update(7, { ...idle, [id]: { lift, yaw } });
      for (const [i, o] of mobile.entries()) assert.ok(envelopes[i].containsBox(o.box), 'crane ' + o.id);
      for (const [i, c] of cables.entries()) {
        assert.ok(Math.abs(c.box.max.y - tops[i]) < 1e-6);
        assert.ok(Math.abs(c.box.max.y - c.box.min.y - c.part.h + dy) < 1e-6);
      }
      const target = new Vector3().setFromMatrixPosition(hook.matrix);
      assert.ok(Math.abs(target.y - craneTravel.eye - dy) < 1e-6);
      assert.ok(
        Math.abs(target.x - station.x - Math.cos(angle) * craneTravel.radius * station.turn) < 1e-6,
      );
      assert.ok(
        Math.abs(target.z - station.z + Math.sin(angle) * craneTravel.radius * station.turn) < 1e-6,
      );
      assert.ok(other.matrix.equals(rest));
    }
  }
});

test('the baths connect the port promenade to the slipway through both arches', () => {
  const north: [number, number] = [-92, 61.32];
  const south: [number, number] = [-92, 84];
  walk(north, [south]);
  walk(south, [north]);
  for (const s of [-1, 1]) {
    walk(
      [-92, 71.22],
      [
        [-92 + s * 14.412, 71.22],
        [-92 + s * 14.412, 78.301],
        [-92, 78.2],
      ],
    );
  }
});

test('ornamental floors, ceramic panels and coping stay within their intended relief', () => {
  for (const { part, id } of city) {
    for (const ornament of part.extra ?? []) {
      if (
        !['azulejos', 'cenefa', 'rosette', 'cuenca', 'porcelain', 'courseFront', 'sett'].includes(
          ornament.shape || '',
        )
      )
        continue;
      const bounds = pieceAt(ornament, -1).box;
      const size = bounds.getSize(new Vector3());
      if (ornament.rx && Math.abs(Math.abs(ornament.rx) - Math.PI / 2) < 0.01) {
        assert.ok(size.y < 0.122, 'turned floor or ceiling ' + id);
      }
    }
  }
});

test('operator handles follow their own axes, park cleanly and reconnect after a repair', () => {
  const world = new Ground(buildCity().parts);
  let updates = 0;
  const motion = mechanisms(world, {
    update(o) {
      if (o.part.lever || o.part.crane) updates++;
    },
  });
  const input: CraneInput = { oeste: { lift: 0, yaw: 0 }, este: { lift: 0, yaw: 0 } };
  const items = world.pieces.filter((o) => o.part.lever || (o.part.crane && o.part.motion));
  motion.update(3, input);
  assert.equal(updates, items.length);
  const rest = items.map((o) => o.matrix.clone());
  updates = 0;
  motion.update(3.1, input);
  assert.equal(updates, 0);
  for (const id of Object.keys(cranes) as CraneId[]) {
    const position = places.find((p) => p.id === 'grua-' + id)!;
    const { x, z, turn, console } = cranes[id];
    const distance = Math.hypot(position.x - console.x, position.z - console.z);
    assert.ok(distance >= 1.5 && distance <= 2);
    const heading = Math.atan2(position.x - x - turn * craneTravel.radius, position.z - z);
    assert.ok(Math.abs(position.yaw - heading) < 1e-6);
    const controls = items.filter((o) => o.part.lever === id);
    assert.equal(controls.length, 8);
    for (const axis of ['x', 'z']) {
      const command = axis === 'x' ? { yaw: 0.74, lift: 0 } : { yaw: 0, lift: 0.88 };
      motion.update(3.2, { ...input, [id]: command });
      for (const lever of controls) {
        const index = items.indexOf(lever);
        assert.equal(!lever.matrix.equals(rest[index]), lever.part.motion?.axis === axis);
      }
    }
    motion.update(3.3, input);
    const free = controls[0];
    const saved = free.matrix.clone();
    world.set(free.id, true);
    motion.update(3.4, input);
    assert.ok(free.matrix.equals(saved));
    world.set(free.id, false);
    updates = 0;
    motion.update(3.5, input);
    assert.equal(updates, 1);
  }
});

test('both crane heads sweep a clear 30 m path without sticking to port traffic or lamps', () => {
  const world = new Ground(buildCity().parts);
  const mechanism = mechanisms(world, { update() {} });
  assert.ok(2 * craneTravel.turn * craneTravel.radius > 30);
  for (const id of Object.keys(cranes) as CraneId[]) {
    const straps = world.pieces.filter((o) => o.part.crane === id && o.part.lift === 'cable');
    const head = world.pieces.find((o) => o.part.hook && o.part.crane === id)!;
    const envelopes = world.pieces
      .filter((o) => o.part.crane === id && o.part.motion)
      .map((piece) => ({ piece, bounds: motionBounds(piece) }));
    for (let i = 0; i <= 80; i++) {
      const yaw = (i / 40 - 1) * craneTravel.turn;
      mechanism.update(10, { [id]: { yaw, lift: -craneTravel.down } });
      const pos = new Vector3().setFromMatrixPosition(head.matrix);
      for (const near of world.local(pos.x, pos.z, 1.66)) {
        if (near.part.crane || near.part.fixed || near.box.max.y < 2.486 || near.box.min.y > 14.2) continue;
        const { min, max } = near.box;
        const dx = Math.max(0, min.x - pos.x, pos.x - max.x);
        const dz = Math.max(0, min.z - pos.z, pos.z - max.z);
        assert.ok(Math.hypot(dx, dz) > 1.441, id + ' ' + yaw + ' ' + near.id);
      }
      for (const { piece, bounds } of envelopes) assert.ok(bounds.containsBox(piece.box));
      assert.ok(world.local(pos.x, pos.z, 0.11).includes(head));
      for (const cable of straps) assert.ok(Math.abs(cable.box.min.y - pos.y - 0.857) < 0.001);
    }
  }
});
