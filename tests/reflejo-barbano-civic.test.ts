import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { bodyAt, Ground, WALK_SPEED } from '../src/components/reflejo/ground';
import { foundations } from '../src/components/reflejo/vega/solid';
import type { Valley } from '../src/components/reflejo/vega/data';
import { barbano, barbanoPlaces, plazaBarbano } from '../src/components/reflejo/vega/barbano';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const rooms = [
  {
    name: 'Ayuntamiento',
    x: 6180.8,
    z: 3028.22,
    yaw: -0.332,
    u: 0,
    front: 0,
    desk: -5.942,
    chair: [4.143, -3.417],
  },
  {
    name: 'Parroquia',
    x: 6165.3,
    z: 3139.53,
    yaw: 2.793,
    u: -0.61,
    front: 0.127,
    desk: -14.818,
    chair: [2.647, -3.013],
  },
  {
    name: 'Ermita',
    x: 6360.53,
    z: 2855.52,
    yaw: -1.606,
    u: 0,
    front: -2.86,
    desk: -13.578,
    chair: [2.267, -6],
  },
];
for (const room of rooms) {
  const { x, z, yaw, u, front, desk, chair } = room;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (a: number, b: number) => bodyAt(x + c * (u + a) + s * b, z - s * (u + a) + c * b);
  const start = Math.max(2.42, front + 2.42);
  test(room.name + ' · walk in, reach the furniture, walk out and revisit after streaming', () => {
    const ground = new Ground([]);
    const world = foundations(data, ground);
    try {
      world.focus(x, z);
      const person = at(0, start);
      assert.ok(ground.safe(person, true));
      const along = () => s * (person.x - x) + c * (person.z - z);
      const stroll = (direction: number) => {
        person.vx = s * WALK_SPEED * direction;
        person.vz = c * WALK_SPEED * direction;
        ground.advance(person, 1 / 60);
        assert.ok(ground.safe(person, true), 'unexpected contact at ' + along());
        assert.ok(Math.abs(person.y) < 0.05);
      };
      for (let i = 0; i < 580 && along() > desk + 1.231; i++) stroll(-1);
      assert.ok(Math.abs(along() - (desk + 1.231)) < 0.043, 'aisle blocked at ' + along());
      for (let i = 0; i < 35; i++) stroll(-1);
      assert.ok(along() > desk + 0.65 && along() < desk + 0.89, 'desk/altar should stop movement');
      assert.equal(ground.safe(at(0, desk)), false);
      assert.equal(ground.safe(at(chair[0], chair[1])), false);
      for (const a of [-2.16, 2.16]) assert.equal(ground.safe(at(a, front)), false);
      const saved = { ...person };
      world.focus(2722, 877);
      world.focus(x, z);
      ground.reconcile(person);
      assert.ok(Math.hypot(person.x - saved.x, person.z - saved.z) < 0.004);
      for (let i = 0; i < 580 && along() < start; i++) stroll(1);
      assert.ok(along() >= start, 'exit blocked');
    } finally {
      world.dispose();
    }
  });
  test(room.name + ' · doorways are also open in the rendered geometry', () => {
    const texture = new Texture();
    const group = barbano(true, texture);
    group.position.set(plazaBarbano.at[0], 0, plazaBarbano.at[1]);
    group.updateMatrixWorld(true);
    try {
      for (const delta of [-0.42, 0, 0.42]) {
        const p = at(delta, start);
        const ray = new Raycaster(
          new Vector3(p.x, 1.56, p.z),
          new Vector3(-s, 0, -c),
          0,
          start - desk - 1.08,
        );
        assert.equal(ray.intersectObject(group, true).length, 0);
      }
    } finally {
      group.userData.dispose();
      texture.dispose();
    }
  });
}
test('The four Barbaño arrivals remain clear of steps, pillars, palms and the well', () => {
  const ground = new Ground([]),
    world = foundations(data, ground);
  try {
    for (const p of barbanoPlaces) {
      world.focus(p.x, p.z);
      assert.ok(ground.safe(bodyAt(p.x, p.z), true), p.name);
    }
  } finally {
    world.dispose();
  }
});
