import type {Interior} from './interior'
import {access} from './hinges'
import {CabinMaker as C,type Point,mix,role,ink,carbon,leather,night,shell,satin,quarter} from './coach'
import {dimensions} from '../../district/vehicles-body'
import {q2Side} from './q2'

/** Padded returns on both sides of the stamped metal shell.
 * The sill and jamb stay with the body when the driver opens the door. */
export function jamb(c:C,d:Interior){
 const vw=d.model==='school',audi=d.model==='occasion',kuga=d.model==='kuga'
 const a=access[d.model]
 const {pivot:[x,z],rear,base,top,slope}=a
 const rake=audi?.02:kuga?.046:.042
 const shoulder=audi?.941:kuga?1.046:.931
 const upper=top+(kuga?.035:audi?.047:.079)
 const ledge=upper-z*slope
 const corner=(upper-top)/slope
 const rearAt=(y:number)=>rear-(y-.822)*rake
 const silver=vw?'#cbcdd0':audi?'#1f2c47':'#191f24'
 const inside=d.width-.033
 const outer=kuga?.868:vw?.816:.854
 const outline=dimensions(vw?'agora':'autosrs')
 const profile=(u:number,v:number,pad:number):Point=>{
  const y=mix(base,shoulder,u)
  const r=mix(rearAt(y),z,v)
  const h=vw?.85:.936,w=vw?.86:.921
  const side=audi?.841+.012*Math.sin(u*Math.PI)-.011*Math.cos(u*4*Math.PI)
   :outline.side(r/(vw?.865:.939),y/h,1)[2]*w
  return [side-pad,y,r]
 }
 const rail=(t:number,u:number,height=0):Point=>{
  const s=mix(corner,z,t)
  const r=mix(rearAt(top),corner,t)
  let y:number=top,q=0
  if(u===0){q=rearAt(mix(shoulder,top,t));y=mix(shoulder,top,t)}
  if(u===1)q=r
  if(u===2){q=s;y=upper-q*slope}
  let width:number
  if(audi){
   const f=Math.min(1,Math.max(0,(y-.943)/.468))
   let p=.648+(.298*u)
   for(let i=0;i<3;i++)p+=(q-q2Side(1,p,f)[2])/(2.857-f*1.104)
   width=q2Side(1,p,f)[0]
  }else{
   const h=vw?.85:.936,w=vw?.86:.921
   const ref=q/(vw?.865:.939)
   let r=ref
   for(let i=0;i<3;i++)r+=ref-outline.cell(r,.47,1)[0]
   const below=outline.cell(r,0,1)[1],above=outline.cell(r,1,1)[1]
   const f=Math.min(1,Math.max(0,(y/h-below)/Math.max(.01,above-below)))
   width=w*outline.cell(r,f,1)[2]
  }
  return [width-.012-height,y,q]
 }
 const frame=(u:number,v:number,off=0):Point=>{
  const [x,y,z]=profile(u,v,0)
  return [x-off,y,z]
 }
 for(const s of [0,1]){
  // Paint, folded return, rubber extrusion.
  c.patch(22,4,(u,v)=>frame(u,s,.004+v*.061),silver,role.pearl)
  c.patch(22,3,(u,v)=>frame(u,s,.065+v*.029),carbon,role.dark)
  c.patch(22,4,(u,v)=>{
   const [px,y,r]=frame(u,s,.093)
   return [mix(px,inside,v),y,r+(.5-s)*v*.115]
  },leather,role.plastic)
  c.line(Array.from({length:22},(_,j)=>frame(j/21,s,.035)),.0064,night,role.hide,21)
 }
 // Lock cylinder, warning reflector, speaker return and stepped sill.
 c.box([outer-.047,base+.414,rearAt(base+.414)-.002],[.051,.078,.013],ink,role.plastic,.004)
 c.box([outer-.046,base+.422,rearAt(base+.414)-.011],[.034,.029,.021],satin,role.brushed,.006)
 c.box([outer-.046,base+.422,rearAt(base+.414)-.022],[.019,.011,.011],carbon,role.plastic)
 c.box([outer-.046,base+.124,rearAt(base+.124)-.006],[.058,.031,.011],'#bb2621',role.stop,.004)
 c.patch(16,3,(u,v)=>frame(.008,u,.004+.102*v),silver,role.pearl)
 c.patch(16,3,(u,v)=>{
  const p=frame(0,u,.091)
  return [mix(p[0],inside-.02,v),mix(base,d.base-.119,v),p[2]]
 },carbon,role.plastic)
 c.patch(23,9,(u,v)=>frame(v,u,.044),night,role.hide)
 c.box([inside-.013,d.base-.032,.086],[.041,.121,.689],carbon,role.plastic,.017)
 c.box([inside-.041,d.base+.009,.05],[.031,.066,.552],shell,role.hide,.013)
 c.box([inside-.043,d.base+.044,.05],[.033,.013,.544],night,role.dark,.006)
 c.box([inside-.057,d.base-.005,.222],[.009,.026,.153],ink,role.hide,.003)
 c.pipe([inside-.003,d.base+.023,.419],.064,.029,ink,role.dark,[0,0,quarter],20)
 for(let i=-4;i<=4;i++)c.box([inside-.021,d.base+.023+.011*i,.419],[.004,.003,.085],shell,role.plastic)
 for(let i=0;i<3;i++){
  const path=Array.from({length:25},(_,j)=>rail(j/24,i))
  c.line(path,.017,ink,role.dark,24)
  c.line(path.map(([x,y,z])=>[x-.021,y,z]),.012,leather,role.hide,24)
 }
 if(ledge>shoulder)c.line([rail(1,2),profile(1,1,.022)],.018,ink,role.hide,4)
 c.force('swing')
 const mid=.5*(z+rear)
 c.box([inside-.018,base-.034,mid],[.172,.093,z-rear+.033],silver,role.pearl,.021)
 c.box([inside-.05,base+.007,mid],[.142,.022,z-rear+.028],ink,role.plastic,.008)
 c.box([inside-.033,base+.022,mid],[.078,.017,.693],satin,role.brushed,.007)
 for(const i of [-1,1])c.box([inside-.033+i*.016,base+.031,mid],[.006,.002,.572],carbon,role.plastic)
 for(const i of [0,1]){
  const y=base+.163+.417*i
  c.box([x-.05,y,z+.023],[.126,.067,.088],silver,role.pearl,.011)
  c.pipe([x-.034,y,z],.017,.087,carbon,role.brushed,[0,0,0],16)
  c.pipe([x-.034,y+.041,z],.016,.009,satin,role.brushed,[0,0,0],8)
 }
 c.box([inside,base+.291,rear-.056],[.169,.633,.067],leather,role.hide,.022,[rake,0,0])
 c.box([inside+.032,base+.417,rear-.021],[.068,.064,.022],ink,role.dark,.008)
 c.line([[inside+.018,base+.4,rear-.015],[inside+.018,base+.4,rear+.006],
  [inside+.044,base+.4,rear+.006],[inside+.044,base+.4,rear-.015]],.0064,satin,role.brushed,9)
 c.force('fixed')
}
