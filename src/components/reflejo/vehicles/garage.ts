import {compactBody} from './compact'
import {Frame,Q,p,sides,type Paint} from '../city/kit'
import type {Part} from '../city/types'
import type {Vehicle} from '../city/coachwork'
import {frameBoxes,type Body,type Shell} from './bounds'
import {arc} from '../city/masonry'

const agora='autoescuela-agora',autos='autos-rs-montijo'
const pearl:Paint=['steel','#f1f3f5'], black:Paint=['steel','#13161a'],blue:Paint=['steel','#013882']
const glint:Paint=['steel','#ffffff']

function wheel(f:Frame,r:number,d:number,side:number,suv:boolean){
 const group='rim-'+f.city.parts.length
 f.pole(0,0,0,r*2,d,['rubber','#191a1c'],{rz:Q,shape:'tyre',group})
 const rim=f.pole(0,0,0,r*1.41,d*.951,p.nickel,{rz:Q,shape:'alloy',group})
 const face=f.trimOn(rim).at(side*d*.443,0,0,side)
 face.pole(0,0,-d*.581,1.984*r,.044,['rubber','#0e1013'],{rx:Q})
 face.pole(0,0,-.013,1.18*r,.018,black,{rx:Q})
 face.pole(0,0,-.004,.991*r,.009,['steel','#434751'],{rx:Q})
 face.box(-.407*r,0,0,.094,.154,.038,suv?p.red:p.zinc,{shape:'mould'})
 for(let i=0;i<5;i++){
  const a=i*Q*.8
  const fork=suv?.233:.178
  for(const s of sides){
   const b=a+s*fork
   face.box(.418*r*Math.sin(b),.418*r*Math.cos(b),.011,.036,r*.461,.032,p.nickel,{rz:-a-s*fork*1.7})
   face.box(.426*r*Math.sin(b),.426*r*Math.cos(b),.029,.011,r*.409,.006,suv?p.ironBlue:p.steel,{rz:-a-s*fork*1.71})
  }
  face.box(.242*r*Math.sin(a),.242*r*Math.cos(a),.011,.05,r*.206,.026,p.lead,{rz:-a})
 }
 face.pole(0,0,.025,.146,.032,p.lead,{rx:Q})
 face.pole(0,0,.047,.081,.017,p.nickel,{rx:Q})
 face.pole(0,0,.057,.063,.009,suv?blue:black,{rx:Q})
 for(let i=0;i<5;i++){
  const a=Q*.8*i
  face.pole(.057*Math.sin(a),.057*Math.cos(a),.042,.016,.009,black,{rx:Q})
 }
}

function interior(f:Frame,suv:boolean){
 const upholstery:Paint=['cloth',suv?'#302e31':'#2e3135']
 const seatHeight=suv?.89:.771
 for(const s of sides){
  const t=f.at(s*(suv?.442:.4),seatHeight,suv?-.312:-.23)
  const back=t.box(0,0,0,.463,.551,.136,black,{rx:-.211,shape:'mould'})
  const edge=t.trimOn(back)
  edge.box(0,-.252,.145,.466,.158,.477,black,{shape:'mould'})
  edge.box(0,.026,.057,.366,.461,.069,upholstery,{rx:-.211,shape:'mould'})
  for(const j of sides){
   edge.orb(j*.197,-.03,.072,.113,.511,.149,black,{rx:-.211})
   edge.pole(.069*j,.291,-.074,.015,.151,p.nickel)
   edge.box(.163*j,.01,.095,.006,.449,.007,suv?p.red:p.zinc,{rx:-.211})
  }
  edge.box(0,.393,-.091,.271,.184,.131,black,{rx:-.166,shape:'mould'})
  edge.box(0,.358,-.884,.269,.176,.136,upholstery,{shape:'mould'})
 }
 f.box(0,seatHeight-.054,-1.192,1.397,.606,.189,black,{shape:'mould',rx:-.19})
 const dash=f.box(0,seatHeight+.061,.591,1.442,.159,.372,black,{shape:'mould'})
 const detail=f.trimOn(dash).at(0,seatHeight+.041,.382,2)
 detail.box(0,0,0,1.312,.022,.057,p.nickel)
 detail.box(0,.081,.027,.269,.17,.052,p.iron,{shape:'mould'})
 detail.box(0,.086,.055,.229,.114,.021,p.sea,{opaque:true})
 for(const s of sides){
  detail.pole(-.416+s*.071,.066,.038,.129,.045,p.zinc,{rx:Q})
  detail.pole(-.416+s*.071,.066,.046,.114,.044,black,{rx:Q})
  detail.box(-.418+s*.071,.059,.069,.069,.005,.006,p.red,{rz:s*.47})
  detail.box(s*.229,.079,.023,.129,.081,.059,p.steel,{shape:'mould'})
  for(let i=-1;i<=1;i++)detail.box(s*.229,.08+i*.021,.055,.121,.011,.01,black)
 }
 const steering=f.at(.409,seatHeight+.099,.247,2)
 const hub=steering.pole(0,0,0,.121,.139,p.iron,{rx:Q})
 const rim=steering.trimOn(hub)
 arc(rim,.164,.164,.027,.027,.034,black,20,0,Q*4)
 for(const a of [-Q,Q,0]){
  rim.box(.096*Math.sin(a),-.096*Math.cos(a),0,.044,.164,.042,p.lead,{rz:a})
 }
 rim.pole(0,0,.069,.117,.037,black,{rx:Q})
 rim.pole(0,0,.091,.053,.019,p.nickel,{rx:Q})
 const mirror=f.box(0,suv?1.445:1.291,suv?.44:.418,.231,.076,.056,black,{shape:'mould'})
 const face=f.trimOn(mirror).at(0,suv?1.445:1.291,suv?.44:.418)
 face.box(0,0,-.026,.211,.059,.023,p.mirror,{opaque:true,shape:'mould'})
 face.pole(0,.044,.013,.024,.088,black)
 if(suv){
  f.box(-.389,1.129,.844,.246,.201,.011,blue,{rx:-.627,solid:false})
  f.box(-.389,1.144,.844,.201,.055,.012,pearl,{rx:-.627,solid:false,text:'FORD KUGA',ink:black[1],decal:true})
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
  const [rear,front]=compactBody(f)
  plate(f.at(0,.47,2.112),front,false)
  plate(f.at(0,.574,-2.095,2),rear,false)
  interior(f,false)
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
 pan.box(0,.551*h,-.007,1.362*w,.437*h,3.994*d,black)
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
  const y=s===1?(suv?.424:.599):.713
  if(suv&&s===-1){
   f.at(0,.898*h,-2.433*d,2).box(0,0,0,.421,.079,.0021,black,{decal:true,solid:false,text:'K U G A',ink:'#dde2e4',group:hood.group})
  }
  plate(f.at(0,y*h,(s===1?(suv?2.488:2.494):-2.481)*d,s>0?0:2),hood,learner)
  const r=(suv?.394:.385)*h
  for(const end of sides){
   wheel(f.at(s*(suv?.861:.874)*w,r,(suv?1.451:1.493)*d*end),r,(suv?.264:.248)*w,s,suv)
  }
  if(learner){
   f.at(s*.991*w,.756*h,0,s).box(0,0,0,1.34,.311,.002,pearl,
    {text:'ÁGORA',brand:agora,ink:blue[1],decal:true,solid:false,rz:.036*s,group:skin.group})
  }
 }
 if(learner){
  zone(f.trimOn(skin),'golf-wrap',glint)
  learnerCrown(f.at(0,1.71*h,-.851*d))
 }
 interior(f,suv)
}
