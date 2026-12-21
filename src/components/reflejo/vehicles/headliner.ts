import {CabinMaker as C,type Point,mix,role,ink,carbon,leather,shell,steel,satin} from './coach'
import type {Interior} from './interior'
import {sides} from '../city/kit'
import {dimensions,windowLimits} from '../../district/vehicles-body'
import {q2Side} from './q2'

/** Screen surrounds are folded back from the same analytic edge as the
 * exterior. Neither the driver nor the passenger sees a second A pillar. */
function outline(d:Interior){
 const vw=d.model==='school'
 if(d.model==='occasion'){
  return {
   rail:(s:number,t:number,v:number)=>q2Side(s,t,v),
   edge:(s:number,t:number,top:boolean)=>q2Side(s,t,top?.95:.046),
   roof:(x:number,t:number):Point=>{
    const f=q2Side(1,t,1)
    return [x*f[0],f[1]+.029*(1-x*x),f[2]]
   },
   a:(s:number,u:number,t:number):Point=>{
    const p=q2Side(s,1-u*.04,t)
    p[0]*=1-.07*(1-u)
    return p
   },
   b:(s:number,u:number,t:number)=>q2Side(s,mix(.555,.613,t)+.038*u,t),
   c:(s:number,u:number,t:number)=>q2Side(s,.232*u,t),
   rear:0,front:.994
  }
 }
 const m=dimensions(vw?'agora':'autosrs')
 const {x0,x1,glassHigh,glassLow}=windowLimits(vw)
 const w=vw?.86:.921,h=vw?.85:.936,dz=vw?.865:.939
 const frame=([x,y,z]:Point):Point=>[z*w,y*h,x*dz]
 const mid=(t:number)=>mix(x0,x1,t)
 const end=vw?.342:.345,first=vw?-1.974:-1.813
 const ramp=(x:number,v:number,s:number)=>frame(m.cell(x,v,s))
 return {
  rail:(s:number,t:number,v:number)=>ramp(mid(t),v,s),
  edge:(s:number,t:number,top:boolean)=>ramp(mid(t),top?glassHigh(mid(t)):glassLow(mid(t)),s),
  roof:(x:number,t:number)=>frame(m.top(mid(t),x)),
  a:(s:number,u:number,t:number):Point=>{
   const x=mix(end-.065,x1,t)
   const p=m.top(x,s*.936),q=m.cell(x,glassHigh(x),s)
   return frame([mix(p[0],q[0],u),mix(p[1],q[1],u),mix(p[2],q[2],u)])
  },
  b:(s:number,u:number,t:number)=>ramp(mix(-.521,-.393,u),t,s),
  c:(s:number,u:number,t:number)=>ramp(mix(first,x0+.071,u),t,s),
  rear:(first-x0)/(x1-x0),front:(end-x0)/(x1-x0)
 }
}

export function headliner(c:C,d:Interior,sill:(s:number,t:number)=>Point){
 const outlineFor=outline(d)
 const {rail,roof,edge,rear,front}=outlineFor
 const vw=d.model==='school',audi=d.model==='occasion'
 const color=vw?'#5c5b59':'#292b2e'
 const top=(u:number,v:number,down=0):Point=>{
  const x=1.93*u-.965,t=mix(rear,front,v)
  const [a,y,z]=roof(x,t)
  return [a,y-.032-.012*(1-v)**3-.013*x**4-down,z]
 }
 c.patch(21,27,top,color,role.lining)
 for(const s of sides){
  const inset=(u:number,t:number)=>top(.5+s*.5*(1-.09*u),t,.002+.006*Math.sin(Math.PI*u))
  c.patch(5,18,inset,leather,role.lining)
  const inside=(t:number,u:number,off=0):Point=>{
   const [x,y,z]=rail(s,t,1)
   const [a,b,r]=edge(s,t,true)
   return [mix(x,a,u)-s*(.026+.011*Math.sin(Math.PI*u)+off),
    mix(y-.041,b-.003,u),mix(z,r,u)]
  }
  c.patch(33,6,(t,u)=>inside(t,u),color,role.lining,s<0)
  c.patch(22,4,(t,u)=>{
   const p=inside(t,1,.002)
   return [p[0]+s*u*.024,p[1]+.002*u,p[2]]
  },leather,role.hide,s<0)
  c.line(Array.from({length:34},(_,i)=>inside(i/33,1,.002)),.009,ink,role.hide,33)
  c.force('fixed')
  // Inner window ledge, contoured seal, B pillar and its belt slot.
  const ledge=(t:number,u:number):Point=>{
   const [x,y,z]=sill(s,t)
   const [a,b,r]=edge(s,t,false)
   return [mix(x,a-.014*s,u)-.014*s*Math.sin(Math.PI*u),mix(y,b-.002,u),mix(z,r,u)]
  }
  c.patch(28,6,ledge,carbon,role.hide,s<0)
  c.line(Array.from({length:27},(_,j)=>ledge(j/26,1)),.011,ink,role.dark,26)
  c.force('cut')
  for(const [roleName,section] of [['a',outlineFor.a],['b',outlineFor.b],['c',outlineFor.c]] as const){
   const front=roleName==='a'
   const casing=(u:number,t:number):Point=>{
    const [x,y,z]=section(s,u,t)
    const fold=.021+.012*Math.sin(u*Math.PI)
    return [x-s*fold,y-(front?.023:.05*t),z-(front?.014:0)]
   }
   c.patch(5,15,casing,front?color:carbon,role.lining,s<0)
   for(const a of [0,1]){
    c.line(Array.from({length:16},(_,i)=>casing(a,i/15)),.0085,ink,role.hide,15)
   }
  }
  const [x,y,z]=top(.5+.404*s,.824)
  const grip=(dz:number):Point=>{
   const [a,b,k]=top(.5+.404*s,.824+dz*.067)
   return [a-.013*s,b-.036,k]
  }
  c.line([grip(-.89),grip(-.644),grip(0),grip(.644),grip(.89)],.012,color,role.lining,12)
  for(const i of sides){
   const [xx,yy,zz]=grip(i*.914)
   c.box([xx+.005*s,yy+.013,zz],[.036,.048,.057],leather,role.plastic,.011)
  }
  const tb=outlineFor.b(s,.48,.786)
  tb[0]-=s*.04;tb[1]-=.042
  c.box(tb,[.046,.072,.062],ink,role.plastic,.015)
  c.box([tb[0]-.021*s,tb[1],tb[2]],[.015,.031,.053],steel,role.plastic,.006)
  c.patch(2,11,(u,t)=>[mix(tb[0]-.016*s,s*.685,t),mix(tb[1],d.base-.026,t),mix(tb[2],-.267,t)+.047*(u-.5)],'#18191b',role.lining)
  c.box([s*.688,d.base+.068,-.267],[.03,.099,.071],carbon,role.plastic,.009)
  const [vx,vy,vz]=top(.5+.283*s,.893)
  const slant=audi?0:vw?.086:.203
  c.box([vx,vy-.034,vz],[.339,.029,.142],color,role.lining,.013,[slant,0,0])
  c.box([vx,vy-.051,vz],[.133,.008,.077],shell,role.plastic,.003,[slant,0,0])
  c.box([vx,vy-.056,vz],[.125,.003,.067],leather,role.lining,0,[slant,0,0])
  c.box([vx,vy-.062,vz+.021],[.055,.006,.007],steel,role.plastic,.002,[slant,0,0])
  c.pipe([x,y-.012,z],.005,.046,ink,role.plastic,[0,0,0],8)
 }
 const [x,y,z]=top(.5,.858)
 c.box([x,y-.013,z],[.182,.044,.238],leather,role.lining,.016)
 c.box([x,y-.032,z],[.149,.013,.105],shell,role.plastic,.006)
 for(const s of sides){
  c.box([s*.045,y-.041,z],[.045,.009,.071],satin,role.plastic,.004)
  c.box([s*.011,y-.042,z],[.015,.016,.046],carbon,role.plastic,.005)
  c.pipe([s*.011,y-.051,z],.0025,.001,'#fc7b39',role.screen,[0,0,0],8)
 }
 c.box([0,y-.029,z-.079],[.066,.015,.006],ink,role.stitch)
 c.force('fixed')
}
