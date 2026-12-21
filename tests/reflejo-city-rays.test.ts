import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Ray, Raycaster, Vector3 } from 'three';
import { sculpt } from '../src/components/reflejo/city/geometry';
import { refineSilhouette, underside } from '../src/components/reflejo/city/ray';
import type { Part } from '../src/components/reflejo/city';
import { Ground, RUN_SPEED, bodyAt, radius } from '../src/components/reflejo/ground';

const unit = new Box3(new Vector3(-0.5, -0.5, -0.5), new Vector3(0.5, 0.5, 0.5));

test('camera, pulse and restoration share the cut edge of the triangular sail', () => {
  const sail: Part = {
    x: 5,
    y: 2,
    z: 5,
    w: 8,
    h: 4,
    d: 0.12,
    surface: 'cloth',
    color: '#ffffff',
    shape: 'wedge',
  };
  const world = new Ground([sail]);
  const dir = new Vector3(0, 0, -1);
  for (const mode of ['camera', 'aim', 'repair', 'grab'] as const) {
    world.set(0, mode === 'repair');
    const air = world.ray(new Vector3(2, 3, 7), dir, 9, mode);
    const cloth = world.ray(new Vector3(7, 1, 7), dir, 9, mode);
    assert.equal(air.item, undefined);
    assert.equal(cloth.item?.id, 0);
    assert.ok(Math.abs(cloth.length - 1.94) < 1e-6);
  }
  const ray = new Ray(new Vector3(-0.286, 0.127, 0), new Vector3(1, 0, 0));
  const result = ray.intersectBox(unit, new Vector3())!;
  assert.ok(refineSilhouette(ray, 'wedge', result));
  assert.ok(result.distanceTo(new Vector3(0.127, 0.127, 0)) < 1e-6);
});

test('openings in the arch pass rays at the same positions as the rendered faces', () => {
  const geometry = sculpt('spandrel');
  assert.ok(geometry);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const arch = new Mesh(geometry, material);
  const caster = new Raycaster(),
    point = new Vector3();
  let seed = 814;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  try {
    for (let i = 0; i < 1000; i++) {
      const origin = new Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1);
      const target = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5);
      caster.set(origin, target.sub(origin).normalize());
      assert.ok(caster.ray.intersectBox(unit, point));
      const [hit] = caster.intersectObject(arch);
      const match = refineSilhouette(caster.ray, 'spandrel', point);
      assert.equal(match, !!hit);
      if (hit) assert.ok(point.distanceTo(hit.point) < 1e-5);
    }
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test('arched ceilings touch only the circular portion actually under the wall', () => {
  const geometry = sculpt('spandrel');
  assert.ok(geometry);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const arch = new Mesh(geometry, material);
  const caster = new Raycaster();
  try {
    for (const angle of [0, Math.PI, Math.PI * 0.5, -Math.PI * 0.5, 1.27]) {
      const wall: Part = {
        x: -3,
        y: 3.09,
        z: 10,
        w: 4.45,
        h: 1.3,
        d: 0.84,
        ry: angle,
        surface: 'stone',
        color: '#ffffff',
        shape: 'spandrel',
      };
      const [piece] = new Ground([wall]).pieces;
      for (let i = 1; i < 72; i++) {
        for (const gap of [0, 0.03, 0.19, 0.276, 0.3199]) {
          const reach = Math.sqrt(radius * radius - gap * gap);
          const x = i / 72 - 0.5;
          const pos = new Vector3(x - reach / wall.w, 0, 0.5 + gap / wall.d).applyMatrix4(piece.matrix);
          const floor = underside(piece, pos, radius);
          caster.set(new Vector3(x, -1, 0), new Vector3(0, 1, 0));
          const [intersection] = caster.intersectObject(arch);
          assert.ok(Math.abs(floor - (wall.y + wall.h * intersection.point.y)) < 1e-5);
        }
      }
    }
  } finally {
    geometry.dispose();
    material.dispose();
  }
});

test('players can jump through the crown of the arcade while the spring still blocks them', () => {
  const wall: Part = {
    x: 2.22,
    y: 3.09,
    z: 10,
    w: 4.45,
    h: 1.3,
    d: 0.84,
    surface: 'stone',
    color: '#ffffff',
    shape: 'spandrel',
  };
  const world = new Ground([wall, { ...wall, x: -2.22, ry: Math.PI }]);
  function peak(x: number) {
    const body = bodyAt(x, 10);
    body.vy = 7.8;
    body.grounded = false;
    let top = 0;
    for (let i = 0; i < 100; i++) {
      world.advance(body, 1 / 90);
      assert.ok(world.safe(body));
      top = Math.max(top, body.y);
    }
    return top;
  }
  assert.ok(peak(0) > 1.39);
  assert.ok(peak(3.9) < 1.25);
  assert.ok(peak(-4.2) < 0.83);

  // Leap sideways under the arch. A full-depth wall response would throw
  // this body 74 cm sideways in one simulation step.
  for (const z of [9.29, 9.62, 10, 10.38, 10.71]) {
    for (const direction of [-1, 1]) {
      const body = bodyAt(1.32 * direction, z);
      body.vy = 7.8;
      body.grounded = false;
      for (let i = 0; i < 96; i++) {
        const px = body.x,
          pz = body.z;
        body.vx = RUN_SPEED * direction;
        body.vz = 0;
        world.advance(body, 1 / 120);
        assert.ok(world.safe(body));
        assert.ok(Math.hypot(body.x - px, body.z - pz) < 0.056);
      }
    }
  }
});

test('shots through the space above both sails miss, while shots at the full cloth meet its camber', () => {
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const raycaster = new Raycaster();
  for (const name of ['mainsail', 'staysail'] as const) {
    const geometry = sculpt(name)!;
    const mesh = new Mesh(geometry, material);
    let fullness = 0;
    for (const depth of [-1, 1])
      for (let i = -9; i < 10; i++)
        for (let j = -9; j < 10; j++) {
          const origin = new Vector3(i * 0.051 + 0.001, j * 0.051 - 0.001, depth);
          const dir = new Vector3(0, 0, -depth);
          raycaster.set(origin, dir);
          const result = new Vector3();
          const visual = raycaster.intersectObject(mesh);
          const hit = refineSilhouette(raycaster.ray, name, result);
          assert.equal(hit, i >= j, name + ' profile ' + i + ' ' + j);
          assert.equal(hit, visual.length > 0);
          if (hit) {
            assert.ok(result.distanceTo(visual[0].point) < 0.016);
            fullness = Math.max(fullness, name === 'mainsail' ? result.z : -result.z);
          }
        }
    assert.ok(fullness > 0.46);
    geometry.dispose();
  }
  material.dispose();
});
