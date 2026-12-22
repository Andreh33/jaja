import type { Part } from '../city'
import type { Street } from './aceras'
import { nearPlot } from './bulevar'
import { approachDepth, kerbOpenings } from './barandillas-vados'
import { addresses, field, sector, type Valley, type Shell } from './data'
import type { Batch } from './geometry'

type Style = 'cross' | 'town' | 'guard'
export type Rail = {
  x: number, z: number, dx: number, dz: number, length: number,
  side: number, style: Style, ink: number,
}
type Point = [number, number, number]
const arrivals = new WeakMap<Valley, Point[]>()

// Preserve the actual gates, cycleway, bridge, taxi ranks and authored railings.
// Outside those sites, leave space at either end of each run to cross on foot.
function reserved(x: number, z: number) {
  return (x > 2993 && x < 3096 && z > 354 && z < 475) ||
    (x > 3058 && x < 3168 && z > 78 && z < 164) ||
    (x > 2755 && x < 3050 && z > 1142 && z < 1279) ||
    (x > 3158 && x < 3293 && z > 553 && z < 644) ||
    (x > 3409 && x < 3492 && z > -1377 && z < -1249) ||
    (x > 2644 && x < 2772 && z > 749 && z < 795)
}

export function railStyle(s: Street, data: Valley) {
  if (s.k > 1 || s.town > 1 || s.w < 4.3 || s.length < 7 ||
      s.mx < 1690 || s.mx > 4840 || s.mz < -2050 || s.mz > 1900) return
  const name = data.names[s.i] ?? ''
  if (s.k === 1 && s.w >= 7 && (s.i < 0 || /Roca|Torremayor|Lobón|Diseminado/.test(name))) return 'guard'
  if (name.includes('Carmen Amigo') && s.mx > 2780) return
  if (/Pizarro|Calzada Romana|Carmen Amigo|Colón|Puebla|Badajoz|Europa/.test(name)) return 'cross'
  if (s.k === 1 || /Avenida|Ronda|Paseo|Carretera|Confederación|Puerta del Sol|Calle del Parque/.test(name)) return 'town'
}

function nearby(s: Street, data: Valley) {
  let sites = arrivals.get(data)
  if (!sites) {
    sites = addresses(data).map(p => [p.x, p.z, p.id.startsWith('vega-calle-') ? 2.45 : 4.4])
    for (const p of data.places) {
      const door = p[6]
      if (door) sites.push([door.x, door.z, door.span * .5 + 2.6])
    }
    arrivals.set(data, sites)
  }
  const reach = s.length * .5 + s.r + 2.6
  const stops = sites.filter(([x,z,r]) => Math.abs(x-s.mx)<reach+r && Math.abs(z-s.mz)<reach+r)
  const plots: Shell[] = []
  // A long workshop can belong to the next sector even with its shutter
  // on this street. Include a neighbouring sector before the footprint test.
  for (let i=field(s.left)-1; i<=field(s.right)+1; i++)
    for (let j=field(s.top)-1; j<=field(s.bottom)+1; j++)
      for (const row of data.tiles[sector(i,j)]?.[0] ?? [])
        if (nearPlot(row,s.mx*100,s.mz*100,(reach+approachDepth(row[4]))*100)) plots.push(row)
  const clear = (x: number, z: number) => !reserved(x,z) &&
    !stops.some(([u,v,r]) => (x-u)**2 + (z-v)**2 < r*r) &&
    !plots.some(row => nearPlot(row,x*100,z*100,206))
  return { clear, plots }
}

export function railingPlan(s: Street, style: Style, data: Valley, zebra: number,
  spans: (q: number) => [number,number][]) {
  const { x,z,dx,dz,length,row } = s
  const plan: Rail[] = []
  const {clear,plots} = nearby(s,data)
  const seed = (Math.imul(row[0]^row[3], 732317) ^ Math.imul(row[1]^row[2], 103123)) >>> 0
  const sign = (row[0]+row[3])%2 ? 1 : -1
  const guard = style==='guard'
  const name = data.names[s.i] ?? ''
  const frontage = name==='Avenida de la Puebla'
  const color = guard ? 0xb5b8b2 : style==='cross' ? (s.town ? 0x344c47 : 0x444740) : (s.town ? 0x2d5159 : 0x405447)
  for (const side of [-1,1]) {
    if (!frontage && side!==((seed & 4) ? -1 : 1) && seed%5 > (guard ? 2 : 1)) continue
    const q = side * (s.r + (guard ? .62 : .372))
    const ox = x-q*dz, oz = z+q*dx
    const open = (t: number) => {
      if (zebra>=0 && Math.abs(t-zebra-1.21)<2.78) return false
      // The lamp, basket and bollards are planted on stepped fractions
      // of the same centreline by furniture.ts.
      if (side===sign && (Math.abs(t-.44*length)<.81 || Math.abs(t-.706*length)<2.56)) return false
      if (side!==sign && s.i>=0 && s.k===0 && length>18.5 && Math.abs(t-length+5.73)<2.22) return false
      const u=ox+dx*t, v=oz+dz*t
      // On the north side, leave the bays, delivery gate and crossings accessible.
      if (s.i===356 && side*dx<0 && ((u>2224 && u<2238) || (u>2500 && u<2514) ||
          (u>2580 && u<2614))) return false
      if (frontage && side*dz>0) {
        // Vehicle entrances on the west of Avenida de la Puebla. Use the
        // surveyed shop frontage coordinates shared by the cycleway.
        const along = .1581*(u-3069.52) - .9874*(v-275.94)
        if (along>40 || along< -70 || (along>28 && along<39) ||
            (along> -40 && along< -22) || (along> -59 && along< -46)) return false
      }
      return clear(u,v)
    }
    const minimum = guard ? 5.2 : 3.13
    const clip = kerbOpenings(s,ox,oz,side,guard,plots,name)
    const panel = (a: number,b: number) => {
      if (b-a < minimum) return
      plan.push({ x: ox+dx*a, z: oz+dz*a, dx, dz, length: b-a, style, side, ink:color })
    }
    const add = (a: number,b: number) => {
      if (b-a < minimum) return
      const span=Math.min(b-a,guard ? 23.6 : 8.8+(seed%5)*1.22)
      const t=a+(b-a-span)*.5
      clip(t,t+span,panel)
    }
    for (const [a,b] of spans(q)) {
      const start=Math.max(a+.21,1.45), end=Math.min(b-.21,length-1.45)
      let from=start, last=start
      const count=Math.ceil((end-start)/.62)
      if (count < 5) continue
      for (let i=0;i<=count;i++) {
        const t=start+(end-start)*i/count
        if (!open(t)) {
          add(from,last)
          from=t+(end-start)/count
        }
        last=t
      }
      add(from,last)
    }
  }
  return plan
}

// A two-panel return can make sense beside a crossing or as part of a run
// interrupted by a lamp. Check both ends, including reverse-directed lanes.
export function continues(r: Rail, t: Rail) {
  if (r === t) return false
  const dot = r.dx*t.dx + r.dz*t.dz
  if (dot * r.side * t.side < .92) return false
  for (const end of [-1,1]) {
    const a = end > 0 ? r.length : 0
    const b = end*dot > 0 ? 0 : t.length
    const x = t.x + b*t.dx - r.x - a*r.dx, z = t.z + b*t.dz - r.z - a*r.dz
    const along = (x*r.dx + z*r.dz)*end
    if (along >= -.04 && x*x+z*z <= 9.07**2 &&
        Math.abs(z*r.dx - x*r.dz) < Math.max(1.05, along*.14)) return true
  }
  return false
}

export function nearCrossing(r: Rail, s: Street, start: number) {
  if (start < 0) return false
  for (const t of [0, r.length*.5, r.length]) {
    const x = r.x + t*r.dx - s.x, z = r.z + t*r.dz - s.z
    const along = Math.abs(x*s.dx + z*s.dz - start - 1.21) - 1.21
    const across = Math.abs(z*s.dx - x*s.dz) - s.r - .21
    if (Math.max(0,along)**2 + Math.max(0,across)**2 < 6.09**2) return true
  }
  return false
}

export function railSolid(r: Rail): Part {
  const half=r.length*.5
  const h=r.style==='guard' ? .836 : 1.046
  return {x:r.x+r.dx*half,z:r.z+r.dz*half,y:h*.5,w:r.length+.063,d:r.style==='guard'?.221:.099,h,
    ry:Math.atan2(-r.dz,r.dx),fixed:true,color:'#515958',surface:'steel'}
}

// Build the folded strip and its posts directly into the streamed street
// batch. Double-sided facets carry the enamel highlight around each corner.
export function paintRail(b: Batch,r: Rail) {
  const {x,z,dx,dz,length,style,side,ink}=r
  const guard=style==='guard'
  const count=Math.max(2,Math.round(length/(guard?3.42:2.012)))
  const at=(t:number,y:number,d=0):Point=>[x+t*dx-side*d*dz,y,z+t*dz+side*d*dx]
  const face=(a:Point,u:Point,v:Point,c:Point,color:number,shade=.76)=>{
    const start=b.pts.length/3
    const coat=guard && color===ink ? 23 : 16
    b.point(...a,color,0,0,coat,shade)
    b.point(...u,color,0,0,coat,shade)
    b.point(...v,color,0,0,coat)
    b.point(...c,color,0,0,coat)
    b.ids.push(start,start+1,start+2,start,start+2,start+3)
  }
  const rail=(a:number,c:number,y:number,h:number,w:number,color:number)=>{
    for (const d of [-w,w]) face(at(a,y,d),at(c,y,d),at(c,y+h,d),at(a,y+h,d),color)
    face(at(a,y+h,-w),at(c,y+h,-w),at(c,y+h,w),at(a,y+h,w),color,1.07)
  }
  const steel=0x818989
  for(let i=0;i<=count;i++){
    const a=length*i/count, c=length*(i+1)/count
    const end=i===0||i===count
    const [u,,v]=at(a,0,guard?.055:0)
    b.column(u,v,.048,guard?.753:.996,end?.067:.049,.043,guard?steel:ink,16,4)
    if(end){
      b.column(u,v,.06,.113,.087,.067,guard?0x767a78:0x5c6059,16,4)
      b.column(u,v,guard?.742:.987,.079,.055,.048,guard?0xe7a238:0xb8ab85,16,5)
    }
    if(i===count)break
    if(guard){
      // Galvanised double-wave crash barrier. Fold the ends away from the lane.
      const cut=(i:number)=> i===0||i===count ? .083 : 0
      const profile=[[.463,.025],[.546,-.081],[.626,.016],[.711,-.081],[.796,.025]]
      for(let j=1;j<profile.length;j++){
        const [y,d]=profile[j-1], [top,q]=profile[j]
        face(at(a,y,d+cut(i)),at(c,y,d+cut(i+1)),at(c,top,q+cut(i+1)),at(a,top,q+cut(i)),
          j%2 ? 0x8c9393 : ink,.68)
      }
      if(i%2===0) {
        const t=(a+c)*.5
        const lens=(u:number,y:number)=>at(u,y,.012-(y-.626)*.097/.085+cut(i)+(cut(i+1)-cut(i))*(u-a)/(c-a))
        face(lens(t-.081,.633),lens(t+.081,.633),lens(t+.081,.697),lens(t-.081,.697),0xf0af45)
      }
    } else {
      rail(a,c,.945,.062,.032,ink)
      rail(a,c,.229,.046,.021,ink)
      if(style==='cross'){
        for(const sign of [-1,1]) {
          const left=sign>0 ? .27 : .946,right=1.216-left,d=sign*.011
          face(at(a,left-.018,d),at(c,right-.018,d),at(c,right+.018,d),at(a,left+.018,d),ink)
          // Edge of the bent flat bar, visible from along the sidewalk.
          face(at(a,left,d-.013),at(c,right,d-.013),at(c,right,d+.013),at(a,left,d+.013),ink)
        }
        const t=(a+c)*.5
        face(at(t-.064,.608,-.024),at(t,.542,-.024),at(t+.064,.608,-.024),at(t,.674,-.024),0xb6ab8e)
      } else {
        rail(a,c,.774,.042,.019,ink)
        for(let j=1;j<=4;j++) {
          const t=a+(c-a)*j/5
          face(at(t-.014,.273),at(t+.014,.273),at(t+.014,.786),at(t-.014,.786),ink)
        }
      }
    }
  }
}
