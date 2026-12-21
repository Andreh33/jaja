import {Frame,p,Q,sides,type Paint} from '../city/kit'
import {counter,ebony,paleOak,paper,placard,till,transfer} from './merch'

const id='autoescuela-agora'
const blue:Paint=['steel','#16468a'],grape:Paint=['steel','#4a2361'],white:Paint=['steel','#ffffff']
const ruby:Paint=['steel','#c51d25'],night:Paint=['steel','#29314a']

export function practiceBike(f:Frame){
 const frame=f.box(.02447,.61527,0,2.03603,1.21053,.791,white,{shape:'moto-practice',map:'esmalte'})
 const group='bike-'+f.city.parts.length
 frame.group=group
 for(const s of sides){
  f.box(.703*s,.328,0,.656,.656,.179,white,{shape:'moto-wheel'})
  const t=f.at(.074,.838,.222*s,s<0?2:0)
  const label=t.box(0,0,0,.226,.069,.009,paper,{shape:'mould',group,solid:false})
  transfer(t,0,.001,.009,.221,.053,'ÁGORA',id,group)
  t.trimOn(label).box(-.009,.007,-.023,.259,.087,.044,white,{shape:'mould'})
 }
}

function motorcycle(f:Frame){
 const base=f.box(0,.122,0,2.558,.223,1.32,night,{shape:'mould'})
 const detail=f.trimOn(base)
 detail.box(0,.216,0,2.549,.036,1.315,p.nickel)
 detail.box(0,.231,0,2.528,.014,1.305,p.rubber)
 for(const i of sides){
  detail.box(0,.126,.656*i,2.273,.021,.022,p.light)
  detail.box(0,.239,.562*i,2.301,.008,.035,paper)
 }
 practiceBike(f.at(0,.237,0))
 const line=f.box(0,.113,.673,1.117,.181,.036,blue,{text:'AM    A1    A2    A',ink:white[1]})
 f.trimOn(line).box(0,.113,.664,1.164,.211,.027,p.nickel)
 const tray=f.box(-.549,1.111,-.004,.338,.331,.312,white,{shape:'helmet-road',ry:.296})
 tray.group=base.group='motorcycle-'+f.city.parts.length
}

function signal(f:Frame,kind:'stop'|'yield'|'round'){
 const shoe=f.pole(0,.053,0,.437,.103,p.iron,{shape:'disc'})
 const post=f.pole(0,1.087,0,.06,2.109,p.nickel)
 const trims=f.trimOn(shoe)
 trims.pole(0,.107,0,.411,.037,p.lead,{shape:'disc'})
 trims.pole(0,.119,0,.164,.107,p.zinc)
 for(const s of sides)trims.pole(s*.114,.134,0,.021,.024,p.nickel)
 const t=f.trimOn(post)
 for(const y of [1.617,1.879]){
  t.pole(0,y,0,.076,.056,p.steel)
  t.box(0,y,.031,kind==='yield'?y<1.8?.085:.25:.304,.027,.039,p.zinc)
 }
 const shape=kind==='stop'?'stop-sign':kind==='yield'?'yield-sign':'disc'
 const plate=f.pole(0,1.918,.054,.678,.037,p.nickel,{shape,rx:Q})
 const rim=f.trimOn(plate)
 rim.pole(0,1.918,.077,.649,.011,paper,{shape,rx:Q})
 rim.pole(0,1.918,.084,.609,.011,kind==='round'?blue:ruby,{shape,rx:Q})
 if(kind==='stop'){
  rim.box(0,1.918,.093,.533,.226,.007,ruby)
  transfer(f,0,1.918,.099,.514,.211,'STOP',undefined,undefined,['steel','#8d0b14'],paper)
 }else if(kind==='yield'){
  rim.pole(0,1.918,.096,.419,.011,paper,{shape,rx:Q})
 }else{
  for(let i=0;i<3;i++){
   const a=i*4*Q/3
   const x=(r:number,b:number)=>Math.cos(a+b)*r,y=(r:number,b:number)=>1.918+Math.sin(a+b)*r
   for(let j=0;j<7;j++){
    const b=-.547+j*.21
    rim.box(x(.183,b),y(.183,b),.096,.05,.035,.01,paper,{rz:a+b+Q})
   }
   for(const s of sides){
    const ang=a+.739+s*.651
    rim.box(x(.182,.821)+Math.sin(ang)*.035,y(.182,.821)-Math.cos(ang)*.035,.096,.103,.037,.011,paper,{rz:ang+Q})
   }
  }
 }
}

function classroom(f:Frame){
 for(let i=0;i<2;i++){
  const desk=f.at(.6-i*1.2,0,0)
  const top=desk.box(0,.749,0,1.143,.068,.783,paleOak,{shape:'mould'})
  const rail=desk.trimOn(top)
  for(const s of sides){
   const leg=desk.box(.48*s,.365,0,.074,.738,.632,blue,{shape:'mould'})
   desk.trimOn(leg).box(.48*s,.046,0,.131,.066,.671,p.zinc)
  }
  rail.box(0,.617,-.297,1.023,.211,.039,p.ivory)
  const table=desk.at(0,.787,0)
  const stand=table.box(0,.026,-.148,.268,.046,.202,p.iron,{shape:'mould'})
  table.trimOn(stand).box(0,.127,-.157,.081,.209,.029,p.nickel)
  const screen=table.box(0,.272,-.162,.586,.337,.036,ebony,{shape:'mould',rx:-.147})
  const face=table.trimOn(screen).at(0,.272,-.162)
  face.box(0,0,.019,.556,.304,.007,paper,{rx:-.147})
  face.box(-.17,.003,.026,.188,.281,.011,blue,{rx:-.147})
  face.pole(-.171,.036,.035,.139,.016,ruby,{shape:i===1?'yield-sign':'stop-sign',rx:Q-.147})
  face.pole(-.171,.036,.042,i===1?.101:.021,.009,paper,{shape:i===1?'yield-sign':'stop-sign',rx:Q-.147})
  for(let j=0;j<3;j++){
   const y=.023-j*.046
   face.box(-.041,y,.034+y*.147,.021,.022,.005,j===i?p.teal:p.zinc,{rx:-.147})
   face.box(.098-.014*j,y,.034+y*.147,.217-.032*j,.011,.005,p.zinc,{rx:-.147})
  }
  table.box(.071,.369,-.109,.319,.071,.002,paper,{rx:-.147,text:'Tests AEOL',decal:true,ink:blue[1],solid:false})
  const keyboard=table.box(0,.013,.162,.437,.026,.149,p.iron,{shape:'mould'})
  const keys=table.trimOn(keyboard)
  for(let j=0;j<5;j++) keys.box(-.007,.03,.109+.024*j,.394-(j>3?.174:0),.006,.016,p.lead)
  table.orb(.329,.021,.136,.07,.058,.114,p.nickel,{ry:-.137})
  const chair=desk.at(0,0,.659)
  const seat=chair.box(0,.467,0,.476,.089,.444,grape,{shape:'mould'})
  const back=chair.box(0,.733,.219,.479,.389,.072,grape,{shape:'mould',rx:.174})
  const pad=chair.trimOn(back)
  pad.box(0,.744,.201,.427,.309,.077,['cloth','#633c74'],{rx:.174,shape:'mould'})
  for(const s of sides){
   const legs=chair.box(s*.192,.24,0,.029,.451,.329,p.zinc)
   const t=chair.trimOn(legs)
   t.box(s*.192,.364,.194,.029,.512,.031,p.nickel,{rx:.076})
  }
  chair.trimOn(seat).box(0,.487,0,.439,.081,.423,['cloth','#633c74'],{shape:'mould'})
 }
}

export function training(f:Frame){
 const g=f.at(0,.092,0)
 const point=counter(g.at(-5.058,0,-3.04),id,'ÁGORA',2.088,4.1626,grape)
 till(point.at(.417,0,.051),blue)
 placard(point.at(-.592,0,.379),'MONTIJO',blue)
 for(let i=0;i<3;i++){
  const book=point.at(-.49+.017*i,.026+i*.052,-.086)
  book.box(0,0,0,.279,.049,.374,paper)
  book.box(0,.024,0,.284,.008,.382,i%2?grape:blue)
  book.box(-.137,0,0,.022,.05,.379,i%2?grape:blue)
 }
 classroom(g.at(-5.311,0,-5.802,1))
 const signs=g.at(-5.23,0,-8.261,1)
 signal(signs.at(-.878,0,0),'stop')
 signal(signs.at(0,0,0),'yield')
 signal(signs.at(.878,0,0),'round')
 motorcycle(g.at(5.072,0,-3.394,-1))
}
