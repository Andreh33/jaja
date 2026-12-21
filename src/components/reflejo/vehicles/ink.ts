import {profile, type Coachwork, type XYZ} from '../../district/vehicles-kit'
import type {Measures} from '../../district/vehicles-body'
import type {Material} from 'three'

// The same ribbons used by the school run across the quarter panel,
// through the rear arch and into the rocker. Keep the paint on the panel
// with constant offsets following its own local normal field.
export function ink(c:Coachwork,m:Measures,paint:Material){
 const upper=profile([[-2.15,.88],[-2.03,1.246],[-1.89,1.43],[-1.55,1.158],[-1.33,.994],[-1.08,.777],[-.741,.593],[-.27,.495],[.49,.455],[1.046,.379]])
 const mid=profile([[-2.15,.85],[-2.03,1.189],[-1.975,1.303],[-1.65,1.049],[-1.34,.891],[-1.07,.675],[-.818,.524],[-.27,.435],[.49,.391],[1.046,.32]])
 const low=profile([[-2.15,.846],[-1.94,.837],[-1.537,.794],[-1.31,.579],[-1.06,.464],[-.682,.405],[.241,.338],[1.046,.273]])
 const purple=profile([[-1.06,.444],[-.54,.383],[.1,.333],[.71,.268]])
 const violet=profile([[-1.06,.386],[-.54,.336],[.1,.307],[.71,.268]])
 const sill=()=>.267
 for(const d of [-1,1]){
  const face=(x:number,y:number):XYZ=>{
   const base=m.belt(x)
   if(y<=base)return m.side(x,y,d,.014)
   let a=x
   for(let j=0;j<3;j++)a+=x-m.cell(a,0,d)[0]
   const top=m.cell(a,1,d)
   const f=Math.min(1,(y-base)/Math.max(.025,top[1]-base))
   return m.cell(a,f,d,.014)
  }
  function band(left:number,right:number,lower:(x:number)=>number,higher:(x:number)=>number,colour:string){
   c.patch(paint,Math.ceil((right-left)*31),7,(u,v)=>{
    const x=left+(right-left)*u
    const a=lower(x),b=higher(x)
    const limit=Math.max(a,m.lower(x)+.032)
    const y=Math.min(b-.001,limit)+v*Math.max(.001,b-limit)
    return face(x,y)
   },d<0,colour)
  }
  band(-2.15,1.046,mid,upper,'#00affc')
  band(-2.15,1.046,low,mid,'#01499d')
  band(-1.049,.71,violet,purple,'#9231b1')
  band(-1.049,.71,sill,violet,'#5a137d')
 }
}
// A continuous wire signature on the tiny polished oval on both bumpers.
// The original vector strokes are sampled in millimetres on its local plane.
export const fordStroke=[
  [[-67,14],[-77,22],[-71,36],[-36,39],[7,32],[17,39],[10,23],[-28,29],[-68,19]],
  [[-22,28],[-32,21],[-48,-13],[-63,-32],[-77,-29],[-80,-14],[-66,-10]],
  [[-55,-5],[-40,-4],[-28,1],[-29,11],[-34,10],[-33,1],[-29,-2]],
  [[-10,1],[-18,9],[-30,-14],[-29,-26],[-18,-23],[-8,-5],[-12,0],[-13,-11],[0,-9],[11,1]],
  [[11,6],[-6,-23]],
  [[1,-10],[18,10],[24,4],[19,-7],[30,-5]],
  [[52,0],[46,7],[32,-4],[26,-20],[31,-28],[43,-17],[77,34]],
  [[60,7],[48,-14],[50,-24],[66,-10]],
]
export function signature(c:Coachwork,m:Measures,paint:Material){
 for(const d of [-1,1]){
  const y=d>0?.866:.998
  const p=m.face(d,0,y,.017)
  for(const path of fordStroke){
   c.line(paint,path.map(([u,v])=>{
    const yy=v*.000541
    return [p[0]+d*(.008-(d>0?.351:.047)*yy/.415),y+yy,-d*u*.000746]
   }),.00173,path.length*2,false,'#fafcff')
  }
 }
}
