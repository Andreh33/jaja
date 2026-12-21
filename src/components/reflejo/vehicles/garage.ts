import {wheel} from './forged'
import {compactBody} from './compact'
import {Frame,Q,p,sides,type Paint} from '../city/kit'
import type {Part} from '../city/types'
import type {Vehicle} from '../city/coachwork'
import {frameBoxes,type Body,type Shell} from './bounds'
import {measures,sockets,type InteriorPart} from './interior'

const agora='autoescuela-agora',autos='autos-rs-montijo'
const pearl:Paint=['steel','#f1f3f5'], black:Paint=['steel','#13161a'],blue:Paint=['steel','#013882']
const glint:Paint=['steel','#ffffff']


function interior(f:Frame,model:Vehicle,chassis:Part){
 const d=measures(model)
 const attach=(frame:Frame,slot:InteriorPart,angle=0)=>{
  const [x,y,z,w,h,depth]=sockets[slot]
  return frame.box(x,y,z,w,h,depth,glint,{shape:`${slot}-${model}`,rx:angle})
 }
 for(const s of sides)attach(f.at(s*d.side,d.base,d.head-.1),'bucket')
 attach(f.at(0,d.base,-1.161),'bench')
 attach(f,'fascia')
 attach(f.at(d.side,d.wheel,d.column),'helm',d.recline)
 attach(f.at(0,model==='kuga'?1.39:model==='school'?1.273:1.291,model==='kuga'?.359:model==='occasion'?.319:.436),'rearview')
 attach(f.trimOn(chassis),'cards')
 if(model==='kuga'){
  const group='ticket-'+f.city.parts.length
  f.box(-.389,1.129,.844,.246,.201,.011,blue,{rx:-.627,solid:false,group})
  f.box(-.389,1.144,.844,.201,.055,.012,pearl,{rx:-.627,solid:false,group,text:'FORD KUGA',ink:black[1],decal:true})
 }
}

function plate(f:Frame,host:Part,learner:boolean){
 const plate=f.box(0,0,0,.535,.114,.017,pearl,{shape:'mould',solid:false,group:host.group})
 const t=f.trimOn(plate)
 t.box(0,0,-.006,.556,.134,.026,black,{shape:'mould'})
 t.box(-.237,0,.011,.043,.104,.005,blue)
 for(const s of sides)t.pole(s*.222+.024,0,.011,.008,.004,p.lead,{rx:Q})
 f.box(.021,0,.01,.422,.086,.0019,pearl,{text:learner?'ÁGORA':'AUTOS RS',ink:black[1],
 brand:learner?agora:autos,decal:true,solid:false,group:host.group})
}

function learnerCrown(f:Frame){
 const group='crown-'+f.city.parts.length
 const base=f.box(0,.021,0,1.024,.047,.293,black,{shape:'mould',group})
 const t=f.trimOn(base)
 t.box(0,.115,0,.952,.166,.113,pearl,{shape:'mould'})
 t.box(0,.208,0,.949,.024,.136,pearl,{shape:'mould'})
 t.box(0,.222,0,.936,.008,.104,p.nickel)
 for(const s of sides){
  const side=f.at(0,.125,s*.093,s>0?0:2)
  const face=side.box(0,0,0,.963,.187,.016,pearl,{rx:-.403,group})
  const c=side.trimOn(face)
  c.box(-.094,.005,.011,.716,.137,.018,pearl,{rx:-.403})
  side.box(-.096,.013,.027,.641,.148,.002,pearl,{rx:-.403,solid:false,text:'ÁGORA',ink:blue[1],brand:agora,decal:true,group})
  c.box(.372,.007,.016,.161,.156,.016,blue,{rx:-.403,shape:'mould'})
  c.box(.353,.013,.028,.027,.102,.008,glint,{rx:-.403})
  c.box(.379,-.023,.043,.08,.026,.008,glint,{rx:-.403})
  t.box(.435*s,-.037,0,.104,.09,.244,black,{shape:'mould'})
  t.box(.473*s,.099,0,.017,.135,.184,pearl)
 }
}

export function showroomCar(bay:Frame,model:Vehicle){
 const f=bay.at(0,model==='school'?.092:.106,0)
 const parts=f.city.parts
 const chassisID=parts.length
 assemble(f,model)
 // The shell is always the first collider. Keep its exact authoring
 // origin as the pivot for wheels, steering, decals and the seated rig.
 const chassis=parts[chassisID]
 chassis.automobile=model
 chassis.x=f.x
 chassis.z=f.z
 for(let i=chassisID;i<parts.length;i++){
  const part=parts[i]
  if(i!==chassisID)part.carrier=chassisID
  if(part.extra)for(const trim of part.extra)trim.carrier=chassisID
 }
}
function assemble(f:Frame,model:Vehicle){
 const suv=model==='kuga',learner=model==='school'
 if(model==='occasion'){
  const initial=f.city.parts.length
  const [rear,front]=compactBody(f)
  plate(f.at(0,.47,2.112),front,false)
  plate(f.at(0,.574,-2.095,2),rear,false)
  interior(f,model,f.city.parts[initial])
  return
 }
 const body:Body=suv?'kuga':'golf'
 const [w,h,d]=suv?[.921,.936,.939]:[.86,.85,.865]
 const enamel:Paint=glint
 const group=(id:string)=>id+'-'+f.city.parts.length
 const zone=(t:Frame,shape:Shell,paint:Paint,bundle?:string)=>{
  const [a,b,c,x,y,z]=frameBoxes[shape]
  return t.box((x+a)*w/2,(y+b)*h/2,(z+c)*d/2,(x-a)*w,(y-b)*h,(z-c)*d,paint,
   {shape,map:paint[0]==='glass'?undefined:'esmalte',group:bundle})
 }
 const skin=zone(f,`${body}-skin`,enamel,group('doors'))
 zone(f,`${body}-windows`,['glass','#486775'])
 zone(f,`${body}-cabin`,enamel)
 const pan=f.trimOn(skin)
 // The chassis masks the opposite arches at wheel height. The four liners
 // remain attached to the floor pan when a wheel is knocked off.
 const underside:Paint=['rubber','#121417']
 pan.box(0,.333*h,0,1.49*w,.224*h,4.421*d,underside,{shape:'mould'})
 pan.box(0,.249*h,-.007,1.362*w,.1*h,3.994*d,black)
 for(const i of sides){
  pan.box(i*.813*w,.284*h,0,.175*w,.119*h,2.067*d,underside,{shape:'mould'})
  pan.pole(i*.291*w,.22*h,-.37*d,.096,2.951*d,p.iron,{rx:Q})
  pan.box(0,.397*h,i*1.449*d,1.39*w,.173*h,.529*d,underside)
  pan.pole(0,.391*h,i*1.455*d,.103,1.689*w,p.lead,{rz:Q})
  for(const s of sides){
   const fender=pan.at(s*.631*w,.527*h,i*(suv?1.451:1.493)*d,s)
   fender.box(0,0,0,1.092*d,.661*h,.127*w,underside,{shape:'mould'})
   for(let j=-4;j<=4;j++){
    const a=j*.392
    fender.box((suv?.489:.464)*d*Math.sin(a),(.51*Math.cos(a)-.157)*h,.093*w,.206*d,.053*h,.21*w,underside,{rz:-a})
   }
  }
 }
 for(const s of sides){
  const hood=zone(f,`${body}-${s===1?'front':'rear'}`,enamel,group('bumper'))
  if(s===1)zone(f.trimOn(hood),`${body}-lens`,['glass','#b8ced5'])
  const y=s===1?(suv?.424:.599):.713
  if(suv&&s===-1){
   f.at(0,.898*h,-2.433*d,2).box(0,0,0,.421,.079,.0021,black,{decal:true,solid:false,text:'K U G A',ink:'#dde2e4',group:hood.group})
  }
  plate(f.at(0,y*h,(s===1?(suv?2.488:2.494):-2.481)*d,s>0?0:2),hood,learner)
  const r=(suv?.394:.385)*h
  for(const end of sides){
   wheel(f.at(s*(suv?.861:.874)*w,r,(suv?1.451:1.493)*d*end),r,(suv?.264:.248)*w,s,model)
  }
  if(learner){
   const pivot=s>0
   f.at(s*.991*w,.756*h,pivot?.174:0,s).box(0,0,0,pivot?.983:1.34,pivot?.232:.311,.002,pearl,
    {text:'ÁGORA',brand:agora,ink:blue[1],decal:true,solid:false,rz:.036*s,group:skin.group})
  }
 }
 if(learner){
  zone(f.trimOn(skin),'golf-wrap',glint)
  learnerCrown(f.at(0,1.71*h,-.851*d))
 }
 interior(f,model,skin)
}
