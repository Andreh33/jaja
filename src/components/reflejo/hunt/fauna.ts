import * as T from 'three';
import type { Ground } from '../ground';
import { boneCount } from '../poniente/fauna-anatomy';
import { model } from '../poniente/fauna-model';
import { skeleton } from '../poniente/fauna-rig';
import { Animal } from '../poniente/fauna-roam';
import { skin } from '../poniente/fauna-shadow';
import type { Prey } from './field';

// Each instance has its own articulated pose. Keep coat vertices on the GPU
// and upload only joint transforms, in local space to preserve foot precision.
function flock(kind: Prey['kind'], capacity: number) {
  const shape = model(kind);
  const geometry = new T.BufferGeometry();
  geometry.setIndex(new T.BufferAttribute(shape.indices, 1));
  geometry.setAttribute('position', new T.BufferAttribute(shape.position, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(shape.normal, 3));
  geometry.setAttribute('color', new T.BufferAttribute(shape.color, 3));
  geometry.setAttribute('animalJoint', new T.BufferAttribute(shape.bone, 1));
  const data = new Float32Array(16 * boneCount * capacity);
  const palette = new T.DataTexture(data, 4, boneCount * capacity, T.RGBAFormat, T.FloatType);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  material.customProgramCacheKey = () => 'coto-pose-' + boneCount;
  material.onBeforeCompile = shader => {
    shader.uniforms.huntPose = { value: palette };
    shader.vertexShader = 'attribute float animalJoint; uniform highp sampler2D huntPose;\n' +
      shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      int jointRow = gl_InstanceID * ${boneCount} + int(animalJoint);
      mat4 jointPose = mat4(
        texelFetch(huntPose, ivec2(0, jointRow), 0),
        texelFetch(huntPose, ivec2(1, jointRow), 0),
        texelFetch(huntPose, ivec2(2, jointRow), 0),
        texelFetch(huntPose, ivec2(3, jointRow), 0));
      objectNormal = mat3(jointPose) * objectNormal;`)
        .replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed = (jointPose * vec4(transformed, 1.)).xyz;`);
  };
  const mesh = new T.InstancedMesh(geometry, material, capacity);
  mesh.name = kind === 'rabbit' ? 'Conejos' : 'Perdices';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return { mesh, data, palette };
}

function contactShadows(capacity: number) {
  const geometry = new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2);
  const color = new T.BufferAttribute(new Float32Array(4 * geometry.getAttribute('position').count), 4);
  color.setW(0, .56);
  geometry.setAttribute('color', color);
  const material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetUnits: -3 });
  const mesh = new T.InstancedMesh(geometry, material, capacity);
  mesh.name = 'Contacto de las presas';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return mesh;
}

export function gameAnimals(scene: T.Scene, ground: Ground, capacity: number) {
  const root = new T.Group();
  root.name = 'Vegas Bajas · Fauna del coto';
  const batches = { rabbit: flock('rabbit', capacity), partridge: flock('partridge', capacity) };
  const groups = Object.values(batches);
  const shadows = contactShadows(capacity);
  root.add(batches.rabbit.mesh, batches.partridge.mesh, shadows);
  scene.add(root);
  const pose = skeleton(), matrix = new T.Matrix4(), scale = new T.Vector3();
  const actors = new Map<number, Animal>();
  let last = 0;
  return {
    capacity,
    update(player: { x:number; z:number }, animals: readonly Prey[], elapsed: number) {
      const dt = Math.max(0, Math.min(.1, elapsed - last));
      last = elapsed;
      for (const { mesh } of groups) mesh.count = 0;
      shadows.count = 0;
      for (const p of animals) {
        if (p.hidden) continue;
        const rabbit = p.kind === 'rabbit';
        let a = actors.get(p.id);
        if (!a || a.kind !== p.kind) {
          a = new Animal(p.kind, p.id);
          a.gait = a.phase;
          actors.set(p.id, a);
        }
        a.yaw = p.yaw;
        a.effort = Math.min(1, p.speed / (rabbit ? 2 : 1.4));
        a.alert = Math.max(a.effort, Math.max(0, 1 - ((player.x-p.x)**2 + (player.z-p.z)**2) / 225));
        a.gait += dt * Math.min(27, p.speed * (rabbit ? 6.4 : 14));
        const base = ground.surfaceHeight(p.x, p.z, 0);
        const leap = a.gait / (2 * Math.PI) % 1;
        const hop = rabbit ? .07 * 4 * leap * (1 - leap) * a.effort : 0;
        a.lift = Math.max(0, p.y - base) + hop;
        a.escape = rabbit ? p.speed > 2 : a.lift > .025;
        const joints = pose(a, elapsed, 0);
        const { mesh, data } = batches[p.kind];
        const slot = mesh.count++;
        for (let b = 0; b < boneCount; b++) joints[b].toArray(data, (slot * boneCount + b) * 16);
        // The field skin is 36 mm below the simulation plane, unlike the mountain rig.
        mesh.setMatrixAt(slot, matrix.makeTranslation(p.x, base - .036 - skin, p.z));
        if (a.lift < .65) {
          const r = a.size * (rabbit ? .28 : .23) * (1 - a.lift);
          matrix.makeRotationY(p.yaw).scale(scale.set(r * .63, 1, r)).setPosition(p.x, base - .024, p.z);
          shadows.setMatrixAt(shadows.count++, matrix);
        }
      }
      for (const { mesh, palette } of groups) {
        mesh.visible = mesh.count > 0;
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = palette.needsUpdate = true;
      }
      shadows.visible = shadows.count > 0;
      if (shadows.visible) shadows.instanceMatrix.needsUpdate = true;
      root.visible = shadows.visible || batches.rabbit.mesh.visible || batches.partridge.mesh.visible;
    },
    dispose() {
      root.removeFromParent();
      for (const { palette } of groups) palette.dispose();
      for (const mesh of [batches.rabbit.mesh, batches.partridge.mesh, shadows]) {
        mesh.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      actors.clear();
    },
  };
}
