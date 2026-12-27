import * as T from 'three';
import { catalog, world, type Design } from '../casa/plan';
import { bodyAt } from '../ground';
import { Pose, ease } from '../paseantes/motionPose';
import { rest, type Person } from '../paseantes/rig';
import { wardrobe } from '../paseantes/wardrobe';
import { assembly, recycle } from '../pistas-formas';

type Position = { x: number; z: number };
const { sin, cos, hypot, max, min, abs, PI } = Math;
const names = ['ivan', 'cristian', 'andres', 'luis'] as const;
const tint = [0xffbe6e, 0x33eac8, 0xff766c, 0x8eaaff, 0xffe6a4];

// Prefer a shallow arc that faces the garden door. On a furnished patio
// maximise distance from the already placed dancers and avoid solid props.
export function formation(plan?: Design) {
  const anchors = [
    { x: 2, z: 2.31 },
    { x: 4, z: 1.55 },
    { x: 6, z: 1.55 },
    { x: 8, z: 2.31 },
  ];
  const solids = plan?.objects.filter((o) => !o.floor && o.z < 4.8 && catalog[o.kind].layer === 0);
  if (!solids?.length) return anchors;
  const slots: Position[] = [];
  for (const anchor of anchors) {
    let best = Infinity,
      spot = anchor;
    for (let i = 0; i <= 26; i++)
      for (let j = 0; j <= 6; j++) {
        const x = 1 + i / 3,
          z = 1 + j / 3;
        // Leave the central entrance and its sightline clear, even with a pool on one side.
        const entrance = hypot(5.5 - x, 3.54 - z);
        let cost = hypot(anchor.x - x, anchor.z - z) + max(0, 1.8 - entrance) * 24 + max(0, z - 2.2) * 2.6;
        for (const other of slots) cost += max(0, 1.48 - hypot(other.x - x, other.z - z)) * 18;
        for (const item of solids) {
          const a = (item.angle * PI) / 12,
            c = cos(a),
            s = sin(a),
            dx = x - item.x,
            dz = z - item.z;
          const w = abs(dx * c - dz * s) - catalog[item.kind].w / 2,
            d = abs(dx * s + dz * c) - catalog[item.kind].d / 2;
          cost += max(0, 0.52 - max(w, d)) * 14;
        }
        if (cost < best) {
          best = cost;
          spot = { x, z };
        }
      }
    slots.push(spot);
  }
  return slots;
}

const aim = new T.Vector3(),
  pole = new T.Vector3();
export function perform(pose: Pose, id: number, seconds: number, energy: number, where: Position) {
  // Feet have separate support phases. Lift one ankle per half cycle and
  // transfer weight to the planted side before the next change of direction.
  const beat = seconds * PI * 1.78;
  const ripple = beat - id * 0.34;
  const swing = sin(beat),
    bounce = 0.5 + 0.5 * cos(beat * 2),
    phase = (seconds * 1.78 + 64) % 16;
  const chorus = ease((phase - 7) * 1.5) * ease((16 - phase) * 1.5) * energy;
  const wave = ease((phase - 3) * 1.33) * ease(7.5 - phase) * energy;
  const hop = chorus * max(0, sin(beat * 2 - 1.42)) ** 2;
  const turn = (where.x - 5) * 0.117 + sin(beat * 0.41 + id) * (0.11 + 0.13 * energy);
  const x = -where.x + sin(beat + id * 0.37) * 0.029 + swing * energy * 0.118;
  const z = -where.z + 0.027 * cos(ripple * 0.5);
  pose.point[0].set(x, 0.124 + 0.868 - bounce * (0.014 + 0.066 * energy) + hop * 0.082, z);
  pose.absolute(0, 0.041 + 0.064 * energy * bounce, turn, -0.055 * energy * swing);
  pose.local(
    1,
    -0.024 + energy * 0.081 * sin(beat * 2),
    -0.216 * energy * sin(ripple),
    0.087 * energy * swing,
  );
  pose.local(
    2,
    -0.057 + energy * 0.145 * cos(beat * 2 - 0.21),
    0.183 * sin(seconds * 1.4 + id),
    -0.13 * energy * swing,
  );
  for (const side of [-1, 1]) {
    const i = side === -1 ? 9 : 12;
    const flight = max(0, side * swing) ** 2 * energy;
    aim.set(
      -where.x + side * (0.139 + flight * 0.116),
      0.124 + 0.085 + flight * 0.172 + 0.096 * hop,
      -where.z + side * 0.046 - flight * 0.143,
    );
    pose.reach(i, aim, pole.set(side * 0.13, 0, -1));
    pose.absolute(i + 2, -flight * 0.15, turn - side * 0.128, 0);
    const arm = side === -1 ? 3 : 6;
    const raise = side === 1 ? wave : 0;
    const level =
      0.071 +
      0.057 * cos(seconds * 1.7 + id) +
      energy * (0.25 + 0.138 * cos(ripple * 2 + side * 0.76)) +
      0.36 * chorus;
    const reach = level + raise * 0.55;
    // Alternating side sweep, travelling salute, then the four-person
    // overhead figure with a short spring on each downbeat.
    pose.local(
      arm,
      0.115 + 0.34 * energy * sin(ripple + side * 1.57) + 0.26 * chorus,
      side * 0.09,
      side * (0.14 + reach * 2.35),
    );
    pose.local(
      arm + 1,
      0.32 + energy * (0.51 + 0.28 * sin(beat * 2 + side * 1.2)) - 0.19 * chorus,
      side * 0.15,
      side * (0.102 + 0.13 * energy),
    );
    pose.local(arm + 2, 0.065, side * 0.188 * sin(ripple), 0.15 * energy * sin(beat * 2));
  }
}

function decorate(mobile: boolean) {
  const group = new T.Group(),
    frame = assembly(),
    lights = assembly(),
    flags = assembly();
  const poles = [0.61, 9.43],
    depths = [0.66, 3.32];
  for (const x of poles)
    for (const z of depths) {
      frame.bar([x, 0.11, z], [x, 3.14, z], 0.05, 0x785337, 9, 0.036);
      frame.bar([x, 0.119, z], [x, 0.21, z], 0.141, 0x26373e, 12, 0.118);
    }
  for (const [index, z] of depths.entries()) {
    const at = (u: number): [number, number, number] => [
      poles[0] + u * 8.82,
      3.12 - 0.43 * 4 * u * (1 - u),
      z,
    ];
    for (let j = 0; j < 20; j++) {
      frame.bar(at(j / 20), at((j + 1) / 20), 0.012, 0x292a28, 5);
      const [x, y] = at((j + 0.5) / 20);
      const color = tint[(j + index * 2) % tint.length];
      frame.bar([x, y, z], [x, y - 0.128, z], 0.012, 0x292a28, 5, 0.026);
      lights.put(new T.SphereGeometry(0.056, mobile ? 6 : 9, 6), x, y - 0.153, z, color, 1, 1.26, 1);
      const [fx, fy] = at((j + 0.98) / 20);
      flags.put(new T.ConeGeometry(0.163, 0.221, 3).rotateX(PI), fx, fy - 0.102, z, color, 1, 1, 0.041);
    }
  }
  const bulbs = lights.mesh('Guirnalda de verbena');
  bulbs.material.emissive.set(0xffc693);
  bulbs.material.emissiveIntensity = 0.33;
  const bunting = flags.mesh('Banderines del patio');
  group.add(frame.mesh('Guirnaldas del patio', 0.69, 0.06), bulbs, bunting);
  // One additive draw call. A radial fade gives every pool a soft edge
  // without extra scene lights or per-dancer shadow maps.
  const floor = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { power: { value: 1 } },
      vertexShader: `varying vec2 vUV;varying vec3 tint;
       void main(){tint=instanceColor;vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUV; varying vec3 tint;uniform float power;
       void main(){float d=length(vUV-.5);gl_FragColor=vec4(tint,power*(1.-smoothstep(.0,.5,d)));}`,
    }),
    mobile ? 6 : 12,
  );
  floor.frustumCulled = false;
  for (let i = 0; i < floor.count; i++) floor.setColorAt(i, new T.Color(tint[i % 5]));
  group.add(floor);
  const spot = new T.Object3D();
  spot.rotation.x = -PI * 0.5;
  function update(seconds: number, mix: number) {
    const t = seconds * PI * 1.78;
    bulbs.material.emissiveIntensity = 0.32 + mix * (0.35 + 0.24 * sin(t * 2));
    bunting.rotation.x = 0.021 * sin(seconds * 1.93);
    floor.material.uniforms.power.value = 0.23 + mix * (0.18 + 0.1 * sin(t * 2));
    for (let i = 0; i < floor.count; i++) {
      const u = i / floor.count;
      spot.position.set(
        1.39 + 7 * u + cos(i + t * 0.42) * 0.76,
        0.133,
        1.96 + sin(t * 0.54 + i * 1.24) * 0.88,
      );
      spot.scale.set(2.48 + 0.85 * mix, 1.97 + 0.54 * cos(t + i), 1);
      spot.updateMatrix();
      floor.setMatrixAt(i, spot.matrix);
    }
    floor.instanceMatrix.needsUpdate = true;
  }
  return { group, update };
}

export function verbena(scene: T.Scene, mobile: boolean) {
  const root = new T.Group(),
    cast = new T.Group();
  cast.rotation.y = PI;
  root.name = 'Fiesta del patio';
  root.visible = false;
  root.add(cast);
  scene.add(root);
  const people: Person[] = names.map((resident, id) => ({
    resident,
    id,
    talk: 0,
    stunned: false,
    body: bodyAt(),
    scale: 1,
    yaw: 0,
    speed: 0,
    distance: 0,
    look: 0,
  }));
  const actor = new Pose(),
    rig = rest.map(() => new T.Matrix4());
  let clothes: ReturnType<typeof wardrobe> | undefined, set: ReturnType<typeof decorate> | undefined;
  let plan: Design | undefined,
    locations = formation(),
    last = 0,
    mix = 0,
    previous: number | undefined;
  function step(plot: number | undefined, epoch: number, dance: boolean, design?: Design) {
    if (plot === undefined || !Number.isFinite(epoch)) {
      root.visible = false;
      previous = undefined;
      mix = 0;
      last = 0;
      return;
    }
    if (!clothes) {
      clothes = wardrobe(people, cast);
      for (const person of people) clothes.show(person.id, mobile ? 1 : 0);
      set = decorate(mobile);
      root.add(set.group);
    }
    if (previous !== plot || plan !== design) {
      const base = world(plot, 0, 0);
      root.position.set(base.x, 0, base.z);
      root.rotation.y = base.yaw;
      plan = design;
      locations = formation(design);
      previous = plot;
    }
    root.visible = true;
    const dt = last ? min(0.12, max(0, (epoch - last) * 0.001)) : 0;
    last = epoch;
    mix += ((dance ? 1 : 0) - mix) * (1 - Math.exp(-4.86 * dt));
    const seconds = (epoch % 10000000) * 0.001;
    for (const person of people) {
      const i = person.id;
      person.talk = sin(seconds * 2.21 + i * 1.57) > 0.67 ? 0.58 : 0;
      perform(actor, i, seconds, mix, locations[i]);
      actor.write(rig);
      clothes.pose(person, rig, seconds);
    }
    clothes.update(0, 0.44);
    set!.update(seconds, mix);
  }
  return {
    step,
    dispose() {
      clothes?.dispose();
      recycle(root);
    },
  };
}
