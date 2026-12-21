import * as T from 'three'
import {plumeMaterial} from '../rubble/dust/cloud'
import type {VehiclePose} from '../network/types'

const {min,max,cos,sin,exp}=Math
const n=224,metal=96
const dynamic=(length:number)=>new T.InstancedBufferAttribute(new Float32Array(length*4),4).setUsage(T.DynamicDrawUsage)

/** Two fixed pools for the entire district. Steam leaves the bonnet in
 * world coordinates and preserves part of the momentum of the vehicle.
 * A hot radiator steams white. Oil smoke grows darker near failure. */
export function breakdown(scene:T.Scene,light:{wet:T.IUniform<number>;sunset:T.IUniform<number>}){
 const cloud=plumeMaterial(light)
 const geo=new T.InstancedBufferGeometry()
 const plane=new T.PlaneGeometry()
 geo.setIndex(plane.index);geo.setAttribute('position',plane.attributes.position)
 const parcel=dynamic(n),optics=dynamic(n),flow=dynamic(n)
 geo.setAttribute('parcel',parcel);geo.setAttribute('optics',optics);geo.setAttribute('flow',flow)
 const engine=new T.Mesh(geo,cloud.material)
 engine.name='Vapor de radiador'
 engine.frustumCulled=false;engine.receiveShadow=true;engine.renderOrder=6
 geo.instanceCount=0
 const chip=new T.OctahedronGeometry(1,0)
 const enamel=new T.MeshStandardMaterial({roughness:.36,metalness:.49})
 const chips=new T.InstancedMesh(chip,enamel,metal)
 chips.instanceMatrix.setUsage(T.DynamicDrawUsage)
 chips.frustumCulled=false;chips.count=0;chips.name='Esquirlas del parachoques'
 const c=new T.Color(),origin=new T.Vector3(),axis=new T.Vector3(),rotation=new T.Quaternion(),m=new T.Matrix4(),size=new T.Vector3()
 chips.setColorAt(0,c)
 chips.instanceColor!.setUsage(T.DynamicDrawUsage)
 scene.add(engine,chips)
 let cursor=0,eject=0,seed=66
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const list=Array.from({length:n},()=>({x:0,y:0,z:0,vx:0,vz:0,age:3,life:0,power:0,phase:0}))
 const bits=Array.from({length:metal},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,age:3,life:0,angle:0,base:0,glow:false}))
 const fractions=new Map<number,number>()
 function smoke(p:VehiclePose,bus:boolean,dt:number){
  const power=Math.min(1,Math.max(0,((p.damage??0)-.268)*1.367))
  const fraction=(fractions.get(p.id)??0)+(5.3+power*13.9)*dt
  fractions.set(p.id,fraction%1)
  const s=sin(p.yaw),c=cos(p.yaw)
  for(let i=0;i<min(3,Math.floor(fraction));i++){
   const gas=list[cursor++%n]
   const side=(bus?-.66:-.308)+.31*(rand()-.5),front=(bus?-4.94:1.524)+.118*(rand()-.5)
   gas.x=p.x+s*front+c*side
   gas.y=p.y+(bus?1.16:.876)+rand()*.082
   gas.z=p.z+c*front-s*side
   gas.vx=s*p.speed*.496+.31*(rand()-.5)
   gas.vz=c*p.speed*.496+.31*(rand()-.5)
   gas.age=0;gas.life=1.36+rand()*.747+power*.357
   gas.phase=rand()*6.28;gas.power=power
  }
 }
 function hit(point:T.Vector3,strength:number){
  for(let i=0;i<6+strength*22;i++){
   const bit=bits[eject++%metal]
   const angle=rand()*6.283
   const velocity=(1.34+rand()*3.32)*(.64+strength)
   bit.x=point.x;bit.y=point.y;bit.z=point.z
   bit.age=0;bit.angle=angle;bit.base=point.y-.59
   bit.vx=cos(angle)*velocity;bit.vz=sin(angle)*velocity
   bit.vy=1.351+rand()*3.43
   bit.glow=i%3!==0;bit.life=bit.glow?.115+.306*rand():.693+.51*rand()
  }
 }
 function tick(dt:number){
  let count=0
  for(const p of list){
   if(p.age>=p.life)continue
   p.age+=dt
   const progress=min(1,p.age/p.life)
   const phase=p.phase+2.42*p.age
   const k=p.power
   p.x+=dt*(p.vx+.176+.201*cos(phase))
   p.z+=dt*(p.vz-.083+.191*sin(phase))
   p.y+=dt*(.51+.52*k+.41*sin(phase+2.95)+.086*progress)
   p.vx*=exp(-dt*2.7);p.vz*=exp(-dt*2.7)
   const radius=(.123+progress*.523)*(1+k*.411)
   const opacity=(.177+.463*k)*(1-progress)**1.39
   const value=(.554-.516*k)*(1+.114*cos(p.phase))
   parcel.setXYZW(count,p.x,p.y,p.z,radius)
   optics.setXYZW(count,value,value*1.04,value*1.088,opacity)
   flow.setXYZW(count,.96,progress,p.phase,p.y-radius-.15)
   count++
  }
  geo.instanceCount=count
  if(count)parcel.needsUpdate=flow.needsUpdate=optics.needsUpdate=true
  let index=0
  for(const b of bits){
   if(b.age>=b.life)continue
   b.age+=dt
   b.vy-=15.9*dt
   b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt
   if(b.y<b.base){
    b.y=b.base+.01;b.vy=-b.vy*.349;b.vx*=.589;b.vz*=.589
   }
   origin.set(b.x,b.y,b.z)
   const ratio=max(0,1-b.age/b.life)
   if(b.glow){
    axis.set(b.vx,b.vy,b.vz).normalize()
    rotation.setFromUnitVectors(size.set(0,1,0),axis)
    size.set(.0086,.096*ratio,.009)
    c.setRGB(48*ratio,10*ratio**2,.609*ratio)
   }else{
    axis.set(cos(b.angle),.6,sin(b.angle)).normalize()
    rotation.setFromAxisAngle(axis,b.angle+b.age*19)
    size.set(.028,.073,.008).multiplyScalar(min(1,ratio*4))
    c.setHex(b.angle>3?0x494b51:0xa6a7aa)
   }
   chips.setMatrixAt(index,m.compose(origin,rotation,size));chips.setColorAt(index,c)
   index++
  }
  chips.count=index
  if(index)chips.instanceMatrix.needsUpdate=chips.instanceColor!.needsUpdate=true
 }
 function clear(){
  geo.instanceCount=chips.count=0
  for(const p of list)p.life=0
  for(const p of bits)p.life=0
  fractions.clear()
 }
 return {tick,smoke,hit,clear,dispose(){
  clear();engine.removeFromParent();chips.removeFromParent()
  cloud.dispose();chip.dispose();enamel.dispose();chips.dispose();geo.dispose();plane.dispose()
 }}
}
