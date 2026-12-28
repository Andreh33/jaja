import assert from 'node:assert/strict';
import test from 'node:test';
import { DoubleSide, Mesh, Raycaster, Vector3, type MeshBasicMaterial } from 'three';
import { montijo, montijoSolids } from '../src/components/reflejo/vega/montijo';
import { montijoCentre } from '../src/components/reflejo/vega/montijo-palms';
import { Yard } from '../src/components/reflejo/vega/puebla';
import { rosarioCanvas, rosarioDeck, rosarioWalls } from '../src/components/reflejo/vega/rosario';

for (const mobile of [false, true])
  test(
    'Montijo terrace glazing, collisions and pool of light stay together on ' +
      (mobile ? 'mobile' : 'desktop'),
    () => {
      const plaza = montijo(mobile);
      plaza.updateMatrixWorld(true);
      const mesh = (name: string): Mesh => {
        const m = plaza.getObjectByName(name);
        assert.ok(m instanceof Mesh, name);
        return m;
      };
      const glass = mesh('Cortavientos de la terraza');
      const parts = montijoSolids();
      for (const [x, z, dir, depth] of [
        [26.415, -5, -1, 0.061],
        [12.433, 20.5, 1, 0.065],
      ]) {
        const solid = parts.find((p) => p.d === depth && p.w > 3);
        assert.ok(solid);
        const ray = new Raycaster(new Vector3(x, 1.42, z), new Vector3(0, 0, dir));
        const hit = ray.intersectObject(glass, false)[0];
        assert.ok(hit, 'glass panel is missing');
        const a = solid.ry ?? 0;
        const dx = hit.point.x - (solid.x - montijoCentre[0]),
          dz = hit.point.z - (solid.z - montijoCentre[1]);
        assert.ok(Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < solid.d / 2);
        assert.ok(Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < solid.w / 2);
      }
      for (const name of ['Forja y mobiliario', 'Toldos y banderas']) {
        const g = mesh(name).geometry;
        const spill = g.getAttribute('lampSpill');
        assert.equal(spill.count, g.getAttribute('position').count);
        assert.ok(spill.normalized && spill.array instanceof Uint8Array);
        assert.ok(spill.array.some((v) => v > 100));
        assert.ok(spill.array.includes(0), 'keep shadow outside the terrace');
      }
      const pool = mesh('Luz sobre el granito');
      assert.equal(
        pool.geometry.getAttribute('diffusion').count,
        pool.geometry.getAttribute('position').count,
      );
      const mat = pool.material as MeshBasicMaterial;
      assert.equal(mat.side, DoubleSide);
      assert.equal(mat.forceSinglePass, true);
      for (const hour of [0, 1, 0]) {
        plaza.userData.tick(12, hour);
        assert.equal(pool.visible, hour === 1);
        assert.equal(mat.opacity > 0, hour === 1);
      }
    },
  );
test('Puebla awning feet line up with the two walk blockers in Rosario', () => {
  const f = new Yard();
  rosarioCanvas(f);
  const supports = rosarioWalls(0, 0).filter((p) => p.w === 0.077);
  assert.equal(supports.length, 2);
  for (const support of supports) {
    let high = 0,
      base = 0;
    for (let i = 0; i < f.pos.length; i += 3) {
      if (Math.hypot(f.pos[i] - support.x, f.pos[i + 2] - support.z) > 0.076) continue;
      const y = f.pos[i + 1];
      if (Math.abs(y - rosarioDeck) < 0.001) base++;
      if (Math.abs(y - support.y - support.h / 2) < 0.01) high++;
    }
    assert.ok(base && high);
  }
});
