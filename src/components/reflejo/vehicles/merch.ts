import { Frame,p,sides,Q,type Paint } from '../city/kit'
const cashbox:Paint=['steel','#202525']
export const paper:Paint=['steel','#f8f6ea']
export const ebony:Paint=['steel','#151a1e']
export const paleOak:Paint=['wood','#e0c394']
export function transfer(f:Frame,x:number,y:number,z:number,w:number,h:number,text:string,brand?:string,group?:string,bg:Paint=paper,ink:Paint=ebony){
 return f.box(x,y,z,w,h,.0019,bg,{text,ink:ink[1],brand,decal:true,solid:false,group})
}
export function till(f:Frame,casework:Paint){
 const base=f.box(0,.044,0,.31,.077,.291,cashbox,{shape:'mould'})
 const t=f.trimOn(base)
 t.box(0,.16,.019,.079,.257,.077,p.lead,{rx:.141})
 t.pole(0,.246,.021,.093,.13,p.steel,{rz:Q})
 t.box(0,.26,.011,.126,.069,.19,casework,{rx:-.167})
 const screen=f.box(0,.301,-.038,.539,.347,.046,cashbox,{rx:-.183,shape:'mould'})
 const edge=f.trimOn(screen)
 edge.box(0,.311,-.06,.511,.298,.012,p.sea,{rx:-.183,opaque:true})
 edge.box(-.122,.284,-.072,.187,.079,.007,p.sky,{rx:-.183})
 edge.box(.161,.376,-.092,.119,.042,.005,p.ivory,{rx:-.183})
 for(let i=0;i<5;i++)edge.box(.131,.339-.022*i,-.083+.004*i,.188-.017*(i%3),.007,.008,p.nickel,{rx:-.183})
 edge.box(0,.249,.036,.462,.119,.073,casework,{shape:'mould'})
 edge.box(0,.255,.077,.408,.075,.014,p.sea,{opaque:true})
 edge.box(-.121,.262,.087,.114,.023,.009,p.ivory)
 for(let i=0;i<5;i++)edge.box(.069+i*.026,.258,.087,.013,.024,.009,p.sky)
 const next=f.at(.374,0,.017)
 const reader=next.box(0,.073,0,.154,.088,.251,cashbox,{rx:-.356,shape:'mould'})
 const keys=next.trimOn(reader)
 keys.box(0,.139,-.04,.131,.014,.101,p.sea,{rx:-.356,opaque:true})
 keys.box(0,.051,.041,.14,.077,.097,p.iron,{shape:'mould'})
 for(let i=-1;i<=1;i++)for(let j=0;j<4;j++)keys.box(i*.031,.096-.008*j,.042+.021*j,.026,.017,.014,j!==3?p.lead:[p.red,p.sun,p.teal][i+1],{rx:-.356})
 const printer=f.box(-.373,.082,.01,.181,.164,.223,ebony,{shape:'mould'})
 const roll=f.trimOn(printer)
 roll.box(-.373,.14,.035,.18,.062,.141,p.lead,{shape:'mould'})
 roll.box(-.375,.174,.048,.134,.029,.009,p.paper,{rx:-.233})
 roll.box(-.321,.109,.123,.009,.009,.004,p.light)
}

export function counter(f:Frame,slug:string,title:string,width:number,ratio:number,face:Paint,top:Paint=paleOak){
 const body=f.box(0,.483,0,width-.13,.894,.966,face)
 const cabinet=f.trimOn(body)
 cabinet.box(0,.098,0,width-.16,.19,.968,p.iron)
 cabinet.box(0,.909,0,width-.092,.041,.99,p.nickel)
 cabinet.box(0,.868,.498,width-.123,.019,.029,p.light)
 cabinet.box(0,.211,.493,width-.119,.019,.037,p.nickel)
 for(let j=0;j<24;j++)cabinet.box((j-11.5)*(width-.195)/24,.53,.49,(width-.178)/49,.639,.069,face)
 for(const i of sides){
  cabinet.box(i*width*.237,.494,-.489,width*.412,.811,.037,top)
  cabinet.box(i*.169,.644,-.518,.149,.023,.042,p.nickel)
 }
 const shelf=f.box(0,.976,0,width,.099,1.113,top)
 const cover=f.trimOn(shelf)
 cover.box(0,1.027,0,width-.083,.007,1.081,p.mirror,{opaque:true})
 const markW=Math.min(width*.748,.429*ratio)
 const sign=f.box(0,.548,.55,markW+.126,.5,.049,paper,{shape:'mould'})
 transfer(f,0,.548,.578,markW,markW/ratio,title,slug,sign.group)
 return f.at(0,1.031,0)
}

export function placard(f:Frame,name:string,colour:Paint,w=.64){
 const plate=f.box(0,.104,0,w,.191,.021,colour,{rx:-.209,text:name,ink:paper[1]})
 const bracket=f.trimOn(plate)
 bracket.box(0,.017,-.057,w,.029,.167,p.nickel,{shape:'mould'})
 bracket.box(0,.02,.025,w,.011,.009,paper)
}

export function slats(f:Frame,w:number,h:number,colour:Paint){
 const host=f.box(0,h*.5,0,w,h,.113,colour)
 const a=f.trimOn(host)
 const count=Math.floor(h/.161)
 for(let i=0;i<count;i++){
  const y=(i+.5)*h/count
  a.box(0,y,.077,w-.05,h/count-.016,.064,paper)
  a.box(0,y-h/(2*count),.063,w-.05,.011,.016,p.lead)
 }
 for(const s of sides)a.box(s*(w/2-.021),h*.5,.087,.049,h,.063,p.nickel)
 a.box(0,.14,.254,w,.261,.612,colour)
 a.box(0,.281,.249,w+.036,.055,.65,paleOak)
 a.box(0,h-.024,.203,w+.01,.066,.379,p.iron)
 a.box(0,h-.075,.347,w-.138,.019,.051,p.light)
 return host
}

export function gondola(f:Frame,w:number,paint:Paint){
 const board=f.box(0,.121,0,w,.231,1.042,paint)
 const lip=f.trimOn(board)
 lip.box(0,.229,0,w+.041,.047,1.061,paleOak)
 lip.box(0,.189,0,w+.013,.018,1.058,p.nickel)
 for(const i of sides){
  lip.box(0,.063,.527*i,w-.033,.062,.014,ebony)
  lip.box(0,.138,.526*i,w*.751,.022,.005,p.light)
 }
 return f.at(0,.253,0)
}
