import { continues, nearCrossing, paintRail, railSolid, railStyle, railingPlan, type Rail } from './barandillas'
import { closures, closureSolid, paintClosure } from './cierres'
import { barrierKey } from './barriers'
import { claim, type Slice } from './masking'
import { guadianaTrack, trackBed } from './guadiana-paso'
import { roadInk } from '../road-wear'
import type { Batch } from './geometry'
import { field, sector, onMarket, valleyReady, type Lane, type Valley } from './data'
import { enGlorieta } from './glorietas'
import { plantBoulevard, pedestrian } from './bulevar'
import { driveway } from './umbrales'
import { cabezas, garageSurface, lawnAt, parkWalk, sharedSpace, stoneFrame, footStone } from './adoquines'
import { exteriorPaving, exteriorSpans, indoors, parcelsNear, type Parcel } from './deslinde'
import { originalLane } from './peatonales'
import { furnitureSurvey } from './replanteo'
import { postHeight, signPosts, streetSigns } from './senales-acceso'
import { approach, crossingPaint, crossingWidth, drains, skew, stopMark, tactile } from './pasos'

// Geometry is computed only for the streamed tile. Use the same coordinates
// on either side of a tile boundary even when its neighbour isn't loaded yet.
type Point = [number, number]
type Span = [number, number]
const slabs = 0xb6aea1,
  kerb = 0xb5ab9b,
  paint = 0xe1dfd5
const roads = new WeakMap<Lane, ReturnType<typeof info>>()
export type Street = ReturnType<typeof info>
type Mask = Pick<Street,'x'|'z'|'dx'|'dz'|'length'|'ext'|'r'>
function info(row: Lane) {
  const [a, b, u, v, width, k, i, town, quiet] = row
  // Fit the painted edges between the measured walls. The IGN centre
  // line and the traffic graph remain continuous through the junction.
  const site=approach(row), shift=site?.shift??0
  const w = site?.width ?? width * 0.01,
    r = w * 0.5,
    length = Math.hypot(u - a, v - b) * 0.01 || 0.001
  const dx = ((u - a) * 0.01) / length,
    dz = ((v - b) * 0.01) / length,
    x = a * 0.01 - shift * dz,
    z = b * 0.01 + shift * dx,
    // At Silos and Cruz the usual asphalt overrun covers the next ramp.
    ext = site?.extension ?? Math.min(1.65, w * 0.31)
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
    left: Math.min(x, u * 0.01-shift*dz) - r - ext,
    right: Math.max(x, u * 0.01-shift*dz) + r + ext,
    top: Math.min(z, v * 0.01+shift*dx) - r - ext,
    bottom: Math.max(z, v * 0.01+shift*dx) + r + ext,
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
function local(s: Mask, t: number, q: number): Point {
  return [s.x + t * s.dx - q * s.dz, s.z + t * s.dz + q * s.dx]
}
// A kerb often spans an entire cadastral segment. Follow every knot of
// the 10 m relief texture, sharing the same sections across the whole
// profile so the bevel never peels away from the riser on a slope.
function kerbProfile(b: Batch, s: Street, start: number, end: number, q: number, side: number, low: boolean) {
  const [x,z] = local(s,0,q)
  const joins = [start,end]
  function cross(origin: number, along: number) {
    const a=origin+start*along, c=origin+end*along
    for(let i=Math.floor(Math.min(a,c)/10)+1; i*10<Math.max(a,c); i++) {
      const t=(i*10-origin)/along
      if (t>start+.001 && t<end-.001) joins.push(t)
    }
  }
  cross(x,s.dx)
  cross(z,s.dz)
  joins.sort((a,b)=>a-b)
  const stations=[start]
  for(let i=1;i<joins.length;i++) {
    const a=stations[stations.length-1], length=joins[i]-a
    if(length<.0005)continue
    const n=Math.ceil(length/5)
    for(let j=1;j<=n;j++)stations.push(a+j*length/n)
  }
  function ribbon(d0:number,y0:number,d1:number,y1:number,color:number,shade=1) {
    const left=q+d0*side, right=q+d1*side
    for(let i=0;i<stations.length;i++) {
      const t=stations[i], k=b.pts.length/3, u=s.x+t*s.dx, v=s.z+t*s.dz
      b.point(u-left*s.dz,y0,v+left*s.dx,color,t/1.75,d0,6,shade)
      b.point(u-right*s.dz,y1,v+right*s.dx,color,t/1.75,d1,6)
      if(i) {
        if(side>0)b.ids.push(k-2,k-1,k+1,k-2,k+1,k)
        else b.ids.push(k-2,k+1,k-1,k-2,k,k+1)
      }
    }
  }
  ribbon(-.069,.028,-.003,.028,0x44403c)
  ribbon(0,.012,0,low ? .031 : .074,0x998e7f,.5)
  if(low) {
    const yellow=s.row[0]===295911 && s.row[1]===49567 && side>0 && start<9
    ribbon(0,.031,.21,.076,yellow?0xe7b344:approach(s.row)?.blue?paint:kerb)
  } else {
    ribbon(0,.074,.023,.082,kerb)
    ribbon(.023,.082,.201,.082,kerb)
    ribbon(.201,.079,.223,.079,0x766f64)
  }
}
// Subtract a carriageway from an adjacent polygon, retaining only the
// outside pieces. Convex pieces can be triangulated directly in Batch.
function cut(p: Point[], s: Mask, out: Point[][]) {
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
// Clip convex pieces on a shared world grid instead of independently
// halving long, thin triangles after triangulation. Edges shared by two
// patches then have coincident knots at every change of terrain grade.
function pavingGrid(pieces: Point[][]) {
  for(const axis of [0,1] as const) {
    const cells: Point[][]=[]
    for(let polygon of pieces) {
      let low=Infinity, high=-Infinity
      for(const point of polygon) {
        low=Math.min(low,point[axis])
        high=Math.max(high,point[axis])
      }
      for(let edge=5*(Math.floor((low+.0001)/5)+1);edge<high-.0001;edge+=5) {
        const left: Point[]=[], right: Point[]=[]
        let a=polygon[polygon.length-1]
        for(const b of polygon) {
          const d=a[axis]-edge,e=b[axis]-edge
          if(d*e<0) {
            const t=d/(d-e)
            const p: Point=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
            p[axis]=edge
            left.push(p)
            right.push(p)
          }
          if(e<=0)left.push(b)
          if(e>=0)right.push(b)
          a=b
        }
        if(left.length>=3)cells.push(left)
        polygon=right
      }
      if(polygon.length>=3)cells.push(polygon)
    }
    pieces=cells
  }
  return pieces
}
// Keep the lawn level with the walks. Its narrow stone edges, turf and
// neighbouring paving all bend at the same terrain samples. The other
// surface channels select unploughed meadow in the existing field shader.
const ownsGarden=(row:Lane)=>row[0]===370477 && parkWalk(row)
function hasGarden(data?:Valley){
  const {x,z,dx,dz,length}=cabezas
  const key=sector(field(x+length*.5*dx),field(z+length*.5*dz))
  return data?.tiles[key]?.[1].some(ownsGarden)
}
// OSM tree rows 1563809128 and 1563809129 mark the alignment, not
// individual trees. Estimate the spacing from the two street elevations.
// Inset the stems on the turf to keep a 3 m path on both surveyed axes.
function gardenTrees(){
  const trees=[]
  for(const [a,end,offset] of [[4.05,96.29,4.52],[4.56,97.03,-3.65]]){
    const n=Math.round((end-a)/6)
    for(let i=0;i<=n;i++){
      const seed=i*2.39996+offset
      const t=a+(end-a)*i/n+(i>0&&i<n?.16*Math.sin(seed):0)
      const [x,z]=local(cabezas,t,offset+.074*Math.cos(seed*2.1))
      trees.push({x,z,seed,r:.135+.017*Math.sin(seed*1.7)})
    }
  }
  return trees
}
// Loft a taper along the curved centreline. The section follows the limb
// tangent so an outward-growing branch retains its thickness at the elbow.
type WoodSection=[x:number,y:number,z:number,r:number]
function limb(b:Batch,path:WoodSection[],sides:number,seed:number){
  for(let i=0;i<path.length;i++){
    const [x,y,z,r]=path[i],a=path[Math.max(0,i-1)],c=path[Math.min(path.length-1,i+1)]
    const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2]
    const xy=Math.hypot(dx,dy),len=Math.hypot(xy,dz),first=b.pts.length/3
    for(let j=0;j<sides;j++){
      const u=j/sides,angle=u*2*Math.PI+seed+.059*i
      const ridge=Math.sin(4*angle+seed)
      const width=r*(1+ridge*(y<.12?.35:.074))
      const s=width*Math.sin(angle)/len, t=width*Math.cos(angle)/xy
      const shade=(.86+.155*ridge)*(y<.12?.42:y<.38?.72:y>1.8?.76:1)
      b.point(x+dy*t-dx*s*dz/xy,y-dx*t-dy*s*dz/xy,z+xy*s,0x806950,Math.cos(angle),y*.66,12,shade)
      if(i){
        const k=first+j,m=first+(j+1)%sides
        b.ids.push(k-sides,k,m,k-sides,m,m-sides)
      }
    }
  }
}
function garden(b:Batch,trees:number[][]){
  const {length,r}=cabezas
  for(const [left,right,map] of [[-r,-r+.126,6],[-r+.126,r-.126,18],[r-.126,r,6]]){
    const cells=pavingGrid([[
      local(cabezas,0,left),local(cabezas,0,right),
      local(cabezas,length,right),local(cabezas,length,left),
    ]])
    for(const p of cells){
      const start=b.pts.length/3
      for(const [x,z] of p){
        if(map===18)b.point(x,.075,z,0x809756,0,12,18)
        else b.point(x,.075,z,kerb,x/1.75,z/1.75,6)
      }
      for(let j=2;j<p.length;j++)b.ids.push(start,start+j-1,start+j)
    }
  }
  // The clipped crowns share the existing instanced leaves, wind, shadows
  // and distance culling. Only the curved wood goes into the street batch.
  const {sin,cos}=Math
  for(const {x,z,r,seed} of gardenTrees()){
    const h=1.57+.135*cos(seed*1.43),u=x+.106*sin(seed),v=z+.107*cos(seed)
    limb(b,[
      [x,.043,z,r*1.66],[x,.21,z,r*1.16],
      [x+.041*cos(seed),h*.46,z-.05*sin(seed),r],
      [u,h-.28,v,.86*r],[u,h,v,r*1.06],[u,h+.31,v,r*.69],[u,h+1.29,v,r*.13],
    ],10,seed)
    for(let j=0;j<4;j++){
      const a=seed+j*1.571+.152*sin(seed+j),dx=cos(a),dz=sin(a)
      const elbow=h+.27+.123*cos(a*3),tip=h+1.39+.29*sin(a*2+seed)
      const p=u+dx*.39,q=v+dz*.39
      limb(b,[
        [u,h-.106+j*.045,v,r*.681],[p,elbow,q,r*.492],
        [p+.372*dx-.13*dz,elbow+.45,q+.372*dz+.13*dx,.042],
        [u+1.062*dx,tip,v+1.062*dz,.011],
      ],6,a)
      limb(b,[[p,elbow,q,.043],[p+.256*dx+.192*dz,elbow+.27,q+.256*dz-.192*dx,.029],
        [p+.32*dx+.553*dz,tip-.041,q+.32*dz-.553*dx,.008]],4,a)
    }
    const size=3.12+.31*sin(seed*2.56),depth=2.94+.268*cos(seed)
    trees.push([u,v,size,h+1.567+.122*cos(seed),2.047+.17*sin(seed),depth,seed])
  }
}

function patch(
  b: Batch,
  s: Street,
  other: Mask[],
  left: number,
  right: number,
  cap: number,
  height: number,
  color: number,
  map: number,
  plots: Parcel[],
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
  // Shared slab UVs at both ends. The same bicolour courses continue on
  // the transverse pavement until they reach the two park entrances.
  if(map===footStone && parkWalk(s.row)){map=1;color=slabs}
  const frame=stoneFrame(s,map,height)
  for (const p of exteriorPaving(pavingGrid(pieces),plots)) {
    const start = b.pts.length / 3,
      scale = map === footStone ? 1 : map === 3 ? 2.45 : 1.75
    for (const [x, z] of p) {
      if(frame){
        const u=x-frame.x,v=z-frame.z
        b.point(x,height,z,color,u*frame.dx+v*frame.dz,v*frame.dx-u*frame.dz,frame.id)
        continue
      }
      const q = (z - s.z) * s.dx - (x - s.x) * s.dz
      b.point(x, height, z, color, x / scale, z / scale, map === 3 ? map + (0.45 * q) / s.r : map)
    }
    // Two distinct cadastral intersections can become the same vertex
    // after upload. Cull collapsed or inverted triangles at GPU precision.
    const ax=Math.fround(p[0][0]), az=Math.fround(p[0][1])
    let cx=Math.fround(p[1][0]), cz=Math.fround(p[1][1])
    for (let i = 2; i < p.length; i++) {
      const dx=Math.fround(p[i][0]), dz=Math.fround(p[i][1])
      if((cz-az)*(dx-ax)>(cx-ax)*(dz-az))b.ids.push(start, start + i - 1, start + i)
      cx=dx; cz=dz
    }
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
// The parish square and shrine portico use dedicated meshes, as does the
// main plaza. Keep the zero-height arrival points and the aisles clear.
function civicPaving(x:number,z:number) {
  if(x<6140||x>6385||z<2830||z>3170)return false
  for(const [cx,cz,yaw,half,back,front] of civicSites) {
    const dx=x-cx, dz=z-cz, c=Math.cos(yaw), s=Math.sin(yaw)
    if(Math.abs(dx*c-dz*s)>half)continue
    const q=dx*s+dz*c
    if(q>=back&&q<=front)return true
  }
  return false
}
const civicSites = [
  [6165.3,3139.53,2.793,15.56,-17,11.59],
  [6360.53,2855.52,-1.606,7.49,-16,8.92],
]
function protectedAt(x: number, z: number, data = valleyReady()) {
  return (
    (x - 6172) ** 2 + (z - 3040) ** 2 < 30 ** 2 ||
    onMarket(x, z) ||
    enGlorieta(x, z) ||
    squares.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 18 ** 2) ||
    data?.plazas.some(({ at: [u, v] }) => (x - u) ** 2 + (z - v) ** 2 < 31 ** 2)
  )
}
// Both legs of Cabrilla converge on the junction with El Brocense.
const cabrilla = (s: Street) => s.row[2]===295331 && s.i===363
const sanAntonio = (s: Street) => s.row[0]===372809 && s.row[1]===-59997 && s.row[2]===375047
// Pintor Murillo runs west from Silos. Thin steel posts line the wall and
// stop before the garage aprons. Stations estimated from the P76 views.
const pintorMurillo = (row:Lane) => row[0]===268869 && row[1]===96153 && row[2]===265064
const murilloPosts = (s:Street) => [
  ...[11.1,15.4,20.7,25.5,32.2,36.2].map(t=>local(s,t,s.r+.33)),
  ...[31.24,34.60].map(t=>local(s,t,-s.r-.33)),
]
function crossingSpace(s: Street, other: Street[]) {
  const { dx, dz, r, length, w } = s
  const crossing = other.filter((o) => Math.abs(o.dx * dx + o.dz * dz) < 0.865)
  const streetName = valleyReady()?.names[s.i] ?? ''
  const puente = s.row[0] === 271457 && s.row[1] === 77882
  const salmeron = streetName.includes('Salmerón') && Math.hypot(s.mx - 2984.34, s.mz + 607.43) < 23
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
      if (puente && s.i === 416) zebra = 13.39
    }
  }
  // Align the zebra and both dropped kerbs with the two Isaac Peral gates.
  if (s.row[0]===349067 && s.row[2]===352804) zebra=31
  if (s.row[0]===364698 && s.row[2]===367054) zebra=8.652
  // José Alarcón ends at the northeast corner of the hardware shop.
  if (s.row[0]===317682 && s.row[2]===315605) zebra=16.14
  // San Antonio 19. Project the covered passage onto this leg of the
  // bend. The two tactile ramps stop where the previous kerb joins.
  if(sanAntonio(s))zebra=(3726.75-s.x)*dx+(-594.95-s.z)*dz-1.21
  // Common station across the two or three carriageways, including the kerb cuts.
  if (s.i === 356 && Math.abs(s.dx) > .94) {
    for (const x of [1999, 2214, 2696]) {
      const centre = (x - s.x) / s.dx
      if (centre > 3 && centre < s.length - 3) zebra = centre - 1.21
    }
  }
  // The two approaches to China Hao use a common station for paint,
  // tactile paving, curb cuts and pedestrian signage.
  if (s.row[0]===331765 && s.row[2]===331941) zebra=4.65
  if (s.row[0]===329107 && s.row[2]===327838) zebra=24.09
  // The park's west entrance faces the approach from Calle del Parque.
  if (s.row[0]===287372 && s.row[2]===287885) zebra=25.86
  if (s.row[0]===328651 && s.row[3]===84432) zebra=5.01
  let measured=0
  // The crossing is at Silos. The approach opposite Pintor Rosales has
  // a painted kerb but no second zebra through the parking aisle.
  if(pintorMurillo(s.row))measured=5
  if(s.row[0]===264677 && s.row[2]===261413 && other.some(o=>o.row[0]===265064))zebra=-1
  if (cabrilla(s)) {
    zebra=length-7.91
    measured=8
  } else if (s.row[0]===210560 && s.row[3]===128301) {
    zebra=14.26
    measured=10
  }
  const site=approach(s.row)
  if(site?.at!==undefined)zebra=site.at
  return {zebra,roadSpace,streetName,puente,salmeron,measured,site}
}
// The San Antonio crossing begins within the preceding bend. Stop each
// notch at its kerb join or a gap appears behind the shorter ramp.
function rampStart(s:Street,zebra:number,side:number){
  return sanAntonio(s)?Math.max(zebra,side>0?.843:1.097):zebra+skew(s,side)
}
function notch(s:Street,zebra:number,side:number) {
  const start=rampStart(s,zebra,side)
  const [x,z]=local(s,start,side*(s.r+.1))
  return {...s,x,z,r:.11,ext:0,length:zebra+skew(s,side)+crossingWidth(s)-start}
}
// A lane can border several streamed sectors. Resolve its ramp once even
// if the crossing lane is mounted first or has since been unloaded.
const crossings = new WeakMap<Lane,number>()
function adjacentZebra(s:Street, data:Valley) {
  if(data.names[s.i]==='Avenida Colón' && s.k===0)return -1
  const cached=crossings.get(s.row)
  if(cached!==undefined)return cached
  const p=profile(s,data)
  const at=!p||p.quiet||p.flush ? -1 : crossingSpace(s,surroundings(s,data,p.width,false).network).zebra
  crossings.set(s.row,at)
  return at
}
// Share the actual kerb, ramp and boulevard stations with the offline
// frontage compiler. The game only loads the resulting clear spans.
export function kerbLayout(row: Lane, data: Valley) {
  const s = road(row)
  const p = profile(s, data)
  if (!p || p.quiet || p.foot || p.dirt || s.length < 1.6 || (s.k === 0 && data.names[s.i] === 'Avenida Colón')) return
  const { nearRoads, around } = surroundings(s, data, p.width, p.avenue)
  return { s, nearRoads, around, avenue: p.avenue, zebra: adjacentZebra(s, data) }
}
function detail(b: Batch, s: Street, other: Street[], avenue: boolean, plots: Parcel[]) {
  const { x, z, dx, dz, r, w } = s
  const {zebra,roadSpace,streetName,puente,salmeron,measured,site} = crossingSpace(s,other)
  // Most frontage is well beyond the road paint and both kerbs. In that
  // case avoid clipping every small joint and rib against the same walls.
  if(plots.length){
    const pad=site?.pink?1.18:.72
    const clear=exteriorSpans(plots,s,-.03,s.length+.03,-r-pad,r+pad)
    if(clear.length===1 && clear[0][0]===-.03 && clear[0][1]===s.length+.03)plots=[]
  }
  const line = (a: number, c: number, q: number, width: number, y: number, color: number, map = color === paint ? roadInk : 16) => {
    if(c-a<=.01)return
    if(!plots.length)return b.strip(x+a*dx,z+a*dz,x+c*dx,z+c*dz,y,width,color,map,0,0,q)
    for(const [u,v] of exteriorSpans(plots,s,a,c,q-width*.5,q+width*.5))
      if(v-u>.01)b.strip(x + u * dx, z + u * dz, x + v * dx, z + v * dz, y, width, color, map, 0, 0, q)
  }
  const huerta=s.row[0]===354481 && s.row[2]===356080
  const murillo=pintorMurillo(s.row)
  if(murillo){
    for(const [x,z] of murilloPosts(s)){
      b.column(x,z,.063,.078,.051,.041,0x44433f,23,7)
      b.column(x,z,.14,.735,.032,.029,0x626568,23,7)
      b.column(x,z,.873,.018,.03,.021,0x98989a,23,7)
    }
  }
  if(huerta || murillo){
    // Grates at both sides of the narrow entrance from Ramón y Cajal,
    // and at the yellow kerb by the Rosales turn.
    drains(line,r,huerta?[[4.31,-1],[4.92,1],[18.63,1]]:[[36.54,-1]])
    if(huerta)line(4.72,13.55,-r+.167,.078,.034,0xe6b446,roadInk)
  }
  if(site)crossingPaint(b,s,site,line)
  if(zebra>=0 && !site?.bars) {
    const count = measured || Math.floor((w - 0.3) / 0.93)
    const step = measured ? (w-.25)/count : .93
    for (let j = 0; j < count; j++)
      line(zebra, zebra + 2.42, (j - (count - 1) * 0.5) * step, measured ? step*.54 : .484, 0.033, paint)
    if (puente && s.i === 253) {
      // Carolina Coronado approaches the junction in decreasing station.
      stopMark(b,s,zebra-.928,-r*.5,-1)
      line(zebra - 2.118, zebra - 1.893, -r * .50, r * .911, .033, paint)
    } else line(zebra + 3.03, zebra + 3.23, -r * 0.49, r * 0.87, 0.033, paint)
  }
  if ((s.k === 1 && w > 5.75) || (avenue && w > 5.5)) {
    for (const [a, c] of roadSpace) {
      const start = Math.max(a + 0.2, zebra >= 0 ? zebra + 3.61 : 0)
      if (s.k === 1)
        for (const side of [-1, 1]) line(start, c - 0.24, side * (r - 0.24), 0.106, 0.033, paint)
      // Single carriageways have centre markings. Parallel service roads
      // along Carmen Amigo have a short broken parking boundary instead.
      const parking = streetName.includes('Carmen Amigo')
      for (let t = start + 0.37; t < c - 1; t += parking ? 4.8 : 6.7)
        line(t, Math.min(c - 0.2, t + (parking ? 1.52 : 2.86)), parking ? r - 1.91 : 0, 0.098, 0.033, paint)
    }
  }
  for (const side of [-1, 1]) {
    const q = r * side
    const crossing=zebra+skew(s,side), endCrossing=crossing+crossingWidth(s)
    // At a shallow bend, free() trims the kerb on both sides of the seam.
    // Continue a surveyed driveway across it, overlapping the bevel by 3 cm.
    const apron=driveway(s.row,side)
    const outer=q+side*.223
    const clear=(a:number,c:number)=>exteriorSpans(plots,s,a,c,Math.min(q,outer)-.069,Math.max(q,outer)+.069)
    if(apron)for(const [a,c] of clear(apron[0]===0?-.03:apron[0],apron[1]>=s.length?s.length+.03:apron[1]))
      if(c-a>.02)kerbProfile(b,s,a,c,q,side,true)
    if(apron && s.row[0]===295911 && s.row[1]===49567)
      line(apron[0],apron[1],q-.106,.113,.034,0xe5ac35,roadInk)
    // Only test against crossing mouths. A straight continuation meets at
    // precisely t = length, and never needs an uncurbed gap at that seam.
    const neighbors = other.filter((o) => !(site?.walk && o.k===2) &&
      (Math.abs(o.dx * dx + o.dz * dz) < 0.9975 || Math.abs((o.mx - x) * dz - (o.mz - z) * dx) > 0.22))
    for (const [from,to] of free(s, neighbors, q, 0.12)) for(const [a,c] of clear(from,to)){
      if (c - a < 0.16) continue
      function edge(start: number, end: number, low: boolean) {
        if (end - start < 0.02) return
        if (side===1 && s.row[0]===329107 && s.row[2]===327838 && start<7.92 && end>1.18) {
          edge(start,1.18,low)
          edge(7.92,end,low)
          return
        }
        if(!low && apron && start<apron[1] && end>apron[0]){
          edge(start,apron[0],false)
          edge(apron[1],end,false)
          return
        }
        kerbProfile(b,s,start,end,q,side,low)
        if (low) {
          const pink=site?.pink || streetName==='Calle Isaac Peral'
          line(start, end, q + 0.47 * side, 0.5, 0.078, pink?0xb8726c:0xbc8455, 6)
          if(site?.pink)tactile(line,start,end,q,side)
          else for (let u = start + 0.07; u < end - 0.04; u += 0.13)
            line(u, u + 0.034, q + 0.47 * side, 0.46, 0.081, pink?0xe09b8c:0xd2a77a, 6)
        } else {
          const h = 0.082
          // Worn yellow paint wraps over the top and down the riser.
          // Keep the crossing, dropped kerb and conflicting legs clear.
          const approach = !site?.bars && zebra >= 0 && Math.abs(start - endCrossing) < 0.04
          const gate = side>0 && (site?.feature==='rodasNorth' || site?.feature==='rodasSouth')
          const corner = (site?.feature==='sauce' && start<crossing) || site?.feature==='stop'
          if(gate || corner) {
            const from=site?.feature==='rodasNorth'?Math.max(start,s.length-3.1)
              :site?.feature==='stop'?Math.max(start,6.6):start
            const to=site?.feature==='rodasSouth'?Math.min(end,3.04):end
            if(to>from+.02){
              const p=local(s,from,q-.004*side),v=local(s,to,q-.004*side)
              line(from,to,q+.092*side,.181,h+.003,0xe5b441,6)
              b.wall(...p,...v,.027,h,0xd5a346,6,.58,.94)
            }
          }
          const wall= murillo && side<0 && end>29.7
          const observed = (salmeron && side * dx > 0) || (huerta && side>0 && start<18.39) || wall
          const paintedCorner = puente && ((s.i === 416 && side === -1) || (s.i === 253 && side === 1))
          if (!paintedCorner && end - start > 1.16 && (observed || (approach && s.i >= 0 && w >= 5))) {
            const from = wall ? Math.max(start+.16,29.7) : start + 0.16
            const to = Math.min(end - 0.18, huerta ? 18.39 : from + (observed ? 9.92 : avenue ? 4.86 : 2.86))
            for (let t = from, i = 0; t < to - 0.06; t += 1.18, i++) {
              const v = Math.min(t + (i % 3 === 1 ? 1.096 : 1.159), to)
              const tint = i % 3 === 0 ? 0xd5a346 : 0xe7b744
              line(t, v, q + 0.092 * side, 0.181, h + 0.003, tint, 6)
              const p = local(s, t, q - 0.004 * side), r = local(s, v, q - 0.004 * side)
              b.wall(...p, ...r, 0.027, h, tint, 6, 0.58, 0.94)
            }
            if(!wall)line(from, to, q - 0.154 * side, 0.107, 0.035, 0xe7b347, roadInk)
          }
          // The granitic arris is continuous. Small spalls and dark joints
          // are confined to its top, without tessellating the whole path.
          if (!avenue && end - start > 4.9) {
            for (let t = start + 1.39; t < end - 0.04; t += 2.36)
              line(t, t + 0.017, q + side * 0.094, 0.179, h + 0.001, 0x796f63)
          }
          if (avenue)
            for (let u = start + 1.12; u < end - 0.04; u += 1.17)
              line(u, u + 0.011, q + 0.105 * side, 0.188, 0.084, 0x776b5a)
        }
      }
      if (zebra < 0 || crossing >= c || endCrossing <= a) edge(a, c, false)
      else {
        edge(a, crossing, false)
        edge(Math.max(a, crossing), Math.min(c, endCrossing), true)
        edge(endCrossing, c, false)
      }
    }
  }
  return zebra
}
function profile(s: Street, data?: Valley) {
  const { k, x, z, dx, dz, length, mx, mz } = s
  if (length < 0.01) return
  const highway = k === 1,
    foot = k === 2,
    dirt = k === 3
  const name = data?.names[s.i] ?? ''
  if (name === 'Plaza de España (Barbaño)' && (mx-6172)**2+(mz-3040)**2 < 30**2) return
  const avenue = /Avenida|Ronda|Paseo|Bulevar/.test(name)
  const width = s.town === 2 ? 1.85 : avenue ? 15.72 : highway ? 3.77 : foot ? 3.2 : s.i < 0 ? 4.3 : 7.6
  const quiet = !!s.quiet || protectedAt(mx, mz, data) || protectedAt(x, z, data) ||
      protectedAt(x + dx * length, z + dz * length, data)
  const flush=sharedSpace(s.row)||!!garageSurface(s.row)
  const height=flush ? .075 : dirt ? 0.012 : highway ? 0.024 : foot ? quiet ? .029 : .075 : 0.02
  return {s,avenue,width,quiet,height,highway,foot,dirt,flush}
}
function surroundings(s:Street, data: Valley|undefined, width:number, avenue:boolean) {
  const {mx,mz,row}=s
  const nearRoads: Street[] = [],
    around: Street[] = []
  if (data && s.k!==3) {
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
  return {network, nearRoads, around}
}
// The same lane owns both geometry and collision, even across streamed
// sector boundaries and regardless of which one is requested first.
type RailPlan = { pieces: Rail[]; kept?: Rail[] }
const plans = new WeakMap<Lane, RailPlan>()
function draft(row: Lane, data: Valley, adjacent?: Street[], crossing?: number) {
  if (row[5]>1 || (row[5]===0 && data.names[row[6]]==='Avenida Colón')) return
  const cached=plans.get(row)
  if (cached) return cached
  const s=road(row), style=railStyle(s,data)
  if (!style || profile(s,data)?.quiet) return
  const other=adjacent ?? surroundings(s,data,6,false).nearRoads
  const pieces=railingPlan(s,style,data,crossing ?? adjacentZebra(s,data),q=>free(s,other,q,.96))
  const plan: RailPlan = {pieces}
  plans.set(row,plan)
  return plan
}
export function roadside(row: Lane, data: Valley, adjacent?: Street[], crossing?: number):Rail[] {
  const source=originalLane(row)
  if(source!==row)return roadside(source,furnitureSurvey(data))
  const plan=draft(row,data,adjacent,crossing)
  if (!plan) return []
  if (plan.kept) return plan.kept
  const {pieces}=plan
  // Inspect neighbours only for short fragments. Read their original plans
  // to avoid recursion and any dependence on the order sectors were mounted.
  if (!pieces.some(p=>p.length<4.25)) {
    plan.kept=pieces
    return pieces
  }
  const s=road(row), neighbours=surroundings(s,data,10,false).nearRoads
  const kept=pieces.filter(p=>{
    if (p.length>=4.25 || pieces.some(other=>continues(p,other))) return true
    if (nearCrossing(p,s,crossing ?? adjacentZebra(s,data))) return true
    for (const n of neighbours) {
      if (n.k<2 && n.length>12 && nearCrossing(p,n,adjacentZebra(n,data))) return true
      if (n.i===s.i && draft(n.row,data)?.pieces.some(other=>continues(p,other))) return true
    }
    return false
  })
  plan.kept=kept
  return kept
}
export function railFixtures(rows: Lane[], data: Valley, persistent=false) {
  const parts=rows.flatMap(row=>roadside(row,data).map((rail,i)=>{
    const part=railSolid(rail)
    if(persistent)part.breakaway=barrierKey(data,row,i)
    return part
  }))
  for(const row of rows)for(const [i,piece] of closures(originalLane(row)).entries()){
    const part=closureSolid(piece)
    if(persistent&&piece.kind!=='wall')part.breakaway=barrierKey(data,row,32+i)
    parts.push(part)
  }
  if(rows.some(ownsGarden))for(const {x,z,r} of gardenTrees())
    parts.push({x,z,w:2.24*r,d:2.24*r,h:2.32,y:1.235,shape:'cylinder',surface:'wood',color:'#806950',fixed:true})
  const murillo=rows.find(pintorMurillo)
  if(murillo)for(const [x,z] of murilloPosts(road(murillo)))
    parts.push({x,z,w:.069,d:.069,h:.82,y:.481,shape:'cylinder',surface:'steel',color:'#626568',fixed:true})
  for (const row of rows) {
    const posts=signPosts(row)
    if(posts)for (const [x,z,,,mark] of posts) {
      const h=postHeight(mark)
      parts.push({x,z,w:.09,d:.09,h,y:.075+h*.5,shape:'cylinder',surface:'steel',color:'#929594',fixed:true})
    }
  }
  return parts
}

export function sidewalk(b: Batch, row: Lane, trees: number[][], places: Valley['places'], slices?: Slice[], data=valleyReady()) {
  if(guadianaTrack(row))return trackBed(b)
  const s = road(row), spec = profile(s,data)
  if(!spec)return
  const { w, r, length, ext } = s
  const {avenue,width,quiet,height,highway,foot,dirt,flush}=spec
  const {network, nearRoads, around}=surroundings(s,data,width,avenue)
  const apron = ext + 0.33
  const fitted = data?.names[s.i]==='Avenida Colón' && s.k===0
  const cajal = row[0]===349371 && row[1]===-67580 && row[2]===353300 && row[3]===-68982
  const lawn=s.mx>3630&&s.mx<3780&&s.mz> -390&&s.mz< -180&&hasGarden(data)
  const plots=data?parcelsNear(data,s.x,s.z,row[2]*.01,row[3]*.01,r+(dirt?0:width)+apron+1.6):[]
  const zebra = quiet || cajal || flush || foot || dirt || fitted || length < 1.6 ? -1 : detail(b, s, network, avenue,plots)
  const upper:Mask[]=network.filter((o) => higher(o, s))
  if (!dirt) {
    // Keep the fill below both the visible and shadow surfaces. A single
    // long slab can otherwise overtake the asphalt on a change of grade.
    patch(b, s, lawn?[cabezas]:[], -r-width, r+width, apron+1.6, -.015, slabs, 1,plots)
    // Montijo's stone paving continues from the plaza to the bend. Retain
    // only the asphalt overrun that ties this lane into the next segment.
    if (cajal) {
      patch(b,{...s,x:row[2]*.01,z:row[3]*.01,length:ext},[],-r,r,0,height,0x555559,3,plots)
      return
    }
    if (!quiet) {
      // An intersecting street's wide pavement can otherwise fill the
      // dropped kerb from behind. Trim the same notch out of both streets.
      const masks:Mask[]=nearRoads.slice()
      if(lawn)masks.push(cabezas)
      const drivewayCut=(lane:Street)=>{
        for(const side of [-1,1]){
          const slot=driveway(lane.row,side)
          if(slot)masks.push({...notch(lane,slot[0],side),length:slot[1]-slot[0]})
        }
      }
      drivewayCut(s)
      for (const lane of nearRoads)drivewayCut(lane)
      if(s.row[0]===329107 && s.row[2]===327838)masks.push({...notch(s,1.18,1),length:6.74})
      if(data)for(const other of network) {
        if(other.k===2||other.k===3||other.w<=3.64||(other.length<=12 && !approach(other.row)?.bars))continue
        const at=adjacentZebra(other,data)
        if(at>=0){
          const left=notch(other,at,-1),right=notch(other,at,1)
          masks.push(left,right)
          // A tiled walk can continue to the lip of a surveyed crossing.
          if(foot && approach(other.row)?.walk)upper.push(left,right)
        }
      }
      for (const side of [-1, 1]) {
        const a = side * r,
          d = side * (r + width)
        if (zebra >= 0) {
          // The crossing has a 21 cm tapered edge. Cut it out of the
          // pavement mesh too, otherwise a straight lip hides the ramp.
          patch(b, s, [...masks, notch(s,zebra,side)], Math.min(a, d), Math.max(a, d), apron, 0.075, slabs, 1,plots)
        } else patch(b, s, masks, Math.min(a, d), Math.max(a, d), apron, foot?height:.075, slabs, foot?footStone:1,plots)
      }
    }
  }
  if(lawn)upper.push(cabezas)
  patch(
    b,
    s,
    upper,
    -r,
    r,
    ext,
    height,
    dirt ? 0xb8a17b : flush ? slabs : foot ? 0xbeb2a2 : 0x555559,
    dirt ? 14 : flush ? 1 : foot ? quiet ? 8 : footStone : 3,
    plots,
  )
  // The middle east segment owns the whole garden even at a tile seam.
  if(ownsGarden(row))garden(b,trees)
  if (quiet || dirt || fitted || length < 1.6) return
  if(data)streetSigns(b,row)
  // Cabrilla's steel posts are placed and collidable in cruces-puebla.
  if (data && zebra >= 0 && !cabrilla(s) && !sanAntonio(s)) {
    const site=approach(row)
    if(!site?.bars && (avenue || highway || (s.i>=0 && w>=5 && length>16)))
      pedestrian(b, s, nearRoads, zebra, data)
  }
  if (data && !foot && length > 12 && w >= 4.4 && (avenue || highway) && s.town !== 2)
    plantBoulevard(b, s, nearRoads, around, trees, places, data, avenue, zebra)
  if (data) for (const [i,rail] of roadside(row,data,nearRoads,zebra).entries()) {
    const first=b.ids.length
    paintRail(b,rail)
    if(slices)claim(slices,barrierKey(data,row,i),first,b.ids.length)
  }
  if (data) for (const [i,piece] of closures(originalLane(row)).entries()) {
    const first=b.ids.length
    paintClosure(b,piece)
    if(slices&&piece.kind!=='wall')claim(slices,barrierKey(data,row,32+i),first,b.ids.length)
  }
}

// Local support above the asphalt datum only. Call after resolving houses,
// interiors, plazas and shop entrances. No terrain samples or player state
// enter the index, so it is safe to query before a visual tile is mounted.
export function streetPaving(data: Valley) {
  const lawn=hasGarden(data)
  type Surface = NonNullable<ReturnType<typeof profile>>
  const surfaces = new WeakMap<Lane,Surface|null>()
  const cells = new Map<number,ReturnType<typeof collect>>()
  function collect(i:number,j:number) {
    const x=i*8+4,z=j*8+4, cx=field(x),cz=field(z)
    const list:Surface[]=[]
    for(let u=cx-1;u<=cx+1;u++)for(let v=cz-1;v<=cz+1;v++) {
      const lanes=data.tiles[sector(u,v)]?.[1]
      if(!lanes)continue
      for(const row of lanes) {
        let p=surfaces.get(row)
        if(p===undefined) {
          p=profile(road(row),data)??null
          surfaces.set(row,p)
        }
        if(!p)continue
        const {s}=p, a=x-s.x, b=z-s.z, t=a*s.dx+b*s.dz
        // Include the longest projection of a half-cell along any heading.
        if(t < -s.ext-6 || t > s.length+s.ext+6)continue
        if(Math.abs(b*s.dx-a*s.dz) <= s.r+(p.dirt||p.quiet?0:p.width)+5.66)list.push(p)
      }
    }
    return {list,plots:list.length?parcelsNear(data,x,z,x,z,4):[]}
  }
  return function level(x:number,z:number) {
    if(x<=350||!Number.isFinite(x+z))return 0
    if(lawn && lawnAt(x,z))return .075
    const i=Math.floor(x/8), j=Math.floor(z/8), key=i*8192+j
    let cell=cells.get(key)
    if(!cell) {
      cell=collect(i,j)
      if(cells.size>=2048)cells.delete(cells.keys().next().value!)
      cells.set(key,cell)
    }
    let lane:Surface|undefined, walk=0, ramp=0
    for(const p of cell.list) {
      const {s}=p, a=x-s.x, b=z-s.z, t=a*s.dx+b*s.dz
      if(t < -s.ext-.33 || t > s.length+s.ext+.33)continue
      const d=Math.abs(b*s.dx-a*s.dz)-s.r
      if(d<=0 && t>=-s.ext && t<=s.length+s.ext) {
        if(!lane||higher(s,lane.s))lane=p
        continue
      }
      if((lane && !lane.foot)||p.dirt||p.quiet||d<0||d>p.width)continue
      let rise=p.foot?p.height:.075
      if(d<.223 && t>=-.03 && t<=s.length+.03 && !p.foot && !p.flush && s.length>=1.6) {
        const zebra=adjacentZebra(s,data)
        const slot=driveway(s.row,b*s.dx-a*s.dz)
        if((zebra>=0 && t>=rampStart(s,zebra,b*s.dx-a*s.dz) && t<=zebra+skew(s,b*s.dx-a*s.dz)+crossingWidth(s))||
            (slot && t>=slot[0]-.001 && t<=slot[1]+.001)) {
          if(d<=.21)ramp=.031+.045*d/.21
        } else if(t>=0&&t<=s.length)rise=d<.023 ? .074+.008*d/.023 : d<.201 ? .082 : .079
      }
      walk=Math.max(walk,rise)
    }
    if(!lane&&!walk)return 0
    if(protectedAt(x,z,data)||civicPaving(x,z)||indoors(cell.plots,x,z))return 0
    if(ramp && lane?.foot && parkWalk(lane.s.row))return ramp
    return lane?.height??(ramp||walk)
  }
}
