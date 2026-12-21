import * as T from 'three'
import {workshop,H,TAU,metal,chrome,enamel,lamp,rubber} from '../../figures/kiln'
import type {Gun} from '../rules'

/** Pooled camera-space casings and a faceted burst that follows the
 * muzzle socket. No lights or passes are created on the firing path. */
export function brass(mobile:boolean){
 const w=workshop(mobile)
 const flash=w.bone(w.rig,'Destello')
 for(let i=0;i<13;i++){
  const a=i/13*TAU
  const p=(r:number,z:number,t:number):[number,number,number]=>[Math.cos(t+a)*r,Math.sin(t+a)*r,z]
  const r=.043+.034*Math.sin(i*17.53)
  const deep=-.071-.084*(1+Math.sin(i*21.31))
  const shade=i%2?'#ff8b23':'#ffd35b'
  const start=p(.008,0,-.58),edge=p(.029,-.049,.29),tip=p(r,deep,0)
  w.sheet(flash,shade,lamp,start,edge,tip)
  w.sheet(flash,shade,lamp,start,tip,edge)
 }
 w.oval(flash,'#ffecac',lamp,[0,0,-.066],[.036,.035,.092],undefined,16)
 const shells=Array.from({length:mobile?5:9},(_,i)=>{
  const hub=w.bone(w.rig,'Vaina '+i)
  const body=w.bone(hub,'Latón')
  const red=w.bone(hub,'Anilla')
  for(const a of [body,red]){
   w.puck(a,a===body?'#dc9940':'#b83422',a===body?metal:enamel,[0,0,0],[.006,.016,.006],undefined,14)
   w.puck(a,'#f1bc64',chrome,[0,-.015,0],[.0065,.002,.0065],undefined,14)
   w.puck(a,'#443016',rubber,[0,.0165,0],[.004,.0002,.004],undefined,12)
  }
  return {hub,body,red,velocity:new T.Vector3(),age:5,spin:0}
 })
 const cast=w.fire()
 let cursor=0,last=0,serial=0
 function clear(){
  last=0
  for(const v of shells)v.age=5
 }
 function update(dt:number,body:T.Bone,id:Gun,progress:number,y:number,nose:number,aim:number){
  if(progress>.001&&progress>last+.003){
   serial++
   if(id!==3){
    const c=shells[cursor]
    cursor=(cursor+1)%shells.length
    c.age=0
    c.body.scale.setScalar(id===1?.00001:1)
    c.red.scale.setScalar(id===1?1.6:.00001)
    c.spin=Math.sin(serial*62.85+.9)*7.3
    c.hub.position.set(.033,y,-.092).multiplyScalar(body.scale.x).applyQuaternion(body.quaternion).add(body.position)
    c.velocity.set(.953+Math.abs(c.spin)*.06,.997+.034*c.spin,.248-.039*c.spin)
   }
  }
  last=progress
  flash.position.set(0,y,nose).multiplyScalar(body.scale.x).applyQuaternion(body.quaternion).add(body.position)
  flash.rotation.set(body.rotation.x,body.rotation.y,body.rotation.z+serial*2.7,'YXZ')
  const hot=Math.max(0,(progress-.52)/.48)
  const peak=Math.sqrt(hot)*(id===3?1.9:id===1?1.3:1)
  flash.scale.setScalar(Math.max(.00001,peak*body.scale.x*(1-aim*.58)))
  for(const c of shells){
   c.age+=dt
   if(c.age>.414){c.hub.scale.setScalar(.00001);continue}
   c.hub.scale.setScalar(body.scale.x)
   c.hub.rotation.set(H+c.age*(27+c.spin),c.age*12,c.age*18)
   c.hub.position.addScaledVector(c.velocity,dt)
   c.velocity.y-=dt*5.36
  }
  cast.root.visible=hot>0||shells.some(c=>c.age<=.414)
 }
 return {cast,clear,update}
}
