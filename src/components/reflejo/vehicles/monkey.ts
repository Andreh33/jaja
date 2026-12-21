import { Frame,Q,p,sides,type Paint } from '../city/kit'
import { ebony, gondola, placard,till,transfer } from './merch'

const id='monopatinmonkey'
const white:Paint=['steel','#ffffff'],black:Paint=['steel','#202023'],ground:Paint=['rubber','#191c21']
const electricBlue:Paint=['light','#537cff'],red:Paint=['light','#ef3932']

function kick(f:Frame,sport:boolean,tint:Paint=white){
 const body=f.box(0,.643,0,1.264,1.276,.664,tint,{shape:sport?'kick-dual':'kick-mini'})
 const lamps=f.trimOn(body)
 lamps.box(-.54,.312,0,.033,.019,.082,red,{rz:.477})
 for(const s of sides){
  f.box(s*.514,.141,0,.304,.282,.179,white,{shape:'kick-wheel'})
  lamps.pole(.544,.478,.037*s,.026,.008,['light','#eaf3ff'],{rz:Q})
  lamps.box(-.086,sport?.175:.145,s*.114,.254,.008,.007,sport?electricBlue:red)
 }
}
function mtb(f:Frame){
 f.box(.0056,.523,0,1.151,1.039,.733,white,{shape:'mtb'})
 for(const s of sides)f.box(.556*s,.372,0,.756,.743,.133,white,{shape:'mtb-rim'})
}
function quad(f:Frame){
 const atv=f.box(0,.5215,0,1.361,.723,.836,white,{shape:'atv'})
 const running=f.trimOn(atv)
 for(const i of sides){
  running.box(.593,.537,i*.18,.011,.036,.097,['light','#e8f4ff'],{rz:.141})
  running.box(-.614,.518,.19*i,.013,.029,.091,red)
  for(const s of sides)f.box(.42*s,.221,.349*i,.484,.441,.219,white,{shape:'atv-wheel'})
 }
}

function helmet(f:Frame,shade:Paint){
 const crown=f.orb(0,.153,0,.297,.287,.345,shade,{map:'esmalte'})
 const t=f.trimOn(crown)
 t.orb(0,.145,.071,.302,.179,.244,p.ironBlue,{map:'esmalte'})
 t.orb(0,.151,.101,.281,.154,.221,p.sea,{opaque:true})
 t.orb(0,.073,.017,.302,.112,.354,shade,{map:'esmalte'})
 t.box(0,.077,.153,.177,.067,.117,ebony,{shape:'mould'})
 t.box(0,.089,.215,.106,.017,.011,p.lead)
 t.box(0,.194,.154,.184,.023,.058,shade,{shape:'mould'})
 for(const s of sides)t.pole(s*.153,.136,.021,.044,.022,p.zinc,{rz:Q})
}

function cells(f:Frame){
 const wall=f.box(0,1.744,0,3.682,3.481,.166,black)
 const edge=f.trimOn(wall)
 edge.box(0,3.422,.237,3.676,.092,.454,ebony)
 edge.box(0,3.378,.406,3.493,.028,.052,electricBlue)
 for(let row=0;row<4;row++)for(let j=0;j<4;j++){
  const h=row*.687+.48
  const dx=(j-1.5)*.81+(row%2-.5)*.406
  const bay=f.at(dx,h,.283)
  const base=bay.box(0,-.331,0,.411,.036,.424,ebony)
  const hex=bay.trimOn(base)
  for(const s of sides){
   hex.box(s*.296,-.163,0,.39,.029,.42,black,{rz:s*Q*2/3})
   hex.box(s*.296,.163,0,.39,.029,.42,black,{rz:-s*Q*2/3})
   hex.box(s*.296,.163,.214,.341,.017,.011,electricBlue,{rz:-s*Q*2/3})
  }
  hex.box(0,-.326,.214,.351,.012,.014,electricBlue)
  if(row===3)hex.box(0,.331,0,.394,.033,.425,ebony)
  if((row+j)%3===0)helmet(bay.at(0,-.312,0),[p.red,p.brass,p.teal,p.white][(j+row*2)%4])
  else if((row+j)%2===0)bay.pole(0,-.189,0,.231,.104,ground,{shape:'tyre',rx:Q})
 }
 const badge=f.box(.012,1.811,.551,.73,.73,.086,ebony,{shape:'mould'})
 badge.group='monkey-'+f.city.parts.length
 transfer(f,.012,1.811,.602,.693,.693,'MONKEY',id,badge.group)
}

function register(f:Frame){
 const bench=f.box(0,.526,0,3.147,1.04,.978,p.timber)
 const trim=f.trimOn(bench)
 for(let i=0;i<5;i++)trim.box(0,.147+i*.191,.491,3.124,.179,.035,i%2?p.oak:p.timber)
 for(const s of sides){
  trim.box(1.551*s,.547,0,.091,1.096,1.123,ebony)
  trim.box(1.456*s,.091,0,.071,.127,.996,ebony)
 }
 trim.box(0,.197,.508,3.162,.057,.073,ebony)
 trim.box(0,1.006,.508,3.162,.057,.084,ebony)
 f.box(0,1.081,0,3.262,.093,1.118,p.oak)
 const mark=f.box(-.533,.615,.548,.69,.66,.058,ebony,{shape:'mould'})
 mark.group='monkeyPOS-'+f.city.parts.length
 transfer(f,-.533,.614,.582,.617,.617,'MONKEY',id,mark.group)
 f.box(.54,.693,.55,1.472,.257,.031,p.ironBlue,{text:'MONOPATÍN',ink:'#f55343'})
 f.box(.54,.452,.55,1.472,.239,.031,p.ironBlue,{text:'MONKEY',ink:'#9eb7ff'})
 till(f.at(.629,1.129,0),black)
 helmet(f.at(-1.182,1.129,.136),p.red)
 for(let i=0;i<3;i++){
  const tire=f.pole(-.661,1.194+i*.127,-.02,.377,.128,ground,{shape:'tyre'})
  f.trimOn(tire).box(-.661,1.194+i*.127,.163,.072,.054,.018,p.paper)
 }
}

function tools(f:Frame){
 const wall=f.box(0,1.69,0,2.369,3.382,.171,p.timber)
 const a=f.trimOn(wall)
 for(const i of sides){
  a.box(i*1.163,1.709,.277,.064,3.411,.518,p.iron)
  a.box(i*1.163,1.709,.543,.031,3.351,.014,electricBlue)
 }
 for(let j=0;j<5;j++){
  const shelf=f.at(0,.237+j*.63,.324)
  const tray=shelf.box(0,0,0,2.326,.054,.54,p.oak)
  const accent=shelf.trimOn(tray)
  accent.box(0,0,.27,2.337,.061,.038,ebony)
  accent.box(0,-.037,.237,2.171,.012,.044,electricBlue)
  if(j===0){
   for(let i=-2;i<=2;i++)shelf.pole(.416*i,.241,0,.414,.129,ground,{rx:Q,shape:'tyre'})
  }else if(j===1||j===3){
   for(let i=-1;i<=1;i++)helmet(shelf.at(i*.689,.028,.023),[p.coral,p.white,p.steel,p.gold,p.teal][(i+j)%5])
  }else{
   for(let i=-2;i<=2;i++){
    const box=shelf.box(i*.438,.232,0,.389,.39,.439,(i+j)%2?p.iron:p.oak)
    const details=shelf.trimOn(box)
    details.box(i*.438,.236,.227,.268,.127,.014,p.paper)
    details.box(i*.438,.254,.239,.211,.041,.013,p.steel)
    details.box(i*.438,.204,.239,.148,.019,.012,p.red)
   }
  }
 }
}

export function monkey(f:Frame){
 const shop=f.at(0,.092,0)
 // The line-up outside the Carrer Jaume I shop is a signature detail:
 // a dark deck, a gold fork and a third scooter with red suspension.
 for(let j=0;j<3;j++){
  const display=f.at(2.953+j*1.011,.111,2.347+(j%2)*.123,-1)
  kick(display,j===1,j===2?['steel','#abcef1']:white)
 }
 const bikes=gondola(shop.at(-4.614,0,-2.523),3.583,black)
 mtb(bikes.at(-.631,0,0))
 kick(bikes.at(1.017,0,0),false)
 const atv=gondola(shop.at(4.537,0,-2.467),3.536,black)
 quad(atv.at(-.641,0,0))
 kick(atv.at(.991,0,0,2),true)
 placard(atv.at(.921,0,.464),'JOYOR T-PRO',black,.694)
 cells(shop.at(-8.069,0,-4.187,1))
 tools(shop.at(8.071,0,-4.059,-1))
 register(shop.at(4.104,0,-6.27))
 mtb(shop.at(-5.641,0,-5.309,2))
 kick(shop.at(-3.463,0,-5.417,2),true)
 kick(shop.at(-4.013,0,-6.398,2),false)
}
