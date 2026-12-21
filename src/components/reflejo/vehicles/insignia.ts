import type {Coachwork, XYZ} from '../../district/vehicles-kit'
import type {Finishes,Measures} from '../../district/vehicles-body'
import {signature} from './ink'

const tau=Math.PI*2
const cobalt='#093768',chrome='#e1e4ec',steel='#8998a7'
const inset='#080c11',graphite='#16181a'
const letter=[[-.42,.817,0,.114],[0,.114,.42,.817],[-.842,.236,-.454,-.653],
 [-.454,-.653,0,-.099],[0,-.099,.454,-.653],[.454,-.653,.842,.236]]

/** Cast rings project forward separately from the grille and tailgate.
 * A radial bevel gives the bright edge a continuous reflection all the
 * way around even when viewed from the bumper. */
export function insignia(c:Coachwork,m:Measures,f:Finishes){
 const golf=m.golf
 for(const end of [-1,1]){
  const y=end>0?(golf?.802:.866):golf?.937:.998
  const p=m.face(end,0,y,end===1&&golf?.042:.017)
  const r=golf?.0925:.078
  const rake=golf?.04:end>0?.351:.047
  const at=(u:number,v:number,z:number):XYZ=>[p[0]+end*(z-r*rake*v),y+v*r*(golf?1:.415),-end*u*r]
  const ray=(angle:number,k:number,z:number)=>at(k*Math.cos(angle*tau),k*Math.sin(angle*tau),z)
  const layers=[
   [1.068,-.024,1.08,-.003,inset],
   [1.08,-.003,1.04,.002,graphite],
   [1.04,.002,1.014,.003,inset],
   [1.014,.003,.98,.006,steel],
   [.98,.006,.956,.0071,chrome],
   [.956,.0071,golf?.884:.915,.0069,chrome],
   [golf?.884:.915,.0069,golf?.859:.896,.0053,steel],
   [golf?.859:.896,.0053,.001,.0057,golf?inset:cobalt]
  ] as const
  for(const [a,za,b,zb,hue] of layers){
   const mat=hue===chrome||hue===steel?f.bright:f.trim
   c.patch(mat,56,1,(u,v)=>ray(u,a+(b-a)*v,za+(zb-za)*v),false,hue)
  }
  if(!golf)continue
  for(const [ax,ay,bx,by] of letter){
   const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)
   const offset=.084/d
   const stroke=(u:number,v:number,z:number)=>at(ax+u*dx+dy*v*offset,ay+u*dy-dx*v*offset,z)
   c.patch(f.bright,4,3,(u,v)=>stroke(u,v*1.77-.885,.012+.0017*Math.sin(Math.PI*v)),true,chrome)
   for(const s of [-1,1]){
    c.patch(f.bright,4,2,(u,v)=>stroke(u,s*(.885+.115*v),.012-.006*v),s>0,steel)
   }
  }
  // Mitre ends meet at the centreline without gaps.
  for(const [x,y,w,dy] of [[0,.114,.074,-.039],[0,-.099,.069,.038],[.454,-.653,.076,-.049],[-.454,-.653,.076,-.049]]){
   c.patch(f.bright,2,1,(u,v)=>at(x+w*(2*u-1),y+dy*v,.0124),dy<0,chrome)
  }
 }
 if(!golf)signature(c,m,f.bright)
 else{
  // Tiny slanted grille badge, physically milled with a two-line tail.
  const path=[[.361,.781],[.337,.823],[.286,.823],[.284,.81],[.307,.799],[.299,.784]]
  const mark=(x:number,y:number)=>m.face(1,x,y,.033)
  c.line(f.bright,path.map(([x,y])=>mark(x,y)),.00491,9,false,chrome)
  for(const y of [.786,.795])c.line(f.bright,[mark(.286,y),mark(.252,y)],.00177,2,false,steel)
 }
}
