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

function compactWheel(f:Frame,s:number){
 const pair='wheel-'+f.city.parts.length
 f.pole(0,0,0,.676,.219,p.rubber,{shape:'tyre',rz:Q,group:pair})
 const rim=f.pole(0,0,0,.462,.218,black,{shape:'alloy',rz:Q,group:pair})
 const spokes=f.trimOn(rim).at(s*.092,0,0,s)
 spokes.pole(0,0,-.013,.395,.016,p.lead,{rx:Q})
 spokes.pole(0,0,-.002,.306,.009,p.steel,{rx:Q})
 spokes.box(-.127,0,.004,.064,.148,.019,p.nickel,{shape:'mould'})
 for(let i=0;i<5;i++){
  const a=4*Q*i/5
  for(const k of sides){
   const b=a+k*.206
   spokes.box(.14*Math.sin(b),.14*Math.cos(b),.017,.037,.179,.023,black,{rz:-a-k*.335})
   spokes.box(.139*Math.sin(b),.139*Math.cos(b),.03,.013,.162,.007,p.lead,{rz:-a-k*.335})
  }
  spokes.pole(.044*Math.sin(a),.044*Math.cos(a),.033,.016,.017,p.nickel,{rx:Q})
 }
 spokes.pole(0,0,.021,.129,.019,black,{rx:Q})
 spokes.pole(0,0,.033,.066,.013,p.steel,{rx:Q})
 for(let i=0;i<4;i++)spokes.pole((i-1.5)*.011,0,.042,.014,.006,p.nickel,{rx:Q})
}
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
   compactWheel(f.at(s*.772,.338,z),s)
  }
 }
 zone('q2-cabin')
 zone('q2-windows')
 f.box(-.411,1.045,.748,.25,.162,.013,['steel','#172b52'],{rx:-.748,solid:false})
 f.box(-.411,1.057,.776,.227,.046,.017,white,{rx:-.748,solid:false,text:'Q2 30 TDI',ink:'#10182c',decal:true})
 return [zone('q2-rear'),zone('q2-front')]
}
