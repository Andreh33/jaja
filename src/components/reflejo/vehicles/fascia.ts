import {CabinMaker as C,type Point,quarter,tau,role,signed,mix,ink,leather,night,satin,steel,shell,carbon,aluminium} from './coach'
import type {Interior} from './interior'
import {sides} from '../city/kit'

const graphite='#191c20',trim='#474e56'
const level:Point=[0,0,0]
type Screen=1|2
function screen(c:C,x:number,y:number,z:number,w:number,h:number,slot:Screen,tilt:number){
 c.box([x,y,z+.016],[w+.047,h+.026,.041],ink,role.black,.012,[tilt,0,0])
 c.box([x,y,z-.003],[w+.009,h+.007,.006],carbon,role.dark,.002,[tilt,0,0])
 c.patch(8,4,(u,v)=>{
  const t=(v-.5)*h
  return [x+(.5-u)*w,y+t*Math.cos(tilt),z-.007+t*Math.sin(tilt)]
 },'#ffffff',role.screen,false,slot)
}

function turbine(c:C,x:number,y:number,z:number,r=.051){
 c.pipe([x,y,z+.018],r,.041,trim,role.brushed,undefined,24,.926)
 c.pipe([x,y,z-.004],r*.853,.011,night,role.dark,undefined,24)
 c.ring([x,y,z-.011],r*.781,.0045,satin,role.bright)
 c.ring([x,y,z-.012],r*.637,.0025,steel,role.brushed)
 for(let j=0;j<7;j++){
  const a=j*tau/7
  c.box([x+.326*r*Math.cos(a),y+.326*r*Math.sin(a),z-.01],[r*.581,.003,.009],shell,role.plastic,0,[.147,0,a+.152])
 }
 c.pipe([x,y,z-.015],.008,.02,satin,role.brushed)
}

function grille(c:C,x:number,y:number,z:number,w:number,h:number){
 c.box([x,y,z+.008],[w+.012,h+.009,.032],steel,role.brushed,.006)
 c.box([x,y,z],[w,h,.019],ink,role.dark,.005)
 for(let i=1;i<6;i++)c.box([x,y-h*.5+h*i/6,z-.011],[w-.009,.0036,.012],carbon,role.plastic,0,[.087,0,0])
 c.box([x,y,z-.013],[.017,h-.007,.014],graphite,role.black,.005)
 c.box([x,y,z-.018],[.02,.007,.008],satin,role.brushed,.002)
}

function regulator(c:C,x:number,y:number,z:number,r:number){
 c.pipe([x,y,z],r,.024,ink,role.plastic,undefined,16)
 c.pipe([x,y,z-.014],r*.872,.015,steel,role.brushed,undefined,20)
 c.pipe([x,y,z-.022],r*.791,.006,carbon,role.hide,undefined,16)
 c.box([x,y+r*.538,z-.025],[.0019,r*.435,.002],aluminium,role.stitch)
}

function selector(c:C,d:Interior){
 const vw=d.model==='school',audi=d.model==='occasion'
 const y=d.base+.046
 c.box([0,y-.103,-.041],[.302,.184,1.023],night,role.plastic,.037)
 c.box([0,y-.014,-.029],[.251,.032,.811],steel,role.brushed,.015)
 c.box([0,y,-.021],[.231,.024,.782],ink,role.black,.011)
 c.box([0,y+.016,-.338],[.25,.134,.357],carbon,role.hide,.042)
 for(const s of sides)c.line([[s*.094,y+.081,-.427],[s*.094,y+.082,-.244],[s*.091,y+.078,-.196]],.0015,d.thread,role.stitch,6)
 for(let i=-1;i<=1;i++){
  c.box([.085,y+.014,.167+i*.048],[.032,.014,.039],shell,role.plastic,.005)
  c.box([.085,y+.022,.167+i*.048],[.009,.002,.003],aluminium,role.stitch)
 }
 for(const s of sides){
  c.ring([s*.048,y+.018,-.069],.038,.0037,steel,role.brushed,18,[quarter,0,0])
  c.pipe([s*.048,y+.014,-.069],.034,.009,ink,role.dark,level,16)
 }
 if(vw||audi){
  c.box([-.014,y+.018,.201],[.152,.022,.194],satin,role.brushed,.009)
  c.patch(24,7,(u,v)=>{
   const a=tau*u
   const warp=.817+.087*Math.sin(6*a+v*1.72)
   const r=(.073-.049*v)*warp
   return [-.014+r*signed(Math.cos(a),.716),y+.029+v*.098,.21+1.168*r*signed(Math.sin(a),.746)-.027*v]
  },leather,role.hide)
  c.pipe([-.014,y+.128,.18],.021,.067,satin,role.brushed,[.078,0,0],17)
  c.oval([-.014,y+.173,.173],[.038,.043,.041],night,role.hide,16)
  c.oval([-.014,y+.203,.169],[.031,.017,.031],trim,role.brushed,13)
  for(const s of sides)c.box([-.014+.012*s,y+.219,.168],[.002,.003,.024],satin,role.stitch)
  c.box([-.014,y+.219,.168],[.026,.003,.002],satin,role.stitch)
 }else{
  c.pipe([-.021,y+.026,.206],.054,.031,satin,role.brushed,level,26)
  c.pipe([-.021,y+.047,.206],.048,.026,carbon,role.hide,level,28)
  c.ring([-.021,y+.056,.206],.043,.0032,aluminium,role.bright,28,[quarter,0,0])
  c.pipe([-.021,y+.057,.206],.034,.009,night,role.black,level,24)
  for(let i=0;i<20;i++){
   const a=i*tau/20
   c.box([-.021+.048*Math.cos(a),y+.046,.206+.048*Math.sin(a)],[.003,.022,.004],steel,role.brushed,0,[0,-a,0])
  }
 }
}

export function fascia(c:C,d:Interior){
 const vw=d.model==='school',audi=d.model==='occasion',kuga=d.model==='kuga'
 const x=d.side,y=d.brow,z=d.column+.171
 const width=d.width-.022
 const upper=(u:number,v:number,h=0):Point=>{
  const q=(u-.5)*2
  const brow=.072*Math.exp(-((((q*width-x)/.193)**4)))
  const level=y-.061+.057*Math.sin(v*Math.PI)+brow*(1-v)
  return [q*width*(1-.056*v),level+h,z+.419*v+.068*q*q]
 }
 c.patch(41,9,(u,t)=>upper(u,t),carbon,role.dash,true)
 c.patch(41,5,(u,t)=>{
  const [x,y,z]=upper(u,0)
  return [x,y-.269*t,z+.037*t-.014*Math.sin(t*Math.PI)]
 },leather,role.dash)
 c.box([0,y-.265,z+.264],[2*width,.25,.49],night,role.dark,.046)
 c.box([-.391,y-.223,z+.019],[.549,.146,.069],shell,role.plastic,.027,[.061,0,0])
 c.box([-.412,y-.194,z-.018],[.11,.014,.011],steel,role.brushed,.003)
 c.line(Array.from({length:42},(_,i)=>upper(i/41,.018,.002)),.0016,d.thread,role.stitch,41)
 c.line(Array.from({length:39},(_,i)=>upper(i/38,.91,.003)),.0043,night,role.dark,38)

 // Dash-top grille, defroster and gunmetal blade above the glovebox.
 for(let i=-4;i<=4;i++)c.box([.032*i,y-.015,z+.263],[.004,.004,.119],night,role.dark)
 const dash=(t:number,a:number):Point=>[mix(-.66,-.137,t),y-.113+a*.038+.024*t*t,z-.039+.036*(1-t)]
 c.patch(16,3,dash,audi?steel:trim,role.brushed)
 c.line(Array.from({length:16},(_,i)=>dash(i/15,.983)),.0025,satin,role.bright,16)
 c.line(Array.from({length:16},(_,i)=>dash(i/15,.04)),.0014,d.line,role.stitch,16)
 c.box([0,y-.251,z-.034],[.298,.348,.112],graphite,role.black,.033,[.112,0,0])
 c.box([0,y-.394,z-.019],[.278,.256,.14],carbon,role.plastic,.021,[.067,0,0])

 // The field of view from the driver's eye clears the gauge shroud.
 const hood=(u:number,v:number):Point=>{
  const a=.104+u*(Math.PI-.208)
  return [x+.186*signed(Math.cos(a),.718),y-.129+.14*signed(Math.sin(a),.676)-v*.023,z-.044+.139*v-.055*Math.sin(a)]
 }
 c.patch(28,5,hood,graphite,role.dash,true)
 for(const s of sides){
  c.patch(16,3,(u,v)=>{
   const [x,y,z]=hood((.5+.5*s)+u*(s<0?.43:-.43),v*.55)
   return [x-s*.004,y-.004,z]
  },ink,role.dark,s>0)
 }
 c.line(Array.from({length:27},(_,j)=>hood(j/26,0)),.0052,ink,role.dark,26)
 c.pipe([x,d.wheel-.021,d.column+.112],.032,.168,night,role.plastic,[quarter-.206,0,0],24,.788)
 screen(c,x,y-.068,z-.016,.286,.11,1,.041)
 for(const s of sides){
  // Column switches, indicator and wash stalks.
  c.line([[x+.041*s,d.wheel,d.column+.101],[x+.113*s,d.wheel+.01,d.column+.097],[x+.171*s,d.wheel+.045,d.column+.087]],.0095,ink,role.plastic,6)
  c.pipe([x+.155*s,d.wheel+.038,d.column+.089],.014,.055,shell,role.plastic,[0,0,quarter+s*.412],14)
  for(const a of [-1,1])c.pipe([x+s*(.155+.012*a),d.wheel+.038+.005*a,d.column+.089],.0142,.002,steel,role.brushed,[0,0,quarter+s*.412],12)
 }

 if(audi){
  for(const s of sides){
   turbine(c,s*.083,y-.177,z-.078,.047)
   turbine(c,s*.676,y-.117,z+.007,.053)
  }
  screen(c,0,y+.002,z+.012,.212,.109,2,.093)
 }else{
  for(const s of sides){
   grille(c,s*.672,y-.122,z+.007,.108,.086)
   grille(c,s*.074,y-(kuga?.149:.114),z-.078,.117,.052)
  }
  if(vw)screen(c,0,y-.237,z-.101,.191,.107,2,.118)
  else screen(c,0,y-.012,z-.032,.217,.115,2,.108)
 }
 const levelControls=vw?y-.343:y-.264
 for(const s of sides){
  regulator(c,.102*s,levelControls,z-.1,.027)
  if(vw)regulator(c,.123*s,y-.263,z-.105,.013)
  for(let j=0;j<4;j++)c.box([s*.125,y-.171-.019*j,z-.102],[.012,.003,.004],steel,role.stitch)
 }
 c.box([0,levelControls,z-.102],[.135,.035,.019],ink,role.black,.007)
 for(let i=-2;i<=2;i++){
  c.box([i*.025,levelControls,z-.113],[.021,.017,.005],shell,role.plastic,.002)
  c.box([i*.025,levelControls,z-.116],[.008,.001,.003],i?aluminium:'#ef3c29',role.stitch)
 }
 c.box([x-.173,y-.186,z-.026],[.036,.031,.013],ink,role.plastic,.006)
 c.pipe([x-.173,y-.186,z-.034],.013,.009,steel,role.brushed)
 c.pipe([x-.173,y-.186,z-.04],.011,.006,'#82252b',role.black)
 selector(c,d)
}
