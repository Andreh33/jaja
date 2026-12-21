import * as T from 'three';

export type Point = [number, number, number];
export type Pigment = number | T.Color;
export const finish = {
  plaster: 0, tile: 1, masonry: 2, cement: 3, trees: 4, hill: 5, metal: 6, canvas: 7,
  shade: 8, glass: 9, room: 10, bulb: 11, buoy: 12, storage: 13, basalt: 14, louvers: 15, duck: 16, timber: 17,
  oak: 18, enamel: 19, pilot: 20, pennant: 21, quay: 22, drain: 23,
} as const;
export type Finish = typeof finish[keyof typeof finish];
const white = new T.Color();
export const halfTurn = Math.PI;
export const turn = 2 * Math.PI;
export const limit = (x: number) => Math.min(1, Math.max(0, x));
export function smooth(a: number, b: number, x: number) {
  const u = limit((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
export function random(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function tinted(color: Pigment, scale: number) {
  return new T.Color(color).multiplyScalar(scale);
}

/** Build whole sections in a single indexed buffer, including the emissive surfaces.
 * No per-house Object3D tree, matrix updates or dynamic shadow passes. */
export class Batch {
  readonly lamps: { p: Point; radius:number; color:Pigment; type: Finish }[] = [];
  private coords: number[] = [];
  private inks: number[] = [];
  private faces: number[] = [];
  private detail: number[] = [];
  private normals: number[] = [];
  private panes: number[] = [];
  private axis = new T.Vector3();
  private u = new T.Vector3();
  private v = new T.Vector3();
  private normal = new T.Vector3();

  get length() { return this.coords.length / 3; }

  // Keep the near geometry at the end of the same index buffer. On a
  // distant block we can skip the last indices without a second draw.
  near(draw: () => void) {
    if (this.faces===this.detail) return draw();
    const main=this.faces;
    this.faces=this.detail;
    try { draw(); } finally { this.faces=main; }
  }

  private ink(c: Pigment, type: Finish, ao: number) {
    const ink = typeof c === 'number' ? white.setHex(c) : c;
    this.inks.push(ink.r * ao, ink.g * ao, ink.b * ao, type);
  }

  private vertex(p: Point, n: T.Vector3, c: Pigment, type: Finish, ao: number) {
    this.coords.push(...p);
    this.normals.push(n.x, n.y, n.z);
    this.ink(c, type, ao);
  }

  private face(a: Point, b: Point, c: Point) {
    this.u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    this.v.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    return this.normal.crossVectors(this.u, this.v).normalize();
  }

  tri(a: Point, b: Point, c: Point, color: Pigment, type: Finish = finish.plaster) {
    const n = this.face(a, b, c);
    const i = this.length;
    this.vertex(a, n, color, type, 1);
    this.vertex(b, n, color, type, 1);
    this.vertex(c, n, color, type, 1);
    this.faces.push(i, i + 1, i + 2);
  }

  quad(a: Point, b: Point, c: Point, d: Point, color: Pigment, type: Finish = finish.plaster, lower = 1) {
    const n = this.face(a, b, c);
    const i = this.length;
    this.vertex(a, n, color, type, lower);
    this.vertex(b, n, color, type, lower);
    this.vertex(c, n, color, type, 1);
    this.vertex(d, n, color, type, 1);
    const window = (type === finish.glass || type === finish.room) && Math.abs(n.y) < .14;
    if (window || type===finish.duck || type===finish.timber || type===finish.louvers || type===finish.pilot || type===finish.drain) {
      // Keep UVs on the façades and drain stains that need them.
      while (this.panes.length < i * 2) this.panes.push(0,0);
      this.panes.push(0,0,255,0,255,255,0,255);
      const tag = .022 + .407 * Math.abs(Math.sin(a[0]*73.89 + a[1]*9.46 + a[2]*2.32));
      if(window)for (let j=i;j<i+4;j++) this.inks[4*j+3] += tag;
    }
    this.faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number,
      color: Pigment, type: Finish = finish.plaster, yaw = 0, lower = .8) {
    if(type===finish.bulb || type===finish.buoy) {
      this.lamps.push({p:[x,y,z],radius:Math.max(.45,Math.max(w,h,d)*1.41),color,type});
    }
    const u = .5 * w * Math.cos(yaw), v = -.5 * w * Math.sin(yaw);
    const s = .5 * d * Math.sin(yaw), t = .5 * d * Math.cos(yaw);
    const b = y - h * .5, top = y + h * .5;
    const a: Point = [x - u + s, b, z - v + t];
    const c: Point = [x + u + s, b, z + v + t];
    const e: Point = [x + u - s, b, z + v - t];
    const g: Point = [x - u - s, b, z - v - t];
    const aa: Point = [a[0], top, a[2]], cc: Point = [c[0], top, c[2]];
    const ee: Point = [e[0], top, e[2]], gg: Point = [g[0], top, g[2]];
    this.quad(a, c, cc, aa, color, type, lower);
    this.quad(c, e, ee, cc, color, type, lower);
    this.quad(e, g, gg, ee, color, type, lower);
    this.quad(g, a, aa, gg, color, type, lower);
    this.quad(aa, cc, ee, gg, color, type);
    this.quad(a, g, e, c, color, type);
  }

  /** Tapered pole, cable or truss. The end caps are usually buried inside the next member. */
  beam(a: Point, b: Point, radius: number, col: Pigment, type: Finish = finish.metal,
      top = radius, sides = 4, caps = false) {
    if(type===finish.bulb || type===finish.buoy) {
      const p:Point=[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5];
      this.lamps.push({p,radius:Math.max(.42,4.2*radius),color:col,type});
    }
    const axis = this.axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = this.u.set(0, 1, 0);
    if (Math.abs(axis.y) > .97) u.set(1, 0, 0);
    u.cross(axis).normalize();
    const v = this.v.crossVectors(axis, u);
    const start = this.length;
    for (let j = 0; j < sides; j++) {
      const t = (j + .5) * turn / sides;
      const n = this.normal.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
      this.vertex([a[0] + radius * n.x, a[1] + radius * n.y, a[2] + radius * n.z], n, col, type, .83);
      this.vertex([b[0] + top * n.x, b[1] + top * n.y, b[2] + top * n.z], n, col, type, 1);
      const p = start + j * 2, q = start + (j + 1) % sides * 2;
      this.faces.push(p, q, q + 1, p, q + 1, p + 1);
      if (caps && j > 0 && j < sides - 1) this.faces.push(start, q, p, start + 1, p + 1, q + 1);
    }
  }

  /** An independently chipped shoreline rock. Blend only the shoulder
   * normals. The steep faces retain the angular planes of quarried granite. */
  shoulder(bottom: Point[], mid: Point[], lip: Point[], top: Point, ink: Pigment) {
    const n=bottom.length;
    const start=this.length;
    for(let i=0;i<n;i++) {
      const after=(i+1)%n, before=(i+n-1)%n;
      const a=bottom[i], b=mid[i], c=lip[i];
      const ac=this.axis.copy(this.face(bottom[after],bottom[before],b));
      const x=a[0]-top[0], z=a[2]-top[2];
      if(ac.x*x+ac.z*z<0) ac.negate();
      const around=this.face(mid[after],mid[before],c);
      if(around.x*x+around.z*z<0)around.negate();
      this.vertex(a,ac,ink,finish.basalt,.27);
      this.vertex(b,around.lerp(ac,.27).normalize(),ink,finish.basalt,.73);
      const upper=this.face(lip[after],lip[before],top);
      if(upper.y<0)upper.negate();
      upper.y+=.31;
      upper.normalize();
      this.vertex(c,upper,ink,finish.basalt,.91+.08*Math.sin(c[1]*31.35));
      const first=start+i*3, next=start+after*3;
      this.faces.push(first,next,first+1,first+1,next,next+1);
      this.faces.push(first+1,next+1,first+2,first+2,next+1,next+2);
      this.faces.push(first+2,next+2,start+n*3);
    }
    this.vertex(top,this.normal.set(0,1,0),ink,finish.basalt,1.);
  }

  /** A smooth patch shares every edge between its adjacent triangles. */
  grid(nx: number, ny: number, point: (i: number, j: number) => [Point, Pigment, number], type: Finish) {
    const start = this.length;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const [p, color, ao] = point(i, j);
      this.coords.push(...p);
      this.ink(color, type, ao);
      this.normals.push(0, 0, 0);
      if (i && j) {
        const d = start + j * (nx + 1) + i, a = d - nx - 2, b = a + 1, c = d - 1;
        this.faces.push(a, b, d, a, d, c);
      }
    }
    const p = this.coords, n = this.normals;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = 3 * (start + j * (nx + 1) + i), stride = 3 * (nx + 1);
      const a = i > 0 ? k - 3 : k, b = i < nx ? k + 3 : k;
      const c = j > 0 ? k - stride : k, d = j < ny ? k + stride : k;
      this.u.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]);
      this.v.set(p[d] - p[c], p[d + 1] - p[c + 1], p[d + 2] - p[c + 2]);
      this.normal.crossVectors(this.u, this.v).normalize().toArray(n, k);
    }
  }

  mesh(material: T.ShaderMaterial, name: string) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.coords, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('pigment', new T.Float32BufferAttribute(this.inks, 4));
    if(this.panes.length){
      while(this.panes.length < this.length * 2)this.panes.push(0,0);
      geometry.setAttribute('uv',new T.Uint8BufferAttribute(this.panes,2,true));
    }
    if(this.detail.length) {
      geometry.userData.basicCount = this.faces.length;
      geometry.computeBoundingBox();
      geometry.setIndex(this.faces.concat(this.detail));
    } else geometry.setIndex(this.faces);
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name;
    return mesh;
  }
}
