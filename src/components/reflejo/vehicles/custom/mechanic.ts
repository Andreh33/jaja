import * as T from 'three';
import { Pattern, fixed } from '../../paseantes/model-pattern';
import { joint, rest } from '../../paseantes/rig';
import { torso } from '../../paseantes/model-torso';
import { portrait } from '../../paseantes/model-face';
import { limbs } from '../../paseantes/model-limbs';

// Bake a single shop worker at rest. The shared citizen rig uses local
// joint coordinates, so it needs no texture matrix or instance update here.
export function mechanic(mobile: boolean) {
  const m = new Pattern(mobile ? 1 : 0);
  torso(m, 0);
  portrait(m, 0);
  limbs(m, 0);
  const brass = fixed(0xd19e56, 4),
    tape = fixed(0xf0af42),
    cloth = fixed(0x244562),
    dark = fixed(0x171c22);
  m.joint = joint.chest;
  m.cut(
    fixed(0xc58263, 1),
    [
      [0.322, 0.052, 0.056],
      [0.427, 0.057, 0.066],
    ],
    10,
  );
  m.cut(
    cloth,
    [
      [0.354, 0.072, 0.077],
      [0.392, 0.069, 0.072],
    ],
    10,
  );
  m.cut(
    cloth,
    [
      [0.146, 0.045, 0.009, -0.092, -0.102],
      [0.225, 0.046, 0.011, -0.092, -0.109],
    ],
    8,
    0.3,
  );
  m.cut(
    tape,
    [
      [0.209, 0.046, 0.008, -0.092, -0.114],
      [0.218, 0.046, 0.008, -0.092, -0.114],
    ],
    8,
    0.3,
  );
  m.cord(
    brass,
    [
      [-0.072, 0.226, -0.12],
      [-0.074, 0.243, -0.115],
    ],
    0.005,
    6,
  );
  m.joint = joint.hips;
  m.cut(
    dark,
    [
      [-0.092, 0.061, 0.041, 0.161, -0.051],
      [0.049, 0.058, 0.048, 0.161, -0.051],
    ],
    8,
    0.53,
  );
  m.cut(
    cloth,
    [
      [-0.038, 0.052, 0.014, 0.166, -0.089],
      [0.04, 0.054, 0.014, 0.166, -0.089],
    ],
    8,
    0.28,
  );
  for (const s of [-1, 1]) {
    const x = 0.164 + s * 0.022;
    m.cord(
      brass,
      [
        [x, 0.015, -0.09],
        [x + s * 0.008, 0.117, -0.092],
      ],
      0.006,
      6,
    );
    m.cord(
      s < 0 ? tape : dark,
      [
        [x + s * 0.008, 0.082, -0.092],
        [x + s * 0.011, 0.15, -0.095],
      ],
      0.013,
      7,
    );
  }
  const g = m.bake();
  const { position, color, dye, joint: bone } = g.attributes;
  const dyes = [0xffffff, 0x356085, 0x243b51, 0xc58263, 0x3a2920].map((t) => new T.Color(t));
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = rest[bone.getX(i)];
    const yy = y + position.getY(i),
      arm = bone.getX(i) >= 3 && bone.getX(i) < 9;
    position.setXYZ(
      i,
      x + position.getX(i) + (arm ? Math.sign(x) * Math.max(0, 1.401 - yy) * 0.137 : 0),
      yy,
      z + position.getZ(i) - (arm ? Math.max(0, 1.12 - yy) * 0.34 : 0),
    );
    const c = dyes[dye.getX(i)];
    color.setXYZ(i, c.r * color.getX(i), c.g * color.getY(i), c.b * color.getZ(i));
  }
  for (const k of Object.keys(g.attributes))
    if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  g.computeBoundingSphere();
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ roughness: 0.693, vertexColors: true, side: T.DoubleSide }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = 'Jefe de taller';
  return mesh;
}
