import * as T from 'three'
import {workshop,H} from '../figures/kiln'
import {glove} from '../figures/hand'
import type {Gun} from './rules'
import {models,sphere} from './guns/models'
import {brass} from './guns/sparks'

export type ArmsPose = {
 weapon:Gun
 aim:number
 recoil:number
 fire:number
 load:number
 throwing:number
 speed:number
 visible:boolean
 swap:number
}

const {min,max,sin,cos,PI}=Math
const smooth=T.MathUtils.smoothstep
const pulse=(n:number,a:number,b:number,c:number,d:number)=>smooth(n,a,b)*(1-smooth(n,c,d))

export function arsenal(camera:T.PerspectiveCamera,mobile:boolean){
 const rig=new T.Group()
 rig.name='Guerra · arsenal'
 rig.renderOrder=32
 rig.visible=false
 camera.layers.enable(2)
 camera.add(rig)
 const w=workshop(mobile)
 const wrists=[glove(w,'#4a514b',-1,2),glove(w,'#4a514b',1,2)]
 const grenade=sphere(w)
 const suit=w.fire(1.7)
 const tools=([0,1,2,3] as const).map(id=>models(id,mobile))
 const burst=brass(mobile)
 const outfit=[suit,...tools.map(v=>v.cast),burst.cast]
 for(const piece of outfit){
  rig.add(piece.root)
  piece.root.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   node.name='Guerra · detalle'
   node.layers.set(2)
   node.castShadow=false
   node.receiveShadow=true
   node.frustumCulled=false
   const m=node.material as T.MeshStandardMaterial
   m.defines={...m.defines,FIELD_GAUNTLET:1}
   const previous=m.onBeforeCompile
   m.onBeforeCompile=(shader,renderer)=>{
    previous.call(m,shader,renderer)
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n gl_Position.z=mix(-gl_Position.w,gl_Position.z,.024);')
   }
   m.customProgramCacheKey=()=> 'first-view-04'
  })
 }
 const target=new T.Vector3(),post=new T.Quaternion(),twist=new T.Quaternion(),rot=new T.Euler()
 let step=0,walk=0,initial=true
 const clock=new Date()
 const muzzlePoint=new T.Vector3(0,-.153,-.81)
 function muzzle(out:T.Vector3){
  return out.copy(muzzlePoint).applyQuaternion(camera.quaternion).add(camera.position)
 }

 function update(dt:number,time:number,pose:ArmsPose){
  rig.visible=pose.visible
  if(!pose.visible){
   burst.clear()
   walk=0
   initial=true
   return
  }
  const {weapon:id,fire,load,throwing,recoil,swap,aim}=pose
  const gun=tools[id]
  const {body,mag,slide,fore,left,right,nose,y}=gun
  for(let i=0;i<tools.length;i++)tools[i].cast.root.visible=i===id
  const loose=1-aim
  const portrait=camera.aspect<.93
  const width=Math.min(1,camera.aspect)
  const size=portrait?.895:1
  const zoom=Math.tan(camera.fov*PI/360)
  const depth=portrait?.338+.165*(1-width):.369
  const projected=size*([.047,.031,.048,.042][id]/(zoom*.749*width)+[.05,.018,.058,.051][id])
  const raised=max([.237,.173,.337,.212][id],projected)
  const onTrip=pulse(throwing,0,.27,.68,1)
  const cycle=pulse(load,0,.2,.827,1)
  const lower=max(cycle*.38,onTrip*.91,swap)
  const handover=pulse(load,.044,.219,.729,.96)
  const withdraw=pulse(load,.218,.44,.556,.746)
  const bounce=id===1?pulse(1-fire,.069,.364,.432,.883)*.094:0
  const shoulder=id===2?pulse(1-fire,.182,.478,.571,.921)*.083:0
  const motion=min(1,max(0,pose.speed*.211))
  step+=dt*min(13.71,4.35+pose.speed*1.72)
  walk=T.MathUtils.damp(walk,motion,13.2,dt)
  const sway=loose*(1-lower)
  const breathing=sin(time*2.15)*.0032+sin(time*1.584)*.0011
  const jolt=recoil*[.026,.061,.071,.047][id]
  const scale=size*(1-.092*lower)
  const z=T.MathUtils.lerp(depth,raised,aim)
  const settle=loose*(1-cycle*.55)
  const eyeX=(portrait?.095*width*1.72:.142)
  body.position.set(
    eyeX*settle+sway*(sin(step)*.0071*walk+breathing)+.036*cycle+.11*onTrip,
    -.099*settle+sway*(breathing+cos(step*2)*.0057*walk)-.167*lower+.119*cycle+jolt*.077,
    -z+loose*(.012*walk*cos(step)-.118*cycle)+jolt*.62+.008*lower)
  body.rotation.set(
    .114*settle+jolt*(1.042-.858*aim)+.146*cycle-.338*lower,
    (portrait?.131:.191)*settle+.236*cycle,
    -.125*settle+.013*cos(step)*walk*sway-1.071*cycle-.376*lower+.326*onTrip,'YXZ')
  body.scale.setScalar(scale)
  muzzlePoint.set(0,y,nose).multiplyScalar(scale).applyQuaternion(body.quaternion).add(body.position)
  mag.position.set(-.024*withdraw,id===3?-.073*withdraw:-.143*withdraw,id===3?-.197*withdraw:.091*withdraw)
  mag.rotation.set(-.247*withdraw,-.244*withdraw,.26*withdraw)
  slide.position.z=bounce+shoulder+(id===0?.016*fire:0)
  slide.rotation.z=id===2?-.18*shoulder:0
  const tick=clock.setTime(Date.now())*.001
  const minute=clock.getMinutes()+clock.getSeconds()/60
  const hour=clock.getHours()%12+minute/60
  grenade.scale.setScalar(throwing>.081&&throwing<.435?scale:.00001)
  for(let i=0;i<2;i++){
   const {arm,hand,digits,dial,hours,minutes,seconds}=wrists[i]
   const s=i?1:-1
   const delta=i?0:handover
   const x0=i?0:delta*(-.019+mag.position.x)
   const z0=i?.029:T.MathUtils.lerp(fore+bounce,(id===3?-.421:-.153)+mag.position.z,delta)
   const y0=i?right:T.MathUtils.lerp(left,-.193+mag.position.y,delta)
   target.set(x0+s*.03603,y0,z0+.07907).multiplyScalar(scale).applyQuaternion(body.quaternion).add(body.position)
   post.copy(body.quaternion)
   if(!i&&onTrip>0){
    const sweep=smooth(throwing,.18,.565)
    const release=smooth(throwing,.363,.43)
    const d=.229+.418*sweep
    const px=-(portrait?.046:.102)+.052*sweep
    const py=-.082+.077*sin(PI*sweep)-.024*sweep
    grenade.position.set(px+.028*release,py+.136*release,-d-.21*release)
    grenade.rotation.set(sweep*.68,.161*onTrip,-.384*onTrip)
    target.lerp(grenade.position.set(px-.043,py,-d+.082),onTrip)
    grenade.position.set(px+.028*release,py+.136*release,-d-.21*release)
    post.slerp(twist.setFromEuler(rot.set(.216+.119*sweep,-.376,.163)),onTrip)
   }
   arm.position.copy(target)
   arm.quaternion.copy(post).multiply(twist.setFromEuler(rot.set(-H,s*1.35,0,'XYZ')))
   hand.rotation.set(-.04419,s*.19102,s*.04646)
   if(!i){
    const shift=.47+.112*walk*sin(step)
    twist.setFromEuler(rot.set(.21,0,-shift))
    arm.quaternion.multiply(twist)
    hand.quaternion.premultiply(twist.invert())
   }
   arm.scale.setScalar(scale)
   for(let j=0;j<digits.length;j++){
    const release=!i?smooth(throwing,.352,.467)*onTrip:0
    const f=digits[j]
    f.flex(.19,.79,i?fire:0,0,0)
    f.grip(1-release)
   }
   dial.rotation.set(.065,0,0)
   hours.rotation.z=-hour*PI/6
   minutes.rotation.z=-minute*PI/30
   seconds.rotation.z=-tick*PI/30
  }
  const power=.04+fire*.79
  suit.pulse.value=power
  gun.cast.pulse.value=power
  if(initial){burst.clear();initial=false}
  burst.update(dt,body,id,fire,y,nose,aim)
 }

 return {update,muzzle,dispose(){
  rig.removeFromParent()
  for(const item of outfit)item.dispose()
  rig.clear()
 }}
}
