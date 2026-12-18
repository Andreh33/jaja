import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  TorusGeometry,
  type Group,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Workshop } from './studio';
import { Coachwork, mix, profile, TAU, type XYZ, type Surface } from './vehicles-kit';
import { randomSequence } from './street';

const { PI, sin, cos } = Math;
export const ivory = '#f7edda',
  umber = '#412b22',
  roseGold = '#f1c48b',
  charcoal = '#211e26',
  chrome = '#c5d0d5',
  coal = '#261b17';
export const flat: XYZ = [0, 0, 0],
  unit: XYZ = [1, 1, 1];

/** Combine all the surfaces of a fixed assembly by finish, including curved panels, pipes and stitching. */
export class Joinery extends Coachwork {
  readonly matte: Material;
  readonly brass: Material;
  readonly lit: Material;
  constructor(s: Workshop, name: string) {
    super(s, 'interior/' + name);
    this.matte = this.finishPaint('lacquer', 0.47, 0.07);
    this.brass = this.finishPaint('brushed', 0.28, 0.71);
    this.lit = s.material(
      'interior/led',
      () => new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
    );
  }
  finishPaint(key: string, roughness: number, metalness: number) {
    return this.studio.material(
      'interior/' + key,
      () => new MeshStandardMaterial({ roughness, metalness, vertexColors: true, side: DoubleSide }),
    );
  }
  block(at: XYZ, size: XYZ, color: string, mat = this.matte, round = 0, rot: XYZ = flat) {
    const geo = round ? new RoundedBoxGeometry(...size, 1, round) : new BoxGeometry(...size);
    this.mesh(mat, geo, at, rot, unit, color);
  }
  bead(at: XYZ, size: XYZ, color: string, mat = this.matte, rot: XYZ = flat) {
    this.mesh(mat, new SphereGeometry(1, 12, 8), at, rot, size, color);
  }
  pipe(
    at: XYZ,
    radius: number,
    height: number,
    color: string,
    mat = this.brass,
    rot: XYZ = flat,
    top = 1,
    segments = 16,
  ) {
    this.mesh(mat, new CylinderGeometry(radius * top, radius, height, segments), at, rot, unit, color);
  }
  trim(at: XYZ, radius: number, width: number, color: string, mat = this.brass, rot: XYZ = flat) {
    this.mesh(mat, new TorusGeometry(radius, width, 6, 40), at, rot, unit, color);
  }
  /** One custom geometry per material. Workshop owns disposal, and skips its normal instancing pass. */
  attach(p: Group, casts = false) {
    const shell = this.studio.group(p);
    this.finish(shell);
    shell.children.forEach((mesh) => {
      mesh.castShadow = casts && (mesh as Mesh).material !== this.brass;
    });
    this.studio.external.add(shell);
    return shell;
  }
}

export function stock(s: Workshop, key: string, finish: 'linen' | 'satin' | 'leather') {
  return s.material('interior/cloth/' + key, () => {
    const tex = s.texture('interior/stitch-' + finish, 128, 128, (c) => {
      const rnd = randomSequence(649);
      const data = c.createImageData(128, 128);
      for (let y = 0; y < 128; y++)
        for (let x = 0; x < 128; x++) {
          const i = (128 * y + x) * 4;
          const n = rnd();
          const value =
            finish === 'leather'
              ? 237 + n * 18
              : 229 + n * 16 + 8 * cos((x + y) * PI * 0.5) + 5 * cos(PI * x);
          data.data[i] = data.data[i + 1] = data.data[i + 2] = value;
          data.data[i + 3] = 255;
        }
      c.putImageData(data, 0, 0);
    });
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.repeat.set(5, 3);
    return new MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.0018,
      roughness: finish === 'linen' ? 0.75 : finish === 'satin' ? 0.365 : 0.5,
      metalness: finish === 'satin' ? 0.19 : 0.035,
      side: DoubleSide,
      vertexColors: true,
    });
  }) as MeshStandardMaterial;
}

/** Shaped elliptical shell. Its circumference falls with gravity in the skirt and trousers. */
export function shell(
  width: [number, number][],
  depth: [number, number][],
  floor: number,
  ceiling: number,
  distort?: (u: number, v: number, x: number, y: number, z: number) => XYZ,
): Surface {
  const w = profile(width),
    d = profile(depth);
  return (u, v) => {
    const y = mix(floor, ceiling, v),
      a = u * TAU;
    const x = w(y) * sin(a),
      z = d(y) * cos(a);
    return distort ? distort(a, v, x, y, z) : [x, y, z];
  };
}

export function plinth(c: Joinery, p: Group, x: number, z: number, r: number, h: number, metal: string) {
  const at = (y: number): XYZ => [x, y, z];
  c.pipe(at(h * 0.5), r, h, '#4e3734', c.matte, flat, 1, 36);
  c.pipe(at(0.026), r + 0.004, 0.046, metal, c.brass, flat, 1, 36);
  c.pipe(at(h - 0.031), r + 0.007, 0.027, '#ffd3a0', c.lit, flat, 1, 36);
  c.pipe(at(h + 0.005), r + 0.009, 0.032, metal, c.brass, flat, 1, 36);
  c.pipe(at(h + 0.026), r - 0.033, 0.024, '#eadac0', c.matte, flat, 1, 36);
  c.studio.shadow(p, x, 0.014, z, r * 3.35, r * 3.2, 0.72);
}

export function caseImage(
  s: Workshop,
  p: Group,
  name: string,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  turn = 0,
) {
  const mat = s.material('interior/poster/' + name, () => {
    return new MeshBasicMaterial({ map: s.photo('/district/details/' + name + '.webp') });
  });
  s.animatedPaint.add(mat);
  const photo = new Mesh(
    s.geometry('interior/image', () => new PlaneGeometry()),
    mat,
  );
  photo.position.set(x, y, z);
  photo.scale.set(width, height, 1);
  photo.rotation.y = turn;
  p.add(photo);
}
