import {Frame,p,Q,sides,type Paint} from '../city/kit'
import {counter,paleOak,paper,placard,till,transfer} from './merch'

const id='autos-rs-montijo'
const blue:Paint=['steel','#10255b'],black:Paint=['steel','#10141d'],silver:Paint=['steel','#b3bfca'],
red:Paint=['steel','#bd1221'],pearl:Paint=['steel','#ffffff'],slate:Paint=['steel','#293041']
const leather:Paint=['cloth','#28303b'],perforated:Paint=['cloth','#39414d']

function sales(f:Frame){
 const desk=counter(f,id,'AUTOS RS',2.122,5.5956,black,silver)
 till(desk.at(.46,0,.071),blue)
 placard(desk.at(-.66,0,.401),'MONTIJO',blue,.523)
 const tray=desk.box(-.463,.032,.011,.643,.058,.377,black,{shape:'mould'})
 const detail=desk.trimOn(tray)
 detail.box(-.463,.059,.011,.584,.01,.332,['cloth','#722233'],{shape:'mould'})
 for(const s of sides)desk.box(-.463+.122*s,.079,.011,.134,.034,.128,pearl,{shape:'fob',ry:s*.418})
 const envelope=desk.at(-.302,0,-.26)
 envelope.box(0,.021,0,.249,.037,.139,paper)
 envelope.box(0,.044,0,.251,.014,.141,blue)
 envelope.box(-.081,.058,0,.029,.01,.143,red)
}

function keyCloset(f:Frame){
 const cabinet=f.box(0,1.173,0,1.993,2.351,.318,black,{shape:'mould'})
 const edge=f.trimOn(cabinet)
 edge.box(0,1.314,.156,1.846,1.778,.036,slate)
 edge.box(0,.243,.17,1.867,.364,.103,blue)
 edge.box(0,.297,.243,.362,.024,.044,p.nickel)
 edge.box(0,.427,.186,1.812,.019,.045,p.nickel)
 for(const s of sides){
  edge.box(.937*s,1.142,.148,.073,2.251,.128,p.steel)
  edge.box(.939*s,1.214,.22,.031,2.107,.018,s>0?red:blue)
  edge.box(.883*s,1.311,.199,.011,1.704,.022,p.light)
 }
 for(let i=0;i<5;i++){
  const row=f.at(0,.588+i*.273,.213)
  const rail=row.box(0,.069,0,1.684,.043,.063,p.nickel)
  const hooks=row.trimOn(rail)
  for(let j=-3;j<=3;j++){
   const x=.228*j
   hooks.box(x,.082,.043,.024,.051,.056,black)
   hooks.box(x,.079,.074,.032,.04,.019,p.nickel)
   if((i*3+j)%7===0)continue
   const lever=row.at(x,0,.079)
   const fob=lever.box(0,.023,0,.118,.049,.153,pearl,{shape:'fob',rx:Q,rz:i*.027+j*.084})
   const name=lever.trimOn(fob)
   name.box(.039,-.019,-.011,.029,.069,.021,j%2?red:blue,{rz:-.181})
   name.box(.046,-.024,.001,.02,.031,.011,paper,{rz:-.181})
  }
 }
 const doors=f.box(0,1.198,.369,1.741,1.567,.021,p.mirror)
 const bar=f.trimOn(doors)
 bar.box(0,1.202,.387,.019,1.584,.021,p.nickel)
 for(const s of sides)bar.box(s*.061,1.121,.412,.018,.213,.041,p.nickel)
 f.box(0,2.137,.234,1.686,.211,.04,blue,{text:'ALQUILER',ink:paper[1]})
}

function compare(f:Frame){
 const foot=f.box(0,.059,0,2.064,.108,.787,slate,{shape:'mould'})
 const rails=f.trimOn(foot)
 rails.box(0,.043,0,2.107,.029,.824,p.nickel)
 rails.box(0,.101,.017,1.949,.024,.732,black)
 for(const s of sides){
  f.box(.639*s,.793,-.116,.114,1.451,.199,black,{shape:'mould'})
  rails.box(.639*s,.697,.006,.029,1.187,.044,s>0?red:blue)
 }
 const display=f.box(0,1.674,0,2.288,1.355,.138,black,{shape:'mould'})
 const face=f.trimOn(display)
 face.box(0,1.674,.071,2.162,1.243,.014,slate)
 face.box(0,1.658,.083,.012,1.131,.009,silver)
 face.box(0,1.164,.092,2.064,.036,.012,blue)
 face.box(0,2.227,.092,2.064,.026,.012,red)
 face.box(0,2.233,-.016,2.334,.061,.17,p.nickel)
 face.box(0,2.296,.096,2.241,.021,.037,p.light)
 for(const s of sides){
  const pair=f.at(s*.533,1.66,.098)
  const name=s>0?'FORD KUGA':'Q2 30 TDI'
  pair.box(0,.419,0,.926,.127,.019,slate,{text:name,ink:paper[1]})
  pair.box(0,.129,.033,.892,s>0?.349:.325,.069,pearl,{shape:s>0?'line-kuga':'line-q2',solid:false})
  const card=pair.box(0,-.284,0,.943,.352,.018,black)
  const chart=pair.trimOn(card)
  for(let k=0;k<4;k++){
   const w=.482+.174*Math.sin(k*3.48+s*.94)
   chart.box(0,-.177-.071*k,.012,.848,.027,.009,slate)
   chart.box((w-.848)*.5,-.177-.071*k,.017,w,.024,.009,s>0?red:['steel','#3066ab'])
   chart.box(-.396,-.177-.071*k,.022,.03,.021,.009,paper)
   chart.box(.369,-.177-.071*k,.022,.078,.007,.008,silver)
  }
 }
 const controls=f.box(0,.983,.186,1.444,.092,.442,slate,{shape:'mould',rx:.14})
 const detail=f.trimOn(controls)
 detail.box(0,.974,.392,1.331,.022,.029,p.nickel)
 for(const s of sides){
  detail.box(.463*s,1.031,.289,.327,.019,.103,black,{rx:.14,shape:'mould'})
  detail.box(.463*s,1.041,.29,.298,.012,.073,s>0?red:blue,{rx:.14})
  detail.box(.419*s,1.052,.292,.118,.007,.024,paper,{rx:.14})
 }
 detail.pole(0,1.036,.237,.148,.069,p.nickel,{rx:.14})
 detail.pole(0,1.069,.244,.114,.019,black,{rx:.14})
 const shield=f.box(0,.563,-.009,1.482,.327,.089,paper,{shape:'mould'})
 shield.group='rs-'+f.city.parts.length
 transfer(f,0,.563,.041,1.318,.239,'AUTOS RS',id,shield.group)
}

function sofa(f:Frame){
 const chassis=f.box(0,.229,0,2.472,.279,.871,leather,{shape:'mould'})
 const base=f.trimOn(chassis)
 f.box(0,.113,.002,2.359,.196,.741,black)
 base.box(0,.134,.026,2.379,.028,.811,p.nickel)
 for(const s of sides){
  f.box(1.133*s,.457,.009,.246,.446,.866,leather,{shape:'mould'})
  base.box(s*1.133,.661,.015,.218,.088,.794,perforated,{shape:'mould'})
  base.box(s*1.133,.687,.016,.185,.033,.756,leather,{shape:'mould'})
  for(const z of [-.298,.286])base.pole(s*.988,.077,z,.079,.162,silver)
 }
 for(let i=-1;i<=1;i++){
  const cushion=f.at(i*.656,0,.08)
  const seat=cushion.box(0,.397,0,.668,.193,.744,leather,{shape:'mould',rx:.031})
  const t=cushion.trimOn(seat)
  t.box(0,.464,.036,.574,.068,.603,perforated,{shape:'mould',rx:.031})
  t.box(0,.414,.362,.557,.009,.021,silver)
  const back=cushion.box(0,.688,-.383,.658,.678,.27,leather,{shape:'mould',rx:-.146})
  const seams=cushion.trimOn(back)
  seams.box(0,.696,-.294,.529,.527,.124,perforated,{shape:'mould',rx:-.146})
  for(const s of sides){
   seams.box(s*.267,.707,-.248,.008,.446,.009,silver,{rx:-.146})
   seams.box(s*.152,.672,-.228,.006,.416,.012,leather,{rx:-.146})
  }
  seams.box(0,.851,-.241,.433,.039,.037,black,{rx:-.146,shape:'mould'})
  seams.box(0,.851,-.224,.117,.013,.009,red,{rx:-.146})
 }
}

function journal(f:Frame){
 const base=f.pole(0,.042,0,.593,.069,p.nickel,{shape:'disc'})
 f.trimOn(base).pole(0,.019,0,.586,.031,black,{shape:'disc'})
 f.pole(0,.236,0,.089,.397,p.zinc)
 const desk=f.pole(0,.445,0,.89,.075,paleOak,{shape:'disc'})
 const gloss=f.trimOn(desk)
 gloss.pole(0,.415,0,.899,.018,black,{shape:'disc'})
 gloss.pole(0,.481,0,.88,.013,p.mirror,{shape:'disc',opaque:true})
 const s=f.at(-.084,.492,.086)
 for(let i=0;i<3;i++){
  const issue=s.at(.067*i,.021*i,-.023*i)
  issue.box(0,.009,0,.242,.019,.328,paper,{ry:i<2?-.14*i:0})
  const jacket=issue.box(0,.017,0,.246,.007,.329,i%2?blue:black,{ry:i<2?-.14*i:0})
  const t=issue.trimOn(jacket)
  t.box(-.118,.009,0,.013,.018,.332,red,{ry:i<2?-.14*i:0})
  if(i===2){
   issue.box(0,.024,-.102,.213,.047,.003,black,{text:'RS JOURNAL',ink:paper[1],rx:-Q,solid:false,decal:true})
   t.box(.016,.023,.023,.194,.003,.13,blue)
   t.box(.022,.023,.092,.181,.004,.014,red)
   t.box(-.038,.023,.124,.091,.004,.006,silver)
   t.box(-.049,.023,.137,.069,.004,.007,silver)
   t.box(.081,.022,.134,.05,.004,.022,paper)
   t.box(.017,.027,.022,.177,.069,.002,pearl,{shape:'line-kuga',rx:-Q})
  }
 }
 const cup=f.at(-.246,.495,-.1)
 const tray=cup.pole(0,.011,0,.164,.022,paper,{shape:'disc'})
 cup.pole(0,.066,0,.105,.093,paper)
 const drink=cup.trimOn(tray)
 drink.pole(0,.113,0,.091,.005,p.walnut)
 drink.orb(-.057,.072,0,.047,.052,.016,paper)
 drink.box(-.041,.025,.048,.077,.007,.016,p.nickel,{ry:.86})
}

export function dealer(f:Frame){
 const shop=f.at(0,.106,0)
 sales(shop.at(-5.001,0,-2.671))
 keyCloset(shop.at(-5.587,0,-8.351,1))
 compare(shop.at(5.411,0,-8.224,-1))
 sofa(shop.at(5.583,0,-5.147,-1))
 journal(shop.at(4.427,0,-5.191,-1))
}
