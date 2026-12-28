import type { Batch } from './geometry'
import { marketAccess } from './umbrales'
import { roadInk } from '../road-wear'
import type { Street } from './aceras'
import { field, sector, onMarket, type Shell, type Valley } from './data'
import { enGlorieta } from './glorietas'
import { occupiedLand } from './resguardos'

const bounds = new WeakMap<Shell, number[]>()
export function nearPlot(row: Shell, x: number, z: number, r: number) {
  const xy = row[6]
  let box = bounds.get(row)
  if (!box) {
    box = [Infinity, Infinity, -Infinity, -Infinity]
    for (let i = 0; i < xy.length; i += 2) {
      box[0] = Math.min(box[0], xy[i])
      box[1] = Math.min(box[1], xy[i + 1])
      box[2] = Math.max(box[2], xy[i])
      box[3] = Math.max(box[3], xy[i + 1])
    }
    bounds.set(row, box)
  }
  if (x + r < box[0] || x - r > box[2] || z + r < box[1] || z - r > box[3]) return false
  let hit = false
  for (let i = 0, j = row[5][0] - 1; i < row[5][0]; j = i++) {
    const a = xy[j * 2],
      b = xy[j * 2 + 1],
      u = xy[i * 2],
      v = xy[i * 2 + 1],
      dx = u - a,
      dz = v - b
    if (b > z !== v > z && x < a + (dx * (z - b)) / dz) hit = !hit
    const p = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
    if ((x - a - p * dx) ** 2 + (z - b - p * dz) ** 2 < r * r) return true
  }
  return hit
}
function clear(data: Valley, places: Valley['places'], near: Street[], x: number, z: number, r: number) {
  if (x < 350 || occupiedLand(x,z,r+1.6) || onMarket(x, z) || enGlorieta(x, z)) return false
  for (const [, , u, v, , , branch] of places) {
    if ((x - u) ** 2 + (z - v) ** 2 < 11 ** 2) return false
    if (branch && (x - branch.x) ** 2 + (z - branch.z) ** 2 < (branch.span * 0.6 + 3) ** 2) return false
  }
  for (const s of near) {
    const t = (x - s.x) * s.dx + (z - s.z) * s.dz,
      q = (z - s.z) * s.dx - (x - s.x) * s.dz
    if (t > -s.ext - r && t < s.length + s.ext + r && Math.abs(q) < s.r + r) return false
    // Leave the posts, refuse bins, low garden walls and seats visible.
    if (t < -2 || t > s.length + 2 || Math.abs(q) > s.r + 5) continue
    const gap = Math.abs(q) - s.r
    if (Math.abs(t - s.length * 0.44) < 0.84 && gap < 1.38) return false
    if (Math.abs(t - s.length * 0.53) < 4.68 && Math.abs(gap - 3.05) < 0.81) return false
    if (Math.abs(t - s.length * 0.706) < 2.06 && gap < 2.1) return false
  }
  const i = field(x),
    j = field(z)
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++) {
      const block = data.tiles[sector(a, b)]
      if (block)
        for (const plot of block[0]) if (nearPlot(plot, x * 100, z * 100, r * 100 + 57)) return false
    }
  return true
}
// Shared instanced leaf geometry, with forked trunks and individual planting
// beds baked into the street. No additional materials or shadow passes.
function bed(
  b: Batch,
  trees: number[][],
  x: number,
  z: number,
  dx: number,
  dz: number,
  wide: boolean,
  seed: number,
) {
  const l = wide ? 2.36 : 0.62,
    d = wide ? 0.82 : 0.61
  const yaw = Math.atan2(-dz, dx),
    h = wide ? 0.205 : 0.124
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
  const center = b.pts.length / 3
  b.point(x, h - 0.026, z, 0x443626, x / 2, z / 2, 13, 0.4)
  // Nested rings, going clockwise around a chamfered granite surround.
  for (const [margin, y, col, map] of [
    [-0.108, h - 0.026, wide ? 0x686b37 : 0x665341, 13],
    [-0.108, h, 0x9a8d75, 6],
    [-0.005, h, 0xbfb5a3, 6],
    [0.01, h - 0.014, 0xa49982, 6],
    [0.024, 0.075, 0x70685b, 6],
    [0.03, 0.078, 0xb6aea1, 0.55],
    [wide ? 0.66 : 0.43, 0.078, 0xb6aea1, 1],
  ]) {
    const k = b.pts.length / 3
    for (const [i, j] of corners) {
      const a = l + margin,
        c = d + margin,
        bevel = Math.min(c * 0.48, wide ? 0.35 : 0.14)
      for (let n = 0; n < 2; n++) {
        const side = i * j === (n ? 1 : -1)
        const s = i * (a - (side ? bevel : 0)),
          t = j * (c - (side ? 0 : bevel)),
          u = x + s * dx - t * dz,
          v = z + s * dz + t * dx
        b.point(u, y, v, col, u / 1.75, v / 1.75, map)
      }
    }
    for (let n = 0; n < 8; n++) {
      const j = k + n,
        next = k + ((n + 1) % 8)
      if (k === center + 1) b.ids.push(center, next, j)
      else b.ids.push(j - 8, next - 8, next, j - 8, next, j)
    }
  }
  const size = (wide ? 3.96 : 3.14) + seed * 0.87
  const fork = 1.54 + seed * 0.5
  b.column(x, z, 0.075, 0.29, 0.221, 0.147, 0x5c4d39, 12, 8)
  b.column(x, z, 0.35, fork - 0.29, 0.154, 0.118, 0x826648, 12, 8)
  for (let i = 0; i < 3; i++) {
    const theta = 2.094 * i + 6 * seed
    const start = b.pts.length
    b.column(x, z, fork, 1.19 + i * 0.17, 0.106, 0.045, 0x776044, 12, 5)
    for (let k = start + 3; k < b.pts.length; k += 6) {
      b.pts[k] += Math.cos(theta) * 0.67
      b.pts[k + 2] += Math.sin(theta) * 0.67
    }
  }
  trees.push([x, z, size, 3.8 + seed * 0.63, size * (0.85 + 0.22 * seed), size * 0.94, seed * 6.28])
  if (!wide) return
  for (const side of [-1, 1]) {
    const m = 1.3 * side
    trees.push([
      x + m * dx,
      z + m * dz,
      1.51 + 0.27 * seed,
      0.52,
      0.79 + 0.13 * side,
      1.09,
      yaw + 0.11 * side,
    ])
  }
}
export function plantBoulevard(
  b: Batch,
  s: Street,
  nearby: Street[],
  parallel: Street[],
  trees: number[][],
  places: Valley['places'],
  data: Valley,
  avenue: boolean,
  zebra: number,
) {
  const { x, z, dx, dz, r, length, row } = s,
    near = [s, ...nearby]
  const name = data.names[s.i] ?? ''
  if (name.includes('Carmen Amigo') && s.mx > 2000) return
  const reserved = /Colón|Carmen Amigo|Ronda del Valle/.test(name)
  const hash = (Math.imul(row[0] ^ row[3], 723717) ^ Math.imul(row[1] ^ row[2], 139073)) >>> 0
  if(name==='Ronda del Valle' && ((row[0]===315605 && row[2]===314222) ||
      (row[0]===314222 && row[2]===312838))){
    const north=row[0]===315605
    // Narrow tree pits on either pavement. The two garage doors, domestic
    // thresholds and the corner glazing all remain visible from the street.
    for(const [t,q] of north?[[length-7.35,-4.55],[length-11.41,4.55]]:
        [[.66,4.55],[12.72,4.55],[12.72,-4.55]]){
      bed(b,trees,x+t*dx-q*dz,z+t*dz+q*dx,dx,dz,false,.18+.13*Math.cos(t*2.7))
    }
    // Each tile owns its half of the same parallel bay, down to the shared
    // centreline knot. Keep the four corners outside the garage openings.
    const a=north?length-2.236:0,c=north?length:3.231
    const line=(u:number,v:number,across:number,width:number,y:number,col:number,map:number)=>
      b.strip(x+dx*u,z+dz*u,x+dx*v,z+dz*v,y,width,col,map,0,0,-across)
    line(a,c,4.093,2.074,.089,0x646665,3)
    line(a,c,5.087,.071,.104,0xd1cdc0,roadInk)
    line(north?a:c-.074,north?a+.074:c,4.093,2.071,.104,0xd1cdc0,roadInk)
    return
  }
  if (name.includes('Colón') && s.mz > -105 && s.mz < 80 && length > 13)
    for (let i = 0, count = Math.max(1, Math.floor(length / 7.2)); i < count; i++) {
      const f = (i + 0.5) / count
      // Set-back gardens occupy the open frontage, leaving room for the
      // main pavement and the seats. Test all corners of each hedge module.
      const u = x + f * length * dx - dz * 13.4 * Math.sign(dz),
        v = z + f * length * dz + dx * 13.4 * Math.sign(dz)
      if (!clear(data, places, near, u, v, 3.8)) continue
      bed(b, trees, u, v, dx, dz, true, ((hash + f * 273) % 241) / 241)
    }
  for (const sign of [-1, 1]) {
    // Detect divided avenues from the centre lines, rather than a fixed
    // width. Only the northern (or western) carriageway owns each median.
    let distance = Infinity
    if (avenue)
      for (const o of parallel) {
        const dot = dx * o.dx + dz * o.dz
        if (Math.abs(dot) < 0.97) continue
        const t = (s.mx - o.x) * o.dx + (s.mz - o.z) * o.dz
        if (t < -1.5 || t > o.length + 1.5) continue
        const q = (((o.z - s.mz) * o.dx - (o.x - s.mx) * o.dz) / dot) * sign
        if (q > r + o.r + 2.6 && q < 18.5) distance = Math.min(distance, q)
      }
    const median = distance < Infinity
    if (median && (Math.abs(dx) > 0.7 ? dx * sign < 0 : dz * sign > 0)) continue
    if (!median && !reserved && sign < 0 !== !!(hash % 2)) continue
    const count = reserved && length > 27 ? 3 : avenue && length > 24 ? 2 : 1
    for (let j = 0; j < count; j++) {
      const t = (length * (j + 0.5)) / count
      if (zebra >= 0 && Math.abs(t - zebra - 1.21) < 4.69) continue
      const across = sign * (median ? distance * 0.5 : r + (reserved ? 1.83 : 1.55))
      const u = x + t * dx - across * dz,
        v = z + t * dz + across * dx
      if (s.i === 1 && v > 221 && v < 371 && across * dz > 0) continue
      if (marketAccess(u,v)) continue
      // The near kerb at the Ronda del Valle greengrocer has parallel bays.
      if (row[0]===326324 && row[1]===-97776 && Math.hypot(u-3242.868,v+958.483)<.15) continue
      if (!clear(data, places, near, u, v, median ? 1.82 : 1.38)) continue
      const wide =
        (median || (reserved && t > 4.5 && length - t > 4.5 && j === 0)) &&
        clear(data, places, near, u + 2 * dx, v + 2 * dz, 1.2) &&
        clear(data, places, near, u - 2 * dx, v - 2 * dz, 1.2)
      bed(b, trees, u, v, dx, dz, wide, (((hash + 137 * j + 57 * sign) >>> 0) % 241) / 241)
    }
  }
}
// S-13: the blue field and walking pictogram are world-space triangles.
// The zinc rear, rails and socket remain visible from the back of the sign.
export function pedestrian(b: Batch, s: Street, near: Street[], zebra: number, data: Valley) {
  for (const sign of [-1, 1]) {
    const t = zebra + 1.21 - sign * 1.72,
      q = sign * (s.r + 0.95)
    const x = s.x + t * s.dx - q * s.dz,
      z = s.z + t * s.dz + q * s.dx
    if (!clear(data, data.places, [s, ...near], x, z, 0.44)) continue
    crossingPanel(b,x,z,s.dx*sign,s.dz*sign)
  }
}

export function crossingPanel(b:Batch,x:number,z:number,dx:number,dz:number) {
    b.column(x, z, 0.076, 0.106, 0.093, 0.076, 0x64645f, 6, 8)
    b.column(x, z, 0.105, 2.61, 0.043, 0.039, 0x909491, 16, 8)
    function face(p: number[][], color: number, depth: number) {
      const start = b.pts.length / 3
      for (const [a, y] of p) {
        const u = x - dz * a - dx * depth,
          v = z + dx * a - dz * depth
        b.point(u, 2.46 + y, v, color, a, y, 16)
      }
      for (let i = 2; i < p.length; i++) b.ids.push(start, start + i - 1, start + i)
    }
    function box(w: number, h: number, y: number, color: number, depth: number, x = 0) {
      face(
        [
          [x - w, y - h],
          [x + w, y - h],
          [x + w, y + h],
          [x - w, y + h],
        ],
        color,
        depth,
      )
    }
    const white = 0xf8f8eb,
      blue = 0x155796,
      black = 0x182028
    box(0.339, 0.339, 0, 0x747c7a, 0.04)
    for (const h of [-0.199, 0.186]) box(0.25, 0.023, h, 0x979e99, 0.03)
    box(0.34, 0.34, 0, white, 0.049)
    box(0.323, 0.323, 0, blue, 0.052)
    face(
      [
        [-0.293, -0.247],
        [0.293, -0.247],
        [0, 0.267],
      ],
      white,
      0.055,
    )
    for (let n = -2; n <= 2; n++) box(0.033, 0.016, -0.217, black, 0.058, n * 0.099)
    face(
      [
        [0.006, 0.082],
        [0.078, 0.06],
        [0.031, -0.052],
        [-0.045, -0.042],
      ],
      black,
      0.058,
    )
    face(
      Array.from({ length: 9 }, (_, i) => [
        0.058 + 0.036 * Math.cos(i * 0.698),
        0.117 + 0.036 * Math.sin(i * 0.698),
      ]),
      black,
      0.058,
    )
    for (const f of [-1, 1]) {
      face(
        [
          [-0.035, -0.028],
          [0.027, -0.03],
          [0.123 * f + 0.023, -0.183],
          [0.123 * f - 0.025, -0.183],
        ],
        black,
        0.058,
      )
      face(
        [
          [0.023, 0.047],
          [0.036, 0.075],
          [0.111 * f + 0.021, -0.011],
          [0.105 * f + 0.012, -0.036],
        ],
        black,
        0.058,
      )
    }
}
