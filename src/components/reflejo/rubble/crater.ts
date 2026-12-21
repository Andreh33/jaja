import * as T from 'three'
import { bounds, bedrock, waterAt } from '../geography'
import type { Ground } from '../ground'
import { scar, substrate } from './crater/stone'
import { ejecta } from './crater/ejecta'

type Impact={center:T.Vector3;radius:number;mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;began:number}
const capacity=16

/** Visual spalling only. The district's walkable collision sheet remains intact. */
export function craters(scene:T.Scene,ground:Ground){
 const marks:Impact[]=[]
 const root=new T.Group()
 root.name='Pavimento fracturado'
 const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.962,metalness:.016,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const debris=ejecta(root)
 let elapsed=0,ended=false
 root.visible=false
 scene.add(root)

 function drop(index:number){
  const [hit]=marks.splice(index,1)
  hit.mesh.removeFromParent()
  hit.mesh.geometry.dispose()
  debris.stop(hit.center)
 }

 function strike(at:T.Vector3,strength:number,quiet=false){
  if(ended||!Number.isFinite(strength)||strength<=0||![at.x,at.y,at.z].every(Number.isFinite))return false
  const {x,z}=at
  if(x<=bounds.west||x>=bounds.east||z<=bounds.north||z>=bounds.south||waterAt(x,z))return false
  const floor=ground.floor(x,z,at.y)
  if(floor<=bedrock+.05||Math.abs(at.y-floor)>.44)return false
  const y=ground.footHeight(x,z,floor)
  if(Math.abs(y-floor)>.231||Math.abs(y-at.y)>.285||!ground.safe({x,y:y+.006,z},true))return false
  const center=new T.Vector3(x,y,z)
  const power=T.MathUtils.clamp(strength,.25,1)
  let radius=.175+.443*power
  for(let i=marks.length-1;i>=0;i--){
   const hit=marks[i]
   if(hit.center.distanceTo(center)>(hit.radius+radius)*.87)continue
   radius=Math.min(.74,Math.max(radius,hit.radius+.043))
   drop(i)
  }
  if(marks.length>=capacity)drop(0)
  const tint=substrate(ground,center)
  const geometry=scar(ground,center,radius,tint)
  const mesh=new T.Mesh(geometry,stone)
  mesh.name='Corte radial'
  mesh.position.copy(center)
  mesh.receiveShadow=true
  root.add(mesh)
  root.visible=true
  marks.push({center,radius,mesh,began:quiet?elapsed-1:elapsed})
  if(!quiet)debris.emit(center,radius,power,tint)
  return true
 }
 function update(dt:number,time:number){
  if(ended||!root.visible||!Number.isFinite(dt)||!Number.isFinite(time))return
  const step=Math.max(0,Math.min(.2,dt))
  elapsed+=step
  debris.update(step,time)
  for(const hit of marks){
   const t=(elapsed-hit.began)*11
   if(t<4)hit.mesh.scale.y=1+.8*Math.sin(t*2.7)*Math.exp(-t*1.35)
   else if(hit.mesh.scale.y!==1)hit.mesh.scale.y=1
  }
 }
 function repair(at:T.Vector3){
  if(ended||![at.x,at.y,at.z].every(Number.isFinite))return false
  let count=0
  for(let i=marks.length-1;i>=0;i--){
   if(at.distanceToSquared(marks[i].center)>(marks[i].radius+1.35)**2)continue
   drop(i);count++
  }
  root.visible=marks.length>0
  return count>0
 }
 function clear(){
  while(marks.length)drop(marks.length-1)
  root.visible=false
 }
 return {strike,update,repair,clear,dispose(){
  if(ended)return
  ended=true
  clear()
  debris.dispose()
  stone.dispose()
  root.removeFromParent()
 }}
}
