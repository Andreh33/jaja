import {type Kiln,carbon,leather,rubber,webbing,metal,enamel,cloth,glass,lamp,ivory,chrome} from './kiln'
import {type Chassis,face,right,sides,graphite,pitch,nickel,copper,ore} from './chassis'
import {MathUtils,type Bone} from 'three'
import type {Avatar} from '../network/client'

const hide='#443a32',dark='#191e22',steel='#8e9795',ivoryThread='#c6bda8',rescue='#d7462e'
type Point=[number,number,number]
type Kind=Avatar['kind']

/** A stitched binding running along a shaped seam. Straight strips of
 * thread are cheaper than toroidal trims at this scale. */
function tape(w:Kiln,b:Bone,color:string,path:Point[],width=.0026){
 for(let j=1;j<path.length;j++)w.bar(b,color,webbing,path[j-1],path[j],width,width*.55,true)
}

function buckle(w:Kiln,b:Bone,x:number,y:number,z:number,r:number,tone:string){
 const at=(a:number):Point=>[x+Math.cos(a)*r,y+Math.sin(a)*r*.714,z]
 for(let j=0;j<7;j++)w.bar(b,tone,metal,at(Math.PI+j*.546),at(Math.PI+(j+1)*.546),r*.146)
 w.bar(b,graphite,rubber,[x-r,y,z],[x+.838*r,y+.628*r,z],r*.133)
}

function sleeves(w:Kiln,c:Chassis,kind:Kind){
 const {p}=c
 const tone=kind===0?ivoryThread:kind===3?p.paint:steel
 for(const {arm,elbow,s} of c.arms){
  // Reinforced underarms, asymmetric radio tab and sleeve piping.
  tape(w,arm,p.tone,[[s*.028,-.257,-.047],[s*.036,-.207,-.049],[s*.042,-.163,-.056]])
  tape(w,elbow,p.shade,[[s*.026,-.185,-.043],[s*.026,-.158,-.048],[s*.031,-.101,-.052],[s*.031,-.053,-.049],[s*.029,-.034,-.046]],.0026)
  for(const z of [-.011,.011]){
   w.sleeve(elbow,()=>w.bar(elbow,steel,carbon,[s*.027,-.047,.057+z],[s*.027,.024,.06+z],.0023),
     (_,y)=>[elbow,arm,MathUtils.smoothstep(y,-.051,.045)])
  }
  w.bar(arm,tone,webbing,[s*.059,-.111,-.032],[s*.068,-.112,0],.00195)
  w.bar(arm,tone,webbing,[s*.068,-.112,0],[s*.059,-.111,.033],.00195)
  if(kind===3){
   // Track suit: curved leather outer panel below the shoulder shell.
   w.bar(arm,p.pale,webbing,[s*.032,-.226,-.038],[s*.04,-.074,-.039],.0032)
  }
 }
}

function legs(w:Kiln,c:Chassis,kind:Kind){
 const {p}=c
 const dye=kind===3?p.shade:'#2c3032'
 for(const {thigh,calf,shoe,s} of c.legs){
  // Joined reinforcements wrap the side line of the trouser and sit
  // under the outer pocket. Leave the knee and the ankle free to flex.
  tape(w,thigh,dark,[[s*.053,-.369,-.046],[s*.052,-.318,-.049],[s*.063,-.219,-.055],[s*.069,-.137,-.067],[s*.068,-.081,-.06]])
  tape(w,calf,pitch,[[s*.046,-.273,-.028],[s*.048,-.206,-.025],[s*.055,-.143,-.029],[s*.053,-.099,-.033],[s*.05,-.073,-.038]])
  // Three moulded sections bend independently at the edges of the joint.
  for(const j of [0,1,2]){
   const y=.017-j*.013
   w.bar(calf,kind===3?p.pale:steel,carbon,[-.021,y,-.098],[.021,y+.002,-.1],.0017)
  }
  w.puck(calf,steel,metal,[s*.046,-.022,-.078],[.006,.003,.006],right,8)
  const tab=s*.046
  w.puck(shoe,graphite,leather,[0,.081,.047],[.017,.026,.008],[.229,0,0],10,.48)
  w.puck(shoe,steel,metal,[tab,.019,-.064],[.008,.004,.008],right,8)
  tape(w,shoe,dye,[[s*.047,-.021,-.151],[s*.049,-.009,-.116],[s*.048,.02,-.058],[s*.052,.048,-.034]])
  w.bar(shoe,nickel,metal,[s*.053,-.03,.026],[s*.052,-.014,.042],.0031)
 }
}

function fieldVest(w:Kiln,c:Chassis,kind:Kind){
 const {p,chest,hips}=c
 const buckleTone=kind===0?copper:steel
 for(const s of sides){
  // Side inserts under the load straps, seam binding, and elastic keepers.
  w.bar(chest,dark,webbing,[s*.103,.187,-.128],[s*.099,.146,-.142],.0063,.004,true)
  w.puck(hips,pitch,leather,[s*.074,.092,.121],[.022,.052,.016],[0,s*.377,0],8,.357)
  w.puck(hips,buckleTone,metal,[s*.079,.093,.133],[.019,.011,.008],[0,s*.377,0],8,.491)
  for(let j=0;j<5;j++){
   const y=.055+j*.057
   w.puck(chest,buckleTone,metal,[s*.0027,y-.138,-.124-(y*.049)],[.002,.0028,.003],undefined,6,.465)
  }
 }
 const slider=w.bone(chest,'Tirador',.001,.23,-.131)
 w.puck(slider,buckleTone,chrome,[0,0,0],[.008,.011,.009],undefined,8,.417)
 w.bar(slider,nickel,metal,[0,0,-.006],[.008,-.021,-.016],.0039)
 w.bar(slider,p.paint,webbing,[.008,-.021,-.016],[.012,-.056,-.022],.005,.003,true)
}

function rally(w:Kiln,c:Chassis){
 const {chest,p}=c
 // Pacenote wallet and pencil, with the radio cable draped to one side.
 const brown='#74432f'
 w.puck(chest,hide,leather,[-.139,.034,-.094],[.04,.073,.021],[.079,.535,-.063],14,.44)
 w.puck(chest,brown,leather,[-.146,.035,-.113],[.037,.067,.018],[.082,.521,-.063],12,.419)
 for(let i=0;i<5;i++){
  const y=.085-i*.024
  w.bar(chest,nickel,metal,[-.171,y,-.103],[-.171,y+.002,-.119],.0026)
 }
 w.bar(chest,'#cc9638',enamel,[-.126,-.019,-.137],[-.118,.101,-.134],.0042)
 w.bar(chest,steel,chrome,[-.118,.101,-.134],[-.117,.108,-.133],.0042)
 w.bar(chest,graphite,webbing,[-.175,.041,-.121],[-.119,.04,-.148],.007,.004,true)
 w.puck(chest,copper,metal,[-.147,.041,-.139],[.006,.003,.006],face,8)
 tape(w,chest,dark,[[-.169,.197,.229],[-.175,.27,.15],[-.138,.32,.073],[-.12,.317,.011],[-.119,.296,-.066],[-.136,.249,-.103],[-.149,.172,-.113],[-.132,.107,-.14]],.0048)
 w.puck(chest,graphite,rubber,[-.136,.118,-.134],[.022,.029,.012],[.139,0,-.17],10,.429)
 for(let i=0;i<4;i++)w.bar(chest,steel,metal,[-.15,.105+i*.008,-.146],[-.126,.101+i*.008,-.146],.00151)
 buckle(w,chest,.104,.204,-.127,.021,copper)
 w.puck(chest,p.paint,webbing,[.11,.204,-.134],[.005,.012,.007],[0,0,-.188],8,.39)
}

function dive(w:Kiln,c:Chassis){
 const {p,chest}=c
 for(const s of sides){
  const x=s*.127
  // Inflatable buoyancy jacket with expansion gussets.
  w.lathe(chest,dark,rubber,[x,.032,-.089],[
   [-.12,0,0],[-.115,.036,.034],[-.081,.061,.041],[-.036,.068,.046],[.057,.05,.034],[.122,.023,.029],[.128,0,0]
  ],undefined,12,.723)
  w.puck(chest,p.paint,webbing,[s*.146,-.021,-.134],[.027,.007,.023],face,8,.479)
  w.puck(chest,nickel,metal,[s*.154,.001,-.127],[.021,.009,.025],face,12)
  w.puck(chest,pitch,glass,[s*.154,.001,-.134],[.016,.005,.017],face,12)
  w.bar(chest,ivory,lamp,[s*.154,.001,-.142],[s*.142,.009,-.142],.0017)
  tape(w,chest,pitch,[[s*.067,.283,.268],[s*.129,.249,.308],[s*.178,.174,.304],[s*.196,.053,.239],[s*.209,-.042,.149],[s*.194,-.085,.023],[s*.176,-.081,-.058],[s*.13,-.023,-.113]],.0088)
 }
}

function climbing(w:Kiln,c:Chassis){
 const {chest,hips}=c
 const rope='#cb8c35'
 for(let i=0;i<3;i++){
  const x=.16+i*.005
  w.hoop(hips,rope,cloth,[x,.009,-.144],.072-i*.004,.0051,[1.521,.236,0],15)
 }
 w.bar(hips,steel,metal,[.167,.075,-.141],[.104,.093,-.126],.0053)
 w.bar(hips,graphite,webbing,[.162,.086,-.14],[.162,.063,-.143],.011,.007,true)
 buckle(w,hips,.104,.093,-.126,.032,nickel)
 buckle(w,hips,-.107,.097,-.128,.024,rescue)
 tape(w,chest,steel,[[-.13,-.054,-.083],[-.14,.074,-.081],[-.13,.221,-.093],[-.094,.264,-.091]],.0068)
 w.puck(chest,rescue,leather,[-.102,.202,-.126],[.038,.041,.016],undefined,10,.421)
 for(let j=0;j<2;j++)w.bar(chest,ivory,enamel,[-.101-.019*j,.183+.019*j,-.141],[-.101+.019*j,.221-.019*j,-.141],.0052,.0027,true)
}

function track(w:Kiln,c:Chassis){
 const {chest,p}=c
 for(const s of sides){
  for(const v of [0,1]){
   w.panel(chest,v?p.pale:p.paint,v?leather:carbon,[0,0,0],8,4,(t,u)=>{
    const a=s*.631+t*.693
    return [.182*Math.sin(a),.219-.028*Math.cos(a)-.018*v+.015*u,-.141*Math.cos(a)-.007]
   })
  }
  w.puck(chest,p.pale,leather,[s*.137,.155,-.106],[.029,.027,.009],[0,-s*.55,0],8,.447)
  for(let j=0;j<3;j++)w.bar(chest,graphite,carbon,[s*.124,.138+j*.011,-.127],[s*.146,.147+j*.011,-.109],.0028)
 }
}

function survey(w:Kiln,c:Chassis){
 const {chest,p}=c
 const x=-.091,y=.097,z=-.169
 w.puck(chest,graphite,carbon,[x,y,z],[.063,.041,.025],[.026,.061,-.063],12,.48)
 w.puck(chest,ore,webbing,[x-.034,y,z-.014],[.028,.037,.019],undefined,10,.386)
 w.puck(chest,steel,chrome,[x+.018,y,z-.027],[.032,.021,.032],face,15)
 w.puck(chest,graphite,carbon,[x+.018,y,z-.044],[.028,.012,.028],face,13)
 w.puck(chest,'#152c31',glass,[x+.018,y,z-.052],[.023,.008,.023],face,13)
 w.puck(chest,p.paint,lamp,[x-.038,y+.022,z-.034],[.004,.003,.004],face,8)
 tape(w,chest,pitch,[[x-.044,y+.017,z],[x-.079,y+.072,z+.04],[x-.071,y+.128,z+.06],[x-.019,y+.172,z+.08]],.0051)
}

export function tailoring(w:Kiln,c:Chassis,kind:Kind){
 fieldVest(w,c,kind)
 sleeves(w,c,kind)
 legs(w,c,kind)
 ;[rally,dive,climbing,track,survey][kind](w,c)
}
