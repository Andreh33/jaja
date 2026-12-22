import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { account } from '../src/components/reflejo/vehicles/account';
import { validCar, compactCar } from '../src/components/reflejo/network/fleet';
import { roomRequest } from '../src/lib/reflejo-red/validation';
import {
  decodeStyle, encodeStyle, glowColors, layers, maxLayers, models, order, paint,
  rideHeight, rimColors, tuningCode, withLayers, type Vinyl,
} from '../src/components/reflejo/vehicles/custom/catalog';
import { customCar } from '../src/components/reflejo/vehicles/custom/model';

const decals: Vinyl[] = [
  { pattern: 1, color: 22, width: 4, offset: 0 },
  { pattern: 2, color: 0, width: 3, offset: 5 },
  { pattern: 9, color: 24, width: 1, offset: 7 },
  { pattern: 10, color: 25, width: 0, offset: 8 },
];
const layered = (model: number) => withLayers({
  ...decodeStyle(undefined, model), heightMm: 71, wheels: 2, rim: 9, glow: 9,
}, decals);

test('20-byte presets round trip unchanged before the first layer edit', () => {
  const legacy = 'o1324103201240104101';
  const base = decodeStyle(legacy);
  assert.equal(encodeStyle(base), legacy);
  const old = layers(base);
  assert.deepEqual(old, [{ pattern: 2, color: 25, width: 2, offset: 4 }]);
  const next = withLayers(base, [...old, ...decals]);
  assert.equal(next.stripe, 0);
  assert.equal(next.vinyl?.length, maxLayers);
  assert.deepEqual(layers(next)[0], old[0]);
  assert.deepEqual(decodeStyle(encodeStyle(next)), next);
  assert.equal(encodeStyle(base), legacy);
  assert.equal(encodeStyle(withLayers(next, [])).length, 20);
  assert.equal(layers(withLayers(next, [])).length, 0);
});

test('compact room validation enforces the same upper bounds as the garage and preserves layer order', () => {
  const style = layered(5);
  const code = encodeStyle(style);
  assert.equal(code.length, 41);
  assert.match(code, tuningCode);
  assert.deepEqual(decodeStyle(code), style);
  const car = compactCar({ id: 8, x: 3046.92, y: 0, z: -702.12, speed: 0, steer: 0, yaw: 0, lights: 0, tuning: code });
  const accepts = (tuning: string) => roomRequest.safeParse({
    action: 'sync', id: '1'.repeat(64), connection: '2'.repeat(24), frame: 1, revision: 0,
    drive: { kind: 'take', tick: 1, car: { ...car, tuning } },
  }).success;
  assert.equal(validCar(car), true);
  assert.equal(accepts(code), true);
  assert.deepEqual(decodeStyle(car.tuning), style);
  const prefix = code.slice(0, 20);
  for (const suffix of ['.003c', '.0099', '.0600', '.0000b000', '.00001q00', '.00001990', '.00001905', '.0000' + '1p00'.repeat(5)]) {
    assert.equal(validCar({ ...car, tuning: prefix + suffix }), false, suffix);
    assert.equal(accepts(prefix + suffix), false, suffix);
    assert.deepEqual(decodeStyle(prefix + suffix), decodeStyle());
  }
  for (let heightMm = -47; heightMm <= 71; heightMm++) {
    const saved = encodeStyle({ ...style, heightMm });
    assert.equal(rideHeight(saved), heightMm / 1000);
    assert.equal(decodeStyle(saved).heightMm, heightMm);
  }
  const swapped = withLayers(style, [...decals].reverse());
  assert.notEqual(encodeStyle(swapped), code);
  assert.deepEqual(layers(decodeStyle(encodeStyle(swapped))), [...decals].reverse());
});

test('owned cars retain wraps, rim finish, lights and millimetre ride height after restart with no repeat charge', (t) => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    },
  });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  const model = order[0];
  const before = account();
  const old = decodeStyle('o1324103201240104101');
  assert.ok(before.buy(model, old, 0));
  const balance = before.balance;
  const reopened = account();
  assert.deepEqual(reopened.style(model), old);
  assert.ok(reopened.buy(model, layered(model), 0));
  assert.equal(reopened.balance, balance);
  const restored = account();
  assert.deepEqual(restored.style(model), layered(model));
  assert.ok(restored.owns(model, 0));
  assert.ok(restored.buy(model, decodeStyle(undefined, model), 0));
  assert.deepEqual(account().style(model), decodeStyle(undefined, model));
  assert.equal(account().balance, balance);
});

test('the preview and street rigs apply independent layer uniforms and glow without replacing the body', () => {
  for (const model of models.keys()) {
    const car = customCar(model, model % 2 === 0);
    try {
      const body = car.root.getObjectByName('Carrocería') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
      const wheels = car.root.getObjectByName('Ruedas') as T.InstancedMesh;
      const shadow = car.root.getObjectByName('Sombra y neón') as T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
      const hull = body.geometry, original = wheels.geometry;
      const shader = { ...T.ShaderLib.physical, uniforms: {} } as unknown as Parameters<typeof body.material.onBeforeCompile>[0];
      body.material.onBeforeCompile(shader, {} as T.WebGLRenderer);
      const { specPanel, wraps, cuts, alloy, underLight } = shader.uniforms;
      const style = layered(model);
      car.tune(style);
      assert.equal(body.parent!.position.y, 0.071);
      assert.notEqual(original, wheels.geometry);
      assert.ok(wheels.geometry.attributes.detail.array.includes(23));
      assert.ok(hull.attributes.detail.array.includes(24));
      assert.equal((alloy.value as T.Color).getHex(), rimColors[9]);
      assert.equal(shadow.material.uniforms.tint.value, underLight.value);
      assert.equal((underLight.value as T.Color).getHex(), glowColors[9]);
      assert.equal(specPanel.value.x, maxLayers);
      for (const [i, layer] of decals.entries()) {
        const { x, y, z, w } = wraps.value[i] as T.Vector4;
        assert.equal(w, layer.pattern);
        if (layer.color < 25) assert.equal(new T.Color(x, y, z).getHex(), paint[layer.color]);
        assert.equal(cuts.value[i].x, (layer.offset - 4) * 0.115);
      }
      const rim = wheels.geometry;
      car.tune(withLayers(style, [...decals].reverse()));
      assert.equal(wraps.value[0].w, 10);
      assert.equal(wheels.geometry, rim);
      assert.equal(body.geometry, hull);
      car.tune(decodeStyle(undefined, model));
      assert.equal(specPanel.value.x, 0);
      assert.equal(underLight.value.getHex(), 0);
      assert.equal(body.parent!.position.y, 0);
    } finally {
      car.dispose();
    }
  }
});
