import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Pose } from '../paseantes/motionPose';
import { model } from '../paseantes/model';

const shade = new T.Color(),
  point = new T.Vector3(),
  normal = new T.Vector3();
const a = new T.Vector3(),
  b = new T.Vector3(),
  rot = new T.Quaternion(),
  m = new T.Matrix4(),
  e = new T.Euler();
const rise = new T.Vector3(0, 1, 0);
const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 14),
  tyre = new T.CylinderGeometry(0.5, 0.5, 1, 28);
const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.115);
const cloth = [0xc3b194, 0x923f27, 0xd3983b, 0x44877c, 0x787284, 0x3f5069, 0xc16452, 0x9e8077];
const hair = [0x302822, 0xb48556, 0x1e1e1b, 0x5b392d, 0x969493];
const skin = [0xd29d7e, 0x914932, 0x643a2d, 0xca8e71, 0xbc7053, 0xe3ad88];

export class Metal {
  private position: number[] = [];
  private normals: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];
  private copy(g: T.BufferGeometry, paint: number, pose?: Pose, palette?: T.Color[]) {
    const v = g.attributes,
      start = this.position.length / 3,
      index = g.index;
    const n = pose ? null : new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < v.position.count; i++) {
      point.fromBufferAttribute(v.position, i);
      normal.fromBufferAttribute(v.normal, i);
      if (pose && palette) {
        const j = v.joint.getX(i);
        point.multiplyScalar(pose.scale).applyQuaternion(pose.rotation[j]).add(pose.point[j]);
        const blend = v.bend.getW(i);
        if (blend > 0) {
          b.fromBufferAttribute(v.position, i);
          b.y += v.bend.getY(i);
          b.multiplyScalar(pose.scale)
            .applyQuaternion(pose.rotation[j + 1])
            .add(pose.point[j + 1]);
          point.lerp(b, blend);
        }
        normal.applyQuaternion(pose.rotation[j]);
        shade.fromBufferAttribute(v.color as T.BufferAttribute, i).multiply(palette[v.dye.getX(i)]);
      } else {
        point.applyMatrix4(m);
        normal.applyNormalMatrix(n!);
        shade.set(paint);
      }
      this.position.push(point.x, point.y, point.z);
      this.normals.push(normal.x, normal.y, normal.z);
      this.colors.push(shade.r, shade.g, shade.b);
    }
    for (let i = 0; i < (index?.count ?? v.position.count); i++)
      this.indices.push(start + (index ? index.getX(i) : i));
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    paint: number,
    round = false,
    rx = 0,
    rz = 0,
  ) {
    m.compose(a.set(x, y, z), rot.setFromEuler(e.set(rx, 0, rz)), b.set(w, h, d));
    this.copy(round ? rounded : cube, paint);
  }
  rod(x: number, y: number, z: number, X: number, Y: number, Z: number, d: number, paint: number) {
    b.set(X - x, Y - y, Z - z);
    const h = b.length();
    rot.setFromUnitVectors(rise, b.normalize());
    m.compose(a.set((x + X) * 0.5, (y + Y) * 0.5, (z + Z) * 0.5), rot, b.set(d, h, d));
    this.copy(d > 0.24 ? tyre : tube, paint);
  }
  // Annular strips use a common set of tangents. The trim meets the mudguard
  // without stepped cutouts, flashing edges or seams over the tyre.
  arch(x: number, axle: number, r1: number, r2: number, paint: number, top = false) {
    const n = 24;
    shade.set(paint);
    for (let i = 0; i <= n; i++) {
      const angle = (i * Math.PI) / n;
      const start = this.position.length / 3,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      for (const radius of [r1, r2]) {
        this.position.push(x, top && radius === r2 ? 1.061 : 0.454 + radius * sin, axle + radius * cos);
        this.normals.push(Math.sign(x), 0, 0);
        this.colors.push(shade.r, shade.g, shade.b);
      }
      if (i) {
        const a = start - 2;
        if (x > 0) this.indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        else this.indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  seat(x: number, z: number, driver: boolean, seed: number, mobile: boolean) {
    const pose = new Pose();
    const yaw = Math.PI;
    const height = driver ? 1.117 : 1.074;
    pose.scale = driver ? 1 : 0.91 + (seed % 5) * 0.021;
    pose.point[0].set(x, height, z);
    pose.absolute(0, 0, yaw, 0);
    pose.local(1, driver ? 0.083 : -0.061, 0, 0);
    pose.local(2, driver ? -0.085 : 0.094, driver ? 0.02 : Math.sin(seed) * 0.57, 0);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      const arm = 3 + i * 3,
        knee = 9 + i * 3;
      pose.local(knee, 1.52, s * 0.065, 0);
      pose.local(knee + 1, -1.47, 0, 0);
      pose.local(knee + 2, -0.05, 0, 0);
      const target = driver
        ? a.set(x - s * 0.177, height + 0.304, z + 0.419)
        : a.set(x - s * 0.087, height + 0.145, z + 0.296);
      pose.reach(arm, target, b.set(-s * 0.5, -1, -0.28));
      pose.local(arm + 2, -0.12, 0, 0);
    }
    const human = model(
      driver ? [0, 5, 2, 7, 4][seed % 5] : seed % 8,
      driver && !mobile ? 0 : driver || !mobile ? 1 : 2,
    );
    const palette = [
      0xffffff,
      driver ? 0x87a9bd : cloth[seed % 8],
      0x293449,
      skin[seed % 6],
      hair[seed % 5],
    ].map((c) => new T.Color(c));
    this.copy(human, 0, pose, palette);
    human.dispose();
  }
  bake() {
    const g = new T.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.computeBoundingSphere();
    return g;
  }
}
