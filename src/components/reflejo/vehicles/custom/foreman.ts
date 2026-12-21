import * as T from 'three';
import { mechanic } from './mechanic';
type Position = { x: number; y: number; z: number };
const branch = [
  { x: 37.62, z: 14.69, y: 0.05, yaw: 0 },
  { x: 3043.8, z: -706.57, y: 0.072, yaw: Math.PI + 0.80306 },
];
export function distanceToShop(p: Position) {
  if (Math.abs(p.y) > 2.7) return Infinity;
  const place = branch[p.x > 350 ? 1 : 0];
  return Math.hypot(p.x - place.x, p.z - place.z);
}
export function foreman(scene: T.Scene, mobile: boolean) {
  let man: ReturnType<typeof mechanic> | undefined;
  const root = new T.Group();
  scene.add(root);
  const skirt = new T.CircleGeometry(0.455, 24);
  const shade = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.23,
    color: 0x110e0c,
    depthWrite: false,
  });
  const shadow = new T.Mesh(skirt, shade);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  shadow.scale.y = 0.57;
  root.add(shadow);
  function update(p: Position, t: number) {
    const gap = distanceToShop(p);
    root.visible = gap < 58;
    if (!root.visible) return;
    if (!man) {
      man = mechanic(mobile);
      root.add(man);
    }
    const site = branch[p.x > 350 ? 1 : 0];
    root.position.set(site.x, site.y, site.z);
    const a = gap < 14 ? Math.atan2(site.x - p.x, site.z - p.z) : site.yaw;
    const r = man.rotation.y;
    man.rotation.y = r + Math.atan2(Math.sin(a - r), Math.cos(a - r)) * 0.18;
    man.scale.y = 1 + 0.0035 * Math.sin(2.77 * t);
    man.rotation.z = 0.013 * Math.sin(t * 1.35);
  }
  return {
    update,
    dispose() {
      scene.remove(root);
      skirt.dispose();
      shade.dispose();
      man?.geometry.dispose();
      man?.material.dispose();
    },
  };
}
