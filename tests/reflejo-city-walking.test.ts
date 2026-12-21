import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCity, type Part } from '../src/components/reflejo/city';
import { compactPose } from '../src/components/reflejo/network/movement';
import { walkingClock } from '../src/components/reflejo/locomotion';
import { beacon } from '../src/components/reflejo/city/lighthouse';
import { pavement, rampOffset, supportTop } from '../src/components/reflejo/city/pavement';
import { Vector3 } from 'three';
import { underside } from '../src/components/reflejo/city/ray';
import {
  bodyAt,
  Ground,
  height,
  radius,
  RUN_SPEED,
  WALK_SPEED,
  works,
} from '../src/components/reflejo/ground';

const { parts, places } = buildCity();
const ground = new Ground([...parts, ...works()]);
const approx = (a: number, b: number, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
type Point = [number, number];

/** Use a fixed 90 Hz physics cadence, including the last partial stride.
 * The route is reversed to exercise descending contacts on the same solids. */
function roundTrip(label: string, route: Point[], speed: number) {
  const body = bodyAt(...route[0]);
  let level = ground.surfaceHeight(body.x, body.z, body.y);
  let largest = 0;
  let peak = body.y;
  for (const [x, z] of [...route.slice(1), ...route.slice(0, -1).reverse()]) {
    const count = Math.ceil((Math.hypot(body.x - x, body.z - z) * 90) / speed);
    const vx = ((x - body.x) * 90) / count,
      vz = ((z - body.z) * 90) / count;
    for (let i = 0; i < count; i++) {
      body.vx = vx;
      body.vz = vz;
      ground.advance(body, 1 / 90);
      assert.ok(body.grounded, label + ' lost contact');
      assert.ok(ground.safe(body), label + ' hit a wall');
      const y = ground.surfaceHeight(body.x, body.z, body.y);
      largest = Math.max(largest, Math.abs(y - level));
      peak = Math.max(peak, body.y);
      level = y;
    }
    assert.ok(Math.hypot(body.x - x, body.z - z) < 0.001, label + ' blocked before ' + [x, z]);
  }
  approx(body.y, 0);
  return { peak, largest };
}

test('the pavement sampler ignores temporary, elevated and solid surfaces', () => {
  const slab: Part = {
    x: 1,
    y: 0.103,
    z: -3,
    w: 3,
    h: 0.05,
    d: 2,
    color: '#777777',
    surface: 'stone',
    fixed: true,
    solid: false,
  };
  for (const s of [{ fixed: false }, { solid: true }, { y: 0.27 }, { rz: 0.48 }, { h: 0.001 }]) {
    assert.equal(pavement([{ ...slab, ...s }]).at(1, -3), 0);
  }
  assert.equal(pavement([]).at(5, 2), 0);
  const surface = pavement([
    slab,
    { ...slab, x: 9, ry: Math.PI * 0.5 },
    { ...slab, x: -9, shape: 'disc', d: 3 },
  ]);
  approx(surface.at(1, -3), 0.128);
  approx(surface.at(1, -1.62), 0);
  approx(surface.at(9, -1.9), 0.128, 0.006);
  approx(surface.at(-9, -3), 0.128);
  approx(surface.at(-7.65, -1.65), 0);
  approx(surface.at(1024, 2048), 0);
  let h = surface.at(1, -3);
  for (let i = 1; i <= 180; i++) {
    const next = surface.at(1, -3 + i * 0.01);
    assert.ok(next - h < 1e-7 && h - next < 0.0065, 'a paving edge must be a continuous descent');
    h = next;
  }
});

test('ornamental paving follows the parent slab even at its edges', () => {
  const slab: Part = {
    x: 1,
    y: 0.016,
    z: -3,
    w: 12,
    h: 0.05,
    d: 8,
    color: '#777777',
    surface: 'stone',
    fixed: true,
    solid: false,
  };
  const field = pavement([{ ...slab, extra: [{ ...slab, x: 8, w: 2, y: 0.107 }] }]);
  approx(field.at(1, -3), 0.041);
  approx(field.at(8, -3), 0.132);
  const sampler = pavement(parts);
  for (const [x, z] of [
    [0, 9],
    [0, 4],
    [-25, 12],
    [25, 62],
    [0, 79.8],
  ]) {
    const y = sampler.at(x, z);
    assert.ok(y > 0.015 && y < 0.181);
  }
  for (const x of [-44, -25, -7, 7, 25, 44]) assert.equal(sampler.at(x, 47.2), 0);
});

test('all straight treads climb in their own local -Z direction', () => {
  const treads = parts.filter((p) => p.tread && !p.rz && !p.annulus);
  assert.ok(treads.length > 200);
  const directions = new Set<number>();
  for (const part of treads) {
    const angle = part.ry ?? 0;
    directions.add(Math.round(Math.sin(angle)) + 2 * Math.round(Math.cos(angle)));
    const sample = (offset: number) =>
      rampOffset(part, part.x - offset * Math.sin(angle), part.z - offset * Math.cos(angle));
    approx(sample(-radius - part.d * 0.5), -part.tread!);
    approx(sample(-radius), -part.tread! * 0.5);
    approx(sample(-radius + part.d * 0.5), 0);
  }
  // In addition to the cardinal flights, the open-air theatre is a sweep
  // of oblique, independent local staircases. Check every tread and insist
  // that the four original cardinal orientations still occur.
  for (const cardinal of [-2,-1,1,2]) assert.ok(directions.has(cardinal));
});

test('storefront waypoints have an unobstructed walkable central lane', () => {
  for (const place of places) {
    if (!place.project) continue;
    const c = Math.cos(place.yaw),
      s = Math.sin(place.yaw);
    for (const delta of [-0.47, 0, 0.47]) {
      const x = place.x + delta * c,
        z = place.z - delta * s;
      const path: Point[] = [
        [x, z],
        [x - 11 * s, z - 11 * c],
      ];
      roundTrip(place.id, path, WALK_SPEED);
    }
  }
});

test('all stair routes support continuous ascent and descent at walking and running speeds', () => {
  const { side: s, z } = beacon;
  const circuit: Point[] = [
    [-s, z + s],
    [s, z + s],
    [s, z - s],
    [-s, z - s],
  ];
  const routes: [string, Point[], number][] = [
    ['lighthouse', [[-3.12, z - 8], [-3.12, z - s], [-s, z - s], ...circuit, ...circuit, [-s, z]], 25.6],
    [
      'F5',
      [
        [-13.68, 0],
        [-13.68, -16.1],
        [-9, -16.1],
      ],
      7.12,
    ],
    [
      'hardware',
      [
        [62.24, 5],
        [62.24, -8],
        [58, -8],
      ],
      4.89,
    ],
    [
      'Panelex',
      [
        [92, 5],
        [92, -15.65],
        [103.8, -15.65],
      ],
      8.62,
    ],
    [
      'slipway',
      [
        [41.44, 91],
        [41.44, 98.46],
        [44.08, 98.46],
        [45.3, 98.46],
      ],
      3.17,
    ],
    [
      'tram',
      [
        [6.07, -55],
        [6.07, -59.9],
      ],
      0.821,
    ],
    [
      'west terrace',
      [
        [28.839, -38],
        [28.839, -58.96],
        [33, -58.96],
      ],
      12.27,
    ],
    [
      'east terrace',
      [
        [62.31, -38],
        [62.31, -55.53],
        [58, -55.53],
      ],
      8.58,
    ],
    [
      'market',
      [
        [-69.57, 3],
        [-69.57, -8.04],
        [-95.81, -8.04],
      ],
      8.58,
    ],
    [
      'school',
      [
        [-45.72, -37],
        [-45.72, -43.1],
      ],
      0.545,
    ],
  ];
  for (const [label, route, high] of routes) {
    for (const speed of [WALK_SPEED, RUN_SPEED]) {
      const { peak, largest } = roundTrip(label, route, speed);
      approx(peak, high, 0.03);
      assert.ok(largest < 0.076, label + ' discontinuous rise of ' + largest);
    }
  }
});

test('all major roads provide at least 4.4 metres of collision-free width', () => {
  const roads: [number, number, number, number][] = [];
  for (const x of [-65, -25, 25, 66.65]) {
    if (Math.abs(x) < 59) roads.push([x, -70, x, 37], [x, 57, x, 117]);
    else roads.push([x, -70, x, 117]);
  }
  for (const z of [-31, 12, 62]) roads.push([-117, z, 117, z]);
  roads.push([-69, 35, 69, 35], [-117, 87, -9, 87], [9, 87, 117, 87]);
  for (const [x, z, ex, ez] of roads) {
    const rx = ex === x ? 2.2 : 0,
      rz = ez === z ? 2.2 : 0;
    for (const { part, box, id } of ground.pieces) {
      if (part.solid === false || box.max.y < 0.128 || box.min.y > 2.12) continue;
      if (box.max.x <= x - rx || box.min.x >= ex + rx || box.max.z <= z - rz || box.min.z >= ez + rz)
        continue;
      assert.fail('collision in road ' + [x, z, ex, ez] + ' at piece ' + id);
    }
  }
});

test('interpolated camera height never reverses or jolts on the F5 stair at arbitrary refresh rates', () => {
  for (const fps of [30, 45, 59.94, 60, 75, 90, 120, 144, 165, 180, 240]) {
    for (const direction of [1, -1]) {
      const body = bodyAt(-13.68, direction === 1 ? -3.24 : -13.49, 7.12);
      ground.recover(body);
      const clock = walkingClock(body, ground);
      let oldHeight = clock.sample.level,
        oldEye = clock.sample.eye;
      for (let i = 0; i < fps * 1.14; i++) {
        const draw = clock.tick(1 / fps, true, (dt) => {
          body.vx = 0;
          body.vz = -RUN_SPEED * direction;
          ground.advance(body, dt);
        });
        const rise = (draw.level - oldHeight) * direction * fps;
        const eye = (draw.eye - oldEye) * direction * fps;
        assert.ok(rise > -0.005 && rise < 5.4, 'step speed ' + rise + ' at ' + fps + ' Hz');
        assert.ok(eye > -0.005 && eye < 5.4, 'camera speed ' + eye + ' at ' + fps + ' Hz');
        oldHeight = draw.level;
        oldEye = draw.eye;
      }
    }
  }
});

test('millimetre room coordinates in a tight corner reconcile in place', () => {
  const walls: Part[] = [
    { x: radius + 0.49958, y: 1, z: 0, w: 1, h: 2, d: 4, surface: 'stone', color: '#aaaaaa' },
    { z: radius + 0.49961, y: 1, x: 0, d: 1, h: 2, w: 4, surface: 'stone', color: '#aaaaaa' },
  ];
  const room = new Ground(walls);
  const local = bodyAt(-0.00044, -0.00042);
  assert.ok(room.safe(local));
  const packet = compactPose({ ...local, yaw: 0, pitch: 0, action: 0 });
  const body = bodyAt(packet.x, packet.z, packet.y);
  assert.ok(!room.safe(body));
  room.reconcile(body);
  assert.ok(room.safe(body));
  assert.ok(Math.hypot(body.x - local.x, body.z - local.z) < 0.0025);
  const stable = { ...body };
  for (let i = 0; i < 120; i++) room.reconcile(body);
  assert.deepEqual(body, stable);
});

test('remote bodies keep their footing when a packet spans a landing at the lighthouse', () => {
  const { side: s, z } = beacon;
  const route: Point[] = [
    [-3.12, z - 8],
    [-3.12, z - s],
    [-s, z - s],
    [-s, z + s],
    [s, z + s],
  ];
  const body = bodyAt(...route[0]);
  const packet = () => compactPose({ ...body, yaw: 0, pitch: 0, action: 0 });
  const positions = [packet()];
  for (const [x, z] of [...route.slice(1), ...route.slice(0, -1).reverse()]) {
    const count = Math.ceil((Math.hypot(body.x - x, body.z - z) * 120) / RUN_SPEED);
    const vx = ((x - body.x) * 120) / count,
      vz = ((z - body.z) * 120) / count;
    for (let i = 0; i < count; i++) {
      body.vx = vx;
      body.vz = vz;
      ground.advance(body, 1 / 120);
      positions.push(packet());
    }
  }
  for (const spacing of [7, 15, 28]) {
    let last = ground.peerHeight(body.x, body.z, body.y, true);
    for (let i = 1; i < positions.length; i++) {
      const n = i - (i % spacing);
      const a = positions[n],
        b = positions[Math.min(n + spacing, positions.length - 1)];
      const t = (i - n) / spacing;
      const x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t,
        y = a.y + (b.y - a.y) * t;
      const level = ground.peerHeight(x, z, y, true);
      assert.ok(Math.abs(last - level) < 0.081, 'packet steps up ' + (level - last));
      approx(ground.peerHeight(x, z, y, false), y);
      last = level;
    }
  }
});

test('landings follow the civic dome, lighthouse cap and the pitch of the silos', () => {
  const roofs = parts.filter(
    (p) => p.solid !== false && (p.shape === 'dome' || (p.shape === 'cone' && p.h > 1.3)),
  );
  assert.ok(roofs.length >= 8);
  for (const roof of roofs) {
    const room = new Ground([roof]);
    const piece = room.pieces[0];
    const dome = roof.shape === 'dome';
    const bottom = dome ? roof.y : roof.y - roof.h * 0.5;
    const rise = dome ? roof.h * 0.5 : roof.h;
    for (const fraction of [0.1, 0.45, 0.75, 0.9, 0.99]) {
      const x = roof.x + roof.w * 0.3 * fraction;
      const z = roof.z + roof.d * 0.4 * fraction;
      const expected = bottom + rise * (dome ? Math.sqrt(1 - fraction * fraction) : 1 - fraction);
      approx(supportTop(piece, x, z), expected);
      const body = bodyAt(x, z, bottom + rise + 1);
      body.grounded = false;
      // Starting at the crown of the civic dome can mean a ten-metre fall.
      const ticks = Math.ceil(120 * Math.sqrt(2 * (bottom + rise + 1 - expected) / 21)) + 4;
      for (let i = 0; i < ticks; i++) room.advance(body, 1 / 120);
      assert.ok(body.grounded);
      approx(body.y, expected);
      approx(room.footHeight(x, z, body.y), expected);
      approx(room.peerHeight(x, z, body.y, true), expected);
      body.vy = 2.4;
      body.grounded = false;
      for (let i = 0; i < 60; i++) {
        const px = body.x,
          pz = body.z;
        body.vx = -RUN_SPEED * 0.6;
        body.vz = -RUN_SPEED * 0.8;
        room.advance(body, 1 / 120);
        assert.ok(room.safe(body));
        assert.ok(Math.hypot(body.x - px, body.z - pz) < 0.056);
      }
    }
  }
});

test('hangar tiles use the actual plane on both sides, including rolled roofs facing south', () => {
  const slopes = parts.filter((p) => p.roof);
  assert.ok(slopes.length >= 30);
  for (const panel of slopes) {
    const room = new Ground([panel]);
    const piece = room.pieces[0];
    for (const fraction of [-0.42, -0.22, 0.13, 0.42]) {
      const top = new Vector3(fraction, 0.5, 0.13).applyMatrix4(piece.matrix);
      const bottom = new Vector3(fraction, -0.5, 0.13).applyMatrix4(piece.matrix);
      approx(supportTop(piece, top.x, top.z), top.y);
      approx(underside(piece, bottom, 0), bottom.y);
      const visitor = bodyAt(top.x, top.z, top.y + 0.81);
      visitor.grounded = false;
      for (let i = 0; i < 60; i++) room.advance(visitor, 1 / 120);
      assert.ok(visitor.grounded);
      approx(visitor.y, top.y);
      const b = bodyAt(bottom.x, bottom.z, underside(piece, bottom, radius) - height - 0.05);
      b.grounded = false;
      b.vy = 1.6;
      for (let i = 0; i < 60; i++) {
        const px = b.x,
          pz = b.z;
        b.vx = Math.sign(piece.matrix.elements[4]) * RUN_SPEED;
        room.advance(b, 1 / 120, true);
        assert.ok(room.safe(b));
        assert.ok(Math.hypot(b.x - px, b.z - pz) < 0.056);
      }
    }
  }
});

test('tactile kerbs and access covers stay aligned even when their host is only paint', () => {
  const field = pavement(parts);
  let count = 0;
  for (const host of parts) {
    if (!host.fixed || host.solid !== false) continue;
    for (const p of host.extra ?? []) {
      if (p.shape !== 'tactile' && p.shape !== 'castCover' && p.shape !== 'gully') continue;
      assert.ok(p.y + p.h * 0.5 - field.at(p.x, p.z) < 0.023, 'floating ' + p.shape + ' at ' + [p.x, p.z]);
      count++;
    }
  }
  assert.ok(count > 200);
  assert.ok(field.at(61.21, 47.23) > 0.018, 'east towpath');
});

test('radial approaches and returns around both iron kiosks stay continuous', () => {
  for (const x of [-14.63, 14.63]) {
    for (let i = 0; i < 32; i++) {
      const dx = Math.cos((i * Math.PI) / 16),
        dz = Math.sin((i * Math.PI) / 16);
      const route: Point[] = [
        [x + 4.94 * dx, 22.51 + 4.94 * dz],
        [x + 3.606 * dx, 22.51 + 3.606 * dz],
      ];
      const { peak, largest } = roundTrip('kiosk ' + x + ' direction ' + i, route, RUN_SPEED);
      approx(peak, 0.6515);
      assert.ok(largest < 0.076);
    }
  }
});
