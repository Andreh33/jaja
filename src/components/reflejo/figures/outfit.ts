import type {Bone} from 'three'
import {type Kiln,H,ivory,enamel,metal,rubber,charge,cloth,leather,carbon,reflector,webbing,chrome} from './kiln'
import {face,right,sides,graphite,pitch,nickel,copper,ore,type Chassis} from './chassis'
import type {Avatar} from '../network/client'
import {profile} from '../../district/vehicles-kit'

const binding=profile([[-.118,-.121],[-.086,-.111],[-.052,-.116],[.021,-.121],[.106,-.129],[.171,-.133],[.213,-.114],[.252,-.098],[.284,-.074],[.305,-.038],[.316,-.009]])
const centre=profile([[-.118,.086],[-.073,.089],[.021,.096],[.119,.104],[.187,.107],[.248,.114],[.304,.111],[.316,.109]])
function shoulderHarness(w:Kiln,chest:Bone,s:number,width:number,trim:string,tone:string){
  const front=(y:number,x:number,h:number):[number,number,number]=>{
    const radial=Math.max(0,y-.203)
    return [s*centre(y)+x,y,binding(y)+s*x*(.343+radial*.875)+h]
  }
  const layer=(paint:string,span:number,depth:number,shift=0,end=.315)=>{
    w.panel(chest,paint,webbing,[0,0,0],4,15,(t,u)=>front(-.112+(end+.112)*u,t*span+shift,depth))
  }
  layer(pitch,width+.004,.002)
  layer(trim,width,0)
  layer(tone,width*.755,-.0017,0,.189)
  for(const d of sides){
    layer(nickel,.00062,-.0021,d*(width-.003))
    w.panel(chest,pitch,leather,[0,0,0],1,13,(t,u)=>front(-.112+.427*u,d*(width+.004),d*t*.006+.004))
  }
}


function insignia(w:Kiln,anchor:Bone,seat:number,x:number,y:number,z:number){
  const {puck}=w
  const digits=['abcdef','bc','abged','abgcd','fgbc','afgcd']
  const s=Math.sign(z)
  puck(anchor,pitch,webbing,[x,y,z],[.048,.008,.032],face,12,.35)
  const pattern=digits[seat+1]
  const strokes=[
    [0,.017,1],[.011,.008,0],[.011,-.008,0],[0,-.017,1],
    [-.011,-.008,0],[-.011,.008,0],[0,0,1]]
  for(const token of pattern){
    const [dx,dy,horiz]=strokes[token.charCodeAt(0)-97]
    puck(anchor,ivory,reflector,[x+s*(.021+dx-(seat===0?.011:0)),y+dy,z+.009*s],horiz?[.011,.002,.003]:[.003,.002,.008],face,6,.45)
  }
  // Embroidered sun over three waterlines, matching Reflejo's mark.
  w.lathe(anchor,ivory,reflector,[x-.02*s,y+.003,z+.009*s],[
    [0,0,0],[0,.014,.002],[.006,.013,.002],[.011,.008,.002],[.014,0,0]
  ],undefined,10)
  for(let i=0;i<3;i++)puck(anchor,ivory,reflector,[x-.02*s,y-.003-i*.006,z+.009*s],[.017-.003*i,.002,.0016],face,6,.36)
}

export function outfit(w:Kiln,c:Chassis,seat:number,kind:Avatar['kind']):void{
 const {puck,bar,lathe,compact}=w
 const {chest,hips,p,legs,arms}=c
 const harness=kind===1?pitch:p.vest
 const fastener=kind===0?copper:nickel
 const coat=kind===2
 const racer=kind===3
 const survey=kind===4
 // Belts with a webbing edge, raised centre buckle and two-sided load harness.
 puck(hips,pitch,leather,[0,.09,0],[.17,.036,.13],undefined,20,.87)
 puck(hips,harness,webbing,[0,.09,0],[.172,.021,.131],undefined,20,.87)
 puck(hips,fastener,chrome,[0,.09,-.131],[.047,.01,.03],face,12,.43)
 puck(hips,graphite,rubber,[0,.09,-.14],[.036,.005,.021],face,10,.39)
 puck(hips,nickel,chrome,[0,.09,-.146],[.022,.003,.004],face,8,.35)
 const width=racer?.016:survey?.03:.024
 for(const s of sides){
    const x=s*.112
    const stripe=kind===2?p.paint:racer?p.tone:graphite
    if(!compact)shoulderHarness(w,chest,s,width,harness,stripe)
    else{
    bar(chest,harness,webbing,[s*.113,.279,-.067],[s*.105,.171,-.121],width+.003,.014,true)
    bar(chest,harness,webbing,[s*.105,.17,-.121],[s*.084,-.086,-.103],width,.013,true)
    bar(chest,stripe,webbing,[s*.105,.17,-.134],[s*.084,-.086,-.116],width*.76,.003,true)
    bar(chest,harness,webbing,[x,.279,-.069],[x,.312,0],width,.015,true)
    }
    bar(chest,harness,webbing,[x,.312,0],[x,.266,.099],width,.017,true)
    puck(chest,fastener,metal,[s*.101,.12,-.14],[width+.008,.008,.022],face,12,.45)
    puck(chest,pitch,rubber,[s*.101,.12,-.147],[width,.003,.015],face,8,.37)
    puck(chest,harness,webbing,[s*.101,.12,-.15],[width*.77,.002,.01],face,8,.37)
    if(!compact){
      for(const i of [0,1,2])puck(chest,harness,webbing,[s*(.093-i*.002),.072-i*.019,-.132+i*.002],[width,.006,.005],face,8,.39)
    }
    const thigh=legs[s===1?1:0].thigh
    const utility=!racer&&(s===1||survey||coat)
    if(utility){
      puck(thigh,graphite,webbing,[0,-.21,-.008],[.082,.019,.106],undefined,16)
      puck(thigh,kind===1?p.tone:harness,cloth,[s*.083,-.215,-.01],[.081,.027,.063],right,12,.47,.23)
      puck(thigh,harness,leather,[s*.104,-.172,-.01],[.029,.012,.066],right,12,.47)
      puck(thigh,fastener,metal,[s*.118,-.184,-.01],[.008,.003,.008],right,8)
      puck(thigh,ore,webbing,[s*.109,-.223,-.01],[.025,.004,.011],right,8,.35)
      puck(thigh,p.paint,webbing,[s*.111,-.253,-.01],[.006,.004,.045],right,8,.45)
    }
    if(!utility||coat){
      bar(thigh,p.paint,webbing,[s*.085,-.083,-.029],[s*.074,-.228,-.028],.007,.014,true)
      bar(thigh,p.paint,webbing,[s*.074,-.228,-.028],[s*.061,-.354,-.027],.007,.013,true)
    }
    const arm=arms[s===1?1:0].arm
    if(racer||survey){
      puck(arm,graphite,carbon,[s*.048,-.018,0],[.059,.024,.066],right,12,.76,.5)
      puck(arm,p.paint,enamel,[s*.068,-.018,0],[.05,.011,.061],right,12,.71,.37)
    }
    puck(arm,graphite,webbing,[s*.059,-.089,-.002],[.026,.007,.044],right,12,.37)
    for(let i=0;i<3;i++)puck(arm,i===0?p.paint:nickel,reflector,[s*.067,-.089,.018-i*.019],[.016,.002,.006],[.39,0,H],8,.35)
    puck(hips,graphite,webbing,[s*.112,.073,-.1],[.032,.024,.057],[H,-.44*s,0],12,.42)
    puck(hips,harness,leather,[s*.12,.098,-.12],[.033,.01,.027],[H,-.44*s,0],12,.38)
    puck(hips,nickel,metal,[s*.126,.084,-.13],[.007,.003,.007],[H,-.44*s,0],8)
 }
 // Structural collar, textile zip and chest strap.
 bar(chest,ore,webbing,[0,-.125,-.121],[0,.123,-.134],.006,.005,true)
 bar(chest,ore,webbing,[0,.123,-.134],[0,.299,-.074],.006,.006,true)
 puck(chest,pitch,webbing,[0,.163,-.153],[.106,.009,.014],face,12,.37)
 puck(chest,nickel,metal,[.041,.163,-.163],[.021,.006,.017],face,8,.32)
 puck(chest,graphite,leather,[.041,.163,-.17],[.011,.004,.013],face,8,.37)
 if(!racer&&kind!==1){
    const x=survey?.036:0
    puck(chest,harness,cloth,[x,.018,-.133],[survey?.085:.068,.022,.064],face,12,.42)
    puck(chest,graphite,webbing,[x,.055,-.155],[survey?.086:.07,.009,.025],face,12,.47)
    insignia(w,chest,seat,x,.008,-.158)
 }else{
    insignia(w,chest,seat,0,.068,-.139)
 }
 const extent=racer?.041:survey?.103:.077
 const rear=.147+extent
 puck(chest,graphite,webbing,[0,.089,.147],[.147,.048,.207],face,16,.47,.25)
 puck(chest,harness,cloth,[0,.091,rear],[.132,extent,.19],face,16,.52,.33)
 const end=rear+extent
 if(kind===1){
    // Twin compressed-air cylinders, pressure collars and an over-the-shoulder hose.
    for(const s of sides){
      lathe(chest,nickel,metal,[s*.067,.085,rear+.049],[
        [-.188,0,0],[-.183,.041,.041],[-.168,.052,.052],
        [.129,.052,.052],[.169,.046,.046],[.184,.02,.02],[.186,0,0]
      ],undefined,14)
      puck(chest,graphite,rubber,[s*.067,-.078,rear+.049],[.055,.019,.055],undefined,12)
      puck(chest,p.paint,enamel,[s*.067,.108,rear+.049],[.053,.091,.053],undefined,14)
      puck(chest,copper,metal,[s*.067,.278,rear+.049],[.021,.016,.021],undefined,12)
    }
    for(const y of [.182,-.006])puck(chest,pitch,webbing,[0,y,end+.022],[.131,.008,.017],face,12,.45)
 }else{
   puck(chest,racer?p.paint:graphite,carbon,[0,.086,end],[.118,.015,.152],face,16,.55,.44)
   for(const s of sides)bar(chest,p.paint,webbing,[s*.081,-.089,end+.009],[s*.081,.25,end+.009],.013,.011,true)
   insignia(w,chest,seat,0,.166,end+.02)
   for(let j=0;j<3;j++)puck(chest,ore,webbing,[0,-.023+j*.032,end+.015],[.106,.007,.009],face,12,.41)
   puck(chest,pitch,carbon,[0,.073,end+.024],[.054,.015,.054],face,12)
   puck(chest,copper,metal,[0,.073,end+.039],[.04,.006,.04],face,12)
   puck(chest,pitch,leather,[0,.073,end+.044],[.033,.004,.033],face,12)
   puck(chest,ivory,charge,[0,.073,end+.049],[.019,.003,.019],face,12)
 }
 if(coat){
   puck(chest,p.paint,cloth,[0,.287,.219],[.079,.17,.073],right,20)
   for(const s of sides)puck(chest,pitch,webbing,[s*.102,.287,.219],[.08,.017,.074],right,16)
 }
 if(survey||kind===0){
   puck(chest,graphite,rubber,[-.14,.198,.21],[.04,.043,.09],face,12,.42)
   bar(chest,pitch,rubber,[-.144,.248,.199],[-.163,.463,.202],.005)
   puck(chest,p.paint,reflector,[-.163,.462,.202],[.006,.009,.006])
 }
}
