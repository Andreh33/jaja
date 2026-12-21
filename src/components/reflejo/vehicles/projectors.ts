import type {Material} from 'three'
import {type Coachwork,type XYZ,TAU} from '../../district/vehicles-kit'
import type {Measures,Finishes} from '../../district/vehicles-body'

// Optical centres are in the same 4.88-unit mould space as the original
// pressed panels. Every barrel faces forwards, with its own local rake.
const twin=[
 [2.414,.827,.63,.0295,.341,.39],
 [2.334,.856,.8504,.0256,.761,.384]
]
const matrix=[
 [2.368,.8555,.6992,.0123,.411,.953],
 [2.324,.8962,.696,.0122,.411,.953],
 [2.345,.8554,.7492,.0126,.417,.95],
 [2.301,.8961,.746,.0127,.417,.95],
 [2.267,.9057,.8576,.0117,.922,.677],
 [2.233,.9528,.8544,.0117,.88,.677],
 [2.219,.9056,.8984,.0119,1.24,.677],
 [2.185,.9527,.8951,.0119,1.24,.677]
]

/** Concentric light cups, ribbed metal reflectors and curved lenses are
 * indexed into the same opaque panel as the body. The polycarbonate cover
 * is part of the one transparent overlay across both optical groups. */
export function projectors(c:Coachwork,m:Measures,f:Finishes,beam:Material){
 const n=m.golf?32:16
 for(const sign of [-1,1]){
  for(const [x,y,z,r,bias,rake] of m.golf?twin:matrix){
   const point=(u:number,v:number,h:number):XYZ=>{
    const a=TAU*u
    const px=Math.cos(a)*r*v,pz=Math.sin(a)*r*v
    return [x-px*bias-pz*rake+r*h,y+pz,sign*(z+px)]
   }
   const band=(material:Material,colour:string,start:number,end:number,height:number,rise:number)=>{
    c.patch(material,n,1,(u,v)=>point(u,start+v*(end-start),height+rise*v),sign<0,colour)
   }
   band(f.dark,'#080c14',1.125,.899,.018,.137)
   band(f.bright,'#b4c1ce',.898,.789,.166,.076)
   band(f.bright,'#61778a',.787,.57,.239,-.027)
   band(f.gloss,'#223142',.57,.026,.221,-.035)
   for(let j=0;j<n;j++){
    c.patch(f.bright,1,1,(u,v)=>point((j+.56*u)/n,.855-.281*v,.274-.055*v),sign<0,j%3?'#3b434e':'#9199a2')
   }
   c.patch(beam,n,4,(u,v)=>point(u,v*.7,.243+.184*(1-v*v)),sign>0,'#426887')
   band(f.bright,'#a9c5d4',.733,.694,.265,.051)
   c.patch(f.bright,6,2,(u,v)=>point(.103+.238*u,.476+v*.063,.442-v*.017),sign>0,'#c7e4f3')
   c.patch(f.bright,4,1,(u,v)=>point(.644+.154*u,.355+v*.071,.451-v*.022),sign>0,'#719bbf')
  }
 }
}
