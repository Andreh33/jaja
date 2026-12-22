import type { Street } from './aceras'
import { entry, thresholdOffset } from './access'
import { edge, type Shell } from './data'
import { driveway, omitirReja } from './umbrales'

// The shutters are fitted by facades.masonry, long after the physical street
// loads. Their measured clear spans live in the cadastral frame, so neither
// streaming order nor mobile facade detail can change the driveway openings.
// Key = shell. Values = edge, signed distance from its midpoint in cm, width in cm.
type Shutter = [edge: number, offset: number, width: number]
const shutters: Record<number, Shutter[]> = {
  776: [[0, 399, 512], [0, -399, 512], [0, -988, 512], [0, 988, 512]],
  788: [[8, -355, 423], [8, 355, 423]],
  2827: [[7, -235, 320]],
  2918: [[4, 254, 344]],
  3188: [[1, 174, 242]],
  3246: [[1, -233, 317]],
  3281: [[3, 88, 492]],
  3312: [[3, -285, 284]],
  3401: [[1, 218, 298]],
  3753: [[1, 187, 258]],
  3806: [[0, -401, 516]],
  5367: [[1, 105, 578]],
  6556: [[1, 279, 362]],
  12720: [[1, -936, 477]],
  12981: [[0, -204, 280]],
  13008: [[0, -1224, 556], [0, -341, 556]],
  13009: [[3, 109, 578], [1, 1497, 578], [1, 568, 578]],
  13111: [[0, -419, 552]],
  13133: [[2, 1594, 306]],
  13250: [[1, 393, 500], [1, -393, 500]],
  13297: [[2, -549, 578], [2, 549, 578]],
  13300: [[1, 962, 494], [1, -962, 494]],
  13317: [[1, 975, 503], [1, -394, 503], [1, -975, 503]],
  13325: [[0, 713, 578]],
  13335: [[0, -435, 578]],
  13376: [[1, 1341, 524], [1, -1153, 524], [1, -322, 524]],
  13383: [[1, -416, 546], [1, -1040, 546]],
  14337: [[19, 463, 578], [19, 1181, 578]],
  14341: [[0, -536, 578], [0, 536, 578]],
  14347: [[0, -462, 578], [0, 462, 578], [0, 1179, 578]],
  14348: [[2, 464, 578], [2, 1185, 578]],
  14349: [[2, 466, 578], [2, 1189, 578]],
  14972: [[1, 294, 302]],
  14981: [[5, 472, 578]],
  15040: [[0, -482, 578]],
  15787: [[3, 279, 273], [3, -279, 273]],
  15790: [[5, -360, 434]],
  15798: [[1, -288, 290]],
  15809: [[1, 425, 565], [1, -425, 565]],
  16828: [[2, -532, 578], [2, 532, 578]],
  16918: [[3, 167, 233]],
  18087: [[1, -361, 578]],
  18286: [[4, 577, 578], [4, -577, 578]],
  18542: [[6, -2091, 578], [6, -766, 578], [6, 766, 578], [6, 2091, 578]],
  18806: [[7, -824, 578], [7, 824, 578], [7, 2262, 578]],
  18836: [[2, 427, 568]],
  18837: [[2, -427, 568]],
  18855: [[2, 229, 312]],
  19007: [[10, 174, 242]],
  19085: [[1, -386, 362]],
}

export function approachDepth(id: number) {
  return shutters[id] ? 18 : 3
}

// Project only the observed facade on its own side of the road. Opposite
// railings and perpendicular streets must keep their independent layout.
const clearFronts = [
  [2893.91, -1139.49, 2888.02, -1129.04],
  [2825.04, -1015.26, 2817.31, -1001.25],
  [3046.97, 588.28, 3046.6, 580.38],
  [2864.83, 1278.56, 2866.4, 1286.69],
  [3194.83, 588.88, 3195.27, 594.16],
  [3285.83, -350.15, 3284.04, -343.94],
  [3458.43, -442.23, 3448.43, -440.93],
  [3242.09, -962.52, 3237.17, -954.06],
]

// Both regional crossing decks, their sloped approaches and the adjacent
// express track. A railing may sit on the right kerb but inside the train path.
function levelCrossing(x: number, z: number) {
  if (z < -1311 || z > -1287) return false
  return Math.abs(x - 4436.12) < 8.3 || Math.abs(x - 4538.46) < 13
}

type Opening = [begin: number, end: number]
type Front = { x: number; z: number; yaw: number }
const { abs, sin, cos, min, max } = Math

export function kerbOpenings(
  s: Street, ox: number, oz: number, side: number, guard: boolean,
  plots: Shell[], name: string,
) {
  const { dx, dz, length, row } = s
  const windows: Opening[] = []
  function cut(t: number, half: number) {
    if (t + half > 0 && t - half < length) windows.push([t-half, t+half])
  }
  function project(f: Front, offset: number, half: number, door: boolean) {
    const c = cos(f.yaw), d = sin(f.yaw)
    const dot = dx*c - dz*d
    if (dot * side > (door ? -.91 : -.83)) return
    const x = f.x - ox + offset*c, z = f.z - oz - offset*d
    const across = (z*dx - x*dz) * side
    const end = across - half * abs(dx*d + dz*c)
    const clearance = end - .04*abs(dot) - (guard ? .1105 : .0495)
    if (across <= 0 || (door ? clearance > 4.15 : across > 17.1 * abs(dot))) return
    // Intersect the actual door normal with this kerb, not the centreline.
    const t = (x*c - z*d) / dot
    // Account for the player's 32 cm radius even when only the end post
    // intrudes into the approach, leaving the central ray unobstructed.
    cut(t, (door ? max(1.09, half + .33) : half + .26) / abs(dot))
  }
  for (const plot of plots) {
    const opening = entry(plot)
    if (opening) project(opening, thresholdOffset(plot[4]), opening.half, true)
    const bays = shutters[plot[4]]
    if (bays) for (const [i, offset, width] of bays) {
      project(edge(plot, i, (i+1) % plot[5][0]), offset*.01, width*.005, false)
    }
  }
  const lowered = driveway(row,side)
  if (lowered) windows.push([lowered[0]-.42, lowered[1]+.42])
  for (const [x,z,u,v] of clearFronts) {
    const distance = ((z-oz)*dx - (x-ox)*dz) * side
    if (distance < 0 || distance > 10 || abs((v-z)*dx-(u-x)*dz) > 2.2) continue
    const a = (x-ox)*dx + (z-oz)*dz, b = (u-ox)*dx + (v-oz)*dz
    if (min(a,b) < length && max(a,b) > 0) windows.push([min(a,b)-.42, max(a,b)+.42])
  }
  // Park gates and the portico of the Ermita de la Inmaculada.
  if (name === 'Carretera Puebla A Lobón' && side*dx < 0 && abs(oz-1332.5) < 2) {
    for (const [x, r] of [[2917.85, 1.43], [2959, 1.46], [2971.27, 2.52]]) cut((x-ox)*dx, r)
  }

  // Match furniture.populate without constructing its city-wide list here.
  // Reserve the entire three-bollard line and both ends of a road bench.
  const lampSide = (row[0]+row[3]) % 2 ? 1 : -1
  if (side === lampSide) cut(.44*length, .86)
  const hash = (Math.imul(row[0]^row[3], 103123) ^ Math.imul(row[1]^row[2], 732317)) >>> 0
  if (s.i >= 0 && length > 13 && (/Avenida|Ronda|Paseo/.test(name) || hash%4 === 0)) {
    if (hash%7 < 2 && side === lampSide) cut(.722*length, 2.46)
    if (hash%7 >= 2 && hash%7 < 4 && guard && side !== lampSide) cut(.691*length, 1.71)
  }
  windows.sort((a,b) => a[0]-b[0])
  return (a: number, b: number, emit: (left: number, right: number) => void) => {
    // At the service entrances and level crossings omit the complete panel.
    // Even a short return here would obstruct the ramp or a turning vehicle.
    for (let i=0; i<=4; i++) {
      const t=a+(b-a)*i*.25, x=ox+t*dx, z=oz+t*dz
      if (levelCrossing(x,z) || omitirReja(x,z)) return
    }
    let from = a
    for (const [lo, hi] of windows) {
      if (lo >= b) break
      if (hi <= from) continue
      if (lo > from) emit(from, lo)
      from = max(from, hi)
      if (from >= b) return
    }
    emit(from,b)
  }
}
