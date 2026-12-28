import * as T from 'three'
import type { Ground } from '../ground'
import type { Part } from '../city'
import { field, sector, onMarket, type Valley, type Shell, type Lane } from './data'
export type Furniture = {
  lamps: { points: T.Vector3[]; version: number }
  focus: (x: number, z: number) => void
  update: (x: number, z: number, time: number, dusk: number) => void
  crash: (part: Part, point: T.Vector3, radius: number, energy: number) => number[]
  sync: (broken: ReadonlySet<number>) => void
  dispose: () => void
}
import { enGlorieta } from './glorietas'
import { cabrillasLevel } from './cabrillas-lecho'
import { pozoLevel } from './pozoquebrao'
import { replacesFurniture } from './colon-plano'
import { omitirReja } from './umbrales'
import { Yard } from './puebla'
import { furnitureSurvey } from './replanteo'

const first = 25000,
  limit = 32768
type Kind = 'column' | 'lantern' | 'bollard' | 'bin' | 'bench' | 'wall'
const sizes: Record<Kind, [number, number, number]> = {
  column: [0.276, 5.63, 0.276],
  lantern: [0.304, 4.59, 0.304],
  bollard: [0.198, 0.782, 0.198],
  bin: [0.519, 0.971, 0.519],
  bench: [1.806, 0.88, 0.647],
  wall: [1.71, 0.995, 0.328],
}
type Spot = { x: number; z: number; yaw: number; kind: Kind; id: number }
const solidRange=66
type VisitSpot=(x:number,z:number,yaw:number,w:number,d:number)=>void
type Ahead=(x:number,z:number,reach:number,visit:VisitSpot)=>void
const plansAhead=new WeakMap<Ground,Ahead>()

// A reserved walk can reach the next block before its colliders load.
// Share the actual filtered buckets and current damage state. No second
// furniture plan, fixtures, or per-frame updates for remote pavements.
export function furnitureAhead(ground:Ground,x:number,z:number,reach:number,visit:VisitSpot){
  plansAhead.get(ground)?.(x,z,reach,visit)
}
type Cell = { buildings: Shell[]; lanes: Lane[]; points: number[][] }
const ix = (x: number) => Math.floor(x / 20)
function projection(px: number, pz: number, a: number, b: number, u: number, v: number) {
  const x = u - a,
    z = v - b
  const t = Math.max(0, Math.min(1, ((px - a) * x + (pz - b) * z) / (x * x + z * z || 1)))
  return (px - a - t * x) ** 2 + (pz - b - t * z) ** 2
}
function nearPlot(row: Shell, x: number, z: number, r: number) {
  const p = row[6]
  let start = 0,
    hit = false
  for (const end of row[5]) {
    for (let i = start, j = end - 1; i < end; j = i++) {
      const a = p[2 * j],
        b = p[2 * j + 1],
        u = p[2 * i],
        v = p[2 * i + 1]
      if (projection(x, z, a, b, u, v) < r * r) return true
      if (b > z !== v > z && x < a + ((u - a) * (z - b)) / (v - b)) hit = !hit
    }
    start = end
  }
  return hit
}

// Preflight the two towns once. A lookup grid in metres keeps the exact tests
// local to a candidate. Nothing here depends on which area was streamed first.
export function furniturePlan(valley: Valley) {
  const data = furnitureSurvey(valley)
  const cells = new Map<number, Cell>(),
    lanes: Lane[] = []
  function cell(i: number, j: number) {
    const key = i * 4096 + j
    let c = cells.get(key)
    if (!c) {
      c = { buildings: [], lanes: [], points: [] }
      cells.set(key, c)
    }
    return c
  }
  function protect(x: number, z: number, r: number) {
    const p = [x, z, r]
    for (let i = ix(x - r - 1); i <= ix(x + r + 1); i++)
      for (let j = ix(z - r - 1); j <= ix(z + r + 1); j++) cell(i, j).points.push(p)
  }
  for (const [, , x, z, , , branch] of data.places) {
    protect(x, z, 13)
    if (branch) protect(branch.x, branch.z, Math.max(9, branch.span * 0.61 + 2))
  }
  for (const [, , x, z] of data.streets) protect(x, z, 2.1)
  for (const p of data.plazas) protect(...p.at, 39)
  for (const [x, z] of [
    [3449, -761],
    [3308, -771],
    [2976, 689],
  ])
    protect(x, z, 22)
  const keys = Object.keys(data.tiles)
    .map(Number)
    .sort((a, b) => a - b)
  const eligible: Lane[] = []
  for (const id of keys) {
    const block = data.tiles[id]
    for (const road of block[1]) {
      const [a, b, u, v, w, k, , town, quiet] = road
      if (town === 2 || k > 1) continue
      lanes.push(road)
      if (quiet || w < 440 || (u - a) ** 2 + (v - b) ** 2 <= 1300 ** 2) continue
      eligible.push(road)
      if (k === 1 && w > 500) {
        const length = Math.hypot(u - a, v - b)
        const side = (a + v) % 2 ? 1 : -1
        protect(
          (a + 0.58 * (u - a)) * 0.01 + ((side * (v - b)) / length) * (0.005 * w + 1),
          (b + 0.58 * (v - b)) * 0.01 - ((side * (u - a)) / length) * (0.005 * w + 1),
          0.64,
        )
      }
    }
  }
  for (const [a, b, u, v] of eligible) {
    const x = (a + u) / 200,
      z = (b + v) / 200
    for (let i = ix(x - 15); i <= ix(x + 15); i++) for (let j = ix(z - 15); j <= ix(z + 15); j++) cell(i, j)
  }
  for (const road of lanes) {
    const [a, b, u, v, w] = road,
      r = w * 0.005 + 1.5
    for (let i = ix(Math.min(a, u) * 0.01 - r); i <= ix(Math.max(a, u) * 0.01 + r); i++)
      for (let j = ix(Math.min(b, v) * 0.01 - r); j <= ix(Math.max(b, v) * 0.01 + r); j++)
        cells.get(i * 4096 + j)?.lanes.push(road)
  }
  for (const key of keys)
    for (const plot of data.tiles[key][0]) {
      const ring = plot[6]
      let x = Infinity,
        z = Infinity,
        u = -Infinity,
        v = -Infinity
      for (let i = 0; i < ring.length; i += 2) {
        x = Math.min(x, ring[i])
        z = Math.min(z, ring[i + 1])
        u = Math.max(u, ring[i])
        v = Math.max(v, ring[i + 1])
      }
      for (let i = ix(x * 0.01 - 3); i <= ix(u * 0.01 + 3); i++)
        for (let j = ix(z * 0.01 - 3); j <= ix(v * 0.01 + 3); j++)
          cells.get(i * 4096 + j)?.buildings.push(plot)
    }
  function clear(x: number, z: number, r: number) {
    if (x <= 352 || x >= 11996 || z < -14996 || z > 5396 || onMarket(x, z) || enGlorieta(x, z)) return false
    const c = cells.get(ix(x) * 4096 + ix(z))
    if (!c) return false
    for (const [a, b, gap] of c.points) if ((x - a) ** 2 + (z - b) ** 2 < (gap + r) ** 2) return false
    for (const [a, b, u, v, w] of c.lanes)
      if (projection(x * 100, z * 100, a, b, u, v) < (w * 0.5 + r * 100 + 10) ** 2) return false
    for (const p of c.buildings) if (nearPlot(p, x * 100, z * 100, r * 100 + 48)) return false
    return true
  }
  const list: Spot[] = []
  function populate([a, b, u, v, w, k, index]: Lane, infill: boolean) {
    const length = Math.hypot(u - a, v - b),
      dx = (u - a) / length,
      dz = (v - b) / length
    const side = (a + v) % 2 ? 1 : -1,
      hash = (Math.imul(a ^ v, 103123) ^ Math.imul(b ^ u, 732317)) >>> 0
    const name = data.names[index] ?? '',
      col = name.includes('Colón')
    const avenue = col || /Avenida|Ronda|Paseo/.test(name)
    function add(kind: Kind, t: number, offset: number, sign: number) {
      const across = sign * (w * 0.005 + offset)
      const x = (a + (u - a) * t) * 0.01 - across * dz,
        z = (b + (v - b) * t) * 0.01 + across * dx
      const count = kind === 'wall' ? 5 : kind === 'bollard' ? 3 : 1
      const yaw = Math.atan2(-dz, dx) + (sign === 1 ? Math.PI : 0)
      const r = kind === 'bench' ? 1 : kind === 'wall' ? 0.92 : sizes[kind][0] * 0.5
      if (list.length + count + first > limit) return false
      for (let i = 0; i < count; i++) {
        const d = (i - (count - 1) * 0.5) * (kind === 'wall' ? 1.72 : 1.55)
        if (!clear(x + d * dx, z + d * dz, r)) return false
        if (kind === 'wall' && !clear(x + d * dx - sign * 2.7 * dz, z + d * dz + sign * 2.7 * dx, r))
          return false
      }
      for (let i = 0; i < count; i++) {
        const d = (i - (count - 1) * 0.5) * (kind === 'wall' ? 1.72 : 1.55)
        const px = x + d * dx,
          pz = z + d * dz
        list.push({ id: first + list.length, kind, x: px, z: pz, yaw })
        protect(px, pz, kind === 'wall' ? 1.04 : kind === 'bench' ? 1.25 : kind === 'bollard' ? 0.56 : 1.98)
      }
      return true
    }
    if (infill) {
      // The crossing in aceras.ts occupies the start of a lane. Use the
      // other end for short runs of bollards, and leave the ramp unobstructed.
      if (index < 0 || k !== 0 || length < 1850) return
      if (hash % 9 < 2 && length > 2320) add('bollard', 1 - 595 / length, 0.47, -side)
      else if (avenue || hash % 9 === 2) add('bench', 0.58, 1.43, -side)
      else add('bin', 1 - 477 / length, 0.61, -side)
      return
    }
    add(k === 1 || avenue ? 'column' : 'lantern', 0.44, 0.47, side)
    if ((col || (avenue && hash % 3 === 0)) && length > 1540) add('wall', 0.53, 3.051, -side)
    if (index < 0) return
    if (avenue || hash % 4 === 0) {
      if (hash % 7 < 2) add('bollard', 0.722, 0.52, side)
      else if (hash % 7 < 4) add('bench', 0.691, 1.52, -side)
      else add('bin', 0.679, 0.69, side)
    }
  }
  // The damage protocol addresses individual objects by insertion order.
  // Append in a spatially mixed order so neither town consumes all spare IDs.
  for (const lane of eligible) {
    if (list.length + first >= limit) break
    populate(lane, false)
  }
  const priority = ([a, b, u, v]: Lane) => (Math.imul(a ^ v, 103123) ^ Math.imul(b ^ u, 732317)) >>> 0
  eligible.sort((a, b) => priority(a) - priority(b))
  for (const lane of eligible) {
    if (first + list.length >= limit - 32) break
    populate(lane, true)
  }
  // The Ronda del Valle bench and curved lamp belong between doors. Apply
  // their offsets after allocation so the damage IDs of both towns stay fixed.
  for(const [id,d] of [[27474,-2.96],[27475,4.442]]){
    const spot=list[id-first]
    if(!spot || Math.hypot(spot.x-3142.22,spot.z+816.95)>14)continue
    spot.x+=Math.cos(spot.yaw)*d
    spot.z-=Math.sin(spot.yaw)*d
  }
  // Follow the east kerb on Huerta de los Frailes after moving its corner.
  const huerta = list[28628 - first]
  if (data !== valley && huerta && Math.hypot(huerta.x-3567.41,huerta.z+662.30)<.1) {
    huerta.x = 3568.9
    huerta.z = -663.42
    huerta.yaw = -1.0955
  }
  // Give the returning circular enough room for its front overhang.
  const bin = list[27040-first]
  if(data!==valley && bin && Math.hypot(bin.x-2988.51,bin.z+645.28)<.1){
    bin.x=2987.81
    bin.z=-645.92
  }
  return list
}

const iron = 0x303c40,
  zinc = 0x878e8f,
  bronze = 0xb48b51,
  steel = 0x5c686b,
  shadow = 0x171f23,
  glass = 0xffe6b0
function shape(kind: Kind, mobile: boolean) {
  const f = new Yard()
  const segments = mobile ? 6 : 12
  const ring = (y: number, r: number, h: number, col: number, end = r, glow = 0) =>
    f.rod([0, y, 0], [0, y + h, 0], r, col, glow, end, segments)
  const sides = [-1, 1]
  if (kind === 'column' || kind === 'lantern') {
    // Fluted cast base, service door, tapered shaft and cable clamp.
    ring(0, 0.155, 0.069, iron)
    ring(0.068, 0.145, 0.372, steel, 0.108)
    ring(0.44, 0.131, 0.082, iron, 0.121)
    ring(0.521, 0.119, 0.172, steel, 0.081)
    ring(0.69, 0.083, 0.061, bronze)
    f.box(0, 0.262, 0.111, 0.098, 0.225, 0.025, iron)
    f.box(0, 0.314, 0.126, 0.017, 0.024, 0.01, zinc)
    for (const i of sides)
      for (const j of sides) f.rod([i * 0.098, 0.055, j * 0.098], [i * 0.098, 0.092, j * 0.098], 0.017, zinc)
    if (kind === 'column') {
      ring(0.75, 0.077, 4.632, steel, 0.054)
      f.rod([0, 5.298, 0], [0, 5.562, 0.477], 0.057, zinc, 0, 0.052)
      f.rod([0, 5.562, 0.477], [0, 5.574, 1.083], 0.052, zinc, 0, 0.041)
      f.rod([0, 5.545, 0.768], [0, 5.572, 0.914], 0.069, iron)
      f.box(0, 5.559, 1.267, 0.319, 0.136, 0.742, iron)
      f.box(0, 5.515, 1.266, 0.326, 0.032, 0.751, zinc)
      f.box(0, 5.475, 1.367, 0.259, 0.055, 0.468, glass, 1)
      for (let i = 0; i < 6; i++) f.box(0, 5.63, 1.064 + i * 0.077, 0.25, 0.033, 0.026, steel)
    } else {
      ring(0.75, 0.078, 2.841, iron, 0.05)
      ring(3.59, 0.103, 0.071, bronze, 0.09)
      ring(3.66, 0.08, 0.23, iron, 0.147)
      ring(3.89, 0.155, 0.366, glass, 0.22, 1)
      ring(4.255, 0.258, 0.06, iron)
      ring(4.313, 0.224, 0.165, steel, 0.057)
      ring(4.476, 0.046, 0.104, bronze, 0.016)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        f.rod(
          [Math.cos(a) * 0.161, 3.874, Math.sin(a) * 0.161],
          [Math.cos(a) * 0.23, 4.284, Math.sin(a) * 0.23],
          0.012,
          iron,
          0,
          0.013,
          4,
        )
      }
    }
  } else if (kind === 'bollard') {
    ring(0, 0.104, 0.062, iron)
    ring(0.061, 0.084, 0.546, steel, 0.069)
    ring(0.604, 0.084, 0.046, 0xe9e5d6)
    ring(0.647, 0.083, 0.037, bronze)
    ring(0.684, 0.084, 0.064, iron, 0.079)
    ring(0.745, 0.08, 0.047, zinc, 0.042)
  } else if (kind === 'bin') {
    ring(0.061, 0.189, 0.635, iron, 0.232)
    ring(0.672, 0.226, 0.025, shadow)
    ring(0.69, 0.243, 0.027, zinc)
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7
      f.rod(
        [0.188 * Math.sin(a), 0.118, 0.188 * Math.cos(a)],
        [0.219 * Math.sin(a), 0.645, 0.219 * Math.cos(a)],
        0.023,
        steel,
        0,
        0.023,
        4,
      )
    }
    ring(0.865, 0.259, 0.093, steel, 0.215)
    for (const s of sides) f.box(0.233 * s, 0.49, 0, 0.045, 0.969, 0.081, iron)
    f.box(0, 0.505, 0.227, 0.162, 0.126, 0.028, 0x307455)
    f.box(0, 0.513, 0.245, 0.061, 0.056, 0.013, 0xf5ecd1)
    f.box(0, 0.549, 0.245, 0.071, 0.009, 0.013, 0xf5ecd1)
    for (let j = -1; j < 2; j++) f.box(j * 0.014, 0.514, 0.253, 0.005, 0.041, 0.002, 0x317858)
  } else if (kind === 'bench') {
    for (const s of sides) {
      const x = s * 0.698
      f.rod([x, 0.034, -0.25], [x, 0.414, -0.189], 0.057, iron)
      f.rod([x, 0.034, 0.274], [x, 0.414, 0.167], 0.056, iron)
      f.box(x, 0.409, 0, 0.112, 0.081, 0.651, iron)
      f.box(x, 0.046, -0.25, 0.148, 0.019, 0.14, iron)
      f.box(x, 0.046, 0.272, 0.148, 0.019, 0.14, iron)
      f.rod([x, 0.322, -0.206], [x, 0.879, -0.312], 0.041, iron)
      f.rod([x, 0.437, 0.193], [x, 0.654, 0.171], 0.037, iron)
      f.rod([x, 0.654, 0.171], [x, 0.661, -0.24], 0.036, iron)
    }
    for (let i = 0; i < 5; i++) {
      f.box(0, 0.458, -0.15 + i * 0.104, 1.8, 0.051, 0.097, i % 2 ? 0xa35e37 : 0xb17449)
      if (i < 3) {
        f.box(0, 0.548 + 0.126 * i, -0.192 - i * 0.023, 1.793, 0.112, 0.054, 0x96603b)
        if (!mobile)
          for (const x of [-0.698, 0.698])
            f.rod(
              [x, 0.548 + 0.126 * i, -0.167 - i * 0.023],
              [x, 0.548 + 0.126 * i, -0.158 - i * 0.023],
              0.014,
              zinc,
            )
      }
    }
  } else {
    f.box(0, 0.126, 0, 1.704, 0.249, 0.318, 0x978c77)
    for (let i = 0; i < 5; i++) {
      f.box(0, 0.316 + i * 0.13, 0, 1.703, 0.128, 0.249, i % 2 ? 0xb8755b : 0xae674c)
      for (let j = 0; j < 4; j++)
        f.box(-0.755 + 0.412 * j + 0.197 * (i % 2), 0.318 + i * 0.13, 0, 0.012, 0.122, 0.254, 0xe2cdb0)
    }
    f.box(0, 0.919, 0, 1.711, 0.077, 0.323, 0xddcdb3)
    for (let i = 0; i < 5; i++) f.box(0, 0.251 + i * 0.13, 0, 1.7, 0.009, 0.252, 0xe8cda7)
    f.box(-0.727, 0.564, 0, 0.223, 0.88, 0.283, 0xceb997)
    f.box(-0.727, 0.999, 0, 0.265, 0.083, 0.352, 0xf0e3ca)
  }
  return f.finish()
}

function splinters() {
  const f = new Yard()
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39,
      b = 0.115 + f.random() * 0.758
    f.place(Math.sin(a) * b, Math.cos(a) * b, a * 0.41)
    f.box(
      0,
      0.056 + f.random() * 0.03,
      0,
      0.037 + f.random() * 0.139,
      0.055 + f.random() * 0.079,
      0.091 + f.random() * 0.171,
      [steel, iron, 0xbc7655, 0xd1b391][i % 4],
    )
  }
  return f.finish()
}

// A single instanced, depth-tested corona pass. Its origin is the centre
// of the diffuser (not the base of the column). Walls still hide the bulb.
function halos(root:T.Group, level:T.IUniform<number>){
  const count=512, location=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
  location.setUsage(T.DynamicDrawUsage)
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  shape.setAttribute('bulb',location)
  shape.setIndex([0,1,2,0,2,3])
  shape.instanceCount=0
  const glow=new T.ShaderMaterial({
    uniforms:{level},depthWrite:false,depthTest:true,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 bulb;
      varying vec2 at;
      varying float rangeFade, cool;
      void main(){
       vec4 eye=modelViewMatrix*vec4(bulb.xyz,1.);
       at=position.xy;cool=bulb.w;
       float d=-eye.z;
       rangeFade=(1.-smoothstep(74.,143.,d))*smoothstep(.26,2.,d);
       float size=(1.03+cool*.43)*clamp(.817+d*.013,.89,2.);
       eye.xy+=at*size;
       eye.z+=.212;
       gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:`
      varying vec2 at;
      varying float rangeFade, cool;
      uniform float level;
      void main(){
       vec2 p=at*vec2(1.,.945);
       float r2=dot(p,p);
       float bulb=exp(-r2*228.)*.96;
       float ring=exp(-r2*11.51)*.146+exp(-r2*3.1)*.059;
       float lens=exp(-abs(p.y)*79.-abs(p.x)*3.017)*.225;
       float opacity=(1.-smoothstep(.61,.984,r2))*rangeFade*level;
       vec3 amber=mix(vec3(1.,.571,.166),vec3(1.,.765,.432),cool);
       gl_FragColor=vec4((amber*(ring+lens)+bulb*mix(amber,vec3(1.),.43))*opacity,1.);
      }
    `,
  })
  const mesh=new T.Mesh(shape,glow)
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.name='Halos del alumbrado'
  mesh.renderOrder=5
  root.add(mesh)
  function apply(lamps:readonly T.Vector3[]){
    shape.instanceCount=Math.min(count,lamps.length)
    for(let i=0;i<shape.instanceCount;i++){
      const v=lamps[i]
      location.setXYZW(i,v.x,v.y,v.z,v.y>5?1:0)
    }
    location.needsUpdate=true
  }
  return {mesh,apply,dispose(){shape.dispose();glow.dispose()}}
}

type Item = Spot & { part: Part; release?: () => void }
type Instance = { mesh: T.InstancedMesh; used: number }
const plans = new WeakMap<Valley, Spot[]>()
export function furniture(scene: T.Scene, ground: Ground, data: Valley, mobile: boolean): Furniture {
  const root = new T.Group()
  root.name = 'Vegas Bajas · Mobiliario'
  scene.add(root)
  const visible = new Map<Part, Item>(),
    near: Spot[] = [],
    buckets = new Map<number, Spot[]>()
  const damaged = new Set<number>(),
    falling = new Map<number, number>()
  const dusk = { value: 0 }
  const lamps = {points: [] as T.Vector3[],version: 0}
  const halo = halos(root,dusk)
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.648 })
  material.customProgramCacheKey = () => 'vega-farolas-v2'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.streetDusk = dusk
    shader.vertexShader =
      'attribute float coat;varying float lampFace;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n lampFace=coat;')
    shader.fragmentShader =
      'varying float lampFace;uniform float streetDusk;\n' +
      shader.fragmentShader.replace(
        '#include <lights_physical_fragment>',
        `
 if(lampFace>.5){
 totalEmissiveRadiance+=vec3(1.,.72,.35)*(.38+streetDusk*5.36)*smoothstep(.42,.87,vColor.r);
 }else{metalnessFactor=.183;}
 #include <lights_physical_fragment>`,
      )
  }
  const batches = new Map<Kind | 'rubble', Instance>()
  const mat = new T.Matrix4(),
    tilt = new T.Matrix4(),
    v = new T.Vector3(),
    colour = new T.Color()
  let centerX = Infinity,
    centerZ = Infinity,
    clock = 0,
    dirty = false,
    disposed = false,
    loaded = false
  function prepare() {
    if (loaded) return
    loaded = true
    let list = plans.get(data)
    if (!list) {
      list = furniturePlan(data)
      plans.set(data, list)
    }
    // Keep the plan and all its network IDs stable. These pieces are
    // superseded by the fitted forecourt, supermarket and bridge furniture.
    for (const p of list) {
        if (replacesFurniture(p.x,p.z) || omitirReja(p.x,p.z)) continue
        // Level crossings east of Montijo. The bin at 30082 straddled a rail.
        if (p.id === 29926 || (p.id >= 30081 && p.id <= 30084)) continue
        // Calzada Romana planting bed and doorways of parcels 14869 and 18203.
        if (p.id === 26750 || p.id === 32455 || p.id === 32660) continue
        // Door 3804 and the flush garage approach on Avenida de la Paz.
        if (p.id === 26623 || (p.id >= 32504 && p.id <= 32506)) continue
        // The hand-graded road and stream replace both generic pavements.
        if (cabrillasLevel(p.x,p.z,0) !== undefined || pozoLevel(p.x,p.z) !== undefined ||
            (p.x > 2878 && p.x < 3033 && cabrillasLevel(p.x,p.z+.82,0) !== undefined)) continue
        // These three light columns stand on transversal dirt tracks.
        if (p.id === 26459 || p.id === 29766 || p.id === 30123) continue
      // Keep damage IDs stable, but do not plant old street lamps in the tracks.
      if (p.z > -1326.19 && p.z < -1281.75 && Math.abs(p.x-3446.2) < 5) continue
      // Fitted park furniture on Madroño and the planned Calzada Romana lights.
      if (p.id === 26934 || p.id === 26935) continue
      if (Math.abs(p.x-3114.25-.086*(p.z-598)) < 16.75 && Math.abs(p.z-598+.086*(p.x-3114.25)) < 41) continue
      if (p.z > 221 && p.z < 450 && p.x > 3018 && p.x < 3125) {
        const plot = (x: number, z: number, yaw: number, lo: number, hi: number, width: number) => {
          const c = Math.cos(yaw), s = Math.sin(yaw)
          const u = (p.x - x) * c - (p.z - z) * s, v = (p.x - x) * s + (p.z - z) * c
          return u > lo && u < hi && v > 0 && v < width
        }
        if (plot(3069.52,275.94,1.41199267,-31,43,18.5) || plot(3076.525,416.87,-1.90147,-17,54,11.2) ||
            (p.z < 371 && p.x < 3097.3 - (p.z - 262.35)*.202) ||
            (p.z > 375 && p.z < 434 && p.x > 3032 && p.x < 3071)) continue
      }
      const key = sector(field(p.x), field(p.z))
      const bucket = buckets.get(key)
      if (bucket) bucket.push(p)
      else buckets.set(key, [p])
    }
    plansAhead.set(ground,ahead)
  }
  function ahead(x:number,z:number,reach:number,visit:VisitSpot){
    if(reach<solidRange && (x-centerX)**2+(z-centerZ)**2<=(solidRange-reach)**2)return
    for(let i=field(x-reach);i<=field(x+reach);i++)for(let j=field(z-reach);j<=field(z+reach);j++){
      const spots=buckets.get(sector(i,j))
      if(!spots)continue
      for(const p of spots){
        if((p.x-x)**2+(p.z-z)**2>reach*reach ||
           (p.x-centerX)**2+(p.z-centerZ)**2<=solidRange**2 || damaged.has(p.id))continue
        const [w,,d]=sizes[p.kind]
        visit(p.x,p.z,p.yaw,w,d)
      }
    }
  }
  function batch(kind: Kind | 'rubble') {
    let b = batches.get(kind)
    if (!b) {
      const geo = kind === 'rubble' ? splinters() : shape(kind, mobile)
      const mesh = new T.InstancedMesh(geo, material, 256)
      mesh.castShadow = kind !== 'rubble' && !mobile
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      mesh.name = kind
      mesh.count = 0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      root.add(mesh)
      b = { mesh, used: 0 }
      batches.set(kind, b)
    }
    return b
  }
  function stamp(kind: Kind | 'rubble', light: number) {
    const b = batch(kind)
    if (b.used >= b.mesh.instanceMatrix.count) return
    b.mesh.setMatrixAt(b.used, mat)
    b.mesh.setColorAt(b.used, colour.setScalar(light))
    b.used++
  }
  function paint() {
    const changed=dirty
    if(changed)lamps.points.length=0
    for (const b of batches.values()) b.used = 0
    for (const { x, z, yaw, id, kind } of near) {
      const broken = damaged.has(id)
      const start = falling.get(id)
      mat.makeRotationY(yaw)
      let y = kind === 'bench' ? -0.015 : 0.018
      if (broken) {
        const age = start === undefined ? 1.8 : Math.max(0, clock - start)
        const t = Math.min(1, age / (kind === 'column' || kind === 'lantern' ? 1.04 : 0.56))
        const ease = Math.min(1, t * t * 1.21)
        const bounce = ease === 1 ? 0.076 * Math.sin((t - 1 / 1.1) * Math.PI * 11) : 0
        const dir = id % 2 === 0 ? 1 : -1
        if (t === 1) falling.delete(id)
        if (kind === 'wall') {
          mat.scale(v.set(1 - Math.pow(t, 3) * 0.07, 1 - 0.93 * ease, 1 + 0.32 * ease))
        } else {
          const fall = Math.PI * 0.5 * ease - bounce
          mat.multiply(kind === 'bench' ? tilt.makeRotationX(-fall) : tilt.makeRotationZ(dir * fall))
          y +=
            ease *
            (kind === 'bin'
              ? 0.253
              : kind === 'bench'
                ? 0.321
                : kind === 'bollard'
                  ? 0.089
                  : kind === 'lantern'
                    ? 0.214
                    : 0.153)
          if (kind === 'bin' || kind === 'bench') y += 0.27 * Math.sin(t * Math.PI)
        }
        mat.setPosition(x, y, z)
        stamp(kind, kind==='column'||kind==='lantern'?.351:Math.max(0.354, 1 - t * 2.7))
        mat.makeRotationY(id * 2.36)
        mat.scale(v.setScalar(0.18 + t * 0.91))
        mat.setPosition(x, 0.013 + 0.32 * Math.sin(t * Math.PI), z)
        stamp('rubble', 0.92)
      } else {
        mat.setPosition(x, y, z)
        stamp(kind, 0.916 + (id % 7) * 0.021)
        if(changed&&(kind==='column'||kind==='lantern')){
          const arm=kind==='column'?1.367:0
          lamps.points.push(new T.Vector3(x+arm*Math.sin(yaw),arm?5.462:4.091,z+arm*Math.cos(yaw)))
        }
      }
    }
    for (const { mesh, used } of batches.values()) {
      mesh.count = used
      mesh.visible = !!used
      if (used) {
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    }
    if(changed){
      halo.apply(lamps.points)
      lamps.version++
    }
    dirty = false
  }
  function unhook(item: Item) {
    item.release?.()
    item.release = undefined
    visible.delete(item.part)
  }
  function focus(x: number, z: number) {
    if (disposed || (Math.abs(x - centerX) < 8 && Math.abs(z - centerZ) < 8)) return
    centerX = x
    centerZ = z
    near.length = 0
    dirty = true
    if (x > 150) prepare()
    const sight = mobile ? 137 : 192,
      range = solidRange
    for (const item of visible.values())
      if ((item.x - x) ** 2 + (item.z - z) ** 2 > range ** 2 || damaged.has(item.id)) unhook(item)
    const reserved = new Set(Array.from(visible.values(), (v) => v.id))
    if (x < 150) {
      falling.clear()
      return
    }
    for (let i = field(x - sight); i <= field(x + sight); i++)
      for (let j = field(z - sight); j <= field(z + sight); j++) {
        const list = buckets.get(sector(i, j))
        if (!list) continue
        for (const spot of list) {
          const d = (spot.x - x) ** 2 + (spot.z - z) ** 2
          if (d > sight * sight) continue
          near.push(spot)
          if (d > range * range || damaged.has(spot.id) || reserved.has(spot.id)) continue
          const [w, h, depth] = sizes[spot.kind]
          const part: Part = {
            x: spot.x,
            z: spot.z,
            y: h * 0.5 + 0.018,
            w,
            h,
            d: depth,
            ry: spot.yaw,
            color: '#465252',
            fixed: true,
            group: 'vega-mobiliario',
            ...(spot.kind === 'bollard' ? { breakaway: 0 } : {}),
            surface: spot.kind === 'wall' ? 'brick' : spot.kind === 'bench' ? 'wood' : 'steel',
            shape: w === depth ? 'cylinder' : 'box',
          }
          const item: Item = { ...spot, part, release: ground.fixtures([part]) }
          visible.set(part, item)
        }
      }
    for (const k of falling.keys()) if (!near.some((p) => p.id === k)) falling.delete(k)
  }
  function fall(id: number) {
    if (!damaged.has(id)) {
      damaged.add(id)
      if (near.some((o) => o.id === id)) falling.set(id, clock)
    }
    dirty = true
  }
  function crash(part: Part, point: T.Vector3, radius: number, energy: number) {
    const hit = visible.get(part)
    if (!hit || disposed) return []
    const ids: number[] = []
    const reach = Math.min(3.85, Math.max(0.01, radius) * Math.min(1.48, 0.76 + energy * 0.55))
    for (const item of visible.values()) {
      if (part.breakaway !== undefined && item !== hit) continue
      if (
        item !== hit &&
        (item.x - point.x) ** 2 + (item.z - point.z) ** 2 > (reach + (item.kind === 'wall' ? 0.69 : 0)) ** 2
      )
        continue
      ids.push(item.id)
      unhook(item)
      fall(item.id)
    }
    return ids
  }
  function sync(broken: ReadonlySet<number>) {
    if (disposed) return
    let rebuild = false
    for (const id of damaged)
      if (!broken.has(id)) {
        damaged.delete(id)
        falling.delete(id)
        rebuild = true
      }
    for (const id of broken)
      if (id >= first && id < limit && !damaged.has(id)) {
        fall(id)
        rebuild = true
      }
    if (rebuild && Number.isFinite(centerX)) {
      const x = centerX
      centerX = Infinity
      focus(x, centerZ)
    }
  }
  return {
    lamps,
    focus,
    crash,
    sync,
    update(x, z, time, night) {
      if (disposed) return
      clock = time
      dusk.value = T.MathUtils.smoothstep(night,.137,.827)
      focus(x, z)
      if (dirty || falling.size) paint()
      halo.mesh.visible=dusk.value>.001&&lamps.points.length>0
    },
    dispose() {
      if (disposed) return
      disposed = true
      root.removeFromParent()
      for (const item of visible.values()) unhook(item)
      for (const { mesh } of batches.values()) {
        mesh.geometry.dispose()
        mesh.dispose()
      }
      material.dispose()
      halo.dispose()
      if(plansAhead.get(ground)===ahead)plansAhead.delete(ground)
      lamps.points.length=0
      batches.clear()
      buckets.clear()
      near.length = 0
      damaged.clear()
      falling.clear()
    },
  }
}
