import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { extension } from '../src/components/reflejo/vega';
import { addresses, getValley } from '../src/components/reflejo/vega/data';
import { loadRivers } from '../src/components/reflejo/vega/cauces';
import { aguaNavegable } from '../src/components/reflejo/vega/ribera';

test('Cambiar la calidad en parado conserva el mapa, los accesos y la navegación', async t => {
  // Use real town and river geometry. Only text rasterization needs a DOM.
  const noop = () => {};
  const gradient = () => ({ addColorStop: noop });
  const ctx = new Proxy({
    measureText: (s: string) => ({ width: s.length * 9 }),
    createLinearGradient: gradient, createRadialGradient: gradient,
  }, { get: (target, key) => Reflect.get(target, key) ?? noop });
  for (const [key, value] of Object.entries({
    Image: class {},
    document: { createElement: () => ({ getContext: () => ctx }) },
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (path: string) => {
    if (path.includes('/valle.json')) requests++;
    return new Response(readFileSync('public' + path.split('?')[0]));
  });
  for (const mobile of [true, false]) {
    const scene = new T.Scene(), ground = new Ground([]);
    const canopy = new T.Texture<HTMLImageElement>(), albedo = new T.Texture(), normal = new T.Texture();
    const valley = extension(scene, ground, mobile, {
      canopy, wet: { value: 0 }, sunset: { value: 0 },
      atlasSet: {
        albedo: { value: albedo }, normalSheet: { value: normal },
        active: { value: 0 }, heightActive: { value: 0 }, dispose: noop,
      },
    });
    try {
      // Select a preset before the asynchronous valley request has returned.
      valley.graphics('performance');
      const [data] = await Promise.all([getValley(), loadRivers()]);
      const shop = addresses(data).find(p => p.project === '05-maquinaria' && p.x < 3900)!;
      const x = 3904, z = -585;
      let frame = 0;
      const tick = (a=x, b=z) => valley.update(a, b, ++frame / 60, 0, 100000 + frame * 16);
      const rooms: T.Object3D[] = [];
      for (let i=0; i<10 && !rooms.length; i++) {
        tick();
        scene.traverse(o => { if (o.name.startsWith('Interior · ') && o.position.x < 3900) rooms.push(o); });
      }
      assert.equal(rooms.length, 1);
      const room = rooms[0], parent = room.parent;
      assert.equal(room.visible, false);
      const floor = ground.floor(x, z, 0);
      const address = valley.street(x, z);
      const facing = () => valley.facing({ ...shop, y: 0 }, shop.yaw)?.id;
      assert.equal(facing(), shop.id);
      // These shopfronts lie on different 80 m tiles near a street junction.
      // Allow the existing one-frame budget to settle before counting them.
      const root = scene.getObjectByName('Vegas Bajas')!;
      const fronts = () => root.children.filter(node => node.name === 'Vegas Bajas · Alzados');
      const counts: number[] = [];
      for (const quality of ['performance', 'balanced', 'ultra'] as const) {
        valley.graphics(quality);
        for (let i=0; i<16; i++) tick();
        counts.push(fronts().filter(node => node.visible).length);
      }
      assert.ok(counts[0] < counts[1] && counts[1] < counts[2], counts.join(' / '));
      const originals = fronts().map(node => node.id);
      for (const level of ['balanced', 'ultra', 'performance', 'performance', 'ultra'] as const) {
        valley.graphics(level);
        tick();
        assert.deepEqual(fronts().map(node => node.id), originals);
        assert.equal(fronts().filter(node => node.visible).length,
          counts[level === 'performance' ? 0 : level === 'balanced' ? 1 : 2]);
        assert.equal(room.parent, parent);
        assert.equal(room.visible, level !== 'performance');
        assert.equal(ground.floor(x, z, 0), floor);
        assert.deepEqual(valley.street(x, z), address);
        assert.equal(facing(), shop.id);
      }
      valley.graphics('ultra', true);
      for (let i=0; i<36; i++) tick();
      const detailed = fronts().filter(node => node.visible).length;
      assert.ok(detailed > counts[2], `Ultra ${counts[2]} vs 8K ${detailed}`);
      assert.equal(ground.floor(x, z, 0), floor);
      assert.equal(facing(), shop.id);
      assert.equal(room.parent, parent);
      valley.graphics('ultra', false);
      tick();
      assert.deepEqual(fronts().map(node => node.id).filter(id => originals.includes(id)), originals);
      valley.graphics('performance');
      tick(shop.x, shop.z);
      assert.equal(room.visible, true);
      assert.equal(facing(), shop.id);

      // The tree pits of Ronda del Valle have actual tree instances.
      valley.graphics('ultra', true);
      tick(3160, -840);
      const tree = root.children.find(node => node instanceof T.InstancedMesh &&
        node.material.name === 'Vegas Bajas · Copas al viento') as T.InstancedMesh;
      assert.ok(tree?.customDepthMaterial);
      const geometry = tree.geometry, depth = tree.customDepthMaterial;
      valley.graphics('ultra', false);
      tick(3160, -840);
      assert.equal(tree.geometry, geometry);
      assert.equal(tree.customDepthMaterial, depth);
      valley.graphics('balanced');
      tick(3160, -840);
      assert.equal(tree.customDepthMaterial, mobile ? undefined : depth);
      valley.graphics('performance');
      tick(3160, -840);
      assert.equal(tree.geometry, geometry);
      assert.equal(tree.customDepthMaterial, undefined);
      valley.graphics('ultra');
      tick(3160, -840);
      assert.equal(tree.customDepthMaterial, depth);
      assert.equal(tree.geometry, geometry);
      valley.graphics('performance');
      const river = () => tick(3803.64, 4508.58);
      river();
      const get = (name: string) => scene.getObjectByName(name) as T.InstancedMesh;
      const trunks = get('Eucaliptos · troncos'), initial = trunks.count;
      const ducks = get('Ánades').count;
      assert.ok(initial > 0);
      for (const level of ['balanced', 'ultra', 'performance'] as const) {
        valley.graphics(level);
        river();
        assert.equal(get('Ánades').count, ducks);
        assert.equal(get('Eucaliptos · troncos'), trunks);
        assert.equal(get('Eucaliptos · copas').count, trunks.count);
        assert.ok(get('Arboledas de fondo').count > 0);
        assert.equal(aguaNavegable(3809.25, 4509.85), .047);
        if (level === 'ultra') assert.ok(trunks.count > initial);
        if (level === 'performance') assert.equal(trunks.count, initial);
      }
    } finally {
      valley.dispose();
      canopy.dispose();
      albedo.dispose();
      normal.dispose();
    }
    assert.equal(scene.getObjectByName('Vegas Bajas'), undefined);
  }
  assert.equal(requests, 1);
});
