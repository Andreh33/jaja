import {wheel} from './forged'
import {Frame,p,Q,sides,type Paint} from '../city/kit'
const axles=[-1.327,1.274]
const white:Paint=['steel','#ffffff'],black:Paint=['steel','#13161a'],smoke:Paint=['glass','#466073']
export const compactSizes={
 'q2-front':[0,.5012,1.893704,1.746793,.6764,.415408],
 'q2-rear':[0,.5685,-1.900309,1.762136,.811,.414645],
 'q2-skin':[0,.595043,-.0015,1.823633,.862086,4.107],
 'q2-cabin':[.000345,1.216692,-.5135,2.039921,.636764,2.887],
 'q2-windows':[0,1.187757,-.5135,1.783778,.55332,2.857],
} as const
export type CompactPart=keyof typeof compactSizes

export function compactBody(f:Frame){
 function zone(shape:CompactPart){
  const [x,y,z,w,h,d]=compactSizes[shape]
  const glass=shape==='q2-windows'
  return f.box(x,y,z,w,h,d,glass?smoke:white,{shape,map:glass?undefined:'esmalte',group:'q2-'+f.city.parts.length})
 }
 const skin=zone('q2-skin')
 const pan=f.trimOn(skin)
 pan.box(0,.281,0,1.365,.174,3.911,p.iron,{shape:'mould'})
 pan.box(0,.481,0,1.241,.411,3.616,black)
 for(const z of axles){
  pan.pole(0,.336,z,.089,1.542,p.steel,{rz:Q})
  for(const s of sides){
   pan.box(s*.576,.473,z,.089,.568,.841,black,{shape:'mould'})
   wheel(f.at(s*.772,.338,z),.338,.219,s,'occasion')
  }
 }
 zone('q2-cabin')
 zone('q2-windows')
 f.box(-.411,1.045,.748,.25,.162,.013,['steel','#172b52'],{rx:-.748,solid:false})
 f.box(-.411,1.057,.776,.227,.046,.017,white,{rx:-.748,solid:false,text:'Q2 30 TDI',ink:'#10182c',decal:true})
 return [zone('q2-rear'),zone('q2-front')]
}
