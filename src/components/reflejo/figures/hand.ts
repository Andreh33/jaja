import type {Bone} from 'three'
import {H,type Kiln,carbon,leather,rubber,webbing,metal,enamel,energy,charge,cloth,glass,lamp,ivory,chrome} from './kiln'
import {palette,type Outfit} from './chassis'
import type {Avatar} from '../network/client'

const hide='#313537',edge='#3b3e40',lining='#13161a',palm='#353230',crease='#15191c',suede='#58554f',
 steel='#656969',graphite='#252a2d',copper='#c88550',rim='#a8a398',stitch='#beb49c',web='#2b3136'
type Point=[number,number,number]
type Kind=Avatar['kind']
const forward:Point=[H,0,0]
const sides=[-1,1]
const lerp=(a:number,b:number,x:number)=>a+(b-a)*x
function blend(n:number){
 const x=Math.min(1,Math.max(0,n))
 return x*x*(3-2*x)
}

// Measurements in metres. Joints sit inside a single glove shell, with
// a cloth gusset at the web and a distinct silhouette for each fingertip.
const lengths=[.068,.082,.09,.0855,.069]
const diameters=[.0274,.0222,.0226,.0212,.0188]
const bridges=[.038,.095,.098,.094,.084]
const roots=[-.0355,-.0341,-.0103,.0123,.0331]

/** Knuckle, proximal and distal corrections in radians for a 36 mm grip.
 * The fifth digit closes less to compensate for the smaller reach.
 * Oppose the thumb across the front instead of pinching it into the rim. */
const gripCurve=[
 [-.134,.048,-.006],[-.057,.163,.17],[-.006,.095,.164],
 [.061,.206,.206],[.385,.388,.297]
]

function finger(w:Kiln,hand:Bone,index:number,s:number,thread:string,kind:Kind){
 const thumb=index===0
 const x=roots[index]*s,y=bridges[index],z=[-.0088,.0027,.002,.001,-.0031][index]
 const length=lengths[index],r=diameters[index]*.5
 const a=length*(thumb?.407:.44),b=length*(thumb?.309:.294),c=length-a-b
 const mcp=w.bone(hand,'Falange '+index,x,y,z)
 const pip=w.bone(mcp,'Intermedia '+index,0,a,0)
 const dip=w.bone(pip,'Distal '+index,0,b,0)
 const end=w.bone(dip,'Yema '+index,0,c-.001,0)
 const profile=(t:number):[number,number]=>{
  const fit=1-t*.129
  return [r*fit,r*fit*(thumb?1.013:1.034)]
 }
 const seam=(k:number,d:number,t:number):Point=>{
  const [rx,rz]=profile(t/length)
  return [k*rx*.794,t,rz*d]
 }
 w.sleeve(mcp,()=>{
  const shell:[number,number,number,number?,number?][]=[]
  const row=(t:number,d:number,dz=0)=>
    shell.push([t,r*d,r*d*1.034,0,dz*r])
  row(-r*1.59,0)
  row(-r*1.19,.783)
  row(-r*.64,1.08)
  row(.003,1.049)
  row(.01,1.014)
  row(a*.625,.999)
  row(a-.006,.982)
  row(a-.002,.967)
  row(a+.002,.974)
  row(a+.006,.949)
  row(a+b*.618,.905)
  row(a+b-.004,.948)
  row(a+b,.923)
  row(a+b+.005,.901)
  row(length-r*.821,.899,.079)
  row(length-r*.344,.797,.096)
  row(length-r*.118,.543,.089)
  row(length,0,.103)
  w.lathe(mcp,hide,leather,[0,0,0],shell,undefined,16,.819)

  // A continuous front grip and a strip of charcoal gusset on each side.
  // Leave the last few millimetres clear for the turned fingertip seam.
  w.panel(mcp,palm,leather,[0,0,0],9,10,(t,u)=>{
   const q=lerp(.062,.927,u),k=t*(1-u*.085)
   const [rx,rz]=profile(q)
   return [k*rx*.9,q*length,-rz*(1.053-.304*k*k)]
  })
  for(const k of sides){
   w.panel(mcp,crease,webbing,[0,0,0],4,8,(t,u)=>{
    const q=.016+.86*u, [rx,rz]=profile(q)
    return [k*rx*(1.061-.29*t*t),length*q,t*k*rz*.669]
   })
   const n=w.compact?3:6
   for(let j=0;j<n;j++){
    const from=length*(.049+.818*j/n),to=length*(.049+.818*(j+1)/n)
    w.bar(mcp,edge,webbing,seam(k,.759,from),seam(k,.759,to),.00084)
   }
  }
 },(_,t)=>{
  if(t<.009)return [hand,mcp,blend((t+.011)/.019)]
  if(t<a+b*.5)return [mcp,pip,blend((t-a+.0089)/.0178)]
  return [pip,dip,blend((t-a-b+.0068)/.0136)]
 })

 for(let i=0;i<3;i++){
  const joint=[mcp,pip,dip][i],d=[a,b,c][i]
  const scale=1-i*.063
  const depth=scale*r
  // Scale armour tapers into the joint with a stitched band at each flexor.
  const pad=i===2?edge:kind===0?graphite:hide
  const fit=i===0?.12:.177
  w.panel(joint,pad,i===2?leather:carbon,[0,0,0],9,5,(t,u)=>{
   const q=u*.583+fit
   const x=-t*depth*(.812-.16*u)
   const y=d*q+.002*t*t*(1-2*u)
   const dz=1.114+.058*Math.sin(u*Math.PI)-t*t*.413-i*.012-.081*Math.pow((u-.5)*2,4)
   return [x,y,depth*dz]
  })
  if(i===2){
   w.oval(joint,index<2?suede:hide,leather,[0,c*.694,r*.796],[r*.721,c*.29,.00315],[.043,0,0],12,5)
   if(index<2)w.bar(joint,thread,webbing,[-r*.49,c*.668,r*1.079],[r*.49,c*.668,r*1.079],.00049)
  }else{
   const hinge=i===0?pip:dip
   for(const j of [-1,0,1]){
    w.oval(hinge,j?graphite:edge,leather,[0,j*.0035,depth*(j<0?.77:.81)],[depth*.497,.00129,.00151],[j*.08,0,0],10,4)
   }
   if(!w.compact&&i===0){
    for(const k of sides){
     for(let j=0;j<4;j++){
      const t=d*(.192+.104*j)
      w.bar(joint,thread,webbing,[k*r*.649,t,r*1.001],[k*r*.637,t+.0021,r*1.029],.00039)
     }
    }
   }
  }
 }

 function flex(close:number,spread:number,point:number,phase:number,gripping:number){
   const t=Math.max(0,close*(index===1?1-point:1))
   if(thumb){
    // Thumb opposes the palm. Its tip clears the index finger through
    // both the precision grip and a full hand around a steering rim.
    mcp.rotation.set(-.219-.693*t-.139*gripping,-s*(.612+.393*t),s*(.622+.445*spread-.434*t),'ZXY')
    pip.rotation.set(-.032-.489*t,-.175*s,-.305*s)
    dip.rotation.x=-.055-t*.639
   }else{
    const fan=(2.319-index)*(.021+spread*.103)
    const settle=phase*(.017+index*.034)*(1-gripping)
    mcp.rotation.set(.022-t*(.76+index*.096)+settle,s*(index-2.37)*.067,s*(fan+.012*settle),'ZXY')
    pip.rotation.x=-.014-t*(1.34+.055*index)-settle*.424
    dip.rotation.x=-.057-t*(.824+.044*index)-settle*.31
   }
  }
 flex(.911,.029,0,0,1)
 const [p,q,h]=gripCurve[index]
 mcp.rotation.x+=p
 pip.rotation.x+=q
 dip.rotation.x+=h
 if(thumb){
  mcp.rotation.z+=.098*s
  mcp.rotation.y-=.053*s
  pip.rotation.z+=.03*s
 }
 const root=mcp.quaternion.clone(),middle=pip.quaternion.clone(),last=dip.quaternion.clone()
 mcp.quaternion.identity()
 pip.quaternion.identity()
 dip.quaternion.identity()
 return {
  knuckle:mcp,tip:end,flex,
  grip(t:number){
   mcp.quaternion.slerp(root,t)
   pip.quaternion.slerp(middle,t)
   dip.quaternion.slerp(last,t)
  }
 }
}

function wrist(w:Kiln,arm:Bone,hand:Bone,s:number,p:Outfit,kind:Kind){
 const strap=kind===0?'#523f35':kind===2?'#524933':web
 w.lathe(arm,p.sleeves,cloth,[0,0,0],[
  [-.431,0,0],[-.422,.077,.077,s*.016],[-.364,.086,.084,.013*s],
  [-.276,.082,.077,.006*s,-.006,.013],[-.253,.079,.084,.008*s,-.006,.009],
  [-.234,.076,.073,0,0,-.013],[-.206,.073,.067,.004*s,-.006,-.003],
  [-.195,.078,.073,.005*s,-.002,.01],[-.181,.072,.062,.007*s,-.006,.017],
  [-.169,.074,.071,.003*s,0,.011],[-.158,.071,.066,.002*s,0,-.011],
  [-.144,.068,.064,.003*s,0,-.006],[-.139,.066,.069,.004*s,0,-.004],
  [-.126,.065,.063,.002*s,0,.01],[-.113,.059,.058,.001*s,0,.006],
  [-.114,.053,.054],[-.109,.048,.045],[-.096,0,0]
 ],undefined,29,.92,.0047)
 w.lathe(arm,p.shade,webbing,[0,0,0],[
  [-.129,.066,.066,0,0,.009],[-.122,.068,.068,0,0,.008],[-.115,.067,.067],[-.109,.063,.063],[-.108,.06,.06]
 ],undefined,29)
 // Compression gaiter bridges wrist and hand even at full extension.
 w.sleeve(arm,()=>w.lathe(arm,graphite,leather,[0,0,0],[
  [-.129,0,0],[-.121,.058,.056],[-.111,.059,.059],[-.106,.059,.059],
  [-.101,.056,.056],[-.093,.055,.056],[-.087,.058,.058,0,0,-.004],
  [-.082,.054,.056],[-.079,.057,.056],[-.064,.051,.05],
  [-.038,.048,.045],[-.032,.047,.044],[-.027,.047,.041],
  [-.024,.044,.038],[-.019,.044,.037],[-.014,.042,.034],[-.009,.041,.035],
  [-.004,.04,.034],[.004,.039,.034],[.01,.04,.032],[.019,.041,.032],[.037,0,0]
 ],undefined,28,.943),(_,y)=>[arm,hand,blend((y+.028)/.05)])
 w.lathe(arm,p.paint,enamel,[0,0,0],[
  [-.112,.061,.061],[-.109,.065,.065],[-.101,.063,.063],[-.094,.056,.056]
 ],undefined,32)
 for(const y of [-.098,-.083])w.hoop(arm,crease,rubber,[0,y,0],y<-.093?.06:.057,.00167,undefined,29)
 w.lathe(arm,strap,webbing,[0,0,0],[
  [-.077,.051,.052],[-.076,.058,.057],[-.073,.059,.058],
  [-.045,.055,.054],[-.041,.053,.052],[-.039,.044,.043]
 ],undefined,32,.921)
 w.lathe(arm,copper,metal,[0,0,0],[[-.077,.059,.058],[-.073,.0595,.0585]],undefined,32)
 w.lathe(arm,p.paint,enamel,[0,0,0],[[-.044,.0551,.0541],[-.04,.0541,.0531]],undefined,32)
 // Overlapping hook-and-loop closure, a machined buckle and the five
 // raised rank marks of the suit currently being worn.
 w.puck(arm,lining,rubber,[0,-.059,.048],[.03,.016,.012],undefined,20,.437,.39)
 w.puck(arm,steel,metal,[0,-.058,.06],[.0268,.0124,.0024],undefined,20,.449,.33)
 w.puck(arm,lining,rubber,[0,-.058,.063],[.0247,.0107,.0022],undefined,20,.46,.39)
 for(let i=0;i<5;i++){
  const x=(i-2)*.0076
  w.puck(arm,i===kind?ivory:rim,i===kind?lamp:metal,[x,-.058,.065],[.00169,.006,.00098],[0,0,-.23],8,.39)
 }
 w.puck(arm,lining,leather,[s*.044,-.059,.03],[.022,.013,.008],[0,.826*s,-.032*s],12,.39)
 for(const i of [-1,1]){
  const y=-.058+.012*i
  w.bar(arm,rim,chrome,[s*.032,y,.046],[s*.054,y,.022],.00153)
 }
 if(!w.compact)for(let i=0;i<12;i++){
  const a=i/11-.44
  const p=(u:number):Point=>[s*.062*Math.sin(u),-.112,.065*Math.cos(u)]
  w.bar(arm,stitch,webbing,p(a),p(a+.055),.00052)
 }
}

function shell(w:Kiln,hand:Bone,s:number,thread:string){
 w.lathe(hand,hide,leather,[0,0,0],[
  [-.034,0,0],[-.016,.031,.029],[.002,.035,.03],
  [.021,.039,.03], [.034,.044,.029,-.004*s,-.002],
  [.048,.047,.027,-.004*s],[.064,.047,.024,-.002*s,.001],
  [.075,.046,.023,0,.001,.003],[.084,.046,.021,0,.002,.004],
  [.093,.042,.017,-.003*s,.002,.003],[.098,.034,.013,-.009*s,.002],
  [.103,.021,.01,-.015*s,0],[.107,0,0,-.017*s,0]
 ],undefined,28,.81)
 w.oval(hand,edge,leather,[-.032*s,.042,-.011],[.021,.034,.021],[-.197,0,.229*s],18,8)
 w.oval(hand,palm,leather,[.021*s,.039,-.014],[.021,.034,.018],[-.201,0,.183*s],16,8)
 w.oval(hand,lining,rubber,[.004*s,.068,-.014],[.037,.023,.013],[.057,0,-.197*s],16,7)
 for(let i=0;i<3;i++)w.bar(hand,graphite,rubber,[-.023,.053+i*.011,-.027],[.026,.041+i*.012,-.028],.0016)
 const skin=(t:number,u:number):Point=>{
  const x=.033-.004*u
  const y=.005+.067*u+.005*Math.cos(Math.PI*t)
  return [-t*x,y,.036-.011*t*t-.009*u*u+.001*Math.sin(u*Math.PI)-.0047*Math.pow(1-u,7)]
 }
 w.panel(hand,lining,webbing,[0,0,-.001],22,13,(t,u)=>skin(t*1.062,u*1.043))
 w.panel(hand,edge,leather,[0,0,0],22,13,skin)
 for(const i of sides){
  // Reinforced side panels taper into the heel of the hand.
  w.panel(hand,graphite,leather,[0,0,0],8,10,(t,u)=>{
   const a=t*.524+i*1.12
   const taper=.868+.163*Math.sin(Math.PI*u)-.015*u
   return [-.045*taper*Math.sin(a)-.002*s,.006+.074*u,.032*Math.cos(a)-.003*u]
  })
  w.panel(hand,crease,rubber,[0,0,0],7,7,(t,u)=>{
   const [x,y,z]=skin(i*(1.015-.027*u),(t+1)/2)
   return [x,y,z-.007*u]
  })
  const n=w.compact?9:15
  for(let j=0;j<n;j++){
   const k=i*.901
   const from=skin(k,j/n),to=skin(k,(j+.598)/n)
   w.bar(hand,thread,webbing,from,to,.000557)
  }
  for(let j=0;j<5;j++){
   const line=(u:number):Point=>[i*(.031+.007*Math.sin(u*Math.PI)),.015+u*.056,.019-.002*u]
   w.bar(hand,crease,rubber,line(j/5),line((j+1)/5),.00121)
  }
 }
 for(let j=1;j<=4;j++){
  const x=roots[j]*s,y=bridges[j]-.017,z=.019+(j===4?-.005:0)
  w.oval(hand,crease,rubber,[x,y,z],[.0121,.0156,.0049],[-.183,0,.067*(j-2.5)*s],15,5)
  w.oval(hand,graphite,carbon,[x,y+.0017,z+.002],[.0107,.0124,.0053],[-.218,0,.06*(j-2.5)*s],13,6)
  if(!w.compact)for(const d of sides){
   w.bar(hand,steel,carbon,[x+d*.0036,y-.006,z+.0066],[x+d*.0047,y+.004,z+.0069],.00054)
  }
 }
}

function dial(w:Kiln,hand:Bone,s:number,p:Outfit,kind:Kind){
 const base=w.bone(hand,'Compás',-.0011*s,.0385,.0347)
 const rotor=w.bone(base,'Aguja')
 const crest=w.bone(base,'Horizonte')
 const hours=w.bone(base,'Horas')
 const minutes=w.bone(base,'Minutos')
 const seconds=w.bone(base,'Segundos')
 const disk=(r:number,z:number,shade:string,coat:number,h=.002,n=38)=>
   w.puck(base,shade,coat,[0,0,z],[r,h,r],forward,n)
 disk(.029,-.0012,lining,rubber,.0073)
 disk(.027,.0041,copper,metal,.0029)
 disk(.0257,.0064,graphite,carbon,.0023)
 disk(.0239,.0076,crease,glass,.0018)
 w.hoop(base,rim,chrome,[0,0,.0093],.0233,.00077,forward,42)
 w.hoop(base,lining,rubber,[0,0,.0096],.0213,.00163,forward,36)
 w.hoop(base,p.paint,energy,[0,0,.01],.0204,.00103,forward,48)
 w.hoop(base,copper,metal,[0,0,.0098],.0138,.00043,forward,31)
 for(let j=0;j<60;j++){
  const a=j*Math.PI/30
  const point=(r:number):Point=>[r*Math.cos(a),r*Math.sin(a),.0099]
  const major=j%5===0
  if(major||!w.compact)w.bar(base,major?ivory:rim,major?lamp:metal,point(major?.01553:.01754),point(.01866),major?.00057:.000267)
 }
 for(let i=0;i<6;i++){
  const a=(i+.5)*Math.PI/3
  const x=.0249*Math.cos(a),y=.0249*Math.sin(a)
  w.puck(base,rim,chrome,[x,y,.00885],[.00137,.00066,.00137],forward,6)
  w.puck(base,crease,rubber,[x,y,.00963],[.00104,.00031,.00019],[0,0,a],6,.51)
 }
 // Double ticks at noon remain legible as the hand catches light.
 for(const i of sides){
  w.bar(base,ivory,lamp,[i*.00154,.01455,.01012],[i*.00154,.01884,.01012],.00052)
 }
 const dialPaint=kind===2?ivory:p.paint
 for(const i of sides){
  const blade=(r:number,a:number):Point=>[r*Math.cos(a)*i,r*Math.sin(a),.0113]
  const from=blade(.0128,-.138),to=blade(.0128,.138)
  w.sheet(rotor,i>0?dialPaint:rim,i>0?energy:metal,from,to,blade(.0199,0))
  w.sheet(rotor,i>0?dialPaint:rim,i>0?energy:metal,to,from,blade(.0199,0))
 }
 // Mark the north end with a luminous N in the plane of the dial.
 // The hub rotates separately from the time train and the case.
 w.puck(rotor,crease,rubber,[.01614,0,.01187],[.00245,.0004,.00238],forward,10,.467)
 const north=w.bone(rotor,'Norte',.01614,0,.01244)
 const n=(x:number,y:number):Point=>[x*.00111,y*.00119,0]
 for(const i of sides)w.bar(north,ivory,lamp,n(i,-1),n(i,1),.000247,.000161,true)
 w.bar(north,ivory,lamp,n(-1,1),n(1,-1),.000247,.000161,true)
 // Latech Reflejo horizon: a half-sun rising over three engraved waves.
 disk(.0127,.009,crease,rubber,.00177,31)
 const needle=(joint:Bone,l:number,wid:number,h:number,tone:string,coat:number)=>{
  w.bar(joint,crease,carbon,[0,-.0027,h],[0,l,h],wid+.00031,.00049,true)
  w.bar(joint,tone,coat,[0,-.0027,h+.00051],[0,l,h+.00051],wid,.00042,true)
 }
 needle(hours,.00991,.00123,.0122,'#eeab56',lamp)
 needle(minutes,.0143,.00078,.01346,ivory,lamp)
 needle(seconds,.0177,.00029,.01458,p.paint,energy)
 w.puck(seconds,p.paint,energy,[0,-.0031,.01512],[.00107,.00125,.00039],undefined,8)
 disk(.00166,.015,copper,chrome,.00075,12)
 disk(.00088,.0159,crease,rubber,.00032,8)
 for(let j=0;j<10;j++){
  const from=(t:number):Point=>[.0057*Math.cos(t*Math.PI/10),.0005+.0057*Math.sin(t*Math.PI/10),.0113]
  w.bar(crest,ivory,charge,from(j),from(j+1),.00081)
 }
 for(let i=0;i<3;i++)w.bar(crest,ivory,lamp,[-.0075+i*.001,-.0012-i*.0021,.0113],[.0075-i*.001,-.0012-i*.0021,.0113],.00053)

 return {dial:base,rotor,north,crest,hours,minutes,seconds}
}

export function glove(w:Kiln,paint:string,s:number,kind:Kind){
 const arm=w.bone(w.rig,s>0?'Pulso':'Restauración')
 const hand=w.bone(arm,'Muñeca')
 const p=palette(paint,kind)
 const thread=[stitch,'#628b8b','#c4b391','#888e96','#928a7b'][kind]
 wrist(w,arm,hand,s,p,kind)
 shell(w,hand,s,thread)
 const clock=dial(w,hand,s,p,kind)
 const digits=Array.from({length:5},(_,i)=>finger(w,hand,i,s,thread,kind))
 return {arm,hand,digits,...clock}
}
