import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Texture, Vector3, Mesh } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { giroBarbano, monolito, sueloBarbano } from '../src/components/reflejo/vega/barbano-suelo';
import { barbano, plazaBarbano } from '../src/components/reflejo/vega/barbano';
import { foundations } from '../src/components/reflejo/vega/solid';
import type { Valley } from '../src/components/reflejo/vega/data';

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const [ox, oz] = plazaBarbano.at,
  c = Math.cos(giroBarbano),
  s = Math.sin(giroBarbano);
const local = (x: number, z: number) => [c * x - s * z, s * x + c * z] as const;
const plinth = (d: number) => [monolito.x - Math.sin(0.332) * d, monolito.z + Math.cos(0.332) * d] as const;

test('Barbaño · the pedestrian approaches, paving and both plinth steps match contact and peer heights', () => {
  const ground = new Ground([]),
    world = foundations(data, ground),
    texture = new Texture();
  const root = barbano(true, texture);
  world.focus(ox, oz);
  root.updateMatrixWorld(true);
  try {
    const probe = ([x, z]: readonly [number, number]) => {
      const groundY = ground.floor(ox + x, oz + z);
      const ray = new Raycaster(new Vector3(x, 0.41, z), new Vector3(0, -1, 0), 0, 0.46);
      const hits = ray.intersectObject(root, true);
      assert.ok(hits.length > 0);
      assert.ok(Math.abs(hits[0].point.y - groundY) < 0.0002, 'floor differs from mesh at ' + [x, z]);
      assert.ok(Math.abs(groundY - ground.peerHeight(ox + x, oz + z, groundY, true)) < 0.0002);
    };
    for (const [x, z] of [
      [4.7, 1.08],
      [2.98, 0.16],
      [6, 3.8],
      [0.16, 3.71],
      [0.16, 3.26],
      [1.11, -3.84],
      [1.11, -3.16],
      [-1.64, 3.21],
      [-12.6, 0.6],
      [12.6, 0.6],
      [-8.37, 6],
      [1.42, -7.2],
      [4.36, -11.63],
      [4.36, -12.17],
      [4.36, -13.7],
    ])
      probe(local(x, z));
    for (const d of [1.73, 1.22, 0.93]) probe(plinth(d));
    const stone = root.getObjectByName('Paseo de granito y bancos') as Mesh;
    // The hand-laid plaza replaces the six generated lane meshes. Sample
    // both shoulders and the centre along every survey segment.
    const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 0.41);
    let segments = 0;
    for (const [, roads] of Object.values(data.tiles))
      for (const [x, z, u, v, width, , i] of roads) {
        if (
          data.names[i] !== 'Plaza de España (Barbaño)' ||
          Math.hypot((x + u) * 0.005 - ox, (z + v) * 0.005 - oz) >= 30
        )
          continue;
        segments++;
        const length = Math.hypot(u - x, v - z);
        for (let j = 0; j <= 10; j++)
          for (const offset of [-0.49, 0, 0.49]) {
            down.ray.origin.set(
              0.01 * (x + j * 0.1 * (u - x) + (offset * width * (v - z)) / length) - ox,
              0.4,
              0.01 * (z + j * 0.1 * (v - z) - (offset * width * (u - x)) / length) - oz,
            );
            assert.ok(
              down.intersectObject(stone).length > 0,
              'uncovered lane at ' + down.ray.origin.toArray(),
            );
          }
      }
    assert.ok(segments >= 6);
    const normals = stone.geometry.getAttribute('normal');
    for (let i = 0; i < normals.count; i++) {
      const length = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
      assert.ok(length > 0.98 && length < 1.02, 'invalid face normal at ' + i);
    }
  } finally {
    world.dispose();
    root.userData.dispose();
    texture.dispose();
  }
});

test('Barbaño · north and south crossings taper into the island, and the memorial has two accessible steps', () => {
  const ground = new Ground([]),
    world = foundations(data, ground);
  world.focus(ox, oz);
  try {
    for (const side of [-1, 1]) {
      const [x, z] = local(side === 1 ? 0 : 1.12, side * 4.4);
      const p = bodyAt(ox + x, oz + z);
      for (const dir of [1, -1]) {
        for (let i = 0; i < 35; i++) {
          const before = p.y;
          p.vx = s * side * dir * 2.4;
          p.vz = -c * side * dir * 2.4;
          ground.advance(p, 1 / 60);
          assert.ok(p.grounded && ground.safe(p, true));
          assert.ok(Math.abs(p.y - before) < 0.032);
          assert.ok(Math.abs(p.y - sueloBarbano(p.x - ox, p.z - oz)) < 0.0001);
        }
      }
      assert.ok(Math.hypot(p.x - ox - x, p.z - oz - z) < 0.001);
    }
    const [x, z] = plinth(4),
      p = bodyAt(ox + x, oz + z);
    const levels = new Set<number>();
    for (let i = 0; i < 115; i++) {
      p.vx = Math.sin(0.332) * 2.2;
      p.vz = -Math.cos(0.332) * 2.2;
      ground.advance(p, 1 / 60);
      assert.ok(ground.safe(p, true));
      levels.add(p.y);
    }
    assert.deepEqual([...levels], [0, 0.224, 0.373]);
  } finally {
    world.dispose();
  }
});
