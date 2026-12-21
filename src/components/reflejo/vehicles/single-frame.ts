import {Casting,type Vec} from './casting'
import {profile} from '../../district/vehicles-kit'
import {Q,sides} from '../city/kit'

// Seven recessed elements under the same high-polycarbonate cover.
// Parameter u runs along the contour from the centre grille to the wing.
const carbon='#202328',black='#0c1015',edge='#343b43',tread='#111419',
  brushed='#818a91',ice='#d4edff',beam='#426887',pearl='#d2d7d9'
const across=profile([[0,.473],[.37,.622],[.641,.746],[.688,.776],
 [.736,.806],[.81,.834],[.883,.854],[.971,.867],[1,.869]])
const height=profile([[0,.773],[.091,.772],[.438,.774],[.609,.782],
 [.754,.793],[.88,.816],[1,.834]])
const low=profile([[0,.634],[.101,.638],[.176,.639],[.542,.651],
 [.692,.659],[.836,.708],[1,.801]])
const forward=profile([[0,2.073],[.161,2.076],[.481,2.076],[.627,2.071],
 [.698,2.059],[.742,2.039],[.803,2.002],[.879,1.941],[.941,1.863],[1,1.707]])

function lens(sign:number,u:number,v:number,pad=0):Vec{
 const t=u<.69?0:Math.min(1,(u-.69)/.12)
 const x=across(u)-.059*v*Math.max(0,1-u/.508)+pad*t
 const y=low(u)+(height(u)-low(u))*v
 const z=forward(u)-.009*v+pad*(1-t)
 return [sign*x,y,z]
}

export function fairing(c:Casting,glass=false){
 for(const s of sides){
  const skin=(u:number,v:number)=>lens(s,u,v,.021+.002*Math.sin(Math.PI*v))
  if(glass){
   c.panel(34,7,skin,pearl,s<0)
   continue
  }
  c.panel(39,7,(u,v)=>lens(s,u,v),black,s<0)
  c.panel(39,5,(u,v)=>lens(s,.017+.955*u,.041+.918*v,.0014),carbon,s<0)
  c.panel(27,4,(u,v)=>lens(s,.027+.622*u,.11+.653*v,.002),black,s<0)
  // Silver returns fold over a satin gasket behind the exterior pane.
  for(const a of [0,1]){
   c.panel(39,3,(u,v)=>lens(s,u,a,.019*v),edge,s*(a-.5)>0)
   c.panel(39,2,(u,v)=>lens(s,u,a+(.5-a)*v*.069,.019+.002*Math.sin(v*Math.PI)),brushed,s<0)
   c.panel(39,2,(u,v)=>lens(s,u,a,-.013*v),black,s*(a-.5)<0)
   c.panel(5,2,(u,v)=>lens(s,a,u,-.008+.026*v),black,s*(a-.5)>0)
  }
  // Inner projector barrel, polished annuli and seven individual lenses.
  for(let i=0;i<7;i++){
   const x=.097+i*.0711
   const middle=lens(s,x,.381,.0041)
   const spot=(u:number,v:number,h:number):Vec=>{
    const a=4*Q*u
    const px=Math.cos(a)*.0142*v,py=Math.sin(a)*.0171*v
    return [middle[0]+s*(px-.137*py),middle[1]+py,middle[2]+h-.061*py]
   }
   for(const [a,b,z,h,col]of [[1.168,1.002,.0003,.0075,edge],
    [1.002,.893,.0075,.0085,brushed],[.893,.819,.0085,.0082,pearl],
    [.819,.681,.0082,.0038,carbon],[.681,.552,.0038,.0042,brushed]] as const){
    c.panel(16,1,(u,v)=>spot(u,a+(b-a)*v,z+(h-z)*v),col,s<0)
   }
   c.panel(16,4,(u,v)=>spot(u,v*.616,.0125-.006*v*v),beam,s<0)
   c.panel(5,1,(u,v)=>spot(.083+.291*u,.431+.061*v,.0124),ice,s<0)
   c.panel(2,2,(u,v)=>spot(.337+.084*u,.442+.127*v,.0119),pearl,s<0)
   const strip=(u:number,v:number)=>lens(s,x-.046+.069*u,.121+.062*v,.006)
   c.panel(4,2,strip,brushed,s<0)
  }
  // A scored horizontal waveguide with a bank of diamond prisms.
  c.panel(33,2,(u,v)=>lens(s,.015+.949*u,.699+.169*v,.007),edge,s<0)
  c.panel(31,2,(u,v)=>lens(s,.017+.936*u,.74+.091*v,.013),ice,s<0)
  for(let i=0;i<10;i++){
   const t=.034+.0494*i
   const diamond=(u:number,v:number)=>lens(s,t+.041*u+.018*v,.604+.136*v,.013+.00061*Math.sin(u*Math.PI))
   c.panel(3,2,diamond,i<4?ice:'#98afbd',s<0)
  }
  c.panel(19,3,(u,v)=>lens(s,.559+.286*u,.232+.343*v,.006),edge,s<0)
  for(let i=0;i<9;i++){
   c.panel(2,1,(u,v)=>lens(s,.565+.0278*i+.019*u,.258+.29*v,.009),i%3?brushed:pearl,s<0)
  }
  c.panel(16,2,(u,v)=>lens(s,.768+.179*u,.181+.093*v,.009),'#c67319',s<0)
 }
}

const grille=[[-.406,.788],[.406,.788],[.496,.653],[.408,.373],[.333,.292],[-.333,.292],[-.408,.373],[-.496,.653],[-.406,.788]]
const section=(u:number,r:number,z:number):Vec=>{
 const k=Math.min(7,Math.floor(u))
 const [x0,y0]=grille[k],[x1,y1]=grille[k+1]
 const x=r*(x0+(x1-x0)*(u-k))
 const y=.527+(y0+(y1-y0)*(u-k)-.527)*r
 return [x,y,z-.012*(x/.507)**2]
}

export function singleFrame(c:Casting){
 // Stepped single-frame moulding. The two bevels return into a black
 // web recessed behind hundreds of independently oriented chamfers.
 for(const [a,b,z,z1,tone]of [
  [1.008,1.008,2.055,2.078,black],[1.008,.997,2.078,2.089,edge],
  [.997,.984,2.089,2.097,'#41474c'],[.984,.929,2.097,2.098,carbon],
  [.929,.917,2.098,2.096,'#3b454d'],[.917,.897,2.096,2.078,edge],
  [.897,.0001,2.078,2.069,tread]
 ] as const){
  for(let i=0;i<8;i++){
   c.panel(i%4===0?19:5,2,(u,v)=>section(u+i,a+(b-a)*v,z+(z1-z)*v),tone,true)
  }
 }
 for(let i=-6;i<=6;i++)for(let j=-9;j<=9;j++){
  const y=.538+i*.0312,x=j*.0449+(i%2?.02245:0)
  const limit=y>.66?.418-(y-.66)*.65:y>.394?.426-(.657-y)*.262:.355-(.394-y)*.82
  if(Math.abs(x)>limit||Math.abs(x)<.282&&y<.531&&y>.411)continue
  const z=2.086-.009*(x/.507)**2
  for(const [a,b,off,thick,casing] of [[1,.886,.003,.001,'#2f353e'],[.886,.822,.004,-.009,black]] as const){
   c.panel(6,1,(u,v)=>{
    const angle=4*Q*u+Q
    const r=a+(b-a)*v
    return [x+.02595*r*Math.cos(angle),y+.0208*r*Math.sin(angle),z+off+thick*v]
   },casing)
  }
 }
 c.block([0,.471,2.086],[.575,.136,.033],black,.011)
 c.block([0,.349,2.093],[.135,.054,.014],carbon,.006)
 c.block([0,.348,2.1],[.119,.043,.005],black,.002)
 c.pipe([0,.348,2.104],.014,.005,edge,[Q,0,0],17)
 c.pipe([0,.348,2.107],.011,.003,'#071625',[Q,0,0],16)
 c.pipe([.003,.351,2.109],.0025,.001,'#7795ac',[Q,0,0],6)
}

export function intakes(c:Casting){
 for(const s of sides){
  const duct=(u:number,v:number,offset=0):Vec=>{
   const wall=.416+.274*u+.051*v-.022*Math.max(0,u+v-1)
   const y=.235+.178*v+.043*u-.027*u*u-.037*Math.max(0,v-u*2)
   return [s*wall,y,2.092-.018*u*u-.014*v+offset]
  }
  c.panel(13,7,(u,v)=>duct(u,v),black,s<0)
  for(const t of [0,1]){
   c.panel(13,2,(u,v)=>duct(u,t,-.049*v+.005),edge,s*(t-.5)>0)
   c.panel(3,7,(u,v)=>duct(t,v,-.049*u+.005),edge,s*(t-.5)<0)
   c.panel(12,2,(u,v)=>duct(u,t+(.5-t)*v*.129,.007),carbon,s<0)
  }
  for(let i=0;i<4;i++){
   const a=.147+i*.201
   c.panel(11,2,(u,v)=>duct(.036+.902*u,a+.059*v,.009-.006*v),edge,s<0)
   c.panel(11,2,(u,v)=>duct(.036+.902*u,a+.017*v,.009),brushed,s<0)
  }
  c.panel(9,3,(u,v)=>duct(.919+.079*u,v,.008),brushed,s<0)
  c.panel(11,3,(u,v)=>duct(u,.061*v,.008+.005*Math.sin(v*Math.PI)),brushed,s<0)
 }
 for(const [y,h,z,c1] of [[.171,.043,2.064,carbon],[.214,.025,2.081,edge],[.239,.017,2.098,brushed],[.256,.014,2.081,black]] as const){
  c.panel(47,4,(u,v)=>{
   const q=2*u-1
   return [q*.729,y+h*v+.008*q*q,z+.004*Math.sin(Math.PI*v)-.031*q**4]
  },c1)
 }
 c.block([0,.216,2.058],[1.396,.091,.065],black,.031)
}
