import {Frame,p,Q,sides,type Paint} from '../city/kit'
import {counter,ebony,paleOak,paper,till,transfer} from './merch'

const id='zonasport'
const blue:Paint=['steel','#1f3064'],red:Paint=['steel','#b93232'],white:Paint=['steel','#ffffff']

function podium(f:Frame){
 const desk=f.pole(0,.499,0,1.816,.989,blue,{shape:'disc'})
 const a=f.trimOn(desk)
 a.pole(0,.087,0,1.857,.154,ebony,{shape:'disc'})
 a.pole(0,.172,0,1.835,.021,p.nickel,{shape:'disc'})
 a.pole(0,.877,0,1.831,.042,p.light,{shape:'disc'})
 a.pole(0,.956,0,1.869,.114,p.nickel,{shape:'disc'})
 a.pole(0,1.021,0,1.826,.029,p.sea,{shape:'disc',opaque:true})
 const mark=f.box(0,.517,.917,.871,.542,.065,paper,{shape:'mould'})
 mark.group='sports-'+f.city.parts.length
 transfer(f,0,.517,.954,.754,.473,'ZONA SPORT',id,mark.group)
 const shoe=f.box(0,1.461,0,2.095,.863,.829,['cloth','#ffffff'],{shape:'runner',rz:.004})
 f.animate(shoe,0,1.461,0,'y',.416,.885)
 const label=f.box(0,.841,.919,1.091,.139,.022,blue,{text:'JOHN SMITH · RUDER E',ink:paper[1]})
 f.trimOn(label).box(0,.841,.902,1.133,.168,.044,p.nickel)
}

function hoop(f:Frame){
 const support=f.box(0,.132,-.691,.914,.219,.772,blue,{shape:'mould'})
 const b=f.trimOn(support)
 f.pole(0,1.599,-.693,.128,2.794,p.nickel)
 for(const i of sides)b.box(.297*i,2.091,-.651,.054,1.474,.062,p.nickel,{rz:-i*.427})
 const board=f.box(0,2.656,-.576,1.923,1.312,.113,paper,{shape:'mould'})
 const trim=f.trimOn(board)
 for(const s of sides){
  trim.box(.932*s,2.656,-.523,.047,1.294,.037,blue)
  trim.box(0,2.656+.616*s,-.523,1.896,.047,.037,blue)
  trim.box(.369*s,2.593,-.508,.046,.541,.037,red)
  trim.box(0,2.593+.248*s,-.508,.763,.048,.037,red)
 }
 trim.box(0,2.34,-.444,.249,.137,.134,red)
 trim.box(0,.567,-.711,.282,.921,.229,red,{shape:'mould'})
 const metal=f.box(0,2.198,-.166,.572,.347,.572,white,{shape:'basket'})
 f.trimOn(metal).box(0,2.346,-.433,.198,.064,.148,red)
 f.box(-.467,.159,.149,.294,.294,.294,white,{shape:'basketball',ry:.241})
 f.box(-.189,.163,.148,.294,.294,.294,white,{shape:'basketball',ry:1.021})
 const area=f.box(0,.004,.079,2.197,.011,1.676,red,{solid:false})
 const key=f.trimOn(area)
 for(const s of sides)key.box(1.079*s,.014,.078,.031,.011,1.687,paper)
 key.box(0,.014,.891,2.191,.011,.033,paper)
}

function rack(f:Frame){
 const casework=f.box(0,1.651,0,2.644,3.271,.151,blue)
 const fill=f.trimOn(casework)
 fill.box(0,1.661,.082,2.583,3.204,.022,paper)
 for(const s of sides)fill.box(1.28*s,1.643,.253,.061,3.286,.493,blue)
 fill.box(0,3.297,.214,2.671,.053,.577,red)
 f.box(0,3.113,.414,2.47,.231,.042,blue,{text:'RUNNING',ink:paper[1]})
 for(let i=0;i<5;i++){
  const shelf=f.at(0,.193+i*.559,.286)
  const tray=shelf.box(0,0,.018,2.566,.046,.561,paleOak)
  const lines=shelf.trimOn(tray)
  lines.box(0,0,.297,2.563,.051,.041,p.nickel)
  lines.box(0,-.026,.274,2.518,.023,.021,p.light)
  const paints=[blue,p.ivory,p.coral,p.steel,p.gold,p.teal]
  for(let j=-2;j<=2;j++){
   const cell=shelf.at(j*.474,.023,.023)
   const paint=paints[(i+j*2+6)%6]
   if((i+j)%3===0){
    cell.box(0,.083,0,.379,.147,.147,i%2?white:['steel','#aac3ed'],{shape:'lace',ry:j*.151})
    continue
   }
   for(let k=0;k<2;k++){
    const stock=cell.at(0,.107+k*.212,.002*k)
    const box=stock.box(0,0,0,.416,.192,.343,paint)
    const details=stock.trimOn(box)
    details.box(0,.081,0,.428,.047,.354,paint)
    details.box(0,.056,.177,.419,.009,.009,ebony)
    details.box(-.049,-.003,.176,.207,.089,.009,paper)
    details.box(-.081,-.009,.183,.074,.042,.007,blue)
    details.box(.009,.008,.184,.076,.018,.006,red)
    details.pole(.124,-.01,.172,.028,.023,ebony,{rx:Q})
   }
  }
 }
}

function strings(f:Frame){
 const casework=f.box(0,1.633,0,2.957,3.211,.162,paper)
 const details=f.trimOn(casework)
 for(const s of sides)details.box(s*1.471,1.621,.218,.069,3.25,.408,blue)
 for(let i=0;i<18;i++)details.box(0,.227+.167*i,.082,2.943,.024,.021,p.nickel)
 f.box(0,3.012,.133,2.838,.247,.037,red,{text:'TENIS Y PÁDEL',ink:paper[1]})
 for(let i=0;i<2;i++){
  const at=f.at(0,1.191+1.084*i,.173)
  const pad=i===0,w=pad?.339:.431
  for(let j=-2;j<=2;j++){
   const x=j*.544
   const frame=at.at(x,0,0)
   const grip=frame.box(0,0,0,w,pad?.629:.946,.072,j%2?white:['steel','#a8ccfa'],{shape:pad?'padel':'racket',rz:j*.05})
   const hook=frame.trimOn(grip)
   hook.pole(.079,.202,-.021,.021,.131,p.nickel,{rx:Q})
   hook.pole(-.079,.202,-.021,.021,.131,p.nickel,{rx:Q})
  }
 }
 const ledge=f.box(0,.33,.213,2.856,.074,.474,paleOak)
 const trim=f.trimOn(ledge)
 trim.box(0,.402,.427,2.893,.079,.049,blue)
 for(let i=-6;i<=6;i++){
  const holder=f.pole(i*.21,.473,.284,.129,.232,p.mirror)
  const t=f.trimOn(holder)
  t.pole(i*.21,.588,.284,.136,.021,i%2?blue:red)
  t.box(i*.21,.492,.286,.109,.109,.109,white,{shape:'tennis-ball'})
 }
}

export function sports(f:Frame){
 const s=f.at(0,.092,0)
 podium(s.at(-3.976,0,-2.681))
 hoop(s.at(4.911,0,-2.697))
 rack(s.at(-7.317,0,-4.031,1))
 strings(s.at(7.413,0,-5.763,-1))
 const point=counter(s.at(-4.621,0,-6.894),id,'ZONA SPORT',3.391,1.5695,blue)
 till(point.at(.733,0,0),red)
 for(let j=0;j<2;j++)point.box(-.851+.067*j,.079,.246-.41*j,.392,.153,.151,j?white:['steel','#abc4ee'],{shape:'lace',ry:-.236})
 const bench=s.at(3.444,0,-6.512)
 const top=bench.box(0,.452,0,2.083,.116,.529,paleOak,{shape:'mould'})
 const legs=bench.trimOn(top)
 for(const i of sides){
  bench.box(i*.841,.223,0,.184,.461,.46,blue)
  legs.box(0,.418,i*.248,2.136,.032,.066,red)
 }
 for(let i=0;i<3;i++)bench.box(-.703+i*.421,.595,.014,.393,.158,.15,white,{shape:'lace',ry:-.289+i*.09})
}
