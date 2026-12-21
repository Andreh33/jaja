import type {Bone} from 'three'
import {workshop,H,TAU,metal,chrome,carbon,leather,rubber,glass,enamel,lamp,energy,ivory,type Kiln} from '../../figures/kiln'
import type {Gun} from '../rules'

type V=[number,number,number]
const dark='#191d20',gunmetal='#414649',iron='#2c3237',edge='#727876',silver='#a7b3b0',amber='#ecac41',warm='#c38d51',red='#bc3c23'
const zturn:V=[H,0,0],xturn:V=[0,0,-H]
const both=[-1,1]
const {sin,cos}=Math


/** A raised sun and three engraved strokes distinguish the brass,
 * silver and copper view rings, even when the camera is dead centre. */
function retainer(w:Kiln,b:Bone,id:Gun,r:number,z:number){
 const tint=id===0?'#d4a352':id===1?'#de7750':id===2?'#b7dabb':'#f1ae60'
 const index=id===1?r+.0053:r+.005
 const rim=id===1?r+.0035:r+.0069
 const face=z+.00131
 const at=(a:number,R:number,depth=face):V=>[R*Math.sin(a),R*Math.cos(a),depth]
 w.hoop(b,dark,rubber,[0,0,z+.00036],index,.00072,zturn,56)
 w.hoop(b,id===2?tint:edge,metal,[0,0,z+.00045],r+.00191,.00048,zturn,49)
 const count=id===1?20:48
 for(let i=0;i<count;i++){
  const a=i*TAU/count
  if(i===count/2||i===count/2-1||i===count/2+1)continue
  if(i%4){
   w.bar(b,edge,metal,at(a,r+.0034),at(a,index),.000264)
  }else if(i%12===0){
   w.sheet(b,tint,lamp,at(a-.022,index),at(a+.022,index),at(a,r+.00214))
   w.sheet(b,tint,lamp,at(a+.022,index),at(a-.022,index),at(a,r+.00214))
  }else{
   w.bar(b,silver,metal,at(a,r+.0028),at(a,index),.000429)
  }
 }
 if(id!==1){
  for(let i=0;i<6;i++){
   const a=(i+.5)*TAU/6
   w.puck(b,dark,rubber,at(a,rim,z+.00062),[.0013,.00041,.0013],zturn,10)
   w.puck(b,edge,metal,at(a,rim,z+.00104),[.00081,.00021,.00081],zturn,6)
  }
 }
 const base=-r-.0047
 const arc=(t:number):V=>[.00197*cos(t),base+.00165*sin(t),face]
 for(let j=0;j<8;j++)w.bar(b,tint,lamp,arc(j*TAU/16),arc((j+1)*TAU/16),.00025)
 for(let j=0;j<3;j++){
  const x=.0034-.00049*j
  const y=base-.00072*j-.00028
  w.bar(b,tint,enamel,[-x,y,face],[x,y,face],.000196)
 }
}


function furniture(w:Kiln,b:Bone,id:Gun,y:number){
 const paint=id===2?'#757966':id===1?'#594633':iron
 if(id===3){
  // Carbon heat shield, anodised clamping rings and sealed rear plate.
  w.puck(b,iron,carbon,[0,y,.19],[.069,.023,.069],zturn,24)
  w.puck(b,dark,rubber,[0,y,.214],[.057,.001,.057],zturn,27)
  for(const s of both){
   w.puck(b,iron,metal,[.069*s,y-.01,-.051],[.013,.051,.035],zturn,12,.314)
   w.puck(b,edge,metal,[.083*s,y-.01,-.051],[.003,.042,.026],zturn,12,.285)
   for(let j=0;j<5;j++)w.puck(b,dark,metal,[.086*s,y-.008,-.064+.011*j],[.002,.002,.019],zturn,6,.42)
  }
  for(let j=0;j<12;j++){
   const a=j*TAU/12
   const x=.061*cos(a),h=y+.061*sin(a)
   w.puck(b,silver,metal,[x,h,.214],[.0039,.0019,.0039],zturn,8)
   w.puck(b,iron,rubber,[x,h,.216],[.0023,.001,.0023],zturn,6)
  }
  w.hoop(b,edge,metal,[0,y,.218],.048,.0021,zturn,26)
  w.hoop(b,amber,enamel,[0,y,.218],.052,.0011,zturn,26)
  for(let i=-4;i<=4;i++){
   const x=Math.sqrt(1-(i/5)**2)*.037
   w.bar(b,gunmetal,carbon,[-x,y+.009*i,.219],[x,y+.009*i,.219],.0023,.004,true)
  }
  return
 }
 const butt=id===1?'#59372a':id===2?'#53594e':'#262c2e'
 w.lathe(b,butt,id===1?leather:carbon,[0,y,.151],[
  [-.063,0,0],[-.046,.028,.021],[-.028,.034,.027],[.013,.035,.038,0,.005],
  [.051,.034,.051,0,.014],[.078,.034,.059,0,.019],[.081,0,0,0,.019],
 ],zturn,22,.427)
 w.puck(b,dark,rubber,[0,y-.019,.236],[.035,.007,.062],zturn,21,.551)
 w.puck(b,gunmetal,metal,[0,y-.019,.243],[.033,.0017,.059],zturn,20,.551)
 w.puck(b,dark,rubber,[0,y-.019,.246],[.031,.003,.057],zturn,21,.551)
 for(let i=-5;i<=5;i++){
  const x=.028-.009*(i/5)**4
  w.bar(b,iron,rubber,[-x,y-.019+i*.0094,.249],[x,y-.019+i*.0094,.249],.0013,.002,true)
 }
 for(const s of both){
  const x=s*.034
  w.bar(b,gunmetal,metal,[x,y+.018,.136],[x,y+.024,.21],.005,.004,true)
  w.bar(b,paint,metal,[x,y-.013,.117],[x,y-.055,.218],.005,.004,true)
  w.puck(b,dark,carbon,[s*.035,y-.023,.192],[.014,.003,.026],xturn,14,.62)
  w.puck(b,edge,metal,[s*.038,y-.023,.192],[.008,.001,.019],xturn,13,.63)
  for(const z of [.122,.211]){
   w.puck(b,edge,metal,[x,y+.009,z],[.0042,.0027,.0042],xturn,8)
   w.puck(b,dark,rubber,[s*.037,y+.009,z],[.0026,.00071,.0026],xturn,6)
  }
  w.puck(b,paint,carbon,[s*.032,y-.019,.009],[.002,.041,.008],zturn,12,.38)
  w.puck(b,iron,metal,[s*.034,y-.016,.011],[.009,.004,.009],xturn,15)
  w.puck(b,amber,enamel,[s*.038,y-.016,.011],[.0028,.001,.0028],xturn,10)
  w.bar(b,edge,metal,[s*.037,y-.018,.013],[s*.036,y-.022,.033],.004,.003,true)
  for(let j=0;j<4;j++)w.bar(b,j===1?amber:edge,enamel,[s*.033,y-.015,.042+j*.005],[s*.033,y-.022,.038+j*.005],.0007)
  const over=id===1?-.202:-.244
  w.bar(b,edge,metal,[s*.019,y+.021,over],[s*.018,y+.022,over-.128],.002,.002,true)
  for(let i=0;i<5;i++){
   const z=over-i*.023
   w.puck(b,dark,metal,[s*.024,y+.013,z],[.003,.007,.003],zturn,6,.716)
  }
 }
}

/** Clear, tapered sight path. The rear and forward rims are concentric
 * when raised. Nothing inside the aperture is painted over the scene. */
function optic(w:Kiln,b:Bone,id:Gun){
 const long=id===2
 const radius=[.036,.025,.038,.033][id]
 const front=long?-.209:id===1?-.036:-.118
 const rear=long?.058:id===1?.018:.051
 const eye=radius*(long?1.46:id===3?1.25:1.34)
 retainer(w,b,id,radius,rear)
 const tube=(at:number,end:number,r:number,R:number,paint:string,f=metal,outer=.005)=>{
  w.lathe(b,paint,f,[0,0,0],[
   [at+.001,r,r],[at,r+.001,r+.001],[at,r+outer-.001,r+outer-.001],
   [at+.001,r+outer,r+outer],[end-.001,R+outer,R+outer],
   [end,R+outer-.001,R+outer-.001],[end,R+.0008,R+.0008],
   [end-.001,R,R],[at+.001,r,r]
  ],zturn,48)
 }
 const mount=(z:number)=>{
  w.puck(b,iron,metal,[0,-.059,z],[.021,.014,.026],undefined,14,.285)
  w.puck(b,edge,metal,[0,-.066,z],[.026,.004,.029],undefined,12,.187)
  for(const s of both){
   w.puck(b,gunmetal,carbon,[.026*s,-.061,z],[.006,.005,.006],xturn,12)
   w.puck(b,dark,metal,[.0312*s,-.061,z],[.0035,.00057,.0035],xturn,6)
  }
 }
 if(id===1){
  mount(-.006)
  w.puck(b,iron,metal,[0,-.041,-.007],[.019,.016,.024],undefined,16,.22)
  tube(front,rear,radius,radius,gunmetal,carbon,.004)
  tube(rear-.003,rear+.001,radius-.0004,radius-.0004,dark,rubber,.006)
  w.puck(b,red,lamp,[0,-.0285,.013],[.003,.002,.003],zturn,12)
  return
 }
 mount(-.012)
 mount(long?-.135:-.075)
 tube(front,long?-.064:-.021,eye,radius,gunmetal,carbon)
 tube(long?-.064:-.021,.009,radius,radius,iron)
 tube(.009,.028,radius,radius+.003,gunmetal)
 tube(.028,rear,radius+.003,radius+.003,dark,rubber,.007)
 tube(rear-.003,rear+.0005,radius,radius,iron,metal,.009)
 tube(rear-.001,rear+.001,radius-.001,radius-.001,edge,chrome,.0015)
 tube(front-.004,front+.009,eye,eye,dark,rubber,.007)
 tube(front+.009,front+.011,eye,eye,amber,enamel,.006)
 for(let i=0;i<4;i++){
  const z=rear-.011-.0028*i
  tube(z,z+.0017,radius+.009,radius+.009,iron,carbon,.0024)
 }
 for(let i=0;i<36;i++){
  const a=i*TAU/36,r=radius+.0105
  w.bar(b,i%9===0?amber:edge,i%9===0?lamp:metal,[r*cos(a),r*sin(a),rear-.021],[r*cos(a),r*sin(a),rear-.009],.00092)
 }
 // Reflecting inner coatings leave the sight picture clear.
 w.hoop(b,'#46497b',glass,[0,0,rear-.004],radius+.0004,.00091,zturn,43)
 w.hoop(b,'#296962',glass,[0,0,front+.002],eye-.0003,.0009,zturn,44)
 for(const s of both){
  const x=s*(radius+.017),z=-.042
  w.puck(b,iron,metal,[x,0,z],[.017,.009,.017],xturn,25)
  w.puck(b,edge,metal,[x+.008*s,0,z],[.015,.002,.015],xturn,23)
  w.puck(b,dark,carbon,[x+.01*s,0,z],[.013,.002,.013],xturn,20)
  for(let k=0;k<16;k++){
   const a=k*TAU/16,y=.017*cos(a),d=z+.017*sin(a)
   w.bar(b,gunmetal,metal,[x-.004,y,d],[x+.004,y,d],.0011)
  }
 }
 w.puck(b,iron,metal,[0,radius+.019,-.047],[.017,.011,.017],undefined,24)
 w.puck(b,dark,rubber,[0,radius+.027,-.047],[.018,.004,.018],undefined,22)
 for(let k=0;k<16;k++){
  const a=k*TAU/16,x=.017*cos(a),z=-.047+.017*sin(a)
  w.bar(b,k===0?ivory:edge,k===0?lamp:metal,[x,radius+.012,z],[x,radius+.023,z],.001)
 }
 if(!long){
  w.bar(b,iron,metal,[0,eye+.003,front],[0,radius+.011,-.043],.005)
  w.bar(b,'#e63028',lamp,[0,eye+.008,front],[0,radius+.015,-.043],.0024)
 }
}
function lower(w:Kiln,body:Bone,mag:Bone,slide:Bone,id:Gun,mobile:boolean){
 const fore=[-.317,-.344,-.366,-.316][id]
 const nose=[-.524,-.566,-.716,-.523][id]
 const paint=['#373f45','#634d39','#7b806b','#617052'][id]
 const y=id===3?-.134:id===1?-.09:-.102
 const housing=(tone:string,f:number,x:number,h:number,z:number,r:number,v:number,length:number,n=12)=>
  w.puck(body,tone,f,[x,h,z],[r,length,v],zturn,mobile?Math.min(n,8):n,.367,.12)
 if(id===3){
  w.puck(body,paint,enamel,[0,y,-.149],[.065,.327,.065],zturn,36)
  for(const z of [.138,.049,-.179,-.237,-.432,-.46]){
   w.puck(body,dark,rubber,[0,y,z],[.071,.011,.071],zturn,36)
   w.puck(body,edge,metal,[0,y,z+.01],[.069,.002,.069],zturn,36)
  }
  for(const z of [-.395,-.413])w.puck(body,amber,enamel,[0,y,z],[.066,.005,.066],zturn,36)
  w.puck(body,gunmetal,metal,[0,y,-.491],[.073,.027,.073],zturn,30)
  w.puck(body,iron,carbon,[0,y,-.519],[.079,.012,.079],zturn,32)
  for(const s of both)w.puck(body,dark,carbon,[s*.066,y,-.13],[.017,.091,.022],zturn,12,.381)
  w.puck(mag,iron,metal,[0,y,-.542],[.056,.023,.056],zturn,21)
  w.oval(mag,paint,enamel,[0,y,-.596],[.054,.054,.107],undefined,24)
  w.puck(mag,amber,enamel,[0,y,-.616],[.055,.006,.055],zturn,26)
 }else{
  const tube=(z:number,r:number,d:number,shade:string,m=metal,offset=0)=>w.puck(body,shade,m,[0,y+offset,z],[r,d,r],zturn,23)
  tube(nose*.5,.014,-nose*.5,gunmetal)
  tube(nose+.013,.019,.026,iron,carbon)
  tube(nose-.013,.021,.005,edge)
  tube(nose-.018,.016,.001,dark,rubber)
  for(let i=0;i<4;i++)tube(nose+.011*i,.0201,.001,edge)
  if(id===1)tube(-.297,.016,.243,iron,metal,-.037)
  housing(iron,metal,0,y,.102,.027,.025,.083)
  housing(dark,rubber,0,y-.012,.16,.03,.046,.069)
  housing(paint,id===2?carbon:metal,0,y,-.051,.032,.029,.151,18)
  housing(iron,metal,0,y-.022,-.072,.029,.023,.111)
  housing(edge,metal,0,y+.024,-.033,.022,.005,.142)
  if(id!==1){
   housing(paint,carbon,0,y,-.314,.027,.028,id===2?.162:.134,18)
   for(let j=0;j<12;j++){
    const z=-.196-j*.0195
    for(const s of both){
     housing(dark,rubber,.027*s,y,z,.001,.005,.007,8)
     housing(edge,metal,.0275*s,y-.005,z,.001,.00059,.005,7)
    }
   }
   for(let i=0;i<31;i++){
    const z=.076-.016*i
    housing(iron,metal,0,y+.031,z,.018,.003,.005,8)
   }
  }else{
   w.puck(slide,paint,leather,[0,y-.042,fore],[.027,.081,.027],zturn,18,.71)
   for(let j=0;j<13;j++)w.puck(slide,iron,rubber,[0,y-.042,fore-.063+.01*j],[.028,.0022,.028],zturn,14,.7)
  }
  // Ejection plate, contrasting latch and captive screws.
  for(const s of both){
   housing(dark,rubber,s*.0325,y-.001,-.059,.001,.011,.05)
   w.puck(slide,edge,metal,[s*.034,y-.001,-.058],[.001,.041,.008],zturn,12,.231)
   for(const z of [-.13,.043,.073]){
    w.puck(body,iron,metal,[s*.032,y-.005,z],[.005,.002,.005],xturn,12)
    w.puck(body,silver,chrome,[s*.034,y-.005,z],[.003,.001,.003],xturn,6)
   }
   housing(amber,enamel,.032*s,y-.023,-.117,.002,.002,.016)
  }
  if(id===2){
   w.bar(slide,silver,metal,[.027,y-.006,.019],[.073,y-.032,.02],.006)
   w.oval(slide,dark,carbon,[.075,y-.035,.02],[.013,.012,.014])
  }
  if(id===1){
   w.puck(mag,'#9b2518',enamel,[0,-.165,-.077],[.012,.037,.012],zturn,17)
   w.puck(mag,warm,metal,[0,-.165,-.047],[.0125,.009,.0125],zturn,17)
  }else{
   const short=id===2
   const h=short?.092:.153
   w.lathe(mag,iron,carbon,[0,y-.031,-.134],[
    [-h,0,0],[-h,.019,.036,0,-.024],[-h*.65,.018,.035,0,-.009],[-h*.31,.018,.036],[-.008,.018,.035],[0,0,0]
   ],undefined,16,.21)
   for(const s of both)for(const d of [-.021,-.002,.016]){
    w.bar(mag,gunmetal,metal,[s*.018,y-.062,-.134+d],[s*.018,y-.033-h,-.156+d],.0024,.004,true)
   }
   w.puck(mag,dark,rubber,[0,y-.031-h,-.158],[.021,.007,.039],undefined,16,.281)
  }
 }
 const left=id===3?-.218:id===1?-.171:-.153
 const right=id===3?-.223:-.172
 furniture(w,body,id,y)
 for(const x of [true,false]){
  const z=x?fore:.029,cy=x?left:right
  const part=id===1&&x?slide:body
  w.puck(part,iron,carbon,[0,cy+.022,z],[.018,.059,.02],undefined,18,.679)
  for(let i=0;i<5;i++)w.puck(part,dark,rubber,[0,cy+.017-i*.011,z],[.019,.0018,.021],undefined,14,.78)
 }
 return {fore,nose:id===3?-.68:nose,y,left,right}
}

/** One indexed skinned surface per view model. All four share the glove
 * shader and shadow lights, but only the selected rig is submitted. */
export function models(id: Gun,mobile:boolean){
 const w=workshop(false)
 const body=w.bone(w.rig,'Herraje')
 const sight=w.bone(w.rig,'Mira')
 const mag=w.bone(body,'Cartucho')
 const slide=w.bone(body,'Corredera')
 const shape=lower(w,body,mag,slide,id,mobile)
 optic(w,sight,id)
 return {body,sight,mag,slide,...shape,cast:w.fire(1.6)}
}

export function sphere(w:Kiln){
 const ball=w.bone(w.rig,'Carga de fragmentación')
 const olive='#667156'
 w.lathe(ball,olive,carbon,[0,0,0],[
  [-.059,0,0],[-.056,.024,.024],[-.044,.034,.034],[-.012,.041,.041],
  [.012,.04,.04],[.032,.035,.035],[.041,.026,.026],[.041,0,0]
 ],undefined,22)
 for(let i=0;i<4;i++){
  const y=-.038+i*.018
  w.hoop(ball,iron,metal,[0,y,0],i===0?.036:.04,.0019,undefined,24)
 }
 w.puck(ball,warm,metal,[0,.047,0],[.022,.008,.022],undefined,15)
 w.puck(ball,gunmetal,carbon,[0,.062,0],[.019,.011,.025],undefined,15,.29)
 w.bar(ball,edge,metal,[0,.074,.009],[.034,.046,.008],.004,.012,true)
 w.bar(ball,edge,metal,[.034,.046,.008],[.046,-.032,.008],.004,.012,true)
 w.hoop(ball,silver,chrome,[-.029,.065,.016],.018,.0014,zturn,18)
 w.puck(ball,amber,energy,[0,.053,0],[.022,.003,.022],undefined,15)
 return ball
}
