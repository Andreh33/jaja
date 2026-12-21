import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import type { Person } from '../src/components/reflejo/paseantes/rig';
import { getValley, type Valley } from '../src/components/reflejo/vega/data';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { neighbours } from '../src/components/reflejo/vega/neighbours';
import { foundations } from '../src/components/reflejo/vega/solid';
import { portals } from '../src/components/reflejo/vega/access';
import { customers, inTraffic, shoppingTrip } from '../src/components/reflejo/vega/shopper';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const doors = portals(data);

function fixture() {
  const scene = new T.Scene(),
    ground = new Ground([]);
  const walls = foundations(data, ground),
    props = furniture(scene, ground, data, false);
  return {
    scene,
    ground,
    focus(x: number, z: number) {
      walls.focus(x, z);
      props.focus(x, z);
    },
    dispose() {
      props.dispose();
      walls.dispose();
    },
  };
}

test('All eleven customers enter through real openings, pay at the counter, then leave with the matching bag', () => {
  const { ground, focus, dispose } = fixture();
  assert.deepEqual(new Set(doors.map((p) => p.id)), new Set(customers));
  const person: Person = {
    id: 0,
    body: bodyAt(),
    scale: 1,
    yaw: 0,
    speed: 0,
    distance: 0,
    talk: 0,
    look: 0,
    stunned: false,
  };
  try {
    for (const shop of doors) {
      const { x, z, c, s, project } = shop;
      focus(x, z);
      const visit = shoppingTrip(shop);
      const p = person.body;
      let entered = false,
        left = false,
        paid = false;
      for (let t = 0; t <= visit.cycle + 0.05; t += 0.05) {
        const px = p.x,
          pz = p.z;
        const bag = visit.at(t - visit.offset, person);
        const across = (p.x - x) * c - (p.z - z) * s,
          out = (p.x - x) * s + (p.z - z) * c;
        if (t > 0)
          assert.ok(Math.hypot(p.x - px, p.z - pz) < 0.05 * visit.pace + 0.0001, 'continuous ' + shop.id);
        assert.ok(ground.safe(p), 'solid ' + shop.id + ' at ' + t);
        assert.ok(Math.hypot(p.x - 3043.8, p.z + 706.57) > 1.04, 'workshop attendant');
        if (Math.abs(out) < 0.14) {
          assert.ok(Math.abs(across) < 0.01, project + ' doorway');
          if (!paid) entered = true;
          else {
            left = true;
            assert.equal(bag, project);
          }
        }
        if (t < visit.duration) assert.equal(bag, undefined);
        if (bag) {
          assert.equal(bag, project);
          if (!paid) {
            assert.ok(entered);
            assert.ok(Math.abs(out + shop.depth - 1.66) < 0.02);
            paid = true;
          }
        }
      }
      assert.ok(entered && paid && left);
    }
  } finally {
    dispose();
  }
});

test('A shopper will not step through stopped or turning vehicles', () => {
  const car = {
    id: 0,
    x: 0,
    y: 0.12,
    z: -1,
    yaw: Math.PI * 0.5,
    vx: 0,
    vz: 0,
    width: 1.9,
    length: 4.32,
    active: true,
  };
  assert.ok(inTraffic({ x: 1.91, z: -1 }, [car]));
  assert.ok(!inTraffic({ x: 0, z: 0.9 }, [car]));
  assert.ok(!inTraffic({ x: 0, z: -1 }, [{ ...car, active: false }]));
  assert.ok(!inTraffic({ x: 0, z: -1 }, [{ ...car, y: 5 }]));
});

test('Shop logos appear only after checkout, on the same visitor slots for both graphics profiles', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => data }));
  await getValley();
  const { scene, ground, focus, dispose } = fixture();
  const camera = new T.PerspectiveCamera(73, 1.8, 0.05, 1100);
  try {
    for (const mobile of [false, true]) {
      const cast = neighbours(scene, ground, mobile);
      const bags = scene.getObjectByName('Vecinos · bolsas de papel') as T.InstancedMesh;
      const logos = bags.geometry.getAttribute('store');
      for (const shop of doors) {
        const { x, z, s, c } = shop;
        focus(x, z);
        camera.position.set(x + s * 2.7, 1.6, z + c * 2.7);
        camera.lookAt(x - s * 2, 1.16, z - c * 2);
        const visit = shoppingTrip(shop);
        const start = (Math.ceil(1800000000 / visit.cycle) * visit.cycle - visit.offset) * 1000;
        function carrying(seconds: number) {
          cast.update(start + seconds * 1000, camera);
          const mat = new T.Matrix4();
          for (let i = 0; i < bags.count; i++) {
            bags.getMatrixAt(i, mat);
            const p = mat.elements;
            if (logos.getX(i) > 0 && Math.hypot(p[12] - x, p[14] - z) < 1.76) return true;
          }
          return false;
        }
        const crossing = (shop.depth - 1.66) / visit.pace + 0.235;
        assert.equal(carrying(visit.duration - crossing), false);
        assert.equal(carrying(visit.duration + visit.pay + crossing), true, shop.project);
      }
      cast.dispose();
    }
  } finally {
    dispose();
  }
});
