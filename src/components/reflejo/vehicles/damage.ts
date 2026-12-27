import * as T from 'three'
import {options} from './custom/catalog'
import {plumeMaterial} from '../rubble/dust/cloud'
import type {VehiclePose} from '../network/types'
import type {VehicleSpec} from './assembly'

const {min,max,cos,sin,exp}=Math
const n=224,metal=96,tailpipe=options.findIndex(o=>o.id==='exhaust')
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
 const list=Array.from({length:n},()=>({x:0,y:0,z:0,vx:0,vz:0,age:3,life:0,power:0,phase:0,rubber:false,flame:false}))
 const bits=Array.from({length:metal},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,age:3,life:0,angle:0,base:0,glow:false}))
 const fractions=new Map<number,number>()
 // The driver is the only exhaust emitter. Damp nights make the vapour visible;
 // reuse the dust pool so changing view or vehicle never creates another emitter.
 let exhaustCarry=0
 function exhaust(p:VehiclePose,spec:VehicleSpec,gasPedal:number,dt:number){
  const cool=Math.min(1,light.wet.value*.8+light.sunset.value*.66)
  if(cool<.1||spec.motorcycle||spec.length>8||Math.abs(p.speed)>13||dt<=0)return
  const thrust=min(1,max(0,gasPedal))
  exhaustCarry+=min(dt,.1)*(7+6*thrust)
  if(exhaustCarry<1)return
  exhaustCarry%=1
  const type=Number(p.tuning?.[tailpipe])||0
  const x=type===2?0:(type>0&&rand()<.5?-.608:.608)
  const z=-.5*spec.length-.06
  const c=cos(p.yaw),s=sin(p.yaw),v=p.speed*.82-1.42-2.2*thrust
  const gas=list[cursor++%n]
  gas.rubber=gas.flame=false
  gas.x=p.x+c*x+s*z; gas.z=p.z-s*x+c*z
  gas.y=p.y+.33+rand()*.035
  gas.vx=v*s+.09*(rand()-.5); gas.vz=v*c+.09*(rand()-.5)
  gas.phase=rand()*6.28;gas.power=0
  gas.life=(.22+.6*cool)*(.78+rand()*.35);gas.age=0
 }
 function smoke(p:VehiclePose,bus:boolean,dt:number){
  const power=Math.min(1,Math.max(0,((p.damage??0)-.268)*1.367))
  const fraction=(fractions.get(p.id)??0)+(5.3+power*13.9)*dt
  fractions.set(p.id,fraction%1)
  const s=sin(p.yaw),c=cos(p.yaw)
  for(let i=0;i<min(3,Math.floor(fraction));i++){
   const gas=list[cursor++%n]
   gas.rubber=gas.flame=false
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
 // Share the plume buffer with the radiator. Emit paired puffs from the
 // contact patches, with a much shorter and hotter core during ignition.
 let carry=0
 function tyres(p:VehiclePose,spec:VehicleSpec,slip:number,burning:boolean,dt:number){
  if(slip<.035||!(dt>0))return
  const s=sin(p.yaw),c=cos(p.yaw)
  carry+=min(.1,dt)*slip*33
  const pairs=Math.floor(carry)
  carry-=pairs
  for(let i=0;i<pairs;i++)for(let side=-1;side<=1;side+=2){
   const back=-spec.wheelbase*.5-p.speed*dt*i/pairs
   for(let j=0;j<(burning?3:1);j++){
    const gas=list[cursor++%n],flame=j>0
    const offset=side*(spec.track*.5+.068+rand()*.122)
    const along=back-rand()*.26
    gas.x=p.x+s*along+c*offset
    gas.z=p.z+c*along-s*offset
    gas.y=p.y+.093+rand()*.133
    const f=p.speed*(flame?.73:.21)-rand()*.58
    const lateral=side*rand()*(flame?.44:1.26)
    gas.vx=s*f+c*lateral;gas.vz=c*f-s*lateral
    gas.age=0;gas.life=flame?.197+rand()*.181:1.36+rand()*.721
    gas.phase=rand()*6.28;gas.power=burning?.88:.26
    gas.rubber=true;gas.flame=flame
   }
  }
 }
 function landing(p:VehiclePose,spec:VehicleSpec,force:number,soil:boolean){
  const s=sin(p.yaw),c=cos(p.yaw),energy=min(1,force/9);
  // A pair of low, broad contact plumes, one per tyre. Reuse the
  // radiator pool and keep the dust below the cockpit on tarmac.
  for(const a of [-1,1])for(const b of [-1,1]){
   const back=a*spec.wheelbase*.5,side=b*spec.track*.5
   for(let j=0;j<(soil?6:2);j++){
    const gas=list[cursor++%n]
    gas.rubber=true;gas.flame=false;gas.power=soil?.46:.19
    gas.age=0;gas.phase=rand()*6.28;gas.life=(soil?.84:.37)*energy*(.74+rand()*.45)
    gas.x=p.x+s*back+c*side;gas.y=p.y+.067;gas.z=p.z+c*back-s*side
    const across=b*(.68+rand()*1.23)*energy,along=.15*p.speed
    gas.vx=c*across+s*along;gas.vz=c*along-s*across
   }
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
   p.y+=dt*(p.flame?1.69+.38*cos(phase):.51+.52*k+.41*sin(phase+2.95)+.086*progress)
   p.vx*=exp(-dt*2.7);p.vz*=exp(-dt*2.7)
   const radius=p.flame?.219*(1-.63*progress):p.rubber?.187+progress*.957:(.123+progress*.523)*(1+k*.411)
   const opacity=(p.flame?3.5:p.rubber?.624:.177+.463*k)*(1-progress)**1.39
   const value=(.554-.516*k)*(1+.114*cos(p.phase))
   parcel.setXYZW(count,p.x,p.y,p.z,radius)
   if(p.flame)optics.setXYZW(count,24*(1-progress),3.7*(1-progress)**3,.034,opacity)
   else optics.setXYZW(count,value,value*1.04,value*1.088,opacity)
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
  fractions.clear();carry=exhaustCarry=0
 }
 return {tick,smoke,exhaust,tyres,hit,landing,clear,dispose(){
  clear();engine.removeFromParent();chips.removeFromParent()
  cloud.dispose();chip.dispose();enamel.dispose();chips.dispose();geo.dispose();plane.dispose()
 }}
}
