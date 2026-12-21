import * as T from 'three';
import { pigment } from '../pigment';
import { edge, segments, type Shell, type Lane, type Block, type Valley } from './data';
import type { Front } from './facades';
import type { structures } from '../materials';
export type Textures = Pick<ReturnType<typeof structures>, 'atlasSet' | 'wet' | 'sunset' | 'canopy'>;
export function finish({ atlasSet, wet, sunset }: Textures) {
  const paint = new T.MeshStandardMaterial({ roughness: 0.89, vertexColors: true, side: T.DoubleSide });
  paint.customProgramCacheKey = () => 'vega-piedra-2';
  paint.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      finishSheet: atlasSet.albedo,
      mapped: atlasSet.active,
      storm: wet,
      dusk: sunset,
    });
    s.vertexShader =
      'attribute vec3 surfaceRef; varying vec3 vRegion;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRegion=surfaceRef;');
    s.fragmentShader =
      pigment +
      'varying vec3 vRegion; uniform float storm; uniform float dusk;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   #include <color_fragment>
   float pattern=floor(vRegion.z+.5);
   vec3 tint=pickSurface(clamp(pattern,0.,15.),vRegion.xy);
   float lift=detailValue(clamp(pattern,0.,15.),tint);
   float road=1.-step(.4,abs(pattern-3.));
   float tiles=1.-step(.4,abs(pattern-7.));
   float stone=1.-step(.4,abs(pattern-1.));
   float nearDetail=1.-smoothstep(68.,205.,length(vViewPosition));
   float amount=pattern>=16.?0.:mapped*nearDetail;
   diffuseColor.rgb*=grainColour(clamp(pattern,0.,15.),tint,lift,amount*(.84+.37*tiles));
   diffuseColor.rgb*=1.-storm*(road*.36+stone*.21);
   if(pattern==17.)totalEmissiveRadiance+=vec3(1.,.62,.23)*(.27+3.*dusk);
   if(pattern==18.){
    vec2 p=vRegion.xy;
    vec2 cell=floor(p);
    vec2 st=fract(p);
    float field=fract(sin(dot(cell,vec2(23.62,74.07)))*1282.71);
    float rows=.6+(.75*smoothstep(-.4,.91,cos(st.x*137.1))-.35)*nearDetail;
    float path=smoothstep(.02,.025,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
    diffuseColor.rgb=mix(vec3(.35,.25,.135),mix(vec3(.19,.198,.072),vec3(.39,.268,.116),field)*(.91+.14*rows),path);
    diffuseColor.rgb*=mix(1.,.79+.41*tint.r,nearDetail);
   }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor-=storm*(.54*road+.31*stone);
   `,
        );
  };
  return paint;
}
const swatches = new Map<number, T.Color>();
const paint = (n: number) => {
  let c = swatches.get(n);
  if (!c) {
    c = new T.Color(n);
    swatches.set(n, c);
  }
  return c;
};
export class Batch {
  pts: number[] = [];
  ids: number[] = [];
  tint: number[] = [];
  uv: number[] = [];
  point(x: number, y: number, z: number, col: number, u: number, v: number, map: number, ao = 1) {
    const c = paint(col);
    this.pts.push(x, y, z);
    this.tint.push(c.r * ao, c.g * ao, c.b * ao);
    this.uv.push(u, v, map);
  }
  // Horizontal ribbons use a consistent grain across seams and junctions.
  strip(
    x: number,
    z: number,
    u: number,
    v: number,
    y: number,
    w: number,
    col: number,
    map = 16,
    start = 0,
    end = start,
    shift = 0,
  ) {
    const a = u - x,
      b = v - z,
      l = Math.hypot(a, b);
    if (l < 0.001) return;
    const i = this.pts.length / 3,
      dx = a / l,
      dz = b / l,
      h = w * 0.5,
      scale = map === 3 ? 2.45 : 1.75;
    const p = (s: number, t: number) => {
      const px = x + s * dx - t * dz,
        pz = z + s * dz + t * dx;
      this.point(px, y, pz, col, px / scale, pz / scale, map);
    };
    p(-start, shift - h);
    p(-start, shift + h);
    p(l + end, shift + h);
    p(l + end, shift - h);
    this.ids.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  wall(
    x: number,
    z: number,
    u: number,
    v: number,
    y: number,
    top: number,
    col: number,
    map = 0,
    bottom = 0.55,
    light = 1,
  ) {
    const k = this.pts.length / 3,
      l = Math.hypot(u - x, v - z) / (map === 2 ? 1.12 : 2.2);
    this.point(x, y, z, col, 0, 0, map, bottom);
    this.point(u, y, v, col, l, 0, map, bottom);
    this.point(u, top, v, col, l, (top - y) / 2, map, light);
    this.point(x, top, z, col, 0, (top - y) / 2, map, light);
    this.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  column(
    x: number,
    z: number,
    base: number,
    h: number,
    r: number,
    top: number,
    col: number,
    map = 16,
    sides = 7,
  ) {
    const i = this.pts.length / 3;
    for (let n = 0; n < sides; n++) {
      const k = i + n * 2,
        j = i + ((n + 1) % sides) * 2,
        c = Math.cos((n * Math.PI * 2) / sides),
        s = Math.sin((n * Math.PI * 2) / sides);
      this.point(x + c * r, base, z + s * r, col, c, 0, map, 0.59);
      this.point(x + c * top, base + h, z + s * top, col, c, h, map);
      this.ids.push(k, k + 1, j + 1, k, j + 1, j);
      if (n > 0 && n + 1 < sides) this.ids.push(i + 1, j + 1, k + 1);
    }
  }
  build(material: T.Material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pts, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3));
    g.setAttribute('surfaceRef', new T.Float32BufferAttribute(this.uv, 3));
    g.setIndex(this.ids);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
const lime = [0xe7dcca, 0xe3dbc7, 0xf4eadc, 0xe2cbae, 0xebe4d4, 0xe1d1b3, 0xe5ded6, 0xcda997, 0xe2cb9c];
const tile = [0xb76343, 0xa9563e, 0xb65b39, 0xbd6b49, 0x99533c];
function building(b: Batch, row: Shell) {
  const [height, kind, , , id, , xy, tri] = row;
  if (kind >= 4) return;
  const h = height / 100,
    industrial = kind === 1,
    brick = !industrial && id % 7 === 0;
  const col = industrial ? 0xbcb7aa : brick ? 0xa46249 : lime[id % lime.length];
  segments(row, (j, k) => {
    const x = xy[j * 2] * 0.01,
      z = xy[j * 2 + 1] * 0.01,
      u = xy[k * 2] * 0.01,
      v = xy[k * 2 + 1] * 0.01;
    b.wall(x, z, u, v, 0, h, col, brick ? 2 : 0, 0.51, 1.08);
  });
  for (const [j] of row[8]) {
    const face = edge(row, j, (j + 1) % row[5][0]);
    const nx = Math.sin(face.yaw),
      nz = Math.cos(face.yaw);
    const d = kind === 2 ? 6.6 : 2.7;
    b.strip(
      face.x + nz * face.w * 0.5,
      face.z - nx * face.w * 0.5,
      face.x - nz * face.w * 0.5,
      face.z + nx * face.w * 0.5,
      0.009,
      d,
      0xb6aea1,
      1,
      0.14,
      0.14,
      -d * 0.5,
    );
  }
  const roof = industrial ? 0x9a9993 : tile[id % 5];
  const start = b.pts.length / 3;
  for (let j = 0; j < xy.length; j += 2) {
    const x = xy[j] * 0.01,
      z = xy[j + 1] * 0.01;
    b.point(x, h, z, roof, x / 1.82, z / 1.82, industrial ? 11 : 7);
  }
  for (let i = 0; i < tri.length; i += 3)
    b.ids.push(start + tri[i], start + tri[i + 2], start + tri[i + 1]);
  // Raised ridge along each long, convex roof. Concave outlines and patios
  // retain the exact earcut surface so neighbouring dwellings never overlap.
  if (row[5].length === 1 && xy.length === 8 && id % 5 !== 0) {
    const x = (j: number) => xy[j * 2] * 0.01,
      z = (j: number) => xy[j * 2 + 1] * 0.01;
    const k = edge(row, 0, 1).w < edge(row, 1, 2).w ? 0 : 1;
    const a = edge(row, k, k + 1),
      c = edge(row, k + 2, (k + 3) % 4);
    const rise = Math.min(industrial ? 2 : 1.35, Math.min(a.w, c.w) * 0.17);
    const at = b.pts.length / 3;
    for (let j = 0; j < 4; j++) {
      const n = (j + k) % 4;
      b.point(x(n), h + 0.013, z(n), roof, x(n) / 1.82, z(n) / 1.82, industrial ? 11 : 7);
    }
    for (const p of [a, c])
      b.point(p.x, h + rise + 0.02, p.z, roof, p.x / 1.82, p.z / 1.82, industrial ? 11 : 7);
    for (const t of [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0]) b.ids.push(at + t);
  }
}
export function frontage(rows: Shell[], data: Valley) {
  const result: Front[] = [];
  for (const row of rows)
    for (const [i, p] of row[8]) {
      const f = edge(row, i, (i + 1) % row[5][0]);
      const branch = data.places[p]?.[6];
      if (branch) {
        const shift = (offset: number, w: number): Front => ({
          ...f,
          x: f.x + Math.cos(f.yaw) * offset,
          z: f.z - Math.sin(f.yaw) * offset,
          w,
          town: row[2],
          floors: row[3],
          kind: row[1],
          seed: row[4] * 127 + i,
        });
        if (Math.hypot(f.x - branch.x, f.z - branch.z) > Math.abs(branch.offset) + 0.15) {
          result.push({
            ...shift(0, f.w),
            project: branch.project,
            address: branch.address,
            place: data.places[p][0],
          });
          continue;
        }
        const left = (f.w - branch.span) * 0.5 + branch.offset,
          right = (f.w - branch.span) * 0.5 - branch.offset;
        if (left > 0.18) result.push(shift((left - f.w) * 0.5, left));
        if (right > 0.18) result.push(shift((f.w - right) * 0.5, right));
        result.push({
          ...shift(branch.offset, branch.span),
          project: branch.project,
          address: branch.address,
          place: data.places[p][0],
        });
        continue;
      }
      if (p === -3 && f.w > 16) {
        const dx = Math.cos(f.yaw),
          dz = -Math.sin(f.yaw),
          part = 15;
        result.push({
          ...f,
          x: f.x + part * 0.5 * dx,
          z: f.z + part * 0.5 * dz,
          w: f.w - part,
          town: row[2],
          floors: row[3],
          kind: row[1],
          seed: row[4],
        });
        f.x -= (f.w - part) * 0.5 * dx;
        f.z -= (f.w - part) * 0.5 * dz;
        f.w = part;
      }
      result.push({
        ...f,
        town: row[2],
        floors: row[3],
        kind: row[1],
        seed: row[4] * 127 + i,
        place:
          p === -4
            ? 'Torre de La Silera'
            : p === -5
              ? 'Costado del Calderón'
              : p === -2
                ? 'Torre del Marqués'
                : p === -3
                  ? 'Esquina 19/91'
                  : data.places[p]?.[0],
      });
    }
  return result;
}
function lane(b: Batch, road: Lane, trees: number[][], places: Valley['places']) {
  const [ax, az, bx, bz, width, c, , , quiet] = road;
  const x = ax * 0.01,
    z = az * 0.01,
    u = bx * 0.01,
    v = bz * 0.01,
    w = width * 0.01;
  const len = Math.hypot(x - u, z - v);
  if (len < 0.01) return;
  const foot = c === 2,
    dirt = c === 3,
    artery = c === 1;
  const ext = Math.min(1.65, w * 0.31);
  if (!dirt) {
    b.strip(x, z, u, v, 0.01, w + (artery ? 7.2 : 7.8), 0xb6aea1, 1, ext + 2);
    for (const side of [-1, 1]) {
      b.strip(x, z, u, v, 0.015, w * 0.025 + 0.045, 0x877d70, 6, ext, ext, side * (w * 0.514 + 0.04));
    }
  }
  b.strip(
    x,
    z,
    u,
    v,
    dirt ? 0.012 : artery ? 0.024 : foot ? 0.029 : 0.02,
    w,
    dirt ? 0xb8a17b : foot ? 0xbeb2a2 : 0x555559,
    dirt ? 14 : foot ? 8 : 3,
    ext,
  );
  if (quiet || foot || dirt || len < 4) return;
  const dx = (u - x) / len,
    dz = (v - z) / len;
  if (artery && width > 575) {
    for (const side of [-1, 1])
      b.strip(x, z, u, v, 0.034, 0.105, 0xe0dcd2, 16, -0.45, -0.45, side * (w * 0.5 - 0.24));
    for (let p = 1; p < len - 3.5; p += 7.72)
      b.strip(x + p * dx, z + p * dz, x + (p + 3.1) * dx, z + (p + 3.1) * dz, 0.034, 0.097, 0xe8e5de);
  }
  if (len > 13 && width > 360 && Math.abs(ax + bz) % 4 === 1) {
    for (let j = -Math.floor(w * 0.5) + 1; j <= Math.floor(w * 0.5) - 1; j++) {
      b.strip(
        x + dx * 3.1,
        z + dz * 3.1,
        x + dx * 5.15,
        z + dz * 5.15,
        0.036,
        0.486,
        0xe7e2d9,
        16,
        0,
        0,
        j,
      );
    }
  }
  if (len > 13 && width >= 440) {
    const side = (ax + bz) % 2 ? 1 : -1;
    const px = x + 0.44 * (u - x) - side * dz * (0.5 * w + 0.47),
      pz = z + 0.44 * (v - z) + side * dx * (0.5 * w + 0.47);
    if (places.some(([, , x, z]) => (x - px) ** 2 + (z - pz) ** 2 < 169)) return;
    b.column(px, pz, 0, 0.49, 0.136, 0.107, 0x283330);
    b.column(px, pz, 0.47, 3.54, 0.071, 0.044, 0x384343);
    b.column(px, pz, 4.01, 0.26, 0.095, 0.189, 0xffdc98, 17);
    b.column(px, pz, 4.27, 0.14, 0.205, 0.048, 0x233434);
    if (artery && width > 500) {
      const tx = x + 0.58 * (u - x) + side * dz * (w * 0.5 + 1),
        tz = z + 0.58 * (v - z) - side * dx * (w * 0.5 + 1);
      if (tx > 350) {
        b.column(tx, tz, 0, 2.7, 0.135, 0.091, 0x73513a, 12);
        trees.push([tx, tz, 3.1 + (Math.abs(bz) % 7) * 0.115]);
      }
    }
  }
}
export function fabric([buildings, lanes]: Block, mat: T.Material, places: Valley['places']) {
  const b = new Batch(),
    trees: number[][] = [];
  for (const shell of buildings) building(b, shell);
  for (const road of lanes) lane(b, road, trees, places);
  return { body: b.build(mat), trees };
}
