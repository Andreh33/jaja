import {wheel} from './forged'
import {Frame,p,Q,sides,type Paint} from '../city/kit'
const axles=[-1.327,1.274]
const white:Paint=['steel','#ffffff'],black:Paint=['steel','#13161a'],smoke:Paint=['glass','#466073']
export const compactSizes={
 'q2-front':[0,0.4800718,1.887126,1.78,0.6872252,0.4447478],
 'q2-lens':[0,0.7197584,1.8689176,1.7838997,0.2054309,0.4085137],
 'q2-rear':[0,0.5570492,-1.8920811,1.756,0.8389009,0.4518378],
 'q2-tail-lens':[0,0.7900242,-1.8850039,1.7638997,0.2393004,0.4380854],
 'q2-skin':[0,0.5815215,-0.0015,1.8516331,0.8891289,4.1070001],
 'q2-cabin':[0,1.2111916,-0.5135,2.0639744,0.6257643,2.887],
 'q2-windows':[0,1.1910151,-0.5135,1.7775778,0.5598367,2.8570001],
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
 pan.box(0,.227,0,1.241,.118,3.616,black)
 for(const z of axles){
  pan.pole(0,.336,z,.089,1.542,p.steel,{rz:Q})
  for(const s of sides){
   pan.box(s*.576,.473,z,.089,.568,.841,black,{shape:'mould'})
   wheel(f.at(s*.772,.338,z),.338,.219,s,'occasion')
  }
 }
 zone('q2-cabin')
 zone('q2-windows')
 const group='ticket-'+f.city.parts.length
 f.box(-.411,1.045,.748,.25,.162,.013,['steel','#172b52'],{rx:-.748,solid:false,group})
 f.box(-.411,1.057,.776,.227,.046,.017,white,{rx:-.748,solid:false,group,text:'Q2 30 TDI',ink:'#10182c',decal:true})
 const rear=zone('q2-rear'),front=zone('q2-front')
 f.trimOn(rear).box(...compactSizes['q2-tail-lens'],['glass','#b8ced5'],{shape:'q2-tail-lens'})
 f.trimOn(front).box(...compactSizes['q2-lens'],['glass','#b8ced5'],{shape:'q2-lens'})
 return [rear,front]
}
