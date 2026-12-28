import type { Lane } from './data'
import type { Street } from './aceras'
import type { Batch } from './geometry'
import { roadInk, stopStencil } from '../road-wear'

// Estimates on the directed IGN centre lines, in metres from the first
// vertex. A negative station suppresses the automatic crossing at a seam.
// PNOA locates the approaches. The local views distinguish paint, signs,
// dropped kerbs and drains from cars and other bright patches in the aerial.
type Approach = {
  shift?:number
  width?:number
  extension?:number
  at?:number
  bars?:number
  pink?:boolean
  blue?:boolean
  walk?:boolean
  grates?:[number,number][]
  feature?:'stop'|'hump'|'teeth'|'diagonal'|'silos'|'romero'|'rodasNorth'|'rodasSouth'|'sauce'|'eastbound'
}
const sites = new Map<number,Approach & {z:number}>()
function site(x:number,z:number,u:number,approach:Approach) {
  sites.set(x*2_000_000+u,{z,...approach})
}
// M06. The tiled alley meets a continuous yellow kerb at Antonio Rodas.
site(363750,-46788,364746,{walk:true,feature:'rodasNorth'})
site(364746,-42793,365468,{at:-1,walk:true,feature:'rodasSouth',grates:[[3.26,1]]})
// M16 and M75. The zebra across Diego Caballero faces the west walk,
// between it and Antonio Rodas. The east walk ends on plain paving.
site(372805,-23012,371175,{at:2.28,bars:6,pink:true,walk:true,feature:'hump',grates:[[4.22,1]]})
site(376600,-23900,372805,{feature:'eastbound',walk:true})
site(367205,-33705,368050,{at:4.15,bars:5,walk:true})
site(368050,-33905,369540,{at:-1,walk:true})
site(369540,-34252,373760,{at:-1,walk:true})
// P72. Diagonal crossing from Emigrante to the far corner of Iglesia.
site(289694,80262,292146,{at:18.29,bars:9,pink:true,feature:'diagonal'})
site(292146,80431,294352,{at:5.69,bars:6,pink:true})
site(292146,80431,292064,{at:5.76,bars:6,pink:true,width:4.84})
// P80. STOP belongs to the approach from Silos, beyond the blue crossing.
site(268584,98398,268300,{at:19.66,bars:7,pink:true,blue:true,feature:'silos'})
site(268300,100644,268245,{at:-1,feature:'stop',extension:.08,grates:[[8.57,-1],[9.06,1]]})
site(270927,101886,268245,{at:14.36,bars:8,pink:true,blue:true})
// P85. The short northern arm of Cruz has five pointed white bars.
site(308450,90735,308265,{extension:.05})
site(308265,93794,308192,{at:.35,bars:5,feature:'teeth',shift:-.24,grates:[[4.2,-1]]})
site(308192,94651,310932,{at:6.1,bars:3,pink:true,feature:'romero',grates:[[4.62,-1],[4.58,1]]})
site(304547,95472,308118,{at:25.28,bars:6,pink:true})
site(308118,95497,308024,{at:5.73,bars:8,pink:true})
// P86. Both transverse approaches have discs at the mouth, inside the
// crossings. Leave room behind each ramp for pedestrians to pass the pole.
site(313286,90808,313671,{at:28.72,bars:6,pink:true,width:5.06,shift:-.30})
site(310932,94690,313671,{at:18.35,bars:6,pink:true})
site(313671,94763,317698,{at:5.75,bars:6,pink:true})
site(313671,94763,313961,{at:5.77,bars:6,pink:true,feature:'sauce',grates:[[3.58,-1],[3.58,1]]})

export function approach(row:Lane) {
  if(row[5]!==0)return
  const found=sites.get(row[0]*2_000_000+row[2])
  return found?.z===row[1]?found:undefined
}

// The two opposed T junctions in Gabriel y Galán are staggered. Move
// each bar along the same diagonal used to cut its two kerbs, stopping
// before the Iglesia mouth. The rest of the town uses straight crossings.
const iglesia=(s:Street)=>s.row[0]===289694 && s.row[2]===292146
export const skew=(s:Street,side:number)=>side>0 && iglesia(s)?-6.96:0
export const crossingWidth=(s:Street)=>iglesia(s)?2.18:2.42

type Line = (a:number,c:number,q:number,width:number,y:number,color:number,map?:number)=>void
const paint=0xe1dfd5
export function stopMark(b:Batch,s:Street,centre:number,side:number,dir:number) {
  for (const [j, glyph] of stopStencil.entries()) {
    for (let i=1;i<glyph.length;i++) {
      const xy=(a:number,h:number):[number,number]=>{
        const t=centre+dir*(h-3)*.177, q=side+dir*(j*6+a-11)*.096
        return [s.x+t*s.dx-q*s.dz,s.z+t*s.dz+q*s.dx]
      }
      const [x,y]=glyph[i-1],[u,v]=glyph[i]
      b.strip(...xy(x,y),...xy(u,v),.033,.116,paint,roadInk,.032)
    }
  }
}

export function drains(line:Line,r:number,grates:[number,number][]) {
  for(const [t,side] of grates){
    const q=side*(r-.154)
    line(t-.282,t+.282,q,.218,.038,0x39312a,23)
    line(t-.259,t+.259,q,.176,.041,0x171613,16)
    for(let j=-7;j<=7;j++)line(t+j*.034,t+j*.034+.013,q,.183,.043,0x67594b,23)
  }
}

// Low relief on the warning tiles. The dots run parallel to the street,
// the central ribbed strip points into the walk. Clip at the same parcel
// line as the supporting slab, including the narrow corner of Emigrante.
export function tactile(line:Line,start:number,end:number,q:number,side:number) {
  const centre=(start+end)*.5
  for(let t=start+.061;t<end-.036;t+=.112)
    for(let i=0;i<4;i++)line(t,t+.036,q+(.30+.114*i)*side,.036,.082,0xd78f7d,6)
  if(end-start<.61)return
  line(centre-.286,centre+.286,q+side*.944,.442,.078,0xb8726c,6)
  for(let t=centre-.24;t<centre+.24;t+=.094)
    line(t,t+.035,q+side*.944,.411,.082,0xda9080,6)
}

export function crossingPaint(b:Batch,s:Street,site:Approach,line:Line) {
  const {feature,grates,blue,at=-1,bars=0}=site
  const {r,w}=s
  if(grates)drains(line,r,grates)
  if(feature==='stop'){
    stopMark(b,s,7.14,0,1)
    line(8.81,9.12,0,w-.71,.033,paint)
  }
  if(feature==='eastbound'){
    // M16, from the garden towards the next crossing on Juan Pablo II.
    line(17.6,20.15,.36,.226,.033,paint)
    const k=b.pts.length/3
    for(const [t,q] of [[17.6,-.26],[17.6,.98],[16.29,.36]]){
      const x=s.x+t*s.dx-q*s.dz,z=s.z+t*s.dz+q*s.dx
      b.point(x,.033,z,paint,x/1.75,z/1.75,roadInk)
    }
    b.ids.push(k,k+2,k+1)
    for(let t=10;t<=33;t+=3.07)line(t,t+.97,-1.17,.085,.033,paint)
  }
  if(!bars)return
  const step=(w-.25)/bars
  for(let j=0;j<bars;j++){
    const q=(j-(bars-1)*.5)*step
    if(feature==='diagonal'){
      const k=b.pts.length/3, a=at+skew(s,1)*(.5+q/w)
      for(const [t,d] of [[0,-1],[0,1],[1,1],[1,-1]]){
        const across=d*step*.27, along=a+skew(s,1)*across/w+t*crossingWidth(s)
        const x=s.x+along*s.dx-(q+across)*s.dz,z=s.z+along*s.dz+(q+across)*s.dx
        b.point(x,.033,z,paint,x/1.75,z/1.75,roadInk)
      }
      b.ids.push(k,k+1,k+2,k,k+2,k+3)
      continue
    }
    line(at,at+2.42,q,step*.54,.033,paint)
    if(blue && j<bars-1)line(at,at+2.42,q+step*.5,step*.46,.033,0x7996a8,roadInk)
    if(feature==='teeth' && j<3){
      const k=b.pts.length/3, a=at+2.42
      for(const [t,d] of [[a,q-.18],[a,q+.18],[a+.78,q]]){
        const x=s.x+t*s.dx-d*s.dz,z=s.z+t*s.dz+d*s.dx
        b.point(x,.033,z,paint,x/1.75,z/1.75,roadInk)
      }
      b.ids.push(k,k+1,k+2)
    }
  }
  if(feature==='hump'){
    // Two rows of inset yellow reflectors on the rubber modules.
    for(let j=-7;j<=7;j++){
      const q=j*.326
      line(6.26,6.69,q,.32,.039,0x363736,16)
      for(const t of [6.31,6.53])line(t,t+.111,q,.113,.043,0xe8b859,16)
    }
  }else if(feature==='silos'){
    line(at-.99,at-.74,-.99,3.35,.033,paint)
    for(let t=3.12;t<=17;t+=3.4)line(t,t+1.06,.73,.085,.033,paint)
  }else if(feature==='romero'){
    line(4.92,5.19,0,w-.29,.033,paint)
  }else if(feature==='teeth'){
    line(at-.32,at-.12,r*.51,r*.91,.033,paint)
  }
}
