import type {Bone} from 'three'
import {Color} from 'three'
import type {Avatar} from '../network/client'
import {type Kiln,H,ivory,enamel,metal,rubber,charge,energy,cloth,leather,carbon,reflector,webbing} from './kiln'
import {outfit} from './outfit'

/** Rest proportions for a 1.72 m explorer wearing a helmet and boots. */
export const upper=.424, lower=.414, ankle=.085, hipHeight=.903, hipWidth=.087, shoulder=.192
export const sides=[-1,1] as const
export const right:[number,number,number]=[0,0,H]
export const face:[number,number,number]=[H,0,0]
export const graphite='#25292c',pitch='#181b1e',ore='#494f50',nickel='#acb4b1',copper='#b8744e'
type Kind=Avatar['kind']

export function palette(paint:string,kind:Kind){
  const dyed=(v:number)=>'#'+new Color(paint).multiplyScalar(v).getHexString()
  const tone=dyed(.44), shade=dyed(.21)
  const pale=paint==='#fff4d8'?'#41515c':'#e7e5d7'
  const jacket=[paint,graphite,pale,paint,shade][kind]
  const sleeves=[paint,paint,paint,pale,tone][kind]
  const trousers=['#484139',pitch,'#383d41',shade,'#343c3e'][kind]
  const vest=['#694b36','#222a30','#393637','#191b20','#393f44'][kind]
  return {paint,tone,shade,pale,jacket,sleeves,trousers,vest}
}
export type Outfit=ReturnType<typeof palette>

function boot(w:Kiln,foot:Bone,s:number,p:Outfit,kind:Kind){
 const {puck,lathe,bar}=w
 const boot=kind===0?'#523f33':kind===2?'#4b413a':'#292e31'
 const welt=kind===2?'#86735b':'#414340'
 lathe(foot,pitch,rubber,[0,0,0],[
  [-ankle,0,0,0,-.061],[-ankle,.055,.133,0,-.061],
  [-.073,.06,.147,0,-.067],[-.059,.061,.148,0,-.067],[-.059,0,0]
 ],undefined,16,.68)
 lathe(foot,welt,rubber,[0,0,0],[
  [-.062,0,0],[-.061,.061,.148,0,-.067],[-.051,.061,.145,0,-.067],[-.05,0,0]
 ],undefined,16,.68)
 // The toe box extends forward from the ankle. Shift the upper rings back onto the shin.
 lathe(foot,boot,leather,[0,0,0],[
  [-.054,0,0],[-.054,.06,.145,0,-.067],[-.038,.059,.142,0,-.067],
  [-.012,.055,.136,0,-.064],[.003,.054,.107,0,-.04],[.03,.053,.085,0,-.02],
  [.049,.06,.065],[.068,.057,.063],[.065,0,0]
 ],undefined,16,.72)
 puck(foot,graphite,rubber,[0,-.031,-.164],[.054,.027,.049],[.104,0,0],12,.66,.42)
 puck(foot,pitch,leather,[0,.05,0],[.064,.035,.071],undefined,12)
 puck(foot,ore,webbing,[0,.057,0],[.066,.011,.073],undefined,12)
 puck(foot,p.paint,webbing,[s*.067,.057,-.009],[.011,.003,.021],right,8,.35)
 if(w.compact)return
 for(let j=0;j<3;j++){
   const z=-.125+j*.014, y=.012+j*.013
   bar(foot,nickel,webbing,[-.034,y,z],[.034,y+.009,z+.011],.0031)
   bar(foot,ore,webbing,[-.034,y+.009,z+.011],[.034,y,z],.0031)
 }
 bar(foot,boot,leather,[-.034,.009,-.127],[-.034,.051,-.069],.009)
 bar(foot,boot,leather,[.034,.009,-.127],[.034,.051,-.069],.009)
 for(let j=0;j<7;j++){
   puck(foot,graphite,rubber,[s*.055,-.074,.042-j*.036],[.005,.009,.011],[.21,0,0],6,.4)
 }
}

function gloves(w:Kiln,hand:Bone,s:number){
 const {puck,oval,hoop,lathe,bone}=w
 puck(hand,graphite,leather,[0,-.043,0],[.031,.057,.046],undefined,12,.73,.45)
 puck(hand,ore,carbon,[s*.028,-.047,.001],[.009,.034,.04],undefined,10,.64,.48)
 // Fingers curl towards the palm while the knuckles protect the back of the glove.
 for(let j=0;j<4;j++){
   const z=j*.0215-.032,len=[.058,.061,.056,.046][j]
   puck(hand,graphite,leather,[s*.004,-.084,z],[.023,.022,.011],undefined,8)
   puck(hand,pitch,leather,[-s*.009,-.076-len*.5,z],[.016,len*.51,.011],[0,0,-s*.54],8,.73,.41)
   if(!w.compact)puck(hand,ore,carbon,[s*.023,-.082,z],[.009,.013,.01],undefined,8)
 }
 oval(hand,graphite,leather,[-s*.021,-.054,-.037],[.016,.043,.019],[.35,0,-s*.17],8)
 puck(hand,copper,metal,[s*.036,-.04,.001],[.026,.007,.026],right,12)
 puck(hand,pitch,enamel,[s*.043,-.04,.001],[.021,.003,.021],right,12)
 puck(hand,ivory,charge,[s*.047,-.04,.001],[.014,.002,.014],right,12)
 const rotor=bone(hand,'Corona '+s,0,-.094,0)
 hoop(rotor,'#a46e47',energy,[0,0,0],.115,.003,undefined,24)
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   lathe(rotor,nickel,energy,[.132*Math.sin(a),0,.132*Math.cos(a)],[[-.018,0,0],[0,.008,.008],[.018,0,0]],undefined,6)
 }
 return rotor
}

export function chassis(w:Kiln,paint:string,seat:number,kind:Kind){
  const {rig,bone,oval,lathe,puck}=w
  const p=palette(paint,kind)
  const hips=bone(rig,'Cadera',0,hipHeight)
  const chest=bone(hips,'Peto',0,.232)
  const head=bone(chest,'Cabeza',0,.442,-.015)
  lathe(hips,p.trousers,cloth,[0,0,0],[
    [-.086,0,0],[-.074,.095,.086,0,.014],[-.052,.137,.107,0,.015],[-.014,.171,.118,0,.01],
    [.031,.171,.119],[.077,.158,.115],[.112,.152,.108],[.128,.134,.098],[.141,0,0]
   ],undefined,20,.89,.0035)
  // The ribcage rides over flexible fabric at the waist, leaving room for lean and twist.
  lathe(chest,p.jacket,kind===3?leather:cloth,[0,0,0],[
    [-.176,0,0],[-.164,.137,.099],[-.139,.152,.111],[-.122,.158,.115],[-.099,.161,.114,0,.002,.007],
    [-.086,.155,.112],[-.065,.16,.117,0,0,-.009],[-.022,.155,.115],
    [.025,.167,.119],[.089,.181,.128],[.159,.194,.134,0,-.003],
    [.215,.198,.127,0,.009],[.257,.19,.114,0,.013],[.279,.17,.1,0,.016],
    [.303,.117,.086,0,.011],[.315,.089,.073],[.322,0,0]
  ],undefined,22,.84,.0056)
  lathe(chest,pitch,cloth,[0,0,0],[
    [.241,0,0],[.249,.111,.103],[.298,.107,.101],[.34,.09,.09,0,-.007],[.436,.078,.073,0,-.01],[.449,0,0]
  ],undefined,20)
  puck(chest,graphite,leather,[0,.298,.001],[.117,.027,.107],[.094,0,0],20)
  puck(chest,p.tone,webbing,[0,.309,0],[.118,.007,.109],[.094,0,0],20)

  const legs=sides.map(s=>{
   const thigh=bone(hips,'Muslo '+s,s*hipWidth)
   const calf=bone(thigh,'Rodilla '+s,0,-upper)
   const shoe=bone(calf,'Pie '+s,0,-lower)
   const fabric=kind===3?leather:cloth
   lathe(thigh,p.trousers,fabric,[0,0,0],[
     [-.42,0,0],[-.405,.052,.054],[-.394,.061,.067],[-.379,.067,.072,0,-.006,-.013],
     [-.358,.063,.071],[-.342,.067,.074,0,.002,.009],[-.299,.068,.084],
     [-.232,.076,.091,0,-.012],[-.142,.087,.102,0,-.011],[-.078,.09,.109,0,.008],
     [-.028,.088,.111,0,.012],[.015,.083,.101,0,.009],[.057,.069,.083],[.069,0,0]
   ],undefined,16,.9,.004)
   oval(calf,graphite,cloth,[0,-.003,.005],[.065,.063,.071],undefined,12)
   lathe(calf,p.trousers,fabric,[0,0,0],[
     [-.412,0,0],[-.398,.049,.054],[-.342,.053,.061],[-.308,.054,.059],
     [-.253,.053,.059,0,.006],[-.233,.051,.058,0,.007],[-.222,.056,.063,0,.007,-.009],[-.202,.059,.068,0,.01],
     [-.143,.067,.074,0,.013],[-.084,.067,.074,0,.007],[-.056,.062,.07],
     [-.051,.065,.067,0,0,-.005],[-.047,.063,.068],[-.043,.055,.06],[-.04,0,0]
    ],undefined,14,1,.0041)
   puck(calf,pitch,webbing,[0,-.063,.004],[.071,.016,.079],undefined,12)
   puck(thigh,pitch,webbing,[0,-.392,-.006],[.07,.014,.078],undefined,12)
   puck(calf,graphite,leather,[0,-.008,-.055],[.059,.031,.087],face,12,.71,.37)
   puck(calf,kind===3?p.paint:ore,carbon,[0,-.008,-.076],[.051,.021,.068],face,12,.69,.36)
   puck(calf,p.tone,webbing,[0,-.274,.006],[.061,.034,.071],undefined,12)
   puck(calf,kind===1?p.paint:nickel,reflector,[0,-.26,.006],[.063,.008,.073],undefined,12)
   puck(calf,graphite,leather,[0,-.322,0],[.058,.039,.066],undefined,12)
   boot(w,shoe,s,p,kind)
   return {s,thigh,calf,shoe}
  })
  const arms=sides.map(s=>{
   const arm=bone(chest,'Hombro '+s,s*shoulder,.234,.006)
   const elbow=bone(arm,'Codo '+s,0,-.301)
   const hand=bone(elbow,'Guante '+s,0,-.253)
   const fabric=kind===3?leather:cloth
   lathe(arm,p.sleeves,fabric,[0,0,0],[
    [-.283,0,0],[-.28,.042,.043],[-.269,.047,.05],
    [-.258,.051,.056,0,0,.001],[-.253,.047,.055],[-.237,.054,.06,0,.004,-.01],
    [-.173,.058,.068],[-.107,.062,.075],[-.04,.068,.076,-s*.006,0],
    [.014,.07,.07,-s*.013,0],[.04,.057,.053,-s*.019,0],[.055,.031,.031,-s*.027,0],[.06,0,0,-s*.03,0]
    ],undefined,14,1,.0042)
   puck(arm,kind===2?nickel:p.tone,webbing,[0,-.147,0],[.065,.024,.079],undefined,16)
   puck(arm,p.pale,reflector,[0,-.134,0],[.067,.006,.081],undefined,16)
   oval(elbow,graphite,cloth,[0,0,0],[.049,.054,.052],undefined,12)
   puck(arm,graphite,leather,[0,-.285,0],[.053,.029,.059],undefined,14)
   puck(elbow,graphite,leather,[0,-.021,0],[.054,.031,.06],undefined,14)
   lathe(elbow,kind===1?p.tone:p.sleeves,fabric,[0,0,0],[
    [-.251,0,0],[-.245,.04,.043],[-.193,.042,.049],[-.175,.041,.046,0,0,.009],
    [-.15,.048,.052],[-.114,.052,.057],[-.069,.055,.058],[-.052,.051,.055],
    [-.039,.048,.048],[-.031,.042,.043],[-.024,0,0]
    ],undefined,14,1,.0046)
   puck(elbow,ore,carbon,[0,-.008,.042],[.045,.019,.064],face,12,.68,.39)
   puck(elbow,graphite,leather,[0,-.199,0],[.05,.047,.054],undefined,12)
   puck(elbow,p.paint,webbing,[0,-.207,0],[.052,.014,.056],undefined,12)
   puck(elbow,copper,metal,[0,-.226,0],[.052,.005,.056],undefined,12)
   puck(elbow,pitch,leather,[0,-.245,0],[.044,.019,.047],undefined,12)
   for(let j=-1;j<2;j++)puck(elbow,ivory,charge,[s*.051,-.178,j*.011],[.008,.003,.003],right,6,.47)
   const rotor=gloves(w,hand,s)
   return {s,arm,elbow,hand,rotor}
  })
  const c={hips,chest,head,legs,arms,p}
  outfit(w,c,seat,kind)
  return c
}
export type Chassis=ReturnType<typeof chassis>
