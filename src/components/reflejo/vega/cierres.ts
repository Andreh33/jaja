import type { Part } from '../city'
import { paintRail, railSolid, type Rail } from './barandillas'
import layout from './cierres.json'
import type { Lane } from './data'
import { edition } from './edition'
import type { Batch } from './geometry'

// Four directed lane coordinates followed by [type,x,z,u,v] in centimetres.
// Re-index once, then decode only for a streamed street. The lane owns both
// the drawn and physical pieces, including runs across a sector boundary.
const index = new Map<string, number[]>()
if (layout.edition === edition) for (const row of layout.lanes) index.set(row.slice(0,4).join(','),row)
const names = ['bollard','wall','garden','yard','rail','loading'] as const
type Closure = {
  kind: typeof names[number]
  x: number; z: number; dx: number; dz: number; length: number
  side: number; ink: number; height: number
  joinedStart?: boolean; joinedEnd?: boolean
}
const cache = new WeakMap<Lane, Closure[]>()
const none: Closure[] = []

export function closures(row: Lane): Closure[] {
  if (row[5]>1 || row[7]>1 || row[8]) return none
  const cached = cache.get(row)
  if (cached) return cached
  const points = index.get(row.slice(0,4).join(','))
  if (!points) return none
  const spans: Closure[] = []
  for (let i=4; i<points.length; i+=5) {
    const kind = names[points[i]]
    const x = points[i+1], z = points[i+2]
    const u = points[i+3]-x, v = points[i+4]-z
    const d = Math.hypot(u,v)
    const side = (z-row[1])*(row[2]-row[0]) > (x-row[0])*(row[3]-row[1]) ? 1 : -1
    const ink = row[7] ? 0x294346 : 0x354138
    const height = kind==='wall' ? 1.94 : kind==='yard' ? 2.13 : kind==='garden' ? 1.53
      : kind==='loading' ? .968 : kind==='bollard' ? .851 : 1.046
    const piece: Closure = {kind,x:x*.01,z:z*.01,dx:d?u/d:1,dz:d?v/d:0,length:d*.01,side,ink,height}
    // Consecutive legs of the same return share one pier at the corner.
    // Two inset piers here would overlap and flicker in the capstone.
    const prev = spans[spans.length-1]
    if (d && prev?.kind===kind && x===points[i-2] && z===points[i-1]) {
      prev.joinedEnd = true
      piece.joinedStart = true
    }
    spans.push(piece)
  }
  cache.set(row,spans)
  return spans
}
const railing = (r:Closure):Rail => ({...r,style:'town'})

export function closureSolid(r: Closure): Part {
  if (r.kind==='rail') return railSolid(railing(r))
  const {x,z,dx,dz,length,height:h}=r
  if (!length) {
    const w=r.kind==='loading' ? .233 : .195
    return {x,z,w,d:w,y:h*.5,h,shape:'cylinder',surface:'steel',color:'#384240',fixed:true}
  }
  const w = length+(r.joinedEnd?.116:0)
  return {x:x+dx*w*.5,z:z+dz*w*.5,w,d:.224,ry:Math.atan2(-dz,dx),
    y:h*.5,h,surface:'stone',color:'#c6b5a5',fixed:true}
}

function bollard(b: Batch, {x,z,kind,ink}: Closure) {
  const yellow=kind==='loading', collar=yellow ? 0x282e2e : 0xcac9b9
  const paint=yellow ? 0xe7a329 : ink
  // Embedded shoe, tapered enamel, retroreflective ring and bevelled lid.
  const shaft=(a:number,c:number,r:number,t:number,color:number)=>
    b.column(x,z,a,c-a,r,t,color,16,8)
  shaft(.042,.133,yellow?.15:.126,yellow?.124:.112,0x444843)
  if (yellow) {
    shaft(.133,.411,.113,.113,paint)
    shaft(.411,.536,.113,.113,collar)
    shaft(.536,.702,.113,.113,paint)
    shaft(.702,.829,.113,.113,collar)
    shaft(.829,.943,.113,.113,paint)
    shaft(.943,.968,.113,.081,0x454947)
  } else {
    shaft(.133,.202,.106,.091,paint)
    shaft(.202,.671,.091,.073,paint)
    shaft(.671,.718,.074,.074,collar)
    shaft(.718,.807,.073,.085,paint)
    shaft(.807,.851,.086,.041,0x68706a)
  }
}

export function paintClosure(b: Batch, r: Closure) {
  if (!r.length) return bollard(b,r)
  if (r.kind==='rail') return paintRail(b,railing(r))
  const {x,z,dx,dz,length,height,ink}=r
  const yard=r.kind==='yard', closed=r.kind==='wall'
  // The ink chosen by closures() identifies the town. Returns share one
  // finish around the pier, independent of which road sector loads first.
  const puebla=ink===0x294346
  // Both spans flanking an access inherit the finish seen from the road.
  const u=Math.round(x*100), v=Math.round(z*100)
  const key=Math.imul(u,0x6ab49a07)^Math.imul(v,0x3c6ef35f)
  const trigo=(u===256119&&v===107289)||(u===256682&&v===107343)
  const pozo=(u===274037&&v===127876)||(u===273999&&v===127428)
  const derecha=(u===228132&&v===112464)||(u===228842&&v===112476)
  const variant=r.joinedStart||r.joinedEnd||trigo||pozo||derecha ? 0 : (key>>>0)%7
  // One free material slot before cadastral elevations (32). Quarter steps
  // retain the same batch and distinguish enamel, lime and exposed block.
  const enamel=30.75, lime=31, block=31.25
  const exposed=variant===1||yard&&variant===5
  const clayCap=variant===3||variant===6
  const brickPier=!closed && (variant===2||clayCap)
  // Red coping over green iron in Montijo, pale piers with white, red or
  // graphite fencing in Puebla. Some stretches in both towns are unrendered.
  const plaster=pozo?0xecd7af:trigo||derecha?0xf7f5ee:exposed ? puebla?0xc1bba8:0xa8a59c
    :variant===4 ? puebla?0xd9c7af:0xe6ca8f : puebla?0xf0eee6:0xebe5db
  const foot=pozo?0xa89381:trigo?0x87847e:derecha||exposed ? plaster : puebla ? variant===2?0xa58068:variant===4?0xbb9a7f:0xb8b5ad
    :variant===4?0x767c5c:variant===5?0x647187:0xb5a991
  const metal=puebla ? variant===3?0x9b443a:variant===4?0xe3ded3:0x353639
    :variant===3||!variant?0x2d5947:yard?0x41494b:ink
  const coping=pozo?0xc29d79:trigo||derecha?0xe0dfda:clayCap ? 0xb26042 : exposed?0x99978f:puebla?0xe0d5be:0xc2b7a4
  const base=closed ? height-.138 : yard ? .561 : .627
  const count=Math.ceil(length/(closed?4.3:yard?3.24:2.79))
  const start=r.joinedStart?0:.116, end=r.joinedEnd?length:length-.116
  const step=(end-start)/count
  const point=(t:number,d:number): [number,number] => [x+t*dx-d*dz,z+t*dz+d*dx]
  // Cap and face use the same local distances on every short bay. Terrain
  // displacement is per vertex, so neither the plinth nor its coping floats.
  function beam(a:number,c:number,lo:number,hi:number,w:number,color:number,map:number,ends=false) {
    const k=w*.5, l=point(a,-k), m=point(c,-k), n=point(c,k), p=point(a,k)
    b.wall(...l,...m,lo,hi,color,map,.74,1,a,lo)
    b.wall(...p,...n,lo,hi,color,map,.74,1,a,lo)
    b.strip(...point(a,0),...point(c,0),hi,w,color,map>=lime?0:map===enamel?16:map)
    if(ends){
      b.wall(...l,...p,lo,hi,color,map,.72,1,0,lo)
      b.wall(...m,...n,lo,hi,color,map,.72,1,0,lo)
    }
  }
  for(let i=0;i<=count;i++) {
    const t=start+i*step
    const steel=yard&&i!==0&&i!==count
    const brick=brickPier&&!steel
    const pier=brick ? 0xa85c43 : steel ? metal : plaster
    const w=steel ? .079 : .232
    if(i || !r.joinedStart){
      beam(t-w*.5,t+w*.5,-.034,height-.059,w,pier,brick?2:steel?enamel:lime,true)
      beam(t-w*.5-.012,t+w*.5+.012,height-.059,height,w+.039,steel?metal:coping,steel?enamel:6,true)
    }
    if(i===count)break
    const a=t+.028,c=t+step-.028
    beam(a,c,-.034,closed?.342:base,.174,foot,exposed?block:variant===2?6:lime)
    if(closed)beam(a,c,.342,base,.171,plaster,exposed?block:lime)
    beam(a,c,base,base+.061,.199,coping,clayCap?2:6)
    if(closed)continue
    for(const y of [base+.093,height-.149])
      beam(a,c,y,y+.047,.051,metal,enamel)
    const bars=Math.max(2,Math.round((c-a)/(yard?.149:.173)))
    for(let j=1;j<bars;j++){
      const u=a+(c-a)*j/bars
      b.wall(...point(u-.014,-.011),...point(u+.014,-.011),base+.138,height-.148,metal,enamel,.76,1,0,base+.138)
      b.wall(...point(u+.014,-.011),...point(u+.014,.013),base+.138,height-.148,metal,enamel,.68,.87,0,base+.138)
    }
  }
}
