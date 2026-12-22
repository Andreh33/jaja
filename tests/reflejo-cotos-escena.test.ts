import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { bushes, field, type Prey } from '../src/components/reflejo/hunt/field';
import { huntPlaces } from '../src/components/reflejo/hunt/reserves';
import { huntingScene, reserves } from '../src/components/reflejo/hunt/scenery';
import { boneCount } from '../src/components/reflejo/poniente/fauna-anatomy';
import { mapArrival } from '../src/components/reflejo/rendezvous';
import { loadRivers } from '../src/components/reflejo/vega/cauces';
import { getValley } from '../src/components/reflejo/vega/data';
import { foundations } from '../src/components/reflejo/vega/solid';

function instances(scene: T.Scene, name: string) {
  const mesh = scene.getObjectByName(name);
  assert.ok(mesh instanceof T.InstancedMesh);
  return mesh;
}

test('Los cinco puntos de llegada de cada coto quedan en terreno firme al alcance del cartel', async () => {
  const previous = globalThis.fetch;
  globalThis.fetch = async path => new Response(readFileSync('public' + String(path).split('?')[0]));
  try {
    const [data] = await Promise.all([getValley(),loadRivers()]);
    const ground = new Ground([]), map = foundations(data,ground);
    const scene = huntingScene(new T.Scene(),ground,true);
    try {
      for (const [index, place] of huntPlaces.entries()) {
        map.focus(place.x, place.z);
        scene.update(place,-1,[],0);
        const { sign } = reserves[index];
        for (let seat=0; seat<5; seat++) {
          const b = bodyAt();
          ground.recover(b, mapArrival(ground, place, seat));
          assert.ok(b.grounded && ground.safe(b,true) && !b.swimming);
          assert.ok(Math.hypot(b.x-sign.x,b.z-sign.z)<4.8);
        }
      }
    } finally { scene.dispose(); map.dispose(); }
  } finally { globalThis.fetch = previous; }
});

for (const [index, site] of reserves.entries()) {
  test('La señal, la cobertura y las presas de ' + site.name + ' comparten suelo y se descargan', () => {
    const scene = new T.Scene(), ground = new Ground([]);
    const coto = huntingScene(scene, ground, index === 0);
    coto.update({ x: 0, z: 0 }, -1, [], 0);
    assert.equal(scene.children.length, 0);
    const { x, z } = site.sign;
    coto.update(site.sign, -1, [], 1);
    assert.equal(ground.local(x, z, 1).length, 3);
    const cover = bushes(index), mesh = instances(scene, 'Matorral de refugio');
    const matrix = new T.Matrix4(), position = new T.Vector3();
    for (let i = 0; i < cover.length; i++) {
      mesh.getMatrixAt(i * mesh.count / cover.length, matrix);
      position.setFromMatrixPosition(matrix);
      assert.ok(Math.hypot(position.x - cover[i].x, position.z - cover[i].z) < .001);
      assert.ok(Math.hypot(position.x - site.x, position.z - site.z) < site.radius);
    }
    const game = field(index, (u, v) => ground.surfaceHeight(u, v, 0));
    for (const t of [0, 1.53, 4, 8, 24]) {
      const animals = game.step(t, 0, site.sign, false);
      coto.update(site.sign, index, animals, t);
      const rabbits = instances(scene, 'Conejos'), birds = instances(scene, 'Perdices');
      assert.equal(rabbits.count + birds.count, animals.filter(a => !a.hidden).length);
      assert.equal(scene.children.length, 2);
    }
    coto.update(site, -1, [], 25);
    assert.equal(scene.children.length, 1);
    coto.dispose();
    assert.equal(ground.local(x, z, 1).length, 0);
    assert.equal(scene.children.length, 0);
  });
}

test('La perdiz bate las alas a la altura marcada por el juego y desaparece al ocultarse', () => {
  const scene = new T.Scene(), site = reserves[0];
  const coto = huntingScene(scene, new Ground([]), true);
  const p: Prey = { kind: 'partridge', id: 8, x: site.x, y: 5, z: site.z, speed: 10, yaw: .3, hidden: false };
  coto.update(site, 0, [p], 1);
  const birds = instances(scene, 'Perdices');
  const shader = { vertexShader: T.ShaderLib.standard.vertexShader, uniforms: {} } as
    Parameters<T.Material['onBeforeCompile']>[0];
  birds.material.onBeforeCompile(shader, {} as T.WebGLRenderer);
  assert.match(shader.vertexShader, /gl_InstanceID/);
  assert.match(shader.vertexShader, /jointPose \* vec4\(transformed/);
  assert.match(shader.vertexShader, /#include <project_vertex>/);
  const palette = shader.uniforms.huntPose.value as T.DataTexture;
  const data = palette.image.data as Float32Array;
  assert.equal(data.length, boneCount * 16);
  assert.ok(data.every(Number.isFinite));
  assert.ok(Math.abs(data[13] + birds.instanceMatrix.array[13] - 5) < .04);
  const wing = data.slice(64, 80);
  coto.update(site, 0, [p], 1.04);
  assert.notDeepEqual(wing, data.slice(64, 80));
  assert.equal(instances(scene, 'Contacto de las presas').count, 0);
  p.hidden = true;
  coto.update(site, 0, [p], 1.06);
  assert.equal(birds.count, 0);
  coto.dispose();
});
