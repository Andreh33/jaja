import type {Casting, Vec} from './casting'
import {profile} from '../../district/vehicles-kit'
import {sides} from '../city/kit'
const indigo='#1f2c47',shadow='#161d2a',black='#0c1015',edge='#242b33',
 brushed='#818a91',red='#bc1826',oxblood='#691420',ruby='#4d1017'
const dx=profile([[0,.306],[.338,.502],[.519,.625],[.642,.712],[.729,.784],[.824,.841],[1,.859]])
const dz=profile([[0,-2.083],[.484,-2.084],[.683,-2.075],[.753,-2.051],[.81,-2.005],[.871,-1.937],[1,-1.689]])
const top=profile([[0,.904],[.249,.916],[.61,.909],[.782,.883],[.936,.898],[1,.886]])
const foot=profile([[0,.733],[.273,.747],[.514,.738],[.69,.713],[.822,.735],[.931,.793],[1,.863]])

function lens(sign:number,u:number,v:number,offset=0):Vec{
 const side=Math.max(0,Math.min(1,(u-.712)/.099))
 return [sign*(dx(u)+side*offset+.016*v*Math.max(0,1-u/.814)),foot(u)+v*(top(u)-foot(u)),dz(u)-(1-side)*offset]
}

export function brakeLights(c:Casting,glass=false){
 for(const s of sides){
  if(glass){
   c.panel(34,7,(u,v)=>lens(s,u,v,.021+.002*Math.sin(Math.PI*v)),brushed,s>0)
   continue
  }
  c.panel(37,6,(u,v)=>lens(s,u,v),black,s>0)
  c.panel(35,5,(u,v)=>lens(s,.015+.967*u,.04+.92*v,.004),ruby,s>0)
  for(const a of [0,1]){
   c.panel(33,2,(u,v)=>lens(s,u,a,-.024+.043*v),oxblood,s*(a-.5)>0)
   c.panel(33,1,(u,v)=>lens(s,u,a+(.5-a)*.054*v,.017),black,s>0)
   c.panel(3,3,(u,v)=>lens(s,a,u,-.024+.043*v),oxblood,s*(a-.5)<0)
  }
  const bank=(from:number,to:number,turn:boolean)=>{
   const locate=(u:number,v:number,z:number)=>lens(s,from+(to-from)*u+.017*v,.186+.647*v,z)
   c.panel(13,2,(u,v)=>locate(u,v,.008),oxblood,s>0)
   c.panel(12,2,(u,v)=>locate(u,v*.149,.012),red,s>0)
   c.panel(15,2,(u,v)=>locate(u,.851+v*.149,.012),red,s>0)
   for(const a of [0,1]){
    c.panel(2,7,(u,v)=>locate(a+(.5-a)*u*.124,.129+v*.742,.012),red,s>0)
   }
   for(let j=0;j<13;j++){
    c.panel(2,4,(u,v)=>locate(.079+.065*j+u*.049,.293+.423*v,.009+.003*Math.sin(u*Math.PI)),turn?j<7?'#d5582c':red:'#b5dbef',s>0)
   }
  }
  bank(.037,.331,false)
  bank(.372,.683,true)
  c.panel(23,2,(u,v)=>lens(s,.041+.937*u,.849+.062*v,.013),red,s>0)
  for(let i=0;i<2;i++){
   c.panel(14,3,(u,v)=>lens(s,.682+.227*u,.254+.326*i+.104*v,.011),red,s>0)
  }
  c.panel(3,6,(u,v)=>lens(s,.352+.016*u+.017*v,v,.017),black,s>0)
 }
}

function trim(c:Casting,s:number){
 const chin=(u:number,v:number,offset=0):Vec=>{
  const x=.459+u*.241+.024*v
  return [s*x,.329+.019*u+v*.068,-2.076-offset]
 }
 c.panel(9,3,(u,v)=>chin(u,v),black,s>0)
 c.panel(9,2,(u,v)=>chin(.05+u*.888,.172+.669*v,.008),oxblood,s>0)
 for(let i=0;i<26;i++){
  c.panel(1,2,(u,v)=>chin(.093+i*.031+.018*u,.274+.421*v,.01),red,s>0)
 }
 const duct=(u:number,v:number,offset=0):Vec=>{
  return [s*(.477+.251*u-.031*v),.187+.079*v-.007*u,-2.092-offset]
 }
 c.panel(8,3,(u,v)=>duct(u,v),brushed,s>0)
 for(const i of [0,1]){
  c.panel(8,1,(u,v)=>duct(u,i,(-.079*v)),edge,s*(i-.5)>0)
  c.panel(1,2,(u,v)=>duct(i,u,(-.071*v)),edge,s*(i-.5)<0)
 }
 c.panel(7,3,(u,v)=>duct(.067+u*.887,.167+v*.681,.003),black,s>0)
 for(let i=1;i<=5;i++){
  c.panel(1,2,(u,v)=>duct(i*.167+u*.031,.213+.539*v,.005),edge,s>0)
 }
}

export function hatch(c:Casting){
 const bands=[[-2.054,.182,-2.078,.207,black],[-2.078,.207,-2.084,.24,edge],
  [-2.084,.24,-2.092,.263,black],[-2.092,.263,-2.099,.267,brushed],
  [-2.099,.267,-2.08,.291,black],[-2.08,.291,-2.071,.341,indigo],
  [-2.071,.341,-2.077,.402,indigo],[-2.077,.402,-2.079,.417,shadow],
  [-2.079,.417,-2.054,.425,indigo]] as const
 for(const [z,y,Z,Y,hue]of bands){
  c.panel(26,3,(u,v)=>{
   const x=(u-.5)*1.409
   return [x,y+(Y-y)*v+.044*x*x,z+(Z-z)*v+.023*Math.pow(Math.abs(x)/.708,8)]
  },hue,true)
 }
 for(const s of sides){
  trim(c,s)
  const seam=(v:number):Vec=>[s*(.543+.018*Math.sin(Math.PI*v)-.013*Math.pow(1-v,4)),.43+.288*v,-2.067+.004*v]
  c.line(Array.from({length:15},(_,i)=>seam(i/14)),.003,black,14)
  c.line([[s*.53,.429,-2.063],[s*.462,.411,-2.079],[s*.316,.408,-2.08],[0,.406,-2.082]],.0033,black,16)
  c.line([[s*.541,.922,-2.07],[s*.512,.948,-2.055],[s*.446,.98,-2.023]],.003,shadow,8)
 }
 c.block([0,.578,-2.068],[.617,.177,.034],shadow,.009)
 c.block([0,.677,-2.082],[.589,.036,.044],indigo,.009)
 c.block([0,.662,-2.092],[.149,.033,.031],black,.006)
 c.block([0,.659,-2.109],[.044,.018,.009],edge,.003)
 c.block([0,.659,-2.115],[.022,.013,.003],black,.001)
 c.block([.003,.66,-2.117],[.005,.004,.002],'#91a7b6',.001)
 for(const s of sides)c.block([s*.106,.663,-2.099],[.051,.012,.014],'#d4edff',.003)
}
