import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, InstancedMesh } from 'three';
import { decodeStyle, models, rideHeight } from '../src/components/reflejo/vehicles/custom/catalog';
import { trafficSeat } from '../src/components/reflejo/vehicles/traffic-physics';
import { layout, sides, type Vec } from '../src/components/reflejo/vehicles/custom/layout';
import { customCar } from '../src/components/reflejo/vehicles/custom/model';
import { showroomSlots } from './reflejo-model-slots';

function joint(a: Vec, b: Vec) {
  assert.ok(
    a.every((v, i) => Math.abs(v - b[i]) < 1e-6),
    `unsealed joint ${a} vs ${b}`,
  );
}

test('wings meet the bonnet, bumper and curved glazing on all ten frames', () => {
  for (const id of models.keys()) {
    const l = layout(id);
    for (const end of sides) {
      const z = end * l.L;
      for (const side of sides) {
        const h = l.beltline(z);
        joint(l.wall(z, h, side), l.top(z, l.baseWidth(z) * side));
        for (let i = 0; i <= 32; i++) {
          const t = i / 32;
          const wall = l.wall(z, l.bottom + t * (h - l.bottom), side);
          joint(wall, l.ends(end, wall[0], wall[1]));
          joint(l.screen(end, side, t), l.canopy(side, end > 0 ? 1 : 0, t));
          const hub = end > 0 ? l.F : l.J;
          const arc = hub - l.arch * Math.cos(Math.PI * t);
          assert.ok(l.beltline(arc) > l.R + l.arch * Math.sin(Math.PI * t) + 0.034);
        }
      }
    }
  }
});

test('driver camera, steering and gauges follow the fitted chassis and revert on exit', () => {
  for (const id of models.keys()) {
    const l = layout(id),
      seat = trafficSeat(showroomSlots[id]);
    joint([l.dx, l.eye, l.dz], [seat.x, seat.y, seat.z]);
    const car = customCar(id, id % 2 === 0);
    try {
      assert.equal(car.root.getObjectByName('Puesto de conducción'), undefined);
      const code = '00000000040000000000';
      car.tune(decodeStyle(code, id));
      car.update(0, 0.5, 1, 0.05, false, 0, 1.3, 25.162, true, 3800);
      const cabin = car.root.getObjectByName('Puesto de conducción')!;
      assert.equal(cabin.parent?.position.y, rideHeight(code));
      assert.equal(car.root.getObjectByName('Salpicadero')?.visible, false);
      const wheel = cabin.getObjectByName('Volante')!;
      const screens = cabin.getObjectByName('Cuadro digital') as Mesh;
      const live = screens.material as import('three').ShaderMaterial;
      assert.deepEqual(live.uniforms.engine.value.toArray(), [25.162, 3800, 0.05, 4]);
      assert.ok(wheel.rotation.z > 0);
      car.update(0, -0.8, 0, 0.2, false, 0, 1.3, -1.15, true, 1245);
      assert.ok(wheel.rotation.z < 0);
      assert.deepEqual(live.uniforms.engine.value.toArray(), [-1.15, 1245, 0.2, -1]);
      car.update(0, 0, 0, 0.2, false, 0, 2);
      assert.equal(cabin.visible, false);
      assert.equal(car.root.getObjectByName('Salpicadero')?.visible, true);
    } finally {
      car.dispose();
    }
  }
});

test('a blowout changes only the rear tyres until repair, including after switching detail', () => {
  for (const mobile of [false, true]) {
    const car = customCar(9, mobile);
    try {
      const place = (flat: boolean, distance = 2) =>
        car.update(0, 0, 0, 0, false, 0, distance, 0, false, 0, 0, undefined, flat);
      const wheels = car.root.getObjectByName('Ruedas') as InstancedMesh;
      const original = wheels.instanceMatrix.array.slice();
      place(true);
      const rear = car.root.getObjectByName('Neumáticos reventados') as InstancedMesh;
      assert.equal(rear.count, 2);
      assert.notEqual(rear.geometry, wheels.geometry);
      assert.ok(rear.instanceMatrix.array[13] < original[13]);
      assert.deepEqual(wheels.instanceMatrix.array.slice(32), original.slice(32));
      place(true, 150);
      assert.equal(rear.visible, false);
      place(true);
      assert.equal(rear.visible, true);
      place(false);
      assert.equal(rear.parent, null);
      assert.deepEqual(wheels.instanceMatrix.array, original);
    } finally {
      car.dispose();
    }
  }
});

test('street cars keep their draw budget and switch to a single closed silhouette at distance', () => {
  for (const mobile of [false, true]) {
    for (const id of models.keys()) {
      const car = customCar(id, mobile);
      const load = (distance: number, door = 0) => {
        car.update(0, 0, 1, 0, false, door, distance);
        let draws = 0,
          triangles = 0;
        car.root.traverseVisible((o) => {
          if (!(o instanceof Mesh)) return;
          draws++;
          const count = o.geometry.index?.count ?? o.geometry.attributes.position.count;
          triangles += (count / 3) * (o instanceof InstancedMesh ? o.count : 1);
        });
        return { draws, triangles };
      };
      try {
        const near = load(0);
        assert.ok(near.draws <= 10 && near.triangles < (mobile ? 30000 : 43000));
        const far = load(90);
        assert.equal(far.draws, 1);
        assert.ok(far.triangles < 2200);
        assert.ok(load(90, 1).draws > 1);
        assert.deepEqual(load(0), near);
      } finally {
        car.dispose();
      }
    }
  }
});
