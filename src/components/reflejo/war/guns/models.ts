import type {Bone} from 'three'
import {workshop,H,TAU,metal,chrome,carbon,leather,rubber,glass,enamel,lamp,energy,ivory,type Kiln} from '../../figures/kiln'
import type {Gun} from '../rules'

type V=[number,number,number]
const dark='#191d20',gunmetal='#414649',iron='#2c3237',edge='#727876',silver='#a7b3b0',amber='#ecac41',warm='#c38d51',red='#bc3c23'
const zturn:V=[H,0,0],xturn:V=[0,0,-H]
const both=[-1,1]
const {sin,cos}=Math

/** Clear, tapered sight path. The rear and forward rims are concentric
 * when raised. Nothing inside the aperture is painted over the scene. */
function optic(w:Kiln,b:Bone,id:Gun){
 const long=id===2
 const radius=[.036,.025,.038,.033][id]
 const front=long?-.209:id===1?-.036:-.118
 const rear=long?.058:id===1?.018:.051
 const eye=radius*(long?1.46:id===3?1.25:1.34)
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
  w.puck(b,red,lamp,[0,-.0285,.017],[.003,.002,.003],zturn,12)
  return
 }
 mount(-.012)
 mount(long?-.135:-.075)
 tube(front,long?-.064:-.021,eye,radius,gunmetal,carbon)
 tube(long?-.064:-.021,.009,radius,radius,iron)
 tube(.009,.028,radius,radius+.003,gunmetal)
 tube(.028,rear,radius+.003,radius+.003,dark,rubber,.007)
 tube(rear-.003,rear+.0005,radius,radius,iron,carbon,.009)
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
 w.puck(b,iron,metal,[0,radius+.011,-.047],[.017,.011,.017],undefined,24)
 w.puck(b,dark,rubber,[0,radius+.021,-.047],[.018,.004,.018],undefined,22)
 for(let k=0;k<16;k++){
  const a=k*TAU/16,x=.017*cos(a),z=-.047+.017*sin(a)
  w.bar(b,k===0?ivory:edge,k===0?lamp:metal,[x,radius+.006,z],[x,radius+.017,z],.001)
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
 const mag=w.bone(body,'Cartucho')
 const slide=w.bone(body,'Corredera')
 const shape=lower(w,body,mag,slide,id,mobile)
 optic(w,body,id)
 return {body,mag,slide,...shape,cast:w.fire(1.6)}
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
