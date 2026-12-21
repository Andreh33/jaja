import assert from 'node:assert/strict';
import test from 'node:test';
import { InstancedMesh, Matrix4 } from 'three';
import { facades, type Front } from '../src/components/reflejo/vega/facades';
import { cutsFor, retained } from '../src/components/reflejo/vega/revestimiento';

test('La pérdida de dos paños contiguos respeta el origen de un escaparate girado', () => {
  const panel = { x: 100, z: 31, yaw: Math.PI / 2, edgeId: 5 };
  const bay = {
    x: 100,
    y: 1.5,
    z: 29,
    w: 2,
    h: 3,
    d: 0.2,
    color: '#ffffff',
    surface: 'stone',
    face: 5,
    ry: panel.yaw,
    level: 0,
    column: 0,
    along: 2,
    key: 1,
  } as const;
  const cuts = cutsFor(panel, [bay, { ...bay, z: 31 }, { ...bay, face: 2 }]);
  assert.deepEqual(cuts, [{ left: -1, right: 3, bottom: 0, top: 3 }]);
  assert.equal(retained(cuts, -2, 1, 2, 2, true), true);
  assert.equal(retained(cuts, 1, 1, 2, 2, true), false);
  assert.equal(retained(cuts, 2, 1, 4, 2, false), false);
  const parts = retained([...cuts, ...cuts], 0, 3, 10, 6, true);
  assert.ok(Array.isArray(parts));
  assert.equal(
    parts.reduce((sum, r) => sum + (r.right - r.left) * (r.top - r.bottom), 0),
    48,
  );
});

test('El desconchón recorta el panel sin estirar la textura ni reiniciar el color de la pared', () => {
  const f: Front = {
    x: 1000,
    z: 100,
    w: 10,
    h: 6,
    yaw: 0,
    shellId: 66,
    edgeId: 0,
    kind: 0,
    floors: 2,
    town: 0,
    seed: 42,
  };
  const hole = [{ left: -1, right: 1, bottom: 0, top: 2.55 }];
  for (const mobile of [false, true]) {
    const group = facades([f], mobile, undefined, undefined, undefined, (_, x, y, w, h, _roof, split) =>
      retained(hole, x, y, w, h, split),
    );
    const mesh = group.getObjectByName('Recercados y forja');
    assert.ok(mesh instanceof InstancedMesh);
    const original = mesh.geometry.getAttribute('intactPanel');
    assert.equal(original.count, mesh.count);
    let slices = 0;
    for (let i = 0; i < mesh.count; i++) {
      const w = original.getZ(i),
        h = original.getW(i);
      if (w < 9 || h < 5.9) continue;
      const m = new Matrix4();
      mesh.getMatrixAt(i, m);
      const e = m.elements;
      const u = e[12] - f.x - e[0] / 2 - original.getX(i);
      const v = e[13] - e[5] / 2 - original.getY(i);
      assert.ok(Math.abs(u + w / 2) < 0.01 && Math.abs(v) < 0.01);
      assert.ok(Math.abs(e[12] - f.x) - e[0] / 2 >= 0.999 || e[13] - e[5] / 2 >= 2.549);
      slices++;
    }
    assert.ok(slices >= 3);
  }
});
