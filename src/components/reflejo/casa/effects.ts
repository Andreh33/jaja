import * as T from 'three';
import { lift, type Furnishing } from './plan';
export function appliance(root: T.Group) {
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.8 });
  const shape = new T.SphereGeometry(1, 6, 5);
  const bubbles = new T.InstancedMesh(shape, material, 22);
  bubbles.visible = false;
  root.add(bubbles);
  const pose = new T.Object3D();
  let age = 0,
    hot = false,
    shower = false,
    washer = false;
  function effect(o: Furnishing) {
    hot = o.kind === 'range' || o.kind === 'bbq';
    washer = o.kind === 'washer';
    shower = o.kind === 'shower';
    material.color.set(hot ? 0xffbe64 : 0xa3e3ff);
    bubbles.position.set(o.x, 0.12 + lift(o), o.z);
    bubbles.rotation.y = (o.angle * Math.PI) / 12;
    bubbles.visible = true;
    age = 0;
  }
  function tick(dt: number) {
    if (!bubbles.visible) return;
    age += dt;
    if (age > 4.5) {
      bubbles.visible = false;
      return;
    }
    for (let i = 0; i < 22; i++) {
      const t = (age * (hot ? 0.5 : 1.75) + i / 22) % 1;
      const a = age * 5 + i * 2.39;
      const size = (hot ? 0.055 : shower ? 0.012 : 0.017) * (1 - t * 0.58);
      if (washer) pose.position.set(0.163 * Math.cos(a), 0.419 + 0.16 * Math.sin(a), 0.402);
      else
        pose.position.set(
          Math.sin(2.4 * i) * (shower ? 0.13 : hot ? 0.32 : 0.015),
          hot ? 1.13 + t * 0.47 : shower ? 1.964 - t * 1.76 : 1.15 - 0.19 * t,
          shower ? -0.24 + 0.122 * Math.cos(i) : hot ? 0.157 * Math.cos(i) : -0.046,
        );
      pose.scale.set(size, size * (shower ? 5 : 1.5), size);
      pose.updateMatrix();
      bubbles.setMatrixAt(i, pose.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    bubbles.boundingSphere = null;
  }
  return {
    effect,
    tick,
    dispose() {
      bubbles.dispose();
      shape.dispose();
      material.dispose();
    },
  };
}
