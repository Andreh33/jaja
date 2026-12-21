import {fordStroke} from './ink'
import {CabinMaker as C,type Point,tau,role,signed,mix,ink,leather,night,satin,steel,shell,carbon,aluminium} from './coach'
import type {Interior} from './interior'
import {sides} from '../city/kit'

// The rim curves through each padded thumb rest and flattens below the
// lower spoke. The same profile anchors the driver's palm in both views.
export function steering(c:C,d:Interior){
 const vw=d.model==='school',audi=d.model==='occasion'
 const flat=vw?-.155:audi?-.159:-.165
 const outside=(angle:number,t:number,offset=0):Point=>{
  const a=Math.cos(angle),b=Math.sin(angle)
  const grip=1-Math.min(1,Math.abs(b-.293)*4.13)**2
  const tube=.0172+.0041*grip+offset
  const lower=Math.min(1,Math.max(0,(flat+.026-d.axis*b)/.031))
  const y=Math.max(flat,b*d.axis)
  const across=Math.cos(t)*tube
  return [a*(d.axis+across*(1-lower*.3)),y+mix(b,-1,lower)*across,Math.sin(t)*tube*1.17-.0026*grip]
 }
 const shoulder=.728
 const segments=[-Math.PI,-Math.PI+shoulder,-shoulder,shoulder,Math.PI-shoulder,Math.PI]
 for(let i=0;i<5;i++){
  const from=segments[i],to=segments[i+1]
  c.patch(Math.ceil(17*(to-from)),12,(u,v)=>outside(mix(from,to,u),v*tau),
    i%2?leather:carbon,role.hide)
  if(i)c.line(Array.from({length:14},(_,j)=>outside(from,j*tau/14,.00043)),.00093,ink,role.dark,14,true)
 }
 for(const i of sides){
  c.line(Array.from({length:78},(_,j)=>outside(j*tau/78,Math.PI+.47+i*.079,.00033)),.00084,night,role.dark,78,true)
 }
 for(let i=0;i<146;i++){
  c.patch(1,1,(u,v)=>outside((i+.723*u+.139*v)*tau/146,Math.PI+.405+.13*v,.00116),d.thread,role.stitch)
 }

 // Structural cross-member, paddle extensions and a stitched horn pad.
 for(const s of sides){
  if(!vw){
   c.box([s*.126,.032,.033],[.029,.146,.019],steel,role.brushed,.007,[-.11,s*.164,-.118*s])
   c.box([s*.126,.042,.026],[.024,.103,.015],night,role.plastic,.006,[-.11,s*.164,-.118*s])
   c.box([s*.133,.082,.018],[.012,.002,.001],satin,role.stitch)
   if(s<0)c.box([s*.133,.082,.018],[.002,.012,.001],satin,role.stitch)
  }
  const span=(u:number,v:number,z:number):Point=>[
   s*(.067+.109*u),.031-.056*v-.021*u+.011*v*u,z-.018*(1-u)]
  c.patch(6,4,(u,v)=>span(u,v,.014),leather,role.hide,s<0)
  c.patch(6,4,(u,v)=>span(u,v,-.009),carbon,role.plastic,s>0)
  for(const a of [0,1]){
   c.patch(6,2,(u,v)=>span(u,a,.014-v*.023),night,role.hide,a===0)
  }
  c.patch(6,3,(u,v)=>span(u,.784+.23*v,-.0145),satin,role.brushed,s>0)
  c.patch(6,3,(u,v)=>span(u,.853+.061*v,-.0153),aluminium,role.bright,s>0)
  const spin=s*.157
  c.box([s*.121,.007,-.023],[.081,.054,.021],ink,role.black,.008,[0,-s*.174,-spin])
  for(let j=0;j<3;j++){
   const x=s*(.098+.022*j),z=-.037+.0032*j,y=.009-.003*j
   c.box([x,y,z],[.019,.032,.008],j===1?shell:carbon,role.plastic,.0029,[0,-s*.174,-spin])
   if(j===1){
    for(let n=-2;n<=2;n++){
     c.box([x,y+.0024*n,z-.0047],[.014,.00094,.0011],n===0?aluminium:steel,role.brushed,0,[0,0,-spin])
    }
   }else{
    c.box([x,y+.006,z-.0041],[.007,.00137,.001],satin,role.stitch)
    if(!j)c.box([x,y+.006,z-.0041],[.00137,.007,.001],satin,role.stitch)
    c.pipe([x,y-.008,z-.0042],.002,.0012,j===2?d.line:satin,role.stitch,undefined,8)
   }
  }
  const root=(u:number,v:number,h:number):Point=>{
   const t=vw?.043:audi?.034:.041
   return [s*(mix(.057,t,u)+v*(.017+.007*Math.sin(Math.PI*u))),-.054-u*(vw?.104:.114),h-.022*(1-u)]
  }
  c.patch(8,3,(u,v)=>root(u,v,.01),ink,role.black,s<0)
  c.patch(8,3,(u,v)=>root(u,v,-.01),satin,role.brushed,s>0)
  for(const side of [0,1]){
   c.patch(8,2,(u,v)=>root(u,side,.01-v*.02),carbon,role.plastic,side>0)
  }
 }
 c.box([0,-.153,-.003],[.095,.019,.023],satin,role.brushed,.005)
 const pad=(u:number,v:number,h=0):Point=>{
  const a=u*tau,x=signed(Math.cos(a),vw?.66:.749),y=signed(Math.sin(a),vw?.69:.761)
  const width=vw?.095:audi?.084:.09
  return [v*x*(width+.018*y),-.011+v*(.078*y-.016),h-.044+.018*Math.pow(v,4)]
 }
 c.patch(40,8,(u,v)=>pad(u,v),vw?carbon:leather,role.hide)
 c.patch(40,2,(u,v)=>pad(u,1,v*.049),night,role.plastic,true)
 c.line(Array.from({length:44},(_,j)=>pad(j/44,.982,-.002)),.00183,steel,role.brushed,44,true)
 c.pipe([0,0,.033],.066,.054,ink,role.dark,undefined,26)
 c.pipe([0,0,.063],.054,.031,carbon,role.plastic,undefined,27)
 // Horn symbol, inlaid in the pad below the badge.
 c.line([[-.011,-.065,-.041],[-.008,-.064,-.041],[-.004,-.059,-.041],[.004,-.059,-.041],[.008,-.064,-.041],[.011,-.065,-.041]],.00067,steel,role.plastic,5)
 if(audi){
  for(let k=0;k<4;k++){
   c.ring([.016*(k-1.5),-.006,-.047-k*.00019],.01,.00184,aluminium,role.bright,22)
  }
 }else if(vw){
  c.pipe([0,-.006,-.046],.0308,.0057,ink,role.black,undefined,34)
  c.ring([0,-.006,-.0494],.028,.0022,aluminium,role.bright,38)
  for(const s of sides){
   c.line([[0,-.0024,-.05],[s*.012,.017,-.05]],.00217,aluminium,role.bright,2)
   c.line([[0,-.008,-.05],[s*.012,-.025,-.05]],.00205,aluminium,role.bright,2)
   c.line([[s*.012,-.025,-.05],[s*.024,.003,-.05]],.00205,aluminium,role.bright,2)
  }
 }else{
  c.oval([0,-.007,-.044],[.037,.015,.006],satin,role.brushed,26)
  c.oval([0,-.007,-.045],[.033,.013,.006],'#073b78',role.black,24)
  for(const path of fordStroke)c.line(path.map(([u,v])=>{
   const dx=u*.000317,dy=v*.000223
   const inset=Math.sqrt(Math.max(0,1-(dx/.033)**2-(dy/.013)**2))
   return [-dx,-.007+dy,-.0456-inset*.006]
  }),.00071,aluminium,role.bright,path.length*2)
 }
}
