import {Casting,type Vec} from './casting'
import {Vector3} from 'three'
import {profile} from '../../district/vehicles-kit'
import {sides,Q} from '../city/kit'

// Montijo's Black Line compact. Coordinates in metres, nose at +Z.
// 830 / 2601 / 777 overhang, wheelbase and rear overhang. The doors,
// glasshouse and clipped octagonal grille share the same shoulder line.
const indigo='#1f2c47',shadow='#161d2a',black='#0c1015',edge='#242b33',tread='#111419',
  brushed='#818a91',ice='#d4edff',red='#bc1826',oxblood='#691420',pearl='#d2d7d9'
const nose=2.052,tail=-2.055
const span=profile([[-2.055,.726],[-2.022,.809],[-1.85,.863],[-1.51,.887],[-1.29,.892],[-.64,.867],[0,.858],[.78,.876],[1.271,.891],[1.84,.858],[2.014,.802],[2.052,.742]])
const waist=profile([[-2.055,.944],[-1.883,1.008],[-1.514,1.021],[-1.262,1.014],[-.58,.979],[.674,.925],[.971,.908],[1.302,.892],[1.861,.851],[2.052,.791]])
const relief=profile([[.162,-.039],[.219,-.007],[.299,-.01],[.457,-.025],[.606,-.013],[.704,-.004],[.801,-.015],[.866,-.01],[.966,-.008],[1,0]])
const sidesAt=profile([[-1.939,.763],[-1.648,.841],[-1.157,.859],[.061,.841],[.476,.838],[.946,.806]])
const cap=profile([[-1.981,1.31],[-1.77,1.422],[-1.51,1.473],[-.8,1.491],[-.455,1.491],[.103,1.453],[.321,1.395],[.512,1.235],[.9,.988]])
const A=-1.327,B=1.274,r=.383,base=.166,tyre=.338
function lerp(x:number,y:number,t:number){return x+(y-x)*t}
function rim(z:number){
 const d=Math.min(Math.abs(z-A),Math.abs(z-B))
 return d<=r?tyre+Math.sqrt(Math.max(0,r*r-d*d)):base
}
function side(z:number,y:number,s:number,dy=0):Vec{
 const v=y/waist(z)
 const cut=(z>-1.123&&z<.761?Math.sin((z+1.123)*Math.PI/1.884):0)*.014*Math.max(0,1-Math.abs(v-.787)*7)
 return [s*(span(z)+relief(v)+dy-cut),y,z]
}
function paths(c:Casting,n:number,fn:(t:number)=>Vec,radius:number,colour:string){
 c.line(Array.from({length:n+1},(_,i)=>fn(i/n)),radius,colour,n)
}

// Blend valance and hood corners in one map so gaps, lamps and grille
// follow the same plan curvature. Transport authored normals by the
// inverse-transpose Jacobian rather than re-averaging across creases.
function bend(c:Casting){
 const g=c.finish()
 const p=g.attributes.position
 const normal=g.attributes.normal
 const [x,y,z,w,h,d]=g.userData.hull
 const n=new Vector3()
 for(let i=0;i<p.count;i++){
  const a=x+p.getX(i)*w,b=z+p.getZ(i)*d
  const side=Math.max(0,(Math.abs(a)-.26)/.54)
  const front=Math.max(0,Math.min(1,(Math.abs(b)-1.69)/.39))
  const e=b>0?.088:.057
  const weight=front*front*(3-2*front)
  const dz=e*weight*side*side
  const ddx=Math.sign(b)*Math.sign(a)*2*e*weight*side/.54
  const ddz=6*e*front*(1-front)*side*side/.39
  p.setXYZ(i,a,y+p.getY(i)*h,b-Math.sign(b)*dz)
  n.set(normal.getX(i)/w,normal.getY(i)/h,normal.getZ(i)/(d*(1-ddz)))
  n.x+=n.z*ddx
  n.normalize()
  normal.setXYZ(i,n.x,n.y,n.z)
 }
 g.computeBoundingBox()
 const {min,max}=g.boundingBox!,center=min.clone().add(max).multiplyScalar(.5),size=max.clone().sub(min)
 g.userData.hull=[...center.toArray(),...size.toArray()]
 g.translate(-center.x,-center.y,-center.z)
 g.scale(1/size.x,1/size.y,1/size.z)
 return g
}

function doors(){
 const c=new Casting()
 const breaks=[tail,A-r,A+r,B-r,B+r,nose]
 const elevations=[0,.011,.036,.07,.111,.154,.217,.279,.338,.417,.499,.601,.653,.702,.76,.799,.841,.874,.914,.956,.984,1]
 for(const s of sides){
  // The door crease meets a planar polygonal inset at the rear quarter.
  for(let j=0;j<5;j++){
   const arch=j===1||j===3
   const a=breaks[j],b=breaks[j+1]
   const depth=(u:number)=>lerp(a,b,arch?(1-Math.cos(u*Math.PI))*.5:u)
   c.panel(arch?33:j===2?36:14,elevations.length-1,(u,v)=>{
    const z=depth(u),lo=arch?rim(z):base
    return side(z,lerp(lo,waist(z),elevations[Math.round(v*(elevations.length-1))]),s)
   },indigo,s>0)
   if(arch)continue
   for(const [y,h,off,color]of [[.164,.106,.007,tread],[.264,.022,.005,shadow],[.184,.011,.011,edge]]as const){
    c.panel(11,2,(u,v)=>side(depth(u),y+v*h,s,off),color,s>0)
   }
  }
  for(const z of [A,B]){
   const at=(u:number,v:number,off:number):Vec=>{
    const a=u*Math.PI,radius=r+.049*v
    return side(z-Math.cos(a)*radius,tyre+Math.sin(a)*radius,s,off)
   }
   c.panel(36,4,(u,v)=>at(u,v,.013+.004*Math.sin(v*Math.PI)),edge,s>0)
   c.panel(36,1,(u,v)=>at(u,v*.216,.017),tread,s>0)
   for(const end of sides){
    c.panel(2,3,(u,v)=>side(z+end*(r+u*.049),lerp(base,tyre,v),s,.012),edge,s*end>0)
    c.panel(1,2,(u,v)=>side(z+end*r,lerp(base,tyre,v),s,-u*.19),black,end<0)
   }
   c.panel(28,2,(u,v)=>at(u,0,-.191*v),black,s<0)
  }
  // Three geometric planes make the negative shoulder of the Q2 doors.
  const contour=(t:number,v:number):Vec=>{
   const z=lerp(-1.543,1.503,t)
   const crease=1-Math.pow(Math.abs(2*t-1),.612)
   const y=waist(z)-.084-v*(.044+.053*crease)
   const out=(1-v)*.009+.004*Math.pow(1-Math.abs(t-.5)*2,2)
   return side(z,y,s,.002+Math.sin(Math.PI*t)*out)
  }
  c.panel(41,1,(u,v)=>contour(u,.64*v),indigo,s<0)
  c.panel(41,2,(u,v)=>contour(u,.64+.36*v),indigo,s<0)
  paths(c,38,t=>contour(t,.657),.003,shadow)
  const ridge=(z:number)=>waist(z)-.056
  c.panel(53,3,(u,v)=>{
    const z=lerp(-2.034,1.971,u)
    return side(z,ridge(z)-.028*(1-v),s,.004*Math.sin(v*Math.PI)+.001)
  },indigo,s>0)
  for(const [top,bottom] of [[-1.355,-.96],[-.306,-.207],[.742,.688]]){
   paths(c,21,t=>{
    const z=bottom+(top-bottom)*Math.pow(t,1.4)
    return side(z,lerp(rim(z)+.014,waist(z),t),s,.002)
   },.0045,black)
  }
  for(const z of [-1.069,-.101]){
   const y=waist(z)-.142,x=span(z)-.01
   c.ball([s*x,y,z],[.013,.028,.101],shadow,[.025,0,0],11)
   c.block([s*(x+.021),y,z],[.027,.023,.174],indigo,.01,[.037,0,0])
   c.block([s*(x+.024),y,z-.052],[.023,.024,.004],black,0,[.037,0,0])
  }
  c.block([s*.871,.781,.728],[.017,.029,.08],brushed,.005)
  c.block([s*.881,.781,.748],[.014,.022,.03],red,0)
 }
 // Cowl and hood creases precisely follow the top of the closest side panel.
 c.panel(36,23,(u,v)=>{
  const z=lerp(.914,nose,v),a=u*2-1
  const shoulder=waist(z)
  const ridge=.031*Math.sin(Math.PI*Math.min(1,Math.max(0,(Math.abs(a)-.542)*2.281)))
  return [a*span(z),shoulder+(1-a*a)*(.084-.056*v)+ridge*(1-.53*v),z]
 },indigo,true)
 for(const s of sides){
  paths(c,18,t=>{
   const z=lerp(.926,nose,t),a=.783+.081*t
   return [s*span(z)*a,waist(z)+(1-a*a)*(.084-.056*t)+.031*Math.sin(Math.PI*(a-.542)*2.281)*(1-.53*t),z]
  },.004,black)
 }
 c.panel(22,4,(u,v)=>{
  const z=lerp(tail,-1.936,v),a=u*2-1
  return [a*span(z),waist(z)+(1-a*a)*.03,z]
 },indigo,true)
 return bend(c)
}

function glazing(windows:boolean){
 const c=new Casting()
 const aZ=-1.942,bZ=.915
 const pane=(s:number,u:number,v:number,offset=0):Vec=>{
  const z=lerp(aZ+.312*v,bZ-.728*v,u)
  const x=lerp(span(z),sidesAt(z)-.135-.045*Math.pow(1-u,9),v)+.031*Math.sin(v*Math.PI)
  return [s*(x+offset),lerp(waist(z),cap(z)-.028,v),z]
 }
 for(const s of sides){
  const patches:[
   [number,number],[number,number],boolean,string,
  ][]=[
   [[0,0],[.15,.12],false,indigo],
   [[.15,.12],[.238,.217],false,shadow],
   [[.238,.217],[.306,.274],true,pearl],
   [[.306,.274],[.317,.291],false,black],
   [[.317,.291],[.557,.613],true,pearl],
   [[.557,.613],[.593,.661],false,black],
   [[.593,.661],[.962,.954],true,pearl],
   [[.962,.954],[1,1],false,indigo],
  ]
  for(const [lo,hi,glass,tint]of patches){
   if(glass!==windows)continue
   c.panel(8,10,(u,v)=>{
    const x=lerp(lerp(lo[0],lo[1],v),lerp(hi[0],hi[1],v),u)
    return pane(s,x,v)
   },tint,s>0)
  }
  if(windows)continue
  for(const t of [0,1]){
   c.panel(31,2,(u,v)=>pane(s,u,t?1-v*.077:v*.051,.002),black,t?s<0:s>0)
   paths(c,28,u=>pane(s,u,t,.003),.011,t?indigo:black)
  }
  for(const [i,j] of [[.155,.124],[.226,.202],[.589,.644],[.966,.951]]){
   paths(c,12,t=>pane(s,lerp(i,j,t),t,.002),.009,black)
  }
  // Body-coloured blade, floating mirror cap and chrome turn repeater.
  c.ball([s*.824,.975,.682],[.068,.064,.125],black,undefined,10)
  c.line([[s*.797,.96,.687],[s*.904,1.008,.641],[s*.943,1.052,.598]],.023,edge,5)
  c.ball([s*.919,1.058,.602],[.105,.056,.073],black,[.063,.192*s,0],15)
  c.ball([s*.922,1.074,.607],[.102,.045,.073],indigo,[.063,.192*s,0],15)
  c.ball([s*.918,1.054,.552],[.084,.039,.034],brushed,[.063,.192*s,0],12)
  c.ball([s*.926,1.052,.669],[.073,.007,.012],ice,[.042,.193*s,0],9)
 }
 for(const front of sides){
  const glass=(u:number,v:number,off=0):Vec=>{
   const k=u*2-1
   const p=pane(1,front>0?1:0,v)
   const crown=(1-k*k)
   return [k*p[0],p[1]+crown*(front>0?lerp(.084,.035,v):.035),p[2]+front*(crown*.043*Math.sin(Math.PI*v)+off)]
  }
  if(windows)c.panel(26,12,(u,v)=>glass(u,v),pearl,front<0)
  else{
   for(const row of [0,1]){
    c.panel(24,2,(u,v)=>glass(u,row?1-.076*v:.094*v,.003),black,row?front>0:front<0)
    paths(c,25,t=>glass(t,row,.002),.013,shadow)
   }
   for(const s of sides)c.panel(2,12,(u,v)=>glass(s>0?1-.041*u:.041*u,v,.004),indigo,s*front>0)
   if(front===1){
    for(const s of sides){
     const x=s>0?.49:.126
     c.line([glass(x,.021,.015),glass(x+.191,.078,.016),glass(x+.395,.145,.019)],.008,black,7)
     c.line([glass(x+.087,.059,.013),glass(x+.396,.144,.012)],.011,edge,5)
    }
   }else{
    c.line([glass(.459,.033,.014),glass(.589,.161,.021),glass(.888,.183,.022)],.008,black,7)
    for(let i=0;i<5;i++)paths(c,15,t=>glass(.059+.882*t,.231+.124*i,.002),.0014,shadow)
   }
  }
 }
 if(!windows){
  c.panel(12,14,(u,v)=>{
   const k=u*2-1,side=pane(1,v,1)
   return [k*side[0],side[1]+.029*(1-k*k)-.006,side[2]]
  },shadow)
  c.panel(20,25,(u,v)=>{
   const k=u*2-1,side=pane(1,v,1)
   return [k*side[0],side[1]+.035*(1-k*k),side[2]]
  },indigo,true)
  c.block([0,1.436,-1.662],[1.271,.059,.179],indigo,.027,[-.139,0,0])
  c.block([0,1.411,-1.75],[.479,.025,.014],red,.007,[-.178,0,0])
  c.ball([0,1.5,-1.317],[.029,.028,.071],shadow,[.338,0,0],9)
 }
 return bend(c)
}

function rings(c:Casting,y:number,z:number,r:number){
 for(let i=-1.5;i<2;i++) c.ring([i*r*1.613,y,z],r,r*.102,pearl,undefined,23)
}

function endFace(c:Casting,end:number){
 const z=end>0?nose:tail
 const floor=base
 c.panel(46,17,(u,v)=>{
  const w=u*2-1,a=lerp(floor,waist(z),v)
  return [w*Math.abs(side(z,a,1)[0]),a+v*((1-w*w)*(end>0?.028:.03)+(end>0?.01457*Math.sin(Math.PI*Math.min(1,Math.max(0,(Math.abs(w)-.542)*2.281))):0)),z+end*.011*(1-w*w)*Math.sin(v*Math.PI)]
 },indigo,end<0)
 for(const s of sides){
  c.panel(14,3,(u,v)=>{
   const x=z-.331*end*(1-u)
   return side(x,.163+v*.039,s,.002)
  },black,s*end>0)
  c.panel(14,4,(u,v)=>{
   const x=z-end*.338*(1-u)
   return side(x,.279+.034*v+.073*(1-u),s,.005)
  },shadow,s*end>0)
  c.pipe([s*.662,.479,z+end*.014],.014,.011,brushed,[Q,0,0],9)
  c.pipe([s*.662,.479,z+end*.017],.012,.011,shadow,[Q,0,0],9)
 }
}

function nosePanel(){
 const c=new Casting()
 endFace(c,1)
 // Singleframe surround, honeycomb and four closely linked bright rings.
 const border=[[-.408,.772],[.408,.772],[.507,.667],[.418,.374],[.342,.293],[-.342,.293],[-.418,.374],[-.507,.667]]
 const section=(k:number,r=1,z=2.078):Vec=>{
  const [x,y]=border[k%8]
  return [r*x,.527+(y-.527)*r,z-.011*(x*r/.507)**2]
 }
 for(const [a,b,z,tone]of [[1,.944,2.095,edge],[.944,.923,2.098,black],[.923,.012,2.082,black]] as const){
  c.panel(8,2,(u,v)=>section(Math.round(u*8),lerp(a,b,v),z),tone,true)
 }
 for(let i=-4;i<=4;i++)for(let j=-7;j<=7;j++){
  const y=.527+i*.043,x=j*.059+(i%2?.0295:0)
  if(Math.abs(x)>(.398-.014*Math.abs(i))|| (Math.abs(x)<.299&&y<.56&&y>.37))continue
  const z=2.091-.009*(x/.507)**2
  c.panel(6,1,(u,v)=>{
   const a=4*Q*u+Q
   return [x+(.033-.005*v)*Math.cos(a),y+(.028-.004*v)*Math.sin(a),z]
  },edge)
 }
 rings(c,.647,2.095,.043)
 for(const s of sides){
  const light=(u:number,v:number,dr=0):Vec=>{
   const x=.453+.269*u-.056*v*(1-u)
   return [s*x,.642+v*.132+.029*u-.014*Math.sin(Math.PI*u),2.077-.021*Math.pow(u,3)+dr]
  }
  c.panel(17,5,(u,v)=>light(u,v),black,s<0)
  c.panel(15,3,(u,v)=>light(.046+.902*u,.072+.854*v,.004),edge,s<0)
  c.panel(15,1,(u,v)=>light(.058+.877*u,.684+.097*v,.009),ice,s<0)
  for(let i=0;i<5;i++){
   c.panel(3,2,(u,v)=>light(.126+i*.133+u*.087+.042*v,.287+.221*v,.01),brushed,s<0)
  }
  paths(c,8,t=>light(.133+.748*t,.112,.009),.006,pearl)
  for(const h of [0,1])paths(c,14,t=>light(t,h,.003),.005,shadow)
  const flank=(u:number,v:number,dr=0):Vec=>{
    const z=nose-.366*(1-u)
    const w=lerp(.04,.137,Math.sqrt(u)),p=side(z,waist(z)-.085+.026*(1-u)+(v-.5)*w,s,.005+dr)
    if(u>.891)p[0]*=1-.021*(u-.891)/.109
    return p
  }
  c.panel(18,4,(u,v)=>flank(u,v),black,s>0)
  c.panel(18,2,(u,v)=>flank(u,.261+v*.432,.003),edge,s>0)
  c.panel(17,1,(u,v)=>flank(u,.679+v*.104,.005),ice,s>0)
  const joint=(u:number,v:number,off=0):Vec=>{
   const a=flank(.911,v,.012),b=light(.964,v,.005)
   return [lerp(a[0],b[0],u)+s*(.026*Math.sin(Math.PI*u)+off),
    lerp(a[1],b[1],u),lerp(a[2],b[2],u)+.013*Math.sin(Math.PI*u)+off]
  }
  c.panel(11,4,(u,v)=>joint(u,v),black,s>0)
  c.panel(11,1,(u,v)=>joint(u,.68+.093*v,.003),ice,s>0)
  const vent=(u:number,v:number,offset=0):Vec=>{
   return [s*(.426+.246*u+.024*v),.246+.169*v+.022*u,2.081-.017*u*u+offset]
  }
  c.panel(8,4,(u,v)=>vent(u,v),black,s<0)
  for(let j=0;j<3;j++)paths(c,7,u=>vent(.044+.889*u,.213+j*.263,.007),.009,edge)
  paths(c,9,u=>vent(u,0,.01),.014,brushed)
  c.block([s*.581,.217,2.041],[.318,.054,.084],black,.018,[0,.127*s,0])
 }
 c.block([0,.208,2.037],[1.343,.066,.132],edge,.018)
 c.block([0,.224,2.089],[.849,.026,.031],brushed,.009)
 c.block([0,.471,2.088],[.571,.134,.027],black,.008)
 return bend(c)
}

function rearPanel(){
 const c=new Casting()
 endFace(c,-1)
 rings(c,.811,-2.085,.033)
 c.block([0,.578,-2.068],[.617,.177,.034],shadow,.009)
 c.block([0,.677,-2.082],[.589,.036,.044],indigo,.009)
 c.block([0,.224,-2.055],[1.457,.113,.103],edge,.026)
 c.block([0,.288,-2.077],[1.431,.022,.052],black,.009)
 for(const s of sides){
  const face=(u:number,v:number,dr=0):Vec=>{
   const x=.311+.387*u+.021*v
   return [s*x,.743+.154*v-.011*u+.019*Math.cos(Math.PI*u),-2.084+.025*(u**6)-dr]
  }
  c.panel(20,6,(u,v)=>face(u,v),oxblood,s>0)
  for(const k of [0,1]){
   const off=.044+.459*k
   c.panel(9,4,(u,v)=>face(off+.427*u,.139+.659*v,.005),red,s>0)
   c.panel(9,3,(u,v)=>face(off+.036+.326*u,.293+.513*v,.008),oxblood,s>0)
   c.panel(7,1,(u,v)=>face(off+.083+.256*u,.418+.138*v,.011),k?red:pearl,s>0)
  }
  c.panel(15,2,(u,v)=>face(.021+.921*u,.814+.093*v,.009),red,s>0)
  for(const k of [0,1])paths(c,18,t=>face(t,k,.003),.007,black)
  const band=(u:number,v:number,off=0):Vec=>{
    const z=tail+.362*u
    return side(z,waist(z)-.104+.033*u+(.163-.134*u)*(v-.5),s,.005+off)
  }
  c.panel(16,5,(u,v)=>band(u,v),oxblood,s>0)
  c.panel(14,3,(u,v)=>band(u,.233+.641*v,.005),red,s>0)
  c.panel(11,2,(u,v)=>band(.976*u,.451+.155*v,.008),oxblood,s>0)
  c.panel(4,5,(u,v)=>{
   const a=band(0,v,.009),b=face(1,v,.006)
   return [lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u)]
  },red,s<0)
  c.block([s*.589,.378,-2.073],[.263,.059,.029],black,.016)
  c.block([s*.589,.383,-2.091],[.221,.023,.019],red,.009)
  c.block([s*.577,.21,-2.096],[.267,.067,.028],brushed,.013)
  c.block([s*.577,.21,-2.106],[.226,.048,.021],black,.009)
  paths(c,8,t=>[s*(.557+.014*Math.sin(Math.PI*t)),.317+.382*t,-2.072],.004,black)
  if(s>0){
   c.ring([.454,.657,-2.078],.017,.003,pearl,undefined,16)
   c.block([.441,.643,-2.078],[.018,.005,.006],pearl,0,[0,0,.741])
   c.line([[.427,.664,-2.077],[.422,.672,-2.077],[.406,.672,-2.077],[.404,.662,-2.077],[.425,.643,-2.077],[.401,.643,-2.077]],.0033,pearl,7)
  }else{
   c.block([-.441,.666,-2.078],[.041,.006,.006],pearl,0)
   c.block([-.442,.651,-2.078],[.006,.025,.006],pearl,0)
   c.block([-.472,.653,-2.078],[.006,.029,.006],pearl,0)
   c.block([-.513,.653,-2.078],[.006,.029,.006],pearl,0)
   c.line([[-.472,.665,-2.078],[-.493,.663,-2.078],[-.498,.655,-2.078],[-.493,.642,-2.078],[-.472,.641,-2.078]],.0032,pearl,8)
  }
 }
 return bend(c)
}

export const compact={
 'q2-front':nosePanel,
 'q2-rear':rearPanel,
 'q2-skin':doors,
 'q2-cabin':()=>glazing(false),
 'q2-windows':()=>glazing(true),
}
