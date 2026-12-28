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

// Quarter steps and eighth steps share material 31. Fractional indices
// are exact in the existing float surface attribute.
const enamel=30.75, lime=31, block=31.25, rubble=31.375
type Finish = {
  plaster: number; foot: number; metal: number; coping: number
  courses?: boolean; stone?: boolean; horizontal?: boolean
}
const white: Finish = {plaster:0xf4f1e9,foot:0x9a9893,metal:0x313431,coping:0xe6e1d7}
const cream: Finish = {plaster:0xecdac4,foot:0xb8a995,metal:0x4c4946,coping:0xdfc9a9}
const brick: Finish = {...white,plaster:0xb9694b,foot:0x898687,coping:0xb3694e,courses:true}
const ivory: Finish = {...cream,plaster:0xf3efe4,foot:0xc9a580,metal:0x513527,stone:true}
const clay: Finish = {...white,foot:0xb9684c,coping:0xb0694d}
const limestone: Finish = {...cream,foot:0xcba778,metal:0x838486,stone:true,horizontal:true}
const closuresByCorner: Partial<Record<string,Finish>> = {
  // Montijo. White flanks on either side of the entrance at M15. A low
  // stone base with horizontal steel rails along the corner at M36.
  '322648,-45437': white, '322072,-45073': white,
  '373710,-23738': {...white,foot:0x535865},
  '286656,-106830': {...cream,foot:0xb77854,coping:0xc58a60},
  '284634,-47005': {...white,plaster:0xd9d3ca},
  '345837,-10370': limestone,
  '349390,-100703': white, '349002,-100248': white,
  '388929,-60863': {...white,foot:0xab957e},
  // Puebla. P03–P36. The receding side of a garden gets the same finish
  // as its street side, even where one side cannot be seen in the survey.
  '258075,76752': {...white,foot:0xc5ac91},
  '304044,70234': clay,
  '242356,116316': brick, '242360,115815': brick,
  '307392,113430': ivory, '307374,114195': ivory,
  '320638,75048': cream,
  '274164,102420': {...white,foot:0xdcd9d6},
  '284384,108230': {...white,foot:0x697956},
  '284520,109024': {...cream,foot:0x986346},
  '284907,110433': {...cream,plaster:0xd7b798},
  // P40–P84. Match the lime and brick skirt on adjacent runs. These are
  // finishes of existing fences; they do not fill gaps or relocate piers.
  '226817,113504': white,
  '240487,87130': {...clay,metal:0x747275,coping:0x68665d},
  '275789,54444': {...brick,foot:0xba724f},
  '255800,101494': cream, '255041,101451': cream,
  '254191,101403': white, '253378,101337': cream,
  '264486,72327': {...white,foot:0x715352},
  '287581,86198': {...white,foot:0xb6aaa0},
  '286713,86333': cream, '286244,85372': cream,
  '285814,86473': {...cream,plaster:0xd88c71,foot:0xbca385},
  '285418,95290': {...white,foot:0xbda991,metal:0x414044,coping:0x898e97},
  '282134,87271': {...white,foot:0x774131},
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
  const u=Math.round((x+(r.joinedEnd?dx*length:0))*100)
  const v=Math.round((z+(r.joinedEnd?dz*length:0))*100)
  const fixed=closuresByCorner[u+','+v]
  const key=Math.imul(u,0x6ab49a07)^Math.imul(v,0x3c6ef35f)
  const trigo=(u===256119&&v===107289)||(u===256682&&v===107343)
  const pozo=(u===274037&&v===127876)||(u===273999&&v===127428)
  const derecha=(u===228132&&v===112464)||(u===228842&&v===112476)
  const variant=fixed||trigo||pozo||derecha ? 0 : (key>>>0)%7
  const exposed=variant===1||yard&&variant===5
  const clayCap=variant===3||variant===6
  // The repeated families use M47 and P47 as colour and construction
  // references for diamond wire. No claim that these are those two sites.
  const wire=!closed&&(variant===3||yard&&variant===6)
  const horizontal=fixed?.horizontal||!closed&&!yard&&variant===4
  const brickPier=!closed&&!wire&&(variant===2||clayCap)
  // Red coping over green iron in Montijo, pale piers with white, red or
  // graphite fencing in Puebla. Some stretches in both towns are unrendered.
  const plaster=fixed?.plaster??(pozo?0xecd7af:trigo||derecha||wire?0xf7f5ee:exposed ? puebla?0xc1bba8:0xa8a59c
    :variant===4 ? puebla?0xd9c7af:0xe6ca8f : puebla?0xf0eee6:0xebe5db)
  const foot=fixed?.foot??(pozo?0xa89381:trigo?0x87847e:derecha||exposed||wire?plaster:puebla ? variant===2?0xa58068:variant===4?0xbb9a7f:0xb8b5ad
    :variant===4?0xc5a171:variant===5?0x647187:0xb5a991)
  const metal=fixed?.metal??(puebla ? wire?0x9b443a:variant===4?0xe3ded3:0x353639
    :wire||!variant?0x2d5947:horizontal?0x808689:yard?0x41494b:ink)
  const coping=fixed?.coping??(pozo?0xc29d79:trigo||derecha||wire?0xe0dfda:clayCap ? 0xb26042 : exposed?0x99978f:puebla?0xe0d5be:0xc2b7a4)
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
    const brick=(brickPier||fixed?.courses)&&!steel
    const pier=brick ? fixed?.plaster??0xa85c43 : steel ? metal : plaster
    const w=steel ? .079 : .232
    if(i || !r.joinedStart){
      beam(t-w*.5,t+w*.5,-.034,height-.059,w,pier,brick?2:steel?enamel:lime,true)
      beam(t-w*.5-.012,t+w*.5+.012,height-.059,height,w+.039,steel?metal:coping,steel?enamel:6,true)
    }
    if(i===count)break
    const a=t+.028,c=t+step-.028
    beam(a,c,-.034,closed?.342:base,.174,foot,fixed?.stone||horizontal?rubble:exposed?block:variant===2?6:lime)
    if(closed)beam(a,c,.342,base,.171,plaster,fixed?.courses?2:exposed?block:lime)
    beam(a,c,base,base+.061,.199,coping,clayCap&&!wire?2:6)
    if(closed)continue
    for(const y of [base+.093,height-.149])
      beam(a,c,y,y+.047,.051,metal,enamel)
    if(wire){
      // Clipped diagonal strips also cast a wire shadow. Two opposite
      // slopes sit on separate planes, so no transparent sheet or second
      // depth material is needed. Bound the total cost per steel bay.
      const bottom=base+.138, rise=height-.148-bottom, span=c-a
      const n=Math.min(19,Math.ceil((span+rise)/.174))
      for(const sign of [-1,1])for(let j=0;j<n;j++){
        const x0=(j+.5)*(span+rise)/n-rise
        const l=Math.max(0,-x0), h=Math.min(rise,span-x0)
        const start=b.pts.length/3
        for(const y of [l,h])for(const offset of [-.007,.007]){
          const x=(sign<0?c:a)+sign*(x0+y)+offset
          const [u,v]=point(x,sign*.002)
          b.point(u,bottom+y,v,metal,x/2.2,(bottom+y)*.5,enamel,offset<0?.65:.97)
        }
        b.ids.push(start,start+1,start+2,start+1,start+3,start+2)
      }
    }
    if(horizontal)for(let k=1;k<=2;k++){
      const y=base+.093+k/3*(height-base-.242)
      b.wall(...point(a,-.011),...point(c,-.011),y,y+.032,metal,enamel,.76,1,a,y)
    }
    const bars=Math.max(2,Math.round((c-a)/(wire||horizontal?1.12:yard?.149:.173)))
    for(let j=1;j<bars;j++){
      const u=a+(c-a)*j/bars
      b.wall(...point(u-.014,-.011),...point(u+.014,-.011),base+.138,height-.148,metal,enamel,.76,1,0,base+.138)
      b.wall(...point(u+.014,-.011),...point(u+.014,.013),base+.138,height-.148,metal,enamel,.68,.87,0,base+.138)
    }
  }
}
