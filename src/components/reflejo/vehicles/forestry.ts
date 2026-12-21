import {Frame,p,Q,sides,type Paint} from '../city/kit'
import {housings,type Tool} from './equipment'
import {counter,ebony,gondola,paleOak,paper,placard,slats,till,transfer} from './merch'

const id='05-maquinaria'
const green:Paint=['steel','#254836'],navy:Paint=['steel','#112f63'],orange:Paint=['steel','#e64f08']
function machine(f:Frame,shape:Tool,scale=1,group?:string){
 const [x,y,z,w,h,d]=housings[shape]
 return f.box(x*scale,y*scale,z*scale,w*scale,h*scale,d*scale,['steel','#ffffff'],{shape,group})
}

function husqvarna(f:Frame,k:number,close=false){
 const id='saw-'+f.city.parts.length
 // The enlarged display has the same five separately removable subassemblies
 // as the animated product in the original street gallery.
 if(close){
  machine(f,'motor',k)
  machine(f,'guard',k)
  machine(f,'brake',k)
  machine(f,'starter',k,id)
  machine(f,'bar',k,id+'-bar')
 }else machine(f,'chainsaw',k,id)
 transfer(f,-1.286*k,.674*k,-.087*k,1.091*k,.189*k,'Husqvarna',undefined,close?id+'-bar':id,paper,navy)
 if(close){
  transfer(f,.687*k,.539*k,.656*k,.478*k,.116*k,'Husqvarna',undefined,id,paper,navy)
  transfer(f,.726*k,.402*k,.654*k,.322*k,.086*k,'120 Mark II',undefined,id)
 }
}

function motoazada(f:Frame,k=1){
 machine(f,'tiller-frame',k)
 machine(f,'tiller-rotor',k)
 const group='ohv-'+f.city.parts.length
 machine(f,'tiller-engine',k,group)
 transfer(f,-.061*k,.774*k,.141*k,.132*k,.037*k,'Oleo-Mac',undefined,group)
}

function logs(f:Frame){
 for(let j=0;j<3;j++){
  const block=f.at(j===2?-.022:(j*2-1)*.201,j===2?.51:.191,(j-1)*.067)
  const w=j===2?.335:.378
  const log=block.pole(0,0,0,w,.914,p.walnut,{rx:Q,map:'corteza'})
  const cut=block.trimOn(log)
  cut.pole(0,0,.456,w*.934,.017,p.maple,{rx:Q})
  for(let i=0;i<4;i++)cut.pole(-.014,.008,.464+.002*i,w*(.747-.174*i),.003,i%2?paleOak:p.maple,{rx:Q})
  for(let i=0;i<10;i++){
   const a=i*Math.PI*.2
   cut.box(w*.49*Math.sin(a),w*.49*Math.cos(a),0,.072,.022,.907+i%3*.009,i%2?p.timber:p.oak,{rz:-a})
  }
 }
}

function partsRack(f:Frame,h=3.128){
 slats(f,2.727,h,green)
 f.box(0,h-.246,.159,2.593,.246,.077,green,{text:'RECAMBIOS',ink:paper[1]})
 for(let l=0;l<3;l++){
  const y=.462+l*.779
  const rack=f.box(0,y,.298,2.686,.069,.612,paleOak)
  const lip=f.trimOn(rack)
  lip.box(0,y-.018,.61,2.669,.091,.022,p.nickel)
  for(let j=-2;j<=2;j++){
   const bay=f.at(j*.493,y+.037,.376)
   if(l===1){
    const drum=bay.pole(0,.218,0,.367,.308,ebony,{rx:Q})
    const t=bay.trimOn(drum)
    t.pole(0,.218,.153,.284,.031,p.steel,{rx:Q})
    t.pole(0,.218,.172,.143,.019,p.nickel,{rx:Q})
    t.pole(0,.218,.187,.063,.021,ebony,{rx:Q})
   }else if(!l){
    const box=bay.box(0,.174,0,.347,.342,.314,j%2?orange:p.timber)
    const t=bay.trimOn(box)
    t.box(0,.168,.157,.316,.145,.012,paper)
    t.box(0,.213,.164,.312,.061,.009,navy)
    for(let i=0;i<3;i++)t.box(-.021,.151-.019*i,.166,.196-.036*i,.007,.004,p.lead)
   }else{
    const body=bay.box(0,.228,0,.293,.447,.223,j%2?p.iron:orange,{shape:'mould'})
    const bottle=bay.trimOn(body)
    bottle.pole(-.075,.461,0,.08,.063,ebony)
    bottle.box(.043,.451,0,.107,.068,.064,p.lead,{shape:'mould'})
    bottle.box(0,.189,.111,.241,.179,.012,paper)
    bottle.box(0,.242,.118,.218,.031,.011,green)
    bottle.box(0,.135,.117,.219,.039,.006,j%2?orange:navy)
    bottle.pole(0,.192,.119,.043,.009,p.lead,{rx:Q})
   }
  }
 }
}

function rack(f:Frame,saw:boolean){
 slats(f,3.54,3.222,green)
 f.box(0,2.914,.162,3.403,.33,.079,saw?navy:green,{text:saw?'Husqvarna':'JARDÍN',ink:paper[1]})
 for(let l=0;l<3;l++){
  const y=.454+l*.77
  const shelf=f.box(0,y,.396,3.501,.061,.774,paleOak)
  const edge=f.trimOn(shelf)
  edge.box(0,y,.779,3.509,.059,.023,p.nickel)
  edge.box(0,y-.033,.751,3.458,.012,.027,p.light)
  for(const s of sides){
   edge.box(1.321*s,y-.116,.118,.079,.211,.054,p.zinc)
   edge.box(1.321*s,y-.142,.286,.043,.054,.416,p.zinc,{rx:-.443})
  }
  if(saw){
   husqvarna(f.at(0,y+.045,.404),.276-l*.009)
   const tray=f.box(1.172,y+.179,.389,.39,.286,.388,l===0?navy:l===1?orange:green)
   f.trimOn(tray).box(1.172,y+.239,.591,.309,.072,.011,paper)
   const carton=f.box(-1.219,y+.243,.354,.377,.412,.324,p.oak)
   const code=f.trimOn(carton)
   code.box(-1.219,y+.241,.519,.096,.409,.014,paleOak)
   code.box(-1.219,y+.292,.53,.259,.191,.009,paper)
   for(let j=0;j<7;j++)code.box(-1.283+j*.02,y+.288,.539,.006+(j%3)*.002,.073,.008,p.iron)
  }else if(l===0)machine(f.at(.466,y+.031,.389),'brush',1.117)
  else {
   for(const s of sides)machine(f.at(.214+.766*s,y+.014,.409),'trimmer',l===1?1.071:.937)
  }
  for(const s of sides){
   const t=f.at(s*1.41,y-.036,.814)
   const sku=t.box(0,0,0,.286,.106,.011,paper,{rx:-.119})
   const a=t.trimOn(sku)
   a.box(-.067,.012,.011,.081,.039,.009,p.lead)
   a.box(.017,-.024,.01,.181,.007,.006,navy)
  }
 }
}

export function forestry(f:Frame){
 const frame=f.at(0,.108,0)
 const sales=counter(frame.at(-4.52,0,-3.099),id,'05 MAQUINARIA',3.24,7.1895,green)
 husqvarna(sales.at(-.132,.037,0),.579,true)
 placard(sales.at(.947,0,.397),'120 MARK II',navy,.67)
 const platform=gondola(frame.at(4.493,0,-3.156),2.697,green)
 motoazada(platform.at(.211,0,-.015),1.16)
 placard(platform.at(.914,0,.442),'MH 198 RKS',green,.661)
 for(const s of sides){
  const wall=frame.at(5.96*s,0,-7.16,-s)
  rack(wall,s===-1)
  const log=frame.at(4.207*s,0,-6.544)
  if(s<0)logs(log)
  else motoazada(log.at(.175,0,-.196),.981)
  partsRack(frame.at(5.96*s,0,-10.492,-s))
  const bench=counter(frame.at(4.488*s,0,-13.503),id,'05 MAQUINARIA',3.319,7.1895,green)
  if(s===1){
   till(bench.at(.707,0,-.026),green)
   machine(bench.at(-.591,.018,0),'trimmer')
   placard(bench.at(-.741,0,.411),'STIGA HT 106c',green,.689)
  }else{
   machine(bench.at(.681,0,0),'brush',1.151)
   placard(bench.at(.977,0,.411),'BCH 500 T',green,.611)
  }
 }
}
