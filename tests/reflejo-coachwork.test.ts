import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh, InstancedMesh } from 'three';
import { models } from '../src/components/reflejo/vehicles/custom/catalog';
import { layout, sides, type Vec } from '../src/components/reflejo/vehicles/custom/layout';
import { customCar } from '../src/components/reflejo/vehicles/custom/model';

function joint(a: Vec, b: Vec) {
  assert.ok(
    a.every((v, i) => Math.abs(v - b[i]) < 1e-6),
    `unsealed joint ${a} vs ${b}`,
  );
}

test('wings meet the bonnet, bumper and curved glazing on all five frames', () => {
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
