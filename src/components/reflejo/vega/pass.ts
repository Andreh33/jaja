import * as T from 'three';
import { Batch } from './geometry';
const steel = 0x385253;
export function pass(material: T.Material) {
  const b = new Batch();
  // Dry land begins beyond the last crane. The viaduct sits at the same
  // elevation as the quays, with the original harbour visible either side.
  b.strip(219, 87, 350.08, 87, -0.009, 12.58, 0x90918a, 6);
  for (const dz of [-1, 1]) {
    const z = 87 + dz * 6.2;
    b.wall(222, z, 350, z, -0.49, 0, 0x696159, 6);
    b.column(244, z, -2, 2, 0.61, 0.83, 0x71685c, 6);
    b.strip(222, z, 350, z, 1.1, 0.185, steel);
    for (const height of [0.09, 0.42, 0.76, 1.08]) b.wall(222, z, 350, z, height - 0.06, height, steel, 16);
    for (let i = 222; i < 350; i += 2.9) b.column(i, z, 0, 1.11, 0.043, 0.039, 0x304346);
    for (let i = 233; i < 350; i += 24) {
      b.column(i, z, -1.7, 1.7, 0.62, 0.9, 0x918479, 6);
      b.column(i, z, 0, 5.1, 0.1, 0.049, steel);
      b.column(i, z, 5.1, 0.24, 0.124, 0.24, 0xffddb4, 17);
      b.column(i, z, 5.34, 0.09, 0.276, 0.042, steel);
    }
  }
  const plain = new Batch();
  const field = (x: number, z: number, u: number, v: number) => {
    const k = plain.pts.length / 3;
    for (const [a, d] of [
      [x, z],
      [x, v],
      [u, v],
      [u, z],
    ])
      plain.point(a, -0.008, d, 0xffffff, (a + d * 0.19) / 73.54, (d - a * 0.19) / 121.71, 18);
    plain.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  // Background terrain does not cast shadows, preventing a full-map shadow
  // pass for every update of the local sun.
  const bridge = b.build(material);
  const ground = new T.Group();
  ground.add(bridge);
  for (let x = 350; x < 12500; x += 530)
    for (let z = -15500; z < 5800; z += 530) field(x, z, x + 530, z + 530);
  const land = plain.build(material);
  land.castShadow = false;
  ground.add(land);
  const panel = document.createElement('canvas');
  panel.width = 1024;
  panel.height = 284;
  const ctx = panel.getContext('2d')!;
  ctx.fillStyle = '#175342';
  ctx.fillRect(0, 0, 1024, 284);
  ctx.strokeStyle = '#fbf7da';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, 1004, 264);
  ctx.fillStyle = '#fcf8e6';
  ctx.font = 'bold 80px Arial';
  ctx.fillText('Montijo', 168, 117);
  ctx.font = 'bold 73px Arial';
  ctx.fillText('Puebla de la Calzada', 168, 225);
  ctx.beginPath();
  ctx.moveTo(81, 222);
  ctx.lineTo(81, 62);
  ctx.moveTo(38, 109);
  ctx.lineTo(81, 62);
  ctx.lineTo(124, 109);
  ctx.lineWidth = 14;
  ctx.stroke();
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(5.2, 1.44),
    new T.MeshStandardMaterial({ map, roughness: 0.57 }),
  );
  sign.position.set(224, 5.1, 87);
  sign.rotation.y = -Math.PI * 0.5;
  sign.castShadow = true;
  ground.add(sign);
  const rail = new Batch();
  for (const dz of [-1, 1]) rail.column(224.09, 87 + 5.25 * dz, 0, 5.37, 0.132, 0.093, steel);
  rail.wall(224.08, 81.7, 224.08, 92.3, 4.92, 5.25, steel, 16);
  ground.add(rail.build(material));
  return {
    ground,
    dispose() {
      ground.removeFromParent();
      ground.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      map.dispose();
      sign.material.dispose();
    },
  };
}
