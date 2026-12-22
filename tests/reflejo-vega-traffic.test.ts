import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Scene } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { extraCars, townCars, townRoutes, townService } from '../src/components/reflejo/traffic/avenues';
import { field, sector, type Valley } from '../src/components/reflejo/vega/data';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { foundations } from '../src/components/reflejo/vega/solid';
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const cars = townCars();
const names = [
  'Ronda del Valle',
  'Avenida Colón',
  'Avenida de la Puebla',
  'Avenida Carmen Amigo',
  'Calle Río de Barbaño',
  'Calle Mayor de Barbaño',
  'Calle Badajoz',
  'Avenida de Europa',
];

// Independent oracle for the union of the surveyed carriageways. Coordinates
// are centimetres in the tile file and metres in the driving simulation.
// A pedestrian path, dirt road or paved apron does not count as asphalt.
function asphalt(x: number, z: number) {
  const lanes: number[][] = [];
  for (let i = field(x) - 1; i <= field(x) + 1; i++)
    for (let j = field(z) - 1; j <= field(z) + 1; j++) {
      const block = data.tiles[sector(i, j)];
      if (!block) continue;
      for (const [a, b, u, v, width, kind] of block[1]) {
        if (kind > 1) continue;
        const l = Math.hypot(u - a, v - b);
        if (!l || Math.hypot((a + u) / 200 - x, (b + v) / 200 - z) > l / 200 + 23) continue;
        lanes.push([
          a * 0.01,
          b * 0.01,
          (u - a) / l,
          (v - b) / l,
          l * 0.01,
          width * 0.005,
          Math.min(width * 0.0031, 1.65),
        ]);
      }
    }
  return (x: number, z: number, clearance: number) => {
    for (const [a, b, dx, dz, length, r, cap] of lanes) {
      const along = (x - a) * dx + (z - b) * dz;
      if (along < -cap + clearance || along > length + cap - clearance) continue;
      if (Math.abs((x - a) * dz - (z - b) * dx) <= r - clearance) return true;
    }
    return false;
  };
}

for (const [i, name] of names.entries()) {
  test(name + ' · all scheduled models stay on asphalt and clear streamed facades and street fixtures', () => {
    const ground = new Ground([]),
      walls = foundations(data, ground),
      props = furniture(new Scene(), ground, data, i % 2 === 0);
    const route = townRoutes[i];
    let seenFurniture = false,
      seenWalls = false;
    try {
      for (const car of [...cars,...extraCars()]) {
        const {lane,index:j} = townService(car.traffic!);
        if (lane !== route) continue;
        const spec = trafficSpec(
          { id: car.traffic!, x: car.x, y: 0, z: car.z, yaw: car.ry!, speed: 0, steer: 0, lights: 0 },
          car.traffic!,
        );
        const drive = vehiclePhysics(ground, spec);
        assert.equal(spec.length, car.d);
        assert.equal(spec.width, car.w);
        assert.equal(route.sample(route.timetable(0, j).s).x, car.x);
        assert.equal(route.sample(route.timetable(0, j).s).z, car.z);
        let road: ReturnType<typeof asphalt> | undefined,
          prev = -Infinity;
        // Include both directions and both bends. Sample the whole rectangle
        // and tyres, not only the centre (which missed the old Colón collision).
        for (let d = 0; d < route.length; d += 0.05) {
          const { x, z, yaw } = route.sample(d),
            c = Math.cos(yaw),
            s = Math.sin(yaw);
          walls.focus(x, z);
          props.focus(x, z);
          if (!road || d - prev > 12) {
            road = asphalt(x, z);
            prev = d;
            for (const fixture of ground.local(x, z, 24)) {
              if (fixture.part.group === 'vega-mobiliario') seenFurniture = true;
              else if (fixture.part.fixed) seenWalls = true;
            }
          }
          const fail = (why: string) =>
            assert.fail(
              `car ${car.traffic} at ${d.toFixed(2)} m (${x.toFixed(2)}, ${z.toFixed(2)}) ${why}`,
            );
          const y = ground.surfaceHeight(x, z, 0);
          if (!drive.free(x, z, yaw, y) || ground.extension!.blocked(x, z, y))
            fail('blocked by the game physics');
          for (const side of [-1, 0, 1])
            for (const end of [-1, -0.5, 0, 0.5, 1]) {
              const across = side * car.w * 0.5,
                along = end * car.d * 0.5;
              if (!road(x + c * across + s * along, z - s * across + c * along, 0.055))
                fail('body over kerb');
              if (side && Math.abs(end) === 1) {
                const track = side * spec.track * 0.5,
                  axle = end * spec.wheelbase * 0.5;
                if (!road(x + c * track + s * axle, z - s * track + c * axle, 0.21)) fail('tyre over kerb');
              }
            }
        }
      }
      assert.ok(seenFurniture && seenWalls, 'test must use the streamed colliders');
    } finally {
      props.dispose();
      walls.dispose();
    }
  });
}

test('Both drivers advance continuously through turns, joins and timetable wraparound', () => {
  assert.equal(townRoutes.length, 8);
  assert.equal(cars.length, 16);
  assert.deepEqual([...cars,...extraCars()].map(car => car.traffic), Array.from({length:19},(_,i)=>13+i));
  for (const [i, route] of townRoutes.entries()) {
    for (const driver of [0, 1]) {
      const start = Date.UTC(2026, 11, 21);
      let previous = route.sample(route.timetable(start, driver).s),
        distance = 0;
      for (let elapsed = 50; elapsed <= 180000; elapsed += 50) {
        const command = route.timetable(start + elapsed, driver),
          pose = route.sample(command.s);
        if (driver === 0) {
          const oncoming = route.sample(route.timetable(start + elapsed, 1).s);
          const dx = oncoming.x - pose.x,
            dz = oncoming.z - pose.z;
          if (dx * dx + dz * dz < 36) {
            const own = cars[2 * i],
              peer = cars[2 * i + 1];
            const cross = Math.abs(Math.sin(pose.yaw - oncoming.yaw)),
              dot = Math.abs(Math.cos(pose.yaw - oncoming.yaw));
            const lateral = Math.abs(dx * Math.cos(pose.yaw) - dz * Math.sin(pose.yaw));
            const along = Math.abs(dx * Math.sin(pose.yaw) + dz * Math.cos(pose.yaw));
            assert.ok(
              lateral > (own.w + peer.w * dot + peer.d * cross) * 0.5 ||
                along > (own.d + peer.d * dot + peer.w * cross) * 0.5,
              'oncoming traffic overlaps',
            );
          }
        }
        const dx = pose.x - previous.x,
          dz = pose.z - previous.z;
        const step = Math.hypot(dx, dz);
        assert.ok(dx * Math.sin(previous.yaw) + dz * Math.cos(previous.yaw) > 0, 'backward step');
        assert.ok(step < 0.42, 'jump between two consecutive poses');
        assert.ok(Math.cos(pose.yaw - previous.yaw) > 0.99, 'instant turn');
        assert.ok(Math.abs(route.steering(command.s)) <= 1);
        distance += step;
        previous = pose;
      }
      assert.ok(distance > route.length);
    }
  }
});
