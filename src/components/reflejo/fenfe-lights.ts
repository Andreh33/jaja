import * as T from 'three';
import { sides } from './city/kit';
export function cabLights(root: T.Group, side: number) {
  const group = new T.Group();
  group.rotation.y = side > 0 ? 0 : Math.PI;
  root.add(group);
  const white = new T.MeshBasicMaterial({ color: 0xfff9df, toneMapped: false });
  const red = new T.MeshBasicMaterial({ color: 0xf32211, toneMapped: false });
  const geometry = new T.SphereGeometry(1, 14, 9);
  function lens(x: number, y: number, z: number, r: number) {
    const m = new T.Mesh(geometry, white);
    m.scale.set(0.038, r, r);
    m.position.set(17.82 + x, y, z);
    group.add(m);
    return m;
  }
  const pair = sides.map((d) => lens(10.798, 1.842, d * 0.761, 0.074));
  const top = sides.map((d) => lens(10.123, 3.18, d * 0.086, 0.061));
  return {
    group,
    update(heading: number) {
      const front = heading === side;
      for (const lamp of pair) lamp.material = front ? white : red;
      for (const lamp of top) lamp.visible = front;
    },
    dispose() {
      group.removeFromParent();
      geometry.dispose();
      red.dispose();
      white.dispose();
    },
  };
}
