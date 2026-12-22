import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { fish } from '../src/components/reflejo/pesca-peces';
import { equipment } from '../src/components/reflejo/pesca-equipo';
import { species } from '../src/components/reflejo/pesca-reglas';
import { recycle } from '../src/components/reflejo/pistas-formas';

test('Cinco perfiles, con cambio de librea y de fase sin recrear la captura', () => {
  const rig = fish(false), profiles = new Set<string>();
  assert.equal(rig.body.children.length, 0);
  for (const [kind, { name }] of species.entries()) {
    rig.choose(kind);
    const active = rig.body.children.filter(o => o.visible);
    assert.equal(active.length, 1);
    const mesh = active[0];
    assert.ok(mesh instanceof T.Mesh);
    assert.equal(mesh.name, 'Captura · ' + name);
    const g = mesh.geometry;
    g.computeBoundingBox();
    const span = g.boundingBox.getSize(new T.Vector3());
    assert.ok(span.y >= .99 && span.y < 1.03);
    profiles.add(span.x.toFixed(3) + ',' + span.z.toFixed(3));
    for (const k of ['position','normal','color','flank']) {
      assert.equal(g.attributes[k].count, g.attributes.position.count);
      assert.ok(g.attributes[k].array.every(Number.isFinite));
    }
    const shader = { vertexShader: T.ShaderLib.standard.vertexShader,
      fragmentShader: T.ShaderLib.standard.fragmentShader, uniforms: {} } as
      Parameters<T.Material['onBeforeCompile']>[0];
    mesh.material.onBeforeCompile(shader, {} as T.WebGLRenderer);
    assert.equal(shader.uniforms.uFishSpecies.value, kind);
    assert.equal(shader.uniforms.uFishRare.value, 0);
    rig.choose(kind, true);
    rig.flex(8.43);
    assert.equal(shader.uniforms.uFishRare.value, 1);
    assert.equal(shader.uniforms.uFishPhase.value, 8.43);
    assert.ok(mesh.visible);
    assert.equal(rig.body.children.length, kind + 1);
  }
  assert.equal(profiles.size, 5);
  recycle(rig.body);
});

for (const [mobile, aspect, fov] of [[true,.44,82],[false,1.3,59]] as const) {
  test('La captura cabe entera, incluido el siluro de 1,95 m, en ' + (mobile ? 'vertical' : 'horizontal'), () => {
    const kit = equipment(mobile), at = new T.Vector3(), v = new T.Vector3();
    const camera = new T.PerspectiveCamera(fov, aspect, .055, 835);
    for (const [kind, { max, name }] of species.entries()) {
      const size = max / 100;
      kit.species(kind, true);
      const mesh = kit.root.getObjectByName('Captura · ' + name);
      assert.ok(mesh instanceof T.Mesh);
      const pos = mesh.geometry.attributes.position;
      for (let frame=0; frame<32; frame++) {
        const t = frame / 8;
        kit.hold(0,0,t,.3,.2,0);
        kit.trophy(at,size,t);
        kit.display(at,t,0,0,0,1,size);
        kit.root.updateMatrixWorld(true);
        for (let j=0; j<pos.count; j+=4) {
          v.fromBufferAttribute(pos,j);
          const r = Math.max(0,(-v.y-.16)/.84);
          v.z += .14*r*r*Math.sin(t*14.98-3.1*r);
          v.y += .034*r*r*r;
          v.applyMatrix4(mesh.matrixWorld).project(camera);
          assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<1, name);
        }
      }
    }
    kit.dispose();
  });
}
