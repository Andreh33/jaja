import test from 'node:test';
import assert from 'node:assert/strict';
import { district } from '../src/components/reflejo/expansion';
import { Ground, works } from '../src/components/reflejo/ground';
import { buses, cars, trafficParts } from '../src/components/reflejo/traffic/route';
import { trafficSize } from '../src/components/reflejo/vehicles/traffic-physics';
import { services } from '../src/components/reflejo/transit/signs';
import { validCar } from '../src/components/reflejo/network/fleet';

test('Seven stops, five advertised coach services and eight cars have periodic schedules and valid road poses', () => {
  assert.deepEqual(
    services.map((s) => s[0]),
    ['Mérida', 'Montijo', 'Badajoz', 'Puebla', 'Ciudad Real'],
  );
  assert.deepEqual(
    trafficParts().map((o) => o.traffic),
    Array.from({ length: 13 }, (_, i) => i),
  );
  for (const lane of [buses, cars]) {
    const count = lane === buses ? 5 : 8;
    const seen = new Set<number>();
    for (let t = 0; t <= lane.period; t += 103) {
      const points = [];
      for (let id = 0; id < count; id++) {
        const { s, velocity, door } = lane.timetable(t, id);
        const p = lane.sample(s);
        const next = lane.sample(lane.timetable(t + 10, id).s);
        assert.ok(validCar({ id, ...p, y: 0.045, speed: velocity, steer: lane.steering(s), lights: 0 }));
        assert.ok(Math.hypot(next.x - p.x, next.z - p.z) < 0.124);
        assert.ok((next.x - p.x) * Math.sin(p.yaw) + (next.z - p.z) * Math.cos(p.yaw) >= -1e-10);
        assert.ok(Math.abs(lane.timetable(t + lane.period, id).s - s) < 1e-6);
        if (door > 0) {
          assert.equal(velocity, 0);
          seen.add(s);
        }
        for (const q of points) assert.ok(Math.hypot(q.x - p.x, q.z - p.z) > (lane === buses ? 10 : 4.5));
        points.push(p);
      }
    }
    assert.equal(seen.size, lane === buses ? 7 : 0);
  }
});

test('Complete traffic sweep clears the actual district at roof and bumper height, including the turns', () => {
  const ground = new Ground([...district().parts, ...works()]);
  for (const lane of [buses, cars]) {
    const size = trafficSize(lane === buses ? 0 : 5);
    const W = size.w / 2,
      L = size.d / 2;
    for (let i = 0; i < lane.length; i += 0.29) {
      const { x, z, yaw } = lane.sample(i),
        y = ground.surfaceHeight(x, z, 0);
      assert.ok(y > 0.03 && y < 0.12);
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      for (const p of ground.local(x, z, L + 1)) {
        if (
          p.part.solid === false ||
          p.box.min.y > y + size.y + size.h / 2 ||
          p.box.max.y < y + size.y - size.h / 2
        )
          continue;
        const h = p.hull,
          dx = h.centerX - x,
          dz = h.centerZ - z;
        const dot = Math.abs(c * h.u - s * h.v),
          cross = Math.abs(s * h.u + c * h.v);
        const clear =
          Math.abs(dx * c - dz * s) > W + h.across * dot + h.along * cross ||
          Math.abs(dx * s + dz * c) > L + h.along * dot + h.across * cross ||
          Math.abs(dx * h.u + dz * h.v) > h.across + W * dot + L * cross ||
          Math.abs(dz * h.u - dx * h.v) > h.along + L * dot + W * cross;
        assert.ok(clear, 'obstruction ' + p.id + ' at ' + x + ', ' + z);
      }
    }
  }
});
