import {jamb} from './jamb'
import {headliner} from './headliner'
import {CabinMaker as C,type Point,quarter,role,mix,ink,leather,night,satin,steel,shell,carbon,aluminium} from './coach'
import type {Interior} from './interior'
import {sides} from '../city/kit'
const fabric='#36393c'
const upright:Point=[0,0,0]

/** The hip point is the origin of each seat. Upholstery wraps a contoured
 * bucket, with a different three-place rear bench, buckles and runner rails. */
export function bucket(c:C,d:Interior,rear=false){
 const a=d.model==='occasion',v=d.model==='school'
 const body=a?'#212427':v?'#282a2d':'#212023'
 const surface=(u:number,t:number,z=0):Point=>{
  const y=-.018+t*.567
  const p=Math.abs(u),r=Math.pow(p,1.9)
  const neck=Math.sin(t*Math.PI)
  const w=(.201+.017*neck-.025*t*t+.017*Math.sin(t*Math.PI*3))*u
  return [w,y,z-t*.134+.063+.087*r*neck-.03*Math.cos(t*Math.PI*2)+.026*r]
 }
 if(!rear){
  c.box([0,.239,-.046],[.406,.567,.125],night,role.hide,.056,[-.216,0,0])
  c.patch(18,19,(u,t)=>surface(2*u-1,t),body,role.hide)
  c.patch(12,21,(u,t)=>surface((u-.5)*1.24,.099+.837*t,.004+.003*Math.sin(10*t*Math.PI)),fabric,role.seat)
  for(const s of sides){
   c.patch(3,14,(u,t)=>{
    const [x,y,z]=surface(s,t)
    return [x-u*.027*s,y,z-u*.13]
   },night,role.hide,s<0)
   c.oval([s*.193,.238,.05],[.058,.257,.088],body,role.hide,20,[-.22,0,-s*.058])
   c.line(Array.from({length:18},(_,i)=>surface(s*.637,.083+.825*i/17,.008)),.002,d.thread,role.stitch,18)
   c.line(Array.from({length:13},(_,i)=>{
    const y=.051+i*.035
    return [s*(.164+.006*Math.sin(i*Math.PI/12)),y,.116-y*.184+.043*Math.sin(i*Math.PI/12)]
   }),.0016,d.thread,role.stitch,13)
   c.pipe([s*.074,.578,-.106],.0078,.166,aluminium,role.bright,upright,11)
   c.pipe([s*.074,.534,-.106],.016,.031,ink,role.plastic,upright,10)
   c.box([s*.213,-.021,.18],[.068,.109,.42],body,role.hide,.032,[.094,0,0])
   c.box([s*.186,-.094,.143],[.054,.058,.482],night,role.dark,.019)
   c.box([s*.188,-.121,.142],[.032,.018,.473],steel,role.brushed,.006)
   c.box([s*.223,.051,.041],[.031,.076,.057],ink,role.plastic,.007,[.197,0,.117*s])
   c.box([s*.223,.09,.047],[.022,.008,.039],'#bb2621',role.plastic,.003,[.197,0,.117*s])
   c.pipe([s*.229,.048,-.066],.037,.019,carbon,role.dark,[0,0,quarter],20)
   c.pipe([s*.24,.048,-.066],.032,.009,shell,role.plastic,[0,0,quarter],18)
  }
  c.box([0,.662,-.105],[.278,.189,.139],leather,role.hide,.062,[-.138,0,0])
  c.oval([0,.674,-.062],[.121,.078,.051],body,role.hide,18,[-.117,0,0])
  c.box([0,-.045,.178],[.401,.108,.48],body,role.hide,.045,[.064,0,0])
  c.box([0,.008,.219],[.28,.031,.376],fabric,role.seat,.014,[.047,0,0])
  for(let i=1;i<=5;i++){
   const y=.11+i*.057
   c.line(Array.from({length:6},(_,j)=>surface(-.584+.234*j,y/.567,.009)),.0013,leather,role.dark,6)
  }
  if(a||!v){
   c.box([0,.421,-.017],[.081,.023,.004],steel,role.brushed,.001)
   for(let i=-1;i<=1;i++)c.box([.013*i,.421,-.014],[.008,.014,.002],i?aluminium:d.line,role.stitch,0,[0,0,-.254])
  }
 }else{
  c.box([0,.224,-.025],[1.408,.51,.144],carbon,role.hide,.058,[-.23,0,0])
  c.box([0,.012,.157],[1.39,.151,.484],body,role.hide,.051)
  for(let n=-1;n<=1;n++){
   c.box([.442*n,.237,.036],[.354,.436,.06],fabric,role.seat,.024,[-.23,0,0])
   for(const s of sides){
    c.pipe([.442*n+.063*s,.504,-.102],.007,.122,satin,role.bright,upright,8)
    c.box([.442*n+.172*s,.254,.028],[.047,.438,.104],body,role.hide,.021,[-.23,0,0])
   }
   c.box([.442*n,.583,-.106],[.237,.169,.154],body,role.hide,.059,[-.135,0,0])
   c.box([.442*n,.089,.215],[.331,.031,.322],fabric,role.seat,.011)
  }
 }
}

export function doors(c:C,d:Interior){
 const h=d.brow,w=d.width
 c.box([0,d.base-.124,-.211],[1.397,.039,2.284],ink,role.lining,.028)
 c.box([0,h-.265,1.016],[1.31,.274,.418],night,role.dark,.058)
 c.force('fixed')
 for(const s of sides){
  const skin=(t:number,u:number,off=0):Point=>{
   const z=-1.42+2.35*t
   const x=w+.048*(1-Math.pow(2*t-1,2))-.063*Math.pow(1-u,3)
   return [s*(x-off),mix(d.base-.12,h-.072-.063*t,u),z]
  }
  c.patch(18,7,(t,u)=>skin(t,u),carbon,role.hide,s>0)
  c.patch(17,4,(t,u)=>skin(t,.477+.326*u,.021+.024*Math.sin(u*Math.PI)),leather,role.seat,s>0)
  c.line(Array.from({length:18},(_,j)=>skin(j/17,.828,.022)),.0095,steel,role.brushed,18)
  c.line(Array.from({length:18},(_,j)=>skin(j/17,.91,.021)),.019,carbon,role.hide,18)
  c.box([s*(w-.019),d.base+.126,-.097],[.098,.091,.676],shell,role.hide,.035)
  c.box([s*(w-.067),d.base+.134,-.036],[.026,.041,.19],night,role.black,.012)
  for(let j=0;j<4;j++)c.box([s*(w-.084),d.base+.134,-.086+.032*j],[.014,.016,.026],steel,role.plastic,.004)
  c.box([s*(w-.021),h-.193,.321],[.082,.085,.189],ink,role.dark,.034)
  c.box([s*(w-.06),h-.19,.314],[.024,.012,.121],satin,role.brushed,.006,[.118,0,0])
  for(let j=0;j<8;j++){
   c.box([s*(w-.026+.004*j),d.base-.033+j*.011,.453],[.012,.003,.198],ink,role.dark)
  }
 }
 c.force('cut')
 headliner(c,d,(s,t)=>[s*(w+.048*(1-Math.pow(2*t-1,2))),h-.072-.063*t,-1.42+2.35*t])
 jamb(c,d)
}

export function mirror(c:C){
 c.box([0,0,0],[.276,.082,.043],ink,role.plastic,.019)
 c.box([0,0,-.021],[.255,.065,.007],steel,role.mirror,.003)
 c.pipe([0,.053,.028],.017,.092,night,role.dark,[.392,0,0],14)
 c.box([0,.09,.041],[.114,.062,.059],ink,role.plastic,.023)
 c.box([0,-.041,-.003],[.034,.009,.013],carbon,role.plastic,.004)
 c.pipe([.072,-.037,-.021],.0017,.0025,'#58a972',role.screen,undefined,8)
}
