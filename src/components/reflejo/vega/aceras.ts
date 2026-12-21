import type { Batch } from './geometry'
import { field, sector, onMarket, valleyReady, type Lane, type Valley } from './data'
import { enGlorieta } from './glorietas'
import { plantBoulevard, pedestrian } from './bulevar'

// Geometry is computed only for the streamed tile. Use the same coordinates
// on either side of a tile boundary even when its neighbour isn't loaded yet.
type Point = [number, number]
type Span = [number, number]
const slabs = 0xb6aea1,
  kerb = 0xb5ab9b,
  paint = 0xe1dfd5
const roads = new WeakMap<Lane, ReturnType<typeof info>>()
export type Street = ReturnType<typeof info>
function info(row: Lane) {
  const [a, b, u, v, width, k, i, town, quiet] = row
  const x = a * 0.01,
    z = b * 0.01,
    w = width * 0.01,
    r = w * 0.5,
    length = Math.hypot(u - a, v - b) * 0.01 || 0.001
  const dx = ((u - a) * 0.01) / length,
    dz = ((v - b) * 0.01) / length,
    ext = Math.min(1.65, w * 0.31)
  const mx = (a + u) * 0.005,
    mz = (b + v) * 0.005
  return {
    row,
    x,
    z,
    dx,
    dz,
    length,
    w,
    r,
    ext,
    k,
    i,
    town,
    quiet,
    mx,
    mz,
    // Wider streets carry the wheel tracks through an intersection.
    rank: (k === 1 ? 300 : k === 0 ? 200 : k === 2 ? 100 : 0) + w,
    left: Math.min(x, u * 0.01) - r - ext,
    right: Math.max(x, u * 0.01) + r + ext,
    top: Math.min(z, v * 0.01) - r - ext,
    bottom: Math.max(z, v * 0.01) + r + ext,
  }
}
function road(row: Lane) {
  let found = roads.get(row)
  if (!found) {
    found = info(row)
    roads.set(row, found)
  }
  return found
}
function higher(a: Street, b: Street) {
  if (a.rank !== b.rank) return a.rank > b.rank
  for (let i = 0; i < 9; i++) if (a.row[i] !== b.row[i]) return a.row[i] > b.row[i]
  return false
}
function near(a: Street, b: Street, pad: number) {
  return (
    b !== a &&
    a.left - pad < b.right &&
    a.right + pad > b.left &&
    a.top - pad < b.bottom &&
    a.bottom + pad > b.top
  )
}
function local(s: Street, t: number, q: number): Point {
  return [s.x + t * s.dx - q * s.dz, s.z + t * s.dz + q * s.dx]
}
// Subtract a carriageway from an adjacent polygon, retaining only the
// outside pieces. Convex pieces can be triangulated directly in Batch.
function cut(p: Point[], s: Street, out: Point[][]) {
  const { x, z, dx, dz, length, r, ext } = s
  let t0 = Infinity,
    q0 = Infinity,
    t1 = -Infinity,
    q1 = -Infinity
  for (const [u, v] of p) {
    const t = (u - x) * dx + (v - z) * dz,
      q = (v - z) * dx - (u - x) * dz
    t0 = Math.min(t0, t)
    t1 = Math.max(t1, t)
    q0 = Math.min(q0, q)
    q1 = Math.max(q1, q)
  }
  if (t1 <= -ext + 0.00001 || t0 >= length + ext - 0.00001 || q1 <= -r + 0.00001 || q0 >= r - 0.00001) {
    out.push(p)
    return
  }
  for (let i = 0; i < 4; i++) {
    const sign = i % 2 ? -1 : 1,
      nx = sign * (i < 2 ? dx : -dz),
      nz = sign * (i < 2 ? dz : dx)
    const d = i < 2 ? ext + (i ? length : 0) : r
    const remain: Point[] = [],
      outside: Point[] = []
    let a = p[p.length - 1],
      prev = (a[0] - x) * nx + (a[1] - z) * nz + d
    for (const b of p) {
      const dist = (b[0] - x) * nx + (b[1] - z) * nz + d
      if (dist < 0 !== prev < 0) {
        const t = prev / (prev - dist),
          v: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        remain.push(v)
        outside.push(v)
      }
      ;(dist < 0 ? outside : remain).push(b)
      a = b
      prev = dist
    }
    if (outside.length >= 3) out.push(outside)
    if (remain.length < 3) return
    p = remain
  }
}
function patch(
  b: Batch,
  s: Street,
  other: Street[],
  left: number,
  right: number,
  cap: number,
  height: number,
  color: number,
  map: number,
) {
  let pieces = [
    [
      local(s, -cap, left),
      local(s, -cap, right),
      local(s, s.length + cap, right),
      local(s, s.length + cap, left),
    ],
  ]
  for (const o of other) {
    const next: Point[][] = []
    for (const polygon of pieces) cut(polygon, o, next)
    pieces = next
  }
  for (const p of pieces) {
    const start = b.pts.length / 3,
      scale = map === 3 ? 2.45 : 1.75
    for (const [x, z] of p) {
      const q = (z - s.z) * s.dx - (x - s.x) * s.dz
      b.point(x, height, z, color, x / scale, z / scale, map === 3 ? map + (0.45 * q) / s.r : map)
    }
    for (let i = 2; i < p.length; i++) b.ids.push(start, start + i - 1, start + i)
  }
}
// Parametric intersection for kerbs, paint and gutters. Also works on
// diagonal crossings, near-parallel service roads and short turning lanes.
function free(s: Street, other: Street[], q: number, margin: number): Span[] {
  let parts: Span[] = [[0, s.length]]
  const [x, z] = local(s, 0, q)
  for (const o of other) {
    const t = (x - o.x) * o.dx + (z - o.z) * o.dz,
      d = (z - o.z) * o.dx - (x - o.x) * o.dz
    const a = o.dx * s.dx + o.dz * s.dz || 1e-12,
      b = o.dx * s.dz - o.dz * s.dx || 1e-12
    const i = (-o.ext - margin - t) / a,
      j = (o.length + o.ext + margin - t) / a
    const k = (-o.r - margin - d) / b,
      l = (o.r + margin - d) / b
    const lo = Math.max(Math.min(i, j), Math.min(k, l)),
      hi = Math.min(Math.max(i, j), Math.max(k, l))
    if (hi <= lo || lo >= s.length || hi <= 0) continue
    const spans: Span[] = []
    for (const [u, v] of parts) {
      if (lo > u + 0.04) spans.push([u, Math.min(v, lo)])
      if (hi < v - 0.04) spans.push([Math.max(u, hi), v])
    }
    parts = spans
  }
  return parts
}
// Plazoletas and the three main plazas already have hand-laid surfaces.
const squares = [
  [3449, -761],
  [3308, -771],
  [2976, 689],
]
function protectedAt(x: number, z: number) {
  return (
    (x - 6172) ** 2 + (z - 3040) ** 2 < 30 ** 2 ||
    onMarket(x, z) ||
    enGlorieta(x, z) ||
    squares.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 18 ** 2) ||
    valleyReady()?.plazas.some(({ at: [u, v] }) => (x - u) ** 2 + (z - v) ** 2 < 31 ** 2)
  )
}
function detail(b: Batch, s: Street, other: Street[], avenue: boolean) {
  const { x, z, dx, dz, r, length, w } = s
  const line = (a: number, c: number, q: number, width: number, y: number, color: number, map = 16) => {
    if (c - a > 0.01) b.strip(x + a * dx, z + a * dz, x + c * dx, z + c * dz, y, width, color, map, 0, 0, q)
  }
  const crossing = other.filter((o) => Math.abs(o.dx * dx + o.dz * dz) < 0.865)
  const roadSpace = free(s, crossing, 0, Math.min(r, 2.4))
  // Mark one approach, never the centre of a junction. End each zebra
  // with an ochre warning tile and a sloped cut through the kerb.
  let zebra = -1
  if (w > 3.64 && length > 12 && crossing.length) {
    const first = roadSpace[0]
    if (
      first &&
      first[0] > 0.25 &&
      first[0] < 10 &&
      first[1] - first[0] > 4.2 &&
      first[0] + 4 < length * 0.64
    ) {
      zebra = first[0] + 0.48
      const count = Math.floor((w - 0.3) / 0.93)
      for (let j = 0; j < count; j++)
        line(zebra, zebra + 2.42, (j - (count - 1) * 0.5) * 0.93, 0.484, 0.033, paint)
      line(zebra + 3.03, zebra + 3.23, -r * 0.49, r * 0.87, 0.033, paint)
    }
  }
  if ((s.k === 1 && w > 5.75) || (avenue && w > 5.5)) {
    for (const [a, c] of roadSpace) {
      const start = Math.max(a + 0.2, zebra >= 0 ? zebra + 3.61 : 0)
      if (s.k === 1)
        for (const side of [-1, 1]) line(start, c - 0.24, side * (r - 0.24), 0.106, 0.033, paint)
      // Single carriageways have centre markings. Parallel service roads
      // along Carmen Amigo have a short broken parking boundary instead.
      const parking = valleyReady()?.names[s.i]?.includes('Carmen Amigo')
      for (let t = start + 0.37; t < c - 1; t += parking ? 4.8 : 6.7)
        line(t, Math.min(c - 0.2, t + (parking ? 1.52 : 2.86)), parking ? r - 1.91 : 0, 0.098, 0.033, paint)
    }
  }
  for (const side of [-1, 1]) {
    const q = r * side
    // Only test against crossing mouths. A straight continuation meets at
    // precisely t = length, and never needs an uncurbed gap at that seam.
    const neighbors = other.filter(
      (o) => Math.abs(o.dx * dx + o.dz * dz) < 0.9975 || Math.abs((o.mx - x) * dz - (o.mz - z) * dx) > 0.22,
    )
    for (const [a, c] of free(s, neighbors, q, 0.12)) {
      if (c - a < 0.16) continue
      line(a, c, q - side * 0.036, 0.066, 0.028, 0x44403c, 6)
      function edge(start: number, end: number, low: boolean) {
        if (end - start < 0.02) return
        const l = local(s, start, q),
          m = local(s, end, q)
        const h = low ? 0.031 : 0.082
        b.wall(...l, ...m, 0.012, h - 0.008, 0x998e7f, 6, 0.45, 0.87)
        const k = b.pts.length / 3
        for (const [a, d, y] of [
          [start, 0, h - 0.008],
          [start, 0.023, h],
          [end, 0.023, h],
          [end, 0, h - 0.008],
        ]) {
          const [px, pz] = local(s, a, q + d * side)
          b.point(px, y, pz, kerb, px, pz, 6)
        }
        b.ids.push(k, k + 1, k + 2, k, k + 2, k + 3)
        if (low) {
          // Shallow slope linking the asphalt to the raised paving.
          const i = b.pts.length / 3
          for (const [a, d, y] of [
            [start, 0, h],
            [start, 0.21, 0.076],
            [end, 0.21, 0.076],
            [end, 0, h],
          ]) {
            const [px, pz] = local(s, a, q + d * side)
            b.point(px, y, pz, kerb, px, pz, 6)
          }
          b.ids.push(i, i + 1, i + 2, i, i + 2, i + 3)
          line(start, end, q + 0.47 * side, 0.5, 0.078, 0xbc8455, 6)
          for (let u = start + 0.07; u < end - 0.04; u += 0.13)
            line(u, u + 0.034, q + 0.47 * side, 0.46, 0.081, 0xd2a77a, 6)
        } else {
          line(start, end, q + 0.112 * side, 0.18, h, kerb, 6)
          line(start, end, q + 0.212 * side, 0.022, 0.079, 0x766f64, 6)
          if (avenue)
            for (let u = start + 1.12; u < end - 0.04; u += 1.17)
              line(u, u + 0.011, q + 0.105 * side, 0.188, h + 0.002, 0x776b5a)
        }
      }
      if (zebra < 0 || zebra >= c || zebra + 2.42 <= a) edge(a, c, false)
      else {
        edge(a, zebra, false)
        edge(Math.max(a, zebra), Math.min(c, zebra + 2.42), true)
        edge(zebra + 2.42, c, false)
      }
    }
  }
  return zebra
}
export function sidewalk(b: Batch, row: Lane, trees: number[][], places: Valley['places']) {
  const s = road(row),
    { k, w, r, x, z, dx, dz, length, ext, mx, mz } = s
  if (length < 0.01) return
  const data = valleyReady(),
    highway = k === 1,
    foot = k === 2,
    dirt = k === 3
  const name = data?.names[s.i] ?? ''
  if (name === 'Plaza de España (Barbaño)' && (mx-6172)**2+(mz-3040)**2 < 30**2) return
  const avenue = /Avenida|Ronda|Paseo|Bulevar/.test(name)
  const width = s.town === 2 ? 1.85 : avenue ? 15.72 : highway ? 3.77 : foot ? 3.2 : s.i < 0 ? 4.3 : 7.6
  const nearRoads: Street[] = [],
    around: Street[] = []
  if (data && !dirt) {
    const i = field(mx),
      j = field(mz)
    for (let u = i - 1; u <= i + 1; u++)
      for (let v = j - 1; v <= j + 1; v++) {
        const block = data.tiles[sector(u, v)]
        if (block)
          for (const l of block[1])
            if (l !== row) {
              const o = road(l)
              if (near(s, o, width + 2)) nearRoads.push(o)
              if (avenue && o.i === s.i && near(s, o, 21)) around.push(o)
            }
      }
  }
  const network = nearRoads.filter((o) => near(s, o, 0.4))
  const apron = ext + 0.33
  const quiet =
    !!s.quiet || protectedAt(mx, mz) || protectedAt(x, z) || protectedAt(x + dx * length, z + dz * length)
  const zebra = quiet || foot || dirt || length < 1.6 ? -1 : detail(b, s, network, avenue)
  if (!dirt) {
    // Continuous foundation fills the acute corners where two planes meet.
    b.strip(x, z, x + dx * length, z + dz * length, 0.01, w + 2 * width, slabs, 1, apron + 1.6)
    if (!quiet)
      for (const side of [-1, 1]) {
        const a = side * r,
          d = side * (r + width)
        const masks = nearRoads
        if (zebra >= 0) {
          // The crossing has a 21 cm tapered edge. Cut it out of the
          // pavement mesh too, otherwise a straight lip hides the ramp.
          const q = side * (r + 0.1)
          const [sx, sz] = local(s, zebra, q)
          const notch = { ...s, x: sx, z: sz, r: 0.11, ext: 0, length: 2.42 }
          patch(b, s, [...masks, notch], Math.min(a, d), Math.max(a, d), apron, 0.075, slabs, 1)
        } else patch(b, s, masks, Math.min(a, d), Math.max(a, d), apron, 0.075, slabs, 1)
      }
  }
  patch(
    b,
    s,
    network.filter((o) => higher(o, s)),
    -r,
    r,
    ext,
    dirt ? 0.012 : highway ? 0.024 : foot ? 0.029 : 0.02,
    dirt ? 0xb8a17b : foot ? 0xbeb2a2 : 0x555559,
    dirt ? 14 : foot ? 8 : 3,
  )
  if (quiet || foot || dirt || length < 1.6) return
  if (avenue && data && zebra >= 0) pedestrian(b, s, nearRoads, zebra, data)
  if (data && length > 12 && w >= 4.4 && (avenue || highway) && s.town !== 2)
    plantBoulevard(b, s, nearRoads, around, trees, places, data, avenue, zebra)
}
