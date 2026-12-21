import * as T from 'three'
import {racket,tennisBall} from '../vehicles/court'
import type {figure} from '../figures'
import {clay,radius} from './rally'

export type Athlete=ReturnType<typeof figure>

export function gear(scene:T.Scene){
 const rack=racket(false)
 const [x,y,z,w,h,d]=rack.userData.hull
 rack.scale(w,h,d)
 rack.translate(x,y-.092,z)
 const graphite=new T.MeshStandardMaterial({roughness:.478,metalness:.157,vertexColors:true})
 const ball=new T.Mesh(tennisBall(),new T.MeshStandardMaterial({vertexColors:true,roughness:.78,emissive:'#adc926',emissiveIntensity:.71}))
 ball.name='Pelota · Zona Sport'
 ball.castShadow=true
 const shade=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({transparent:true,opacity:.46,color:'#361d12',depthWrite:false}))
 shade.rotation.x=-Math.PI*.5
 const ring=new T.Mesh(new T.RingGeometry(.183,.209,33),new T.MeshBasicMaterial({color:'#e4ff6d',transparent:true,opacity:.91,depthWrite:false}))
 ring.rotation.x=-Math.PI*.5
 const trail=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 const pos=new T.Float32BufferAttribute(new Float32Array(14*3),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.Float32BufferAttribute(new Float32Array(14*3),3)
 for(let i=0;i<14;i++){
  const q=(1-i/13)**2
  colors.setXYZ(i,q*.91,q,.16*q)
 }
 trail.geometry.setAttribute('position',pos)
 trail.geometry.setAttribute('color',colors)
 trail.geometry.setDrawRange(0,0)
 trail.frustumCulled=false
 const root=new T.Group()
 root.name='Tenis · Zona Sport'
 root.add(ball,shade,ring,trail);root.visible=false
 root.traverse(o=>o.layers.enable(5))
 scene.add(root)
 const swings=new Map<number,{at:number;serve:boolean;hand:number}>()
 const rackets=Array.from({length:5},(_,i)=>{
  const mesh=new T.Mesh(rack,graphite)
  mesh.name='Raqueta '+i
  mesh.castShadow=mesh.receiveShadow=true
  mesh.layers.enable(5)
  return mesh
 })
 const tmp=new T.Vector3(),basis=new T.Quaternion(),grip=new T.Quaternion(),rot=new T.Euler()
 const {sin,cos}=Math
 function animate(id:number,model:Athlete|undefined,clock:number,server:boolean){
  if(!model||id<0)return
  const mesh=rackets[id],root=model.root
  const hand=root.getObjectByName('Guante 1')!
  if(mesh.parent!==hand){
   hand.add(mesh)
   const suit=root.getObjectByName('Traje')!
   mesh.layers.mask=suit.layers.mask
   mesh.onBeforeRender=suit.onBeforeRender
   mesh.onAfterRender=suit.onAfterRender
  }
  const action=swings.get(id)
  const elapsed=action?clock-action.at:2
  const age=T.MathUtils.clamp(elapsed/.516,0,1)
  const hit=sin(age*Math.PI)
  const forward=sin(age*Math.PI*2)
  const high=action?.serve?1:0
  const side=action?.hand??1
  const shoulder=root.getObjectByName('Hombro 1')!,elbow=root.getObjectByName('Codo 1')!
  const chest=root.getObjectByName('Peto')!
  const free=root.getObjectByName('Hombro -1')!
  const rotor=root.getObjectByName('Corona 1')!
  chest.rotation.y=-.369*forward*side-.043*model.gait().weight
  shoulder.rotation.set(.63+.73*hit+.47*high*hit,.083-.49*hit*side,.426+.52*forward)
  elbow.rotation.set(.83-.64*hit,.056+hit*.174,.036)
  free.rotation.x=(server?.97:.441)+high*.76*hit
  hand.rotation.set(.082,.365,-.171)
  rotor.scale.setScalar(.00001)
  hand.updateWorldMatrix(true,false)
  root.getWorldQuaternion(basis)
  mesh.quaternion.copy(hand.getWorldQuaternion(grip)).invert().multiply(basis)
   .multiply(basis.setFromEuler(rot.set(.073+.196*hit,-.226+forward*.958,-.52-.737*side*hit+.87*high*hit,'YXZ')))
  mesh.position.set(-.017,-.079,-.014)
  mesh.visible=true
 }
 function ballAt(p:T.Vector3,clock:number,age:number,flight?:{at:(t:number,p:T.Vector3)=>T.Vector3;tx:number;tz:number;first:number}){
  root.visible=true
  ball.position.copy(p)
  ball.scale.setScalar(radius*2.47)
  ball.rotation.set(age*15.46,age*3.13,age*9.3)
  shade.position.set(p.x,clay+.004,p.z)
  shade.scale.set(.068+p.y*.037,.045+p.y*.024,1)
  shade.material.opacity=.517/(1+p.y*.51)
  ring.visible=!!flight&&age<flight.first+.23
  trail.visible=!!flight
  if(!flight)return
  ring.position.set(flight.tx,clay+.005,flight.tz)
  ring.scale.setScalar(age<flight.first?1.18+.16*cos(clock*8):1.21+(age-flight.first)*3)
  ring.material.opacity=age<flight.first?.8:.83*(1-(age-flight.first)/.23)
  for(let i=0;i<14;i++){
   flight.at(age-i*.008,tmp)
   pos.setXYZ(i,tmp.x,tmp.y,tmp.z)
  }
  pos.needsUpdate=true
  trail.geometry.setDrawRange(0,14)
 }
 function reset(){
  for(const r of rackets)r.removeFromParent()
  swings.clear();root.visible=false
 }
 return {animate,ballAt,reset,hide(){root.visible=false},
  swing(id:number,at:number,serve:boolean,hand:number){swings.set(id,{at,serve,hand})},
  detach(id:number){rackets[id]?.removeFromParent();swings.delete(id)},
  dispose(){reset();root.removeFromParent();rack.dispose();graphite.dispose()
   for(const node of [ball,shade,ring,trail]){node.geometry.dispose();node.material.dispose()}
  }}
}
