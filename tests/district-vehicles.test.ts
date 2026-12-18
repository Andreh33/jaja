import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Box3,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  Texture,
  Vector3,
  Scene,
  type PerspectiveCamera,
  type WebGLRenderTarget,
  type WebGLRenderer,
  type BufferGeometry,
  type BufferAttribute,
} from 'three';
import { Workshop } from '../src/components/district/studio';
import {
  createShowcaseCar,
  dashboardHit,
  drivingTest,
  driverView,
  setCockpit,
  updateCarMirrors,
} from '../src/components/district/vehicles';
import { block, parkingOffset, count } from '../src/components/district/street';
import { selectedGear } from '../src/components/district/vehicles-selector';
import { navigation } from '../src/components/district/vehicles-navigation';
import { wiperAngle } from '../src/components/district/vehicles-rain';
import { dimensions } from '../src/components/district/vehicles-body';
import { manoeuvre, poseAt, tyreAt } from '../src/components/district/vehicles-drive';

function close(a: number, b: number, tolerance = 1e-6) {
  assert.ok(Math.abs(a - b) < tolerance, `${a} does not match ${b}`);
}

// Keep real Three.js buffers and matrices. Substitute only the two texture
// sources that require a browser (canvas lettering and local shop photos).
class Garage extends Workshop {
  texture(key: string) {
    if (!this.maps.has(key)) this.maps.set(key, new Texture());
    return this.maps.get(key)!;
  }
  photo(url: string) {
    return this.texture(url);
  }
}

test('showroom cars and the lighter road variant have valid, bounded geometry', () => {
  const garage = new Garage();
  try {
    let spin = 0;
    for (const shop of ['agora', 'autosrs', 'street'] as const) {
      const street = shop === 'street';
      const car = createShowcaseCar(street ? 'autosrs' : shop, garage, street ? () => spin : undefined);
      let calls = 0,
        faces = 0;
      car.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        calls++;
        const { index, attributes } = o.geometry as BufferGeometry;
        assert.ok(index);
        faces += index.count / 3;
        for (const a of Object.values(attributes) as BufferAttribute[]) {
          assert.equal(a.count, attributes.position.count);
          assert.ok(a.array.every(Number.isFinite));
        }
        const vertices = attributes.position.count;
        assert.ok(index.array.every((i: number) => i < vertices));
        assert.ok(garage.shapes.get(o.name) === o.geometry, 'uncached mesh ' + o.name);
      });
      assert.ok(calls <= (street ? 25 : 50), shop + ': draw budget');
      assert.ok(faces <= (street ? 26000 : 98000), shop + ': triangle budget');
      assert.ok(garage.external.has(car), 'moving wheels must survive automatic batching');
      // A soft translucent contact shadow can extend beyond the bumper.
      // Verify its own ground bounds separately from the solid steel.
      const bounds = new Box3();
      for (const child of car.children) {
        if (child.name !== 'Sombra de contacto') bounds.expandByObject(child, true);
        else {
          assert.equal(child.children.length, 1);
          const shade = child.children[0];
          assert.ok(shade instanceof InstancedMesh && shade.count === 15);
          const ground = new Box3().setFromObject(child, true);
          assert.ok(ground.min.y > 0 && ground.max.y < 0.013);
          assert.ok(ground.min.x > -3.1 && ground.max.x < 3.1);
        }
      }
      assert.ok(bounds.min.x >= -2.565 && bounds.max.x <= 2.565);
      assert.ok(bounds.max.z <= 1.285 && bounds.min.z >= -1.285);
      close(bounds.min.y, 0, 0.001);
      assert.ok(bounds.max.y <= 2.06 && bounds.max.y >= 1.69);
      if (street) {
        spin = -4.25;
        garage.turns.forEach((t) => t(1));
        const hubs = car.children.filter((o) => o instanceof Group && Math.abs(o.position.x) > 1);
        assert.equal(hubs.length, 4);
        for (const hub of hubs) close(hub.rotation.z, spin);
        close(car.rotation.z, 0);
      }
    }
    for (const name of ['autoescuela-agora', 'autos-rs-montijo']) {
      assert.ok(garage.maps.has('/district/brands/' + name + '.webp'));
    }
  } finally {
    garage.dispose();
  }
});

test('each tyre rolls its own arc and steers tangent to its trajectory', () => {
  const m = dimensions('agora');
  const centre = 0.874;
  const initial = poseAt(0.45, m.axle);
  assert.ok(initial.steering > 0);
  assert.equal(initial.turn, 0);
  const mid = poseAt(1.84, m.axle);
  const inside = tyreAt(m, centre, 1, 1, mid.turn, mid.steering);
  const outside = tyreAt(m, centre, 1, -1, mid.turn, mid.steering);
  assert.ok(inside.angle > outside.angle);
  assert.ok(inside.spin < outside.spin);
  for (const end of [-1, 1])
    for (const d of [-1, 1]) {
      const sample = (t: number) => {
        const p = poseAt(t, m.axle);
        const wheel = tyreAt(m, centre, end, d, p.turn, p.steering);
        const c = Math.cos(p.angle),
          s = Math.sin(p.angle);
        const dx = end * m.axle,
          dz = d * centre;
        return {
          x: p.x + c * dx - s * dz,
          z: p.z + s * dx + c * dz,
          facing: p.angle + wheel.angle,
          spin: wheel.spin,
        };
      };
      for (let i = 1; i < 370; i++) {
        const t = i * 0.01;
        const a = sample(t - 0.0001),
          b = sample(t + 0.0001);
        const dx = b.x - a.x,
          dz = b.z - a.z;
        close(Math.hypot(dx, dz), m.radius * (b.spin - a.spin), 1e-9);
        if (dx > 1e-7) close(Math.atan2(dz, dx), sample(t).facing);
      }
    }
});

test('the driving arc clears the glass, side walls, desk, bookcase, cones and signs', () => {
  const m = dimensions('agora');
  // Conservative rectangles for the body, including number plates,
  // and a second wider box for the two mirrors.
  const sections = [
    [0, 2.545, 1.052],
    [0.693, 0.17, 1.28],
  ];
  const obstacles = [
    [-3.48, 1.461, 0.295],
    [3.584, 1.251, 0.481],
    [-2.69, 1.72, 0.307],
    [-2.37, 2.15, 0.307],
    [2.38, 2.16, 0.307],
  ];
  for (let i = 0; i <= 200; i++) {
    const p = poseAt((manoeuvre.duration * i) / 200, m.axle);
    const c = Math.cos(p.angle),
      s = Math.sin(p.angle);
    for (const [offset, w, d] of sections) {
      const x = p.x + c * offset,
        z = p.z + s * offset;
      const local = (X: number, Z: number) => [(X - x) * c + (Z - z) * s, -(X - x) * s + (Z - z) * c];
      for (const [X, Z, r] of obstacles) {
        const [u, v] = local(X, Z);
        const separation = Math.hypot(Math.max(0, Math.abs(u) - w), Math.max(0, Math.abs(v) - d));
        assert.ok(separation - r > 0.04, `near ${X},${Z} at ${i}`);
      }
      for (const side of [-d, d])
        for (const end of [-w, w]) {
          const X = x + c * end - s * side,
            Z = z + s * end + c * side;
          assert.ok(Math.abs(X) < 4.46 && Z < 2.63 && Z > -2.73);
        }
      // The countertop extends rightwards and backwards from this corner.
      const [, v] = local(0.246, -2.023);
      assert.ok(-v - d > 0.04);
    }
  }
});

test('the learner car indicates first, reverses mid-arc, and returns to the parked transform', () => {
  const garage = new Garage();
  try {
    drivingTest(garage, garage.root);
    const car = garage.root.children[0];
    assert.equal(garage.tracking.get('autoescuela-agora'), car);
    const start = car.position.clone(),
      rotation = car.rotation.clone();
    const hubs = car.children.filter((o) => o instanceof Group && Math.abs(o.position.x) > 1);
    const lights = car.children.find((o) => o instanceof Group && o.name === 'Intermitente derecho');
    assert.equal(hubs.length, 4);
    assert.ok(lights && !lights.visible);
    const brake = car.getObjectByName('Luces de freno');
    assert.ok(brake && !brake.visible);
    const highStop = garage.paint.get('vehicle/school-stop');
    assert.ok(highStop instanceof MeshStandardMaterial);
    const parked = highStop.emissiveIntensity;
    let elapsed = 0;
    function tick(active: boolean, frames: number) {
      garage.displays.set('autoescuela-agora', active ? 1 : 0);
      for (let i = 0; i < frames; i++) {
        elapsed += 1 / 60;
        garage.turns.forEach((f) => f(elapsed));
      }
    }
    tick(true, 14);
    assert.ok(lights.visible);
    assert.equal(car.userData.blinking, true);
    close(start.distanceTo(car.position), 0);
    tick(true, 93);
    assert.ok(start.distanceTo(car.position) > 0.35);
    for (const hub of hubs) {
      const stator = hub.getObjectByName('Pinza de freno');
      assert.ok(stator);
      const vertical = new Vector3(0, 1, 0);
      const localUp = vertical.clone().applyQuaternion(stator.quaternion).applyQuaternion(hub.quaternion);
      close(localUp.distanceTo(vertical), 0);
      assert.ok(Math.abs(hub.rotation.z) > 0.22);
      if (hub.position.x > 0) assert.ok(hub.rotation.y < -0.3);
    }
    assert.ok(car.userData.speed > 2 && car.userData.speed < 4);
    assert.equal(car.userData.gear, '1');
    close(car.userData.curvature, 1 / manoeuvre.radius);
    tick(true, 31);
    assert.ok(brake.visible);
    assert.ok(highStop.emissiveIntensity > parked);
    const intermediate = car.position.x;
    tick(false, 27);
    assert.equal(car.userData.gear, 'R');
    assert.ok(car.userData.checkDisplay > 0.9);
    assert.ok(car.position.x < intermediate);
    tick(true, 230);
    assert.ok(car.position.x > intermediate);
    assert.equal(lights.visible, false);
    tick(false, 270);
    assert.equal(car.userData.gear, 'P');
    assert.ok(car.userData.checkDisplay < 0.01);
    close(car.userData.speed, 0);
    close(car.position.distanceTo(start), 0);
    close(car.rotation.y, rotation.y);
    close(highStop.emissiveIntensity, parked);
    assert.equal(brake.visible, false);
    assert.equal(lights.visible, false);
    for (const hub of hubs) {
      close(hub.rotation.y, 0);
      close(hub.rotation.z, 0);
    }
  } finally {
    garage.dispose();
  }
});

test('switching the Kuga projector modules does not change traffic or learner lamps', () => {
  const garage = new Garage();
  try {
    const traffic = createShowcaseCar('autosrs', garage, () => 0);
    const main = createShowcaseCar('autosrs', garage);
    const learner = createShowcaseCar('agora', garage);
    const drl = garage.paint.get('vehicle/drl'),
      led = garage.paint.get('vehicle/show-beam');
    assert.ok(led instanceof MeshStandardMaterial && drl instanceof MeshStandardMaterial);
    const day = drl.emissiveIntensity,
      power = led.emissiveIntensity;
    let modules = 0,
      covers = 0;
    main.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      if (node.material === led) modules++;
      if (node.material === garage.paint.get('vehicle/outer-lens/false')) {
        assert.ok(node.geometry.attributes.uv, 'lens shader needs UV coordinates');
        covers++;
      }
    });
    assert.equal(covers, 1);
    assert.equal(modules, 1, 'beam projector modules share one material batch');
    for (const vehicle of [traffic, learner])
      vehicle.traverse((node) => {
        if (node instanceof Mesh) assert.notEqual(node.material, led);
      });
    let last = 0;
    for (const intensity of [0, 0.5, 1]) {
      garage.displays.set('autos-rs-montijo', intensity);
      garage.turns.forEach((f) => f(intensity));
      assert.ok(led.emissiveIntensity > last);
      close(drl.emissiveIntensity, day);
      last = led.emissiveIntensity;
    }
    garage.displays.set('autos-rs-montijo', 0);
    garage.turns.forEach((f) => f(2));
    close(led.emissiveIntensity, power);
  } finally {
    garage.dispose();
  }
});

function meshCount(car: Group) {
  let triangles = 0,
    draws = 0;
  car.traverseVisible((o) => {
    if (!(o instanceof Mesh)) return;
    if (!o.material.visible) return;
    const geometry = o.geometry as BufferGeometry;
    const { index, attributes } = geometry;
    assert.ok(index);
    for (const a of Object.values(attributes) as BufferAttribute[]) {
      assert.ok(a.array.every(Number.isFinite));
    }
    triangles += index.count / 3;
    draws++;
  });
  return { triangles, draws };
}

test('seat geometry is built once, on demand, and the original exterior is restored', () => {
  const garage = new Garage();
  try {
    for (const name of ['agora', 'autosrs', 'street'] as const) {
      const road = name === 'street';
      const car = createShowcaseCar(name === 'agora' ? 'agora' : 'autosrs', garage, road ? () => 0 : undefined);
      setCockpit(car, false);
      assert.equal(car.getObjectByName('Habitáculo'), undefined);
      const old = meshCount(car);
      const glass = garage.paint.get('vehicle/' + (road ? 'smoke' : 'glass/' + name));
      assert.ok(glass);
      const opacity = glass.opacity;
      setCockpit(car, true);
      assert.ok(car.getObjectByName('Habitáculo')?.visible);
      assert.ok(car.getObjectByName('Volante y mandos')?.visible);
      assert.equal(car.getObjectByName('Salpicadero')?.visible, false);
      assert.ok(glass.opacity < opacity && glass.transparent && !glass.depthWrite);
      const active = meshCount(car);
      assert.ok(active.draws < old.draws + 47, name + ' cockpit exceeds draw budget');
      assert.ok(active.triangles < old.triangles + 70000, name + ' cockpit exceeds geometry budget');
      const resources = () => [
        garage.shapes.size,
        garage.maps.size,
        garage.onDispose.size,
        garage.turns.length,
        garage.paint.size,
      ];
      const first = resources();
      for (let i = 0; i < 4; i++) {
        setCockpit(car, false);
        setCockpit(car, true);
      }
      assert.deepEqual(resources(), first);
      setCockpit(car, false);
      assert.equal(car.getObjectByName('Habitáculo')?.visible, false);
      assert.equal(car.getObjectByName('Volante y mandos')?.visible, false);
      assert.equal(glass.opacity, opacity);
      assert.equal(glass.depthWrite, road);
      assert.equal(glass.transparent, !road);
      assert.deepEqual(meshCount(car), old);
    }
  } finally {
    garage.dispose();
  }
});

test('the eye stays fixed in the driver seat as both showroom and vehicle rotate', () => {
  const garage = new Garage();
  try {
    const car = createShowcaseCar('agora', garage);
    const parent = garage.root;
    parent.add(car);
    const { eye, target, fov } = driverView(car, 1.8);
    const original = eye.clone(),
      forward = target.clone();
    assert.ok(original.x < 0 && original.z < 0 && original.y > 1.2);
    assert.ok(forward.x > original.x && forward.y < original.y);
    assert.ok(driverView(car, 0.45).fov > fov, 'portrait requires a wider vertical lens');
    car.position.set(-1.26, 0.084, 2.947);
    car.rotation.y = -0.63;
    parent.position.set(33, 2, -15);
    parent.rotation.y = 1.27;
    parent.scale.setScalar(0.91);
    const moved = driverView(car, 1.8);
    close(car.worldToLocal(moved.eye.clone()).distanceTo(original), 0);
    close(car.worldToLocal(moved.target.clone()).distanceTo(forward), 0);
  } finally {
    garage.dispose();
  }
});

test('reversing camera and mirrors share a single pass and restore render state even on failure', () => {
  const garage = new Garage();
  const scene = new Scene();
  const car = createShowcaseCar('agora', garage);
  scene.add(car);
  let current: WebGLRenderTarget | null = null;
  const destinations = new Set<WebGLRenderTarget>();
  const positions = new Set<string>();
  const shadowMap = { autoUpdate: true, needsUpdate: true };
  let calls = 0,
    throwOnRender = false;
  const renderer = {
    shadowMap,
    getRenderTarget: () => current,
    setRenderTarget: (target: WebGLRenderTarget | null) => {
      current = target;
    },
    render: (content: Scene, camera: PerspectiveCamera) => {
      calls++;
      if (throwOnRender) throw Error('interrupted');
      assert.equal(content, scene);
      assert.ok(!shadowMap.autoUpdate && !shadowMap.needsUpdate);
      assert.ok(current);
      destinations.add(current);
      positions.add(camera.position.toArray().join(','));
    },
  } as unknown as WebGLRenderer;
  const check = (time: number) => {
    const start = calls;
    updateCarMirrors(car, renderer, scene, time);
    assert.ok(calls - start <= 1);
    assert.ok(shadowMap.autoUpdate && shadowMap.needsUpdate);
    assert.equal(current, null);
  };
  check(0);
  assert.equal(calls, 0);
  setCockpit(car, true);
  check(0.01);
  check(0.03);
  check(0.05);
  check(0.1);
  check(0.32);
  assert.equal(calls, 3);
  assert.equal(positions.size, 3);
  car.userData.gear = 'R';
  check(0.33);
  assert.equal(destinations.size, 4);
  const parking = garage.paint.get('vehicle/agora/driver/rear/parking');
  assert.equal(parking?.visible, true);
  car.userData.gear = 'P';
  check(0.34);
  assert.equal(parking?.visible, false);
  throwOnRender = true;
  assert.throws(() => check(2), /interrupted/);
  assert.equal(current, null);
  assert.ok(shadowMap.autoUpdate && shadowMap.needsUpdate);
  throwOnRender = false;
  const interrupted = calls;
  check(3);
  assert.ok(calls > interrupted);
  setCockpit(car, false);
  const stopped = calls;
  check(4);
  assert.equal(calls, stopped);
  let disposed = 0;
  for (const target of destinations)
    target.addEventListener('dispose', () => {
      disposed++;
    });
  garage.dispose();
  assert.equal(disposed, 4);
  check(10);
  assert.equal(calls, stopped);
});

test('car navigation follows the street over the loop boundary and during the first approach', () => {
  for (let i = -1; i <= count; i++) {
    const expected = (i + count) % count;
    assert.deepEqual(navigation(i * block, parkingOffset), { index: expected, gap: 0 });
    assert.deepEqual(navigation(i * block, parkingOffset - 8.5), { index: expected, gap: 8.5 });
    assert.deepEqual(navigation(i * block - 4.25, parkingOffset + 0.25), { index: expected, gap: 4 });
  }
});

test('only the horn and physical map panel are tappable inside the moving cabin', () => {
  const garage = new Garage();
  try {
    for (const name of ['agora', 'autosrs', 'street'] as const) {
      const road = name === 'street',
        golf = name === 'agora';
      const car = createShowcaseCar(golf ? 'agora' : 'autosrs', garage, road ? () => 0 : undefined);
      car.rotation.y = 1.89;
      car.position.set(-6, 0.391, 2);
      if (road) car.scale.setScalar(0.896);
      setCockpit(car, true);
      const { eye } = driverView(car);
      const aim = (local: Vector3) => {
        const target = car.localToWorld(local);
        return new Raycaster(eye, target.sub(eye).normalize());
      };
      const horn = car.getObjectByName('Claxon');
      assert.ok(horn);
      const hub = aim(new Vector3(0.267, golf ? 0.946 : 1.012, -0.47));
      assert.equal(dashboardHit(car, hub), 'horn');
      assert.ok(horn.position.x > 0);
      garage.turns.forEach((t) => t(1));
      close(horn.position.x, 0);
      const screen = aim(new Vector3(golf ? 0.448 : 0.464, golf ? 0.9 : 1.145, 0));
      assert.equal(dashboardHit(car, screen), 'gps');
      assert.equal(dashboardHit(car, screen), 'gps');
      assert.equal(dashboardHit(car, aim(new Vector3(0.172, 1.43, 0.56))), null);
      if (golf) {
        car.userData.gear = 'R';
        assert.equal(dashboardHit(car, screen), null, 'the rear view must stay on during reversal');
      }
      setCockpit(car, false);
      assert.equal(dashboardHit(car, screen), null);
      assert.equal(dashboardHit(car, hub), null);
    }
  } finally {
    garage.dispose();
  }
});

test('rain sweeps only the active touring car glass and parks after the shower', () => {
  close(wiperAngle(0), wiperAngle(2.44));
  close(wiperAngle(0.351), wiperAngle(1.828 - 0.351));
  assert.ok(wiperAngle(0.914) > Math.PI * 0.5);
  const garage = new Garage();
  try {
    const main = createShowcaseCar('autosrs', garage);
    const rolling = createShowcaseCar('autosrs', garage, () => 0);
    setCockpit(main, true);
    assert.equal(main.getObjectByName('Limpiaparabrisas'), undefined);
    assert.equal(rolling.getObjectByName('Limpiaparabrisas'), undefined);
    setCockpit(rolling, true);
    const mesh = rolling.getObjectByName('Limpiaparabrisas');
    assert.ok(mesh instanceof Mesh);
    const points = mesh.geometry.attributes.position as BufferAttribute;
    const rest = points.array.slice();
    const update = (time: number, rain: number) => {
      garage.rain.value = rain;
      garage.time.value = time;
      garage.turns.forEach((t) => t(time));
    };
    update(0.457, 1);
    assert.ok(points.array.every(Number.isFinite));
    assert.notDeepEqual(points.array, rest);
    const before = points.version;
    setCockpit(rolling, false);
    update(0.87, 1);
    assert.equal(before, points.version);
    setCockpit(rolling, true);
    update(1.34, 0);
    assert.deepEqual(rest, points.array);
    update(1.88, 0.8);
    const moving = points.array.slice();
    update(1.88, 0.14);
    assert.deepEqual(points.array, moving, 'the wiping angle must not change with rain intensity');
    update(2.12, 0);
    assert.notDeepEqual(points.array, rest, 'the arm cannot jump to the bottom');
    update(3.21, 0);
    assert.deepEqual(rest, points.array);
    const after = points.version;
    update(6.88, 0);
    assert.equal(after, points.version, 'parked wipers should leave buffers untouched');
  } finally {
    garage.dispose();
  }
});

test('manual gear changes use the centre gate, preserve the gaiter and stop writing at rest', () => {
  assert.equal(selectedGear('D', 0, '3'), 'N');
  assert.equal(selectedGear('D', 14, '1'), '1');
  assert.equal(selectedGear('D', 18, '1'), '2');
  assert.equal(selectedGear('D', 14, '2'), '2');
  assert.equal(selectedGear('D', 10, '2'), '1');
  assert.equal(selectedGear('D', 32, '2'), '3');
  assert.equal(selectedGear('D', 27, '3'), '3');
  assert.equal(selectedGear('D', 24, '3'), '2');
  const garage = new Garage();
  try {
    const car = createShowcaseCar('agora', garage);
    setCockpit(car, true);
    const group = car.getObjectByName('Palanca de cambios');
    assert.ok(group);
    const mesh = group.children.find(
      (o) => o instanceof Mesh && o.material === garage.paint.get('vehicle/interior/grain'),
    );
    assert.ok(mesh instanceof Mesh);
    const vertex = mesh.geometry.attributes.position as BufferAttribute;
    const rest = vertex.array.slice();
    const high = Array.from({ length: vertex.count }, (_, i) => i).find((i) => vertex.getY(i) > 0.817);
    assert.ok(high !== undefined);
    let elapsed = 0;
    const play = (gear: string, frames: number) => {
      car.userData.gear = gear;
      for (let f = 0; f < frames; f++) {
        elapsed += 1 / 60;
        garage.turns.forEach((t) => t(elapsed));
        for (let i = 0; i < vertex.count; i++) {
          if (rest[3 * i + 1] > 0.701) continue;
          close(vertex.getX(i), rest[3 * i]);
          close(vertex.getZ(i), rest[3 * i + 2]);
        }
      }
    };
    const x = () => vertex.getX(high) - rest[high * 3];
    const z = () => vertex.getZ(high) - rest[high * 3 + 2];
    play('1', 3);
    close(x(), 0);
    assert.ok(z() < 0);
    play('1', 18);
    assert.ok(x() > 0.03);
    const firstZ = z();
    play('R', 2);
    close(z(), firstZ);
    assert.ok(x() < 0.03);
    play('R', 21);
    assert.ok(z() < firstZ - 0.024);
    assert.ok(x() > 0.03);
    for (let i = 0; i < 4; i++) {
      play('1', 23);
      play('R', 24);
      play('P', 26);
      assert.deepEqual(rest, vertex.array);
    }
    const before = vertex.version;
    play('P', 30);
    assert.equal(before, vertex.version);
    setCockpit(car, false);
    play('1', 25);
    assert.equal(before, vertex.version);
  } finally {
    garage.dispose();
  }
});
