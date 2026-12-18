import {
  BufferGeometry,
  BufferAttribute,
  Color,
  DoubleSide,
  Euler,
  CatmullRomCurve3,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Material,
} from 'three';
import type { Workshop } from './studio';

export type XYZ = [number, number, number];
export type Surface = (u: number, v: number) => XYZ;
export type Shop = 'agora' | 'autosrs';
export const PI = Math.PI,
  TAU = PI * 2;
export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
export const sine = Math.sin,
  cosine = Math.cos;
export const blend = (a: XYZ, b: XYZ, t: number): XYZ => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

class Batch {
  position: number[] = [];
  normal: number[] = [];
  uv: number[] = [];
  color: number[] = [];
  indices: number[] = [];
  geometry(mat: Material) {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    const normals = new Int16Array(this.normal.length);
    for (let i = 0; i < normals.length; i++) normals[i] = Math.round(this.normal[i] * 32767);
    geo.setAttribute('normal', new BufferAttribute(normals, 3, true));
    if (('map' in mat && mat.map) || 'isShaderMaterial' in mat || mat.userData.needsUV) {
      const textureCoords = new Uint16Array(this.uv.length);
      for (let i = 0; i < textureCoords.length; i++) textureCoords[i] = Math.round(clamp(this.uv[i]) * 65535);
      geo.setAttribute('uv', new BufferAttribute(textureCoords, 2, true));
    }
    if (mat.vertexColors) {
      const colors = new Uint8Array(this.color.length);
      for (let i = 0; i < colors.length; i++) colors[i] = Math.round(clamp(this.color[i]) * 255);
      geo.setAttribute('color', new BufferAttribute(colors, 3, true));
    }
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    return geo;
  }
}

// All static parts in the same finish share one indexed buffer, even if they
// are distant from each other (handles, bezels, shut lines, wheels).
export class Coachwork {
  readonly batches = new Map<Material, Batch>();
  constructor(
    readonly studio: Workshop,
    readonly prefix: string,
  ) {}
  paint(name: string, hex: string, metal: number, rough: number) {
    return this.studio.material(
      'vehicle/' + name,
      () =>
        new MeshStandardMaterial({
          color: hex,
          metalness: metal,
          roughness: rough,
          vertexColors: true,
          side: DoubleSide,
        }),
    );
  }
  batch(mat: Material) {
    let batch = this.batches.get(mat);
    if (!batch) {
      batch = new Batch();
      this.batches.set(mat, batch);
    }
    return batch;
  }
  mesh(
    mat: Material,
    shape: BufferGeometry,
    position: XYZ,
    rotation: XYZ = [0, 0, 0],
    scale: XYZ = [1, 1, 1],
    hex = '#ffffff',
  ) {
    const batch = this.batch(mat),
      first = batch.position.length / 3;
    const transform = new Matrix4().compose(
      new Vector3(...position),
      new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(...scale),
    );
    const color = new Color(hex);
    shape.applyMatrix4(transform);
    for (let i = 0; i < shape.attributes.position.count; i++) {
      const p = shape.attributes.position,
        n = shape.attributes.normal,
        uv = shape.attributes.uv;
      batch.position.push(p.getX(i), p.getY(i), p.getZ(i));
      batch.normal.push(n.getX(i), n.getY(i), n.getZ(i));
      batch.uv.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0);
      batch.color.push(color.r, color.g, color.b);
    }
    const idx = shape.index;
    for (let i = 0; i < (idx?.count ?? shape.attributes.position.count); i++)
      batch.indices.push(first + (idx ? idx.getX(i) : i));
    shape.dispose();
  }
  // Rounded mouldings are emitted as six indexed faces directly into the
  // finish's batch. No temporary BoxGeometry per button, seat or switch.
  rounded(
    mat: Material,
    size: XYZ,
    segments: number,
    r: number,
    position: XYZ,
    rotation: XYZ = [0, 0, 0],
    hex = '#ffffff',
  ) {
    const b = this.batch(mat),
      ink = new Color(hex);
    const n = 2 * segments + 1;
    const radius = Math.min(0.499 * Math.min(...size), r);
    const half = size.map((a) => a * 0.5 - radius);
    const axis = new Vector3(),
      p = new Vector3();
    const transform = new Quaternion().setFromEuler(new Euler(...rotation));
    const edge = (i: number) => (i <= segments ? i / segments - 1 : (i - segments - 1) / segments);
    for (let k = 0; k < 3; k++)
      for (const d of [-1, 1]) {
        const first = b.position.length / 3;
        const i = (k + 1) % 3,
          j = (k + 2) % 3;
        for (let row = 0; row <= n; row++)
          for (let col = 0; col <= n; col++) {
            axis.setComponent(k, d);
            axis.setComponent(i, edge(col));
            axis.setComponent(j, d * edge(row));
            axis.normalize();
            p.copy(axis).multiplyScalar(radius);
            p.setComponent(k, p.getComponent(k) + d * half[k]);
            p.setComponent(i, p.getComponent(i) + (col <= segments ? -1 : 1) * half[i]);
            p.setComponent(j, p.getComponent(j) + (row <= segments ? -1 : 1) * d * half[j]);
            b.uv.push(0.5 + p.getComponent(i) / size[i], 0.5 + (p.getComponent(j) * d) / size[j]);
            axis.applyQuaternion(transform);
            p.applyQuaternion(transform);
            b.position.push(p.x + position[0], p.y + position[1], p.z + position[2]);
            b.normal.push(axis.x, axis.y, axis.z);
            b.color.push(ink.r, ink.g, ink.b);
            if (col < n && row < n) {
              const a = first + row * (n + 1) + col,
                z = a + n + 1;
              b.indices.push(a, a + 1, z, z, a + 1, z + 1);
            }
          }
      }
  }
  patch(
    mat: Material,
    cols: number,
    rows: number,
    point: Surface,
    invert = false,
    hex = '#ffffff',
    normal?: Surface,
  ) {
    const b = this.batch(mat),
      start = b.position.length / 3,
      c = new Color(hex);
    const uVec = new Vector3(),
      vVec = new Vector3(),
      tmp = new Vector3();
    const stride = cols + 1;
    const pos = b.position;
    // Sample the surface once. Adjacent grid samples provide both tangents.
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const p = point(i / cols, j / rows);
        pos.push(p[0], p[1], p[2]);
      }
    const tangent = (dst: Vector3, index: number, step: number, n: number, last: number) => {
      const left = index - (n > 0 ? step : 0),
        right = index + (n < last ? step : 0);
      dst.fromArray(pos, right).sub(tmp.fromArray(pos, left));
      if (last >= 2 && (n === 0 || n === last)) {
        // 2nd order one-sided difference, so a curved panel meets its
        // neighbour with a matching normal across the shared edge.
        const sign = n === 0 ? 1 : -1;
        const far = index + 2 * step * sign;
        tmp.fromArray(pos, far);
        tmp.x -= pos[index];
        tmp.y -= pos[index + 1];
        tmp.z -= pos[index + 2];
        // A cosine-spaced arch has a vanishing parametric derivative
        // at its feet. Use the chord there instead of cancelling it out.
        if (tmp.lengthSq() < dst.lengthSq() * 9) dst.multiplyScalar(4).addScaledVector(tmp, -sign);
      }
    };
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows;
        b.uv.push(u, v);
        b.color.push(c.r, c.g, c.b);
        if (normal) b.normal.push(...normal(u, v));
        else {
          const index = (start + j * stride + i) * 3;
          tangent(uVec, index, 3, i, cols);
          tangent(vVec, index, stride * 3, j, rows);
          if (uVec.lengthSq() < 1e-20) tangent(uVec, index + (j === 0 ? 1 : -1) * stride * 3, 3, i, cols);
          if (vVec.lengthSq() < 1e-20) tangent(vVec, index + (i === 0 ? 1 : -1) * 3, stride * 3, j, rows);
          uVec
            .cross(vVec)
            .normalize()
            .multiplyScalar(invert ? -1 : 1);
          b.normal.push(uVec.x, uVec.y, uVec.z);
        }
        if (i < cols && j < rows) {
          const a = start + j * (cols + 1) + i,
            k = a + cols + 1;
          if (invert) b.indices.push(a, k, a + 1, k, k + 1, a + 1);
          else b.indices.push(a, a + 1, k, k, a + 1, k + 1);
        }
      }
  }
  line(
    mat: Material,
    points: XYZ[],
    radius: number,
    segments = points.length * 2,
    closed = false,
    hex = '#ffffff',
  ) {
    const b = this.batch(mat),
      first = b.position.length / 3,
      color = new Color(hex);
    const sides = radius <= 0.008 ? 3 : radius <= 0.017 ? 4 : 6;
    const ring = Array.from({ length: sides }, (_, i) => [cosine((i * TAU) / sides), sine((i * TAU) / sides)]);
    const samples = points.map((p) => new Vector3(...p));
    const naturalCount = closed ? samples.length : samples.length - 1;
    let path = samples;
    if (segments < naturalCount - 1 || segments > naturalCount + 1) {
      const curve = new CatmullRomCurve3(samples, closed);
      path = Array.from({ length: segments + (closed ? 0 : 1) }, (_, i) => curve.getPoint(i / segments));
    }
    const n = path.length;
    const t = new Vector3(),
      u = new Vector3(),
      v = new Vector3(),
      normal = new Vector3();
    for (let i = 0; i < n; i++) {
      const p = path[i];
      const prev = path[i - 1] ?? (closed ? path[n - 1] : p);
      const next = path[i + 1] ?? (closed ? path[0] : p);
      t.subVectors(next, prev).normalize();
      if (i === 0 || Math.abs(t.dot(u)) > 0.993) {
        if (Math.abs(t.y) > 0.94) u.set(1, 0, 0);
        else u.set(0, 1, 0);
      }
      v.crossVectors(t, u).normalize();
      u.crossVectors(v, t);
      for (let j = 0; j < sides; j++) {
        normal.copy(u).multiplyScalar(ring[j][0]).addScaledVector(v, ring[j][1]);
        b.position.push(p.x + normal.x * radius, p.y + normal.y * radius, p.z + normal.z * radius);
        b.normal.push(normal.x, normal.y, normal.z);
        b.color.push(color.r, color.g, color.b);
        b.uv.push(i / n, j / sides);
        if (!closed && i === n - 1) continue;
        const a = first + i * sides,
          k = first + ((i + 1) % n) * sides,
          next = (j + 1) % sides;
        b.indices.push(a + j, a + next, k + j, k + j, a + next, k + next);
      }
    }
  }
  finish(parent: Group) {
    let index = 0;
    for (const [mat, b] of this.batches) {
      const key = this.prefix + '/' + index++;
      const geometry = this.studio.geometry(key, () => b.geometry(mat));
      const m = new Mesh(geometry, mat);
      m.name = key;
      m.castShadow = !mat.transparent;
      m.receiveShadow = true;
      parent.add(m);
    }
    this.batches.clear();
  }
}

// Piecewise cubic Hermite interpolation with shape-preserving slopes. A
// shoulder or hood crease can meet a flat section without overshooting it.
export type Profile = (x: number) => number;
export function profile(data: [number, number][]): Profile {
  const slopes = data.slice(1).map(([x, y], i) => (y - data[i][1]) / (x - data[i][0]));
  const tangent = data.map((_, i) => {
    const a = slopes[i - 1],
      b = slopes[i];
    if (!i) return b;
    if (i === slopes.length) return a;
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  return (x) => {
    if (x <= data[0][0]) return data[0][1];
    let i = 0;
    while (i < data.length - 2 && x > data[i + 1][0]) i++;
    const [xa, ya] = data[i],
      [xb, yb] = data[i + 1],
      t = clamp((x - xa) / (xb - xa));
    return (
      mix(ya, yb, t * t * (3 - 2 * t)) + (xb - xa) * t * (1 - t) * ((1 - t) * tangent[i] - t * tangent[i + 1])
    );
  };
}
export function points(n: number, curve: (t: number) => XYZ): XYZ[] {
  return Array.from({ length: n + 1 }, (_, i) => curve(i / n));
}
