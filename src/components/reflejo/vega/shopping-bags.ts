import * as T from 'three';
import { joint, type Person, type Rig } from '../paseantes/rig';
import { Yard } from './puebla';

// Folded side gussets, a rolled rim, two braided cords and a printed band.
// The handle follows the knuckles, while gravity keeps the load vertical.
function bagShape() {
  const shape = new Yard();
  const lip = 0xfff7dc, paper = 0xf3dbbb, inner = 0x7d6853, ink = 0x4c4239;
  for (const sign of [-1, 1]) {
    const x = .072 * sign;
    shape.quad([x, -.147, -.144], [x, -.147, .144], [x, -.432, .127], [x, -.432, -.127], paper);
    shape.quad([x, -.147, -.144], [x * .81, -.141, -.14], [x * .81, -.141, .14], [x, -.147, .144], lip);
    shape.quad([x * .81, -.141, -.14], [x * .81, -.218, -.14], [x * .81, -.218, .14], [x * .81, -.141, .14], inner);
    for (const seam of [-1, 1]) {
      shape.quad([.072 * seam, -.147, .144 * sign], [.072 * seam, -.432, .127 * sign],
        [0, -.432, .121 * sign], [0, -.147, .119 * sign], 0xb39772);
      shape.rod([x, -.168, .069 * seam], [.012 * sign, -.022, .043 * seam], .0061, ink, 0, .0057, 5);
      shape.rod([.012 * sign, -.022, .043 * seam], [0, 0, 0], .0058, ink, 0, .0057, 5);
    }
    shape.box(x * 1.014, -.371, 0, .002, .028, .256, ink);
    shape.box(x * 1.014, -.405, 0, .002, .007, .254, ink);
    for (let k = -1; k <= 1; k++)
      shape.box(x * 1.014, -.254, .022 * k, .002, k === 0 ? .054 : .033, .012, ink);
  }
  shape.box(0, -.431, 0, .144, .003, .253, inner);
  shape.box(0, -.207, 0, .115, .003, .231, inner);
  return shape.finish();
}

export function shoppingBags(root: T.Group, capacity: number) {
  const material = new T.MeshStandardMaterial({ roughness: .88, side: T.DoubleSide, vertexColors: true });
  const bags = new T.InstancedMesh(bagShape(), material, capacity);
  bags.name = 'Vecinos · bolsas de papel';
  bags.frustumCulled = bags.visible = false;
  bags.count = 0;
  bags.instanceMatrix.setUsage(T.DynamicDrawUsage);
  bags.receiveShadow = true;
  root.add(bags);
  const pivot = new T.Vector3(), swing = new T.Euler(), matrix = new T.Matrix4(), tint = new T.Color();
  const palette = [0xfff5dc, 0x97e2b9, 0xf9a47e, 0xd5e9ff, 0xd7bb90];
  return {
    begin() { bags.count = 0; },
    draw(person: Person, pose: Rig, time: number) {
      // The phone, when present, stays in the other hand.
      const id = person.id, yaw = person.yaw;
      pivot.set(-.008, -.108, 0).applyMatrix4(pose[joint.leftHand]);
      const lift = Math.min(1, person.speed * .84);
      const angle = .025 * Math.sin(time * 2.71 + id) + .125 * lift * Math.sin(time * 5.86 + id * .81);
      swing.set(angle, yaw + .093 * Math.sin(time * 1.92 + id), -.146, 'YXZ');
      matrix.makeRotationFromEuler(swing).setPosition(pivot);
      bags.setMatrixAt(bags.count, matrix);
      bags.setColorAt(bags.count++, tint.setHex(palette[id % palette.length]));
    },
    end() {
      bags.visible = bags.count > 0;
      if (bags.visible) {
        bags.instanceMatrix.needsUpdate = true;
        bags.instanceColor!.needsUpdate = true;
      }
    },
    dispose() {
      root.remove(bags);
      bags.geometry.dispose();
      material.dispose();
      bags.dispose();
    },
  };
}
