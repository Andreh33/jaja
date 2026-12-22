import * as T from 'three';
import { wear } from '../vehicles/abrasion';
import { axles, carriage, leaf, tyre } from './coach';
import { services, transfers } from './signs';

export function fleet(mobile: boolean) {
  const job = buildFleet(mobile);
  for (;;) {
    const step = job.next();
    if (step.done) return step.value;
  }
}

export function* buildFleet(mobile: boolean) {
  const paint = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.48 });
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.22,
    roughness: 0.15,
    metalness: 0.19,
    depthWrite: false,
    side: T.DoubleSide,
  });
  // All marker lamps are one batch. Only the red tail lenses react to the
  // brake pedal. A dedicated segment of the same mesh carries the speed needle.
  const signals = services.map(() => {
    const lights = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const data = new T.Vector3();
    lights.customProgramCacheKey = () => 'latech-transit-signals-1';
    lights.onBeforeCompile = (shader) => {
      shader.uniforms.busDrive = { value: data };
      shader.vertexShader =
        'uniform vec3 busDrive;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        if (position.z < -4. || position.z > 4.65 || abs(position.x) > 1.14) {
          if (position.z < -4. && color.g < .08) {
            vColor.rgb *= .12 + .28 * busDrive.y + 1.25 * busDrive.x;
            vColor.rgb += vec3(.12,.054,.03) * busDrive.x;
          } else {
            vColor.rgb *= .31 + 1.22 * busDrive.y;
          }
        } else if (color.g > .5 && color.r < .16) {
          float a = busDrive.z;
          vec2 arm = position.xy - vec2(.66,1.533);
          transformed.xy = vec2(.66,1.533) + mat2(cos(a),sin(a),-sin(a),cos(a))*arm;
        }`,
        );
    };
    const damage = { value: 0 };
    const body = paint.clone();
    const pane = glass.clone();
    wear(body, damage, false, 'bus');
    wear(lights, damage, false, 'bus');
    wear(pane, damage, true, 'bus');
    return { lights, data, damage, body, pane };
  });
  const wheel = tyre(mobile),
    door = leaf();
  yield;
  const signs = transfers(mobile);
  yield;
  const size = 64,
    h = 192,
    data = new Uint8Array(size * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < size; i++) {
      const x = Math.abs(((i + 0.5) / size - 0.5) * 3.94),
        z = ((j + 0.5) / h - 0.5) * 11.65;
      const edge = Math.max(0, x - 0.72) ** 2 + Math.max(0, Math.abs(z) - 4.18) ** 2;
      const tyre = Math.min(...axles.map((a) => (a - z) ** 2));
      const contact = 0.54 * Math.exp(-edge * 3.47) + 0.47 * Math.exp(-((x - 1) ** 2 + tyre) * 9);
      data[(j * size + i) * 4 + 3] = Math.min(243, Math.round(255 * contact));
    }
  const map = new T.DataTexture(data, size, h);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  const shadow = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    map,
  });
  const patch = new T.PlaneGeometry(3.94, 11.65).rotateX(-Math.PI * 0.5);
  const wheels: T.Mesh[][] = [],
    doors: T.Mesh[][] = [];
  const pilots: T.Mesh[] = [];
  const buses: T.Group[] = [];
  for (const [i, [city, color]] of services.entries()) {
    yield;
    const coach = new T.Group();
    coach.name = 'Línea ' + city;
    const { body, glass: panes, lights: bulbs, driver } = carriage(color, i, mobile);
    function add(geometry: T.BufferGeometry, material: T.Material) {
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = material === paint || material === signals[i].body;
      mesh.receiveShadow = mesh.castShadow;
      coach.add(mesh);
      return mesh;
    }
    add(body, signals[i].body);
    pilots[i] = add(driver, paint);
    pilots[i].name = 'Conductor';
    add(panes, signals[i].pane);
    add(bulbs, signals[i].lights);
    const decals = signs.signage(i);
    wear(decals.material, signals[i].damage, false, 'bus');
    coach.add(decals);
    const contact = add(patch, shadow);
    contact.position.y = 0.018;
    contact.renderOrder = -2;
    wheels[i] = [];
    doors[i] = [];
    for (const z of axles)
      for (const side of [-1, 1]) {
        const mesh = add(wheel, paint);
        mesh.position.set(side * 0.997, 0.46, z);
        mesh.rotation.order = 'YXZ';
        wheels[i].push(mesh);
      }
    for (const z of [-1.11, 4.028])
      for (const side of [-1, 1]) {
        const mesh = add(door, paint);
        mesh.position.set(-1.194, 1.528, z + side * 0.274);
        doors[i].push(mesh);
      }
    buses.push(coach);
  }
  function motion(
    index: number,
    wheelAngle: number,
    door: number,
    steering: number,
    braking = false,
    night = 0,
    speed = 0,
    damage = 0,
  ) {
    if (!wheels[index]) return;
    const t = Math.max(0, Math.min(1, door));
    signals[index].damage.value = Math.max(0, Math.min(1, damage));
    const sweep = Math.min(1, Math.abs(speed) * 0.036);
    signals[index].data.set(braking ? 1 : 0, Math.max(0, Math.min(1, night)), (sweep - 0.5) * 4.4);
    const tangent = Math.tan(steering);
    const span = axles[1] - axles[0];
    for (let i = 0; i < 4; i++) {
      const wheel = wheels[index][i],
        s = i % 2 ? 1 : -1;
      wheel.rotation.y =
        (s < 0 ? Math.PI : 0) + (i > 1 ? Math.atan2(tangent * span, span - wheel.position.x * tangent) : 0);
      wheel.rotation.x = s * wheelAngle;
      const panel = doors[index][i];
      panel.position.x = -1.194 - 0.097 * Math.min(1, t * 5);
      panel.position.z = (i < 2 ? -1.11 : 4.028) + s * (0.274 + 0.49 * t);
    }
  }
  for (let i = 0; i < buses.length; i++) motion(i, 0, 0, 0);
  return {
    buses,
    motion,
    pilot(index: number, visible: boolean) {
      if (pilots[index]) pilots[index].visible = visible;
    },
    dispose() {
      const geometries = new Set<T.BufferGeometry>();
      for (const coach of buses) {
        coach.removeFromParent();
        coach.traverse((o) => {
          if (o instanceof T.Mesh) geometries.add(o.geometry);
        });
      }
      for (const g of geometries) g.dispose();
      paint.dispose();
      glass.dispose();
      for (const { lights, body, pane } of signals) {
        lights.dispose();
        body.dispose();
        pane.dispose();
      }
      signs.dispose();
      map.dispose();
      shadow.dispose();
    },
  };
}
