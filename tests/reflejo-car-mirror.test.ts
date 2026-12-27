import assert from 'node:assert/strict';
import test from 'node:test';
import { ShaderLib, type Mesh, type MeshStandardMaterial, type WebGLRenderer } from 'three';
import { decodeStyle } from '../src/components/reflejo/vehicles/custom/catalog';
import { customCar } from '../src/components/reflejo/vehicles/custom/model';
import { dent } from '../src/components/reflejo/vehicles/panels';

const rest = { id: 2, x: 5, y: 0, z: 8, yaw: Math.PI / 2, speed: 0, steer: 0, lights: 0 };
const spec = { width: 2, length: 4, height: 1.4, wheelbase: 2.7, track: 1.6, radius: .34, steering: 0, rest };
const hit = (side: number, amount = .61) => dent(0, rest, spec, { x: 5, z: 8 - side }, amount);
const driver = hit(1), passenger = hit(-1);
const front = dent(0, rest, spec, { x: 7, z: 8 }, 1);
type Car = ReturnType<typeof customCar>;
const part = (car: Car, name: string) => car.root.getObjectByName(name) as Mesh;

test('the tyre footprint releases in flight without changing the shared wheel mesh', () => {
  const car = customCar(0, false), other = customCar(0, false);
  try {
    const wheels = part(car, 'Ruedas');
    const original = wheels.geometry.attributes.position.array.slice();
    const shaderFor = (vehicle: Car) => {
      const material = part(vehicle, 'Ruedas').material as MeshStandardMaterial;
      const shader = { ...ShaderLib.physical, uniforms: {} } as unknown as Parameters<typeof material.onBeforeCompile>[0];
      material.onBeforeCompile(shader, {} as WebGLRenderer);
      return shader;
    };
    const shader = shaderFor(car), otherShader = shaderFor(other);
    assert.match(shader.vertexShader, /detail == 14\. && tyreContact/);
    assert.equal(shader.uniforms.tyreContact.value, 1);
    car.update(4, .8, 0, .1, false, 0, 2, 24, false, 0, 4, undefined, false, 0, true);
    assert.equal(shader.uniforms.tyreContact.value, 0);
    assert.equal(otherShader.uniforms.tyreContact.value, 1);
    car.update(5, .8, 0, .1, false, 0);
    assert.equal(shader.uniforms.tyreContact.value, 1);
    assert.equal(wheels.geometry, part(other, 'Ruedas').geometry);
    assert.deepEqual(wheels.geometry.attributes.position.array, original);
  } finally {
    car.dispose();
    other.dispose();
  }
});

function check(car: Car, panels: number, hasDriver: boolean, hasPassenger: boolean) {
  const place = (distance: number, open = 0) =>
    car.update(0, 0, 0, .9, false, open, distance, 0, false, 0, 0, undefined, false, panels);
  place(95);
  const far = part(car, 'Carrocería a distancia');
  assert.equal(far.visible, true);
  const { position, detail } = far.geometry.attributes;
  const sides = new Set<number>();
  let caps = 0;
  for (const i of far.geometry.index!.array) {
    if (detail.getX(i) !== 2) continue;
    if (position.getY(i) < .6) caps++;
    else sides.add(Math.sign(position.getX(i)));
  }
  assert.equal(sides.has(1), hasDriver);
  assert.equal(sides.has(-1), hasPassenger);
  assert.ok(caps > 0);
  place(95, 1);
  assert.equal(far.visible, false);
  assert.equal(part(car, 'Retrovisor').visible, hasDriver);
  const kit = part(car, 'Accesorios').geometry;
  assert.equal(kit.attributes.detail.array.includes(13), hasPassenger);
}

test('only a heavy side impact detaches the matching mirror, including after LOD, tuning and repair', () => {
  for (const mobile of [false, true]) {
    const id = mobile ? 10 : 4;
    const car = customCar(id, mobile), other = customCar(id, mobile);
    try {
      check(car, front | hit(-1, .2), true, true);
      check(car, driver, false, true);
      check(car, passenger, true, false);
      check(car, driver | passenger, false, false);
      check(other, 0, true, true);
      const style = { ...decodeStyle(undefined, id), mirror: 4, spoiler: 1 };
      car.tune(style);
      other.tune(style);
      check(car, driver | passenger, false, false);
      check(car, 0, true, true);
      for (const name of ['Accesorios', 'Retrovisor', 'Carrocería a distancia'])
        assert.equal(part(car, name).geometry, part(other, name).geometry);
    } finally {
      car.dispose();
      other.dispose();
    }
  }
});
