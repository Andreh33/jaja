import * as T from 'three'
import {waterAt} from '../geography'
import {clamp,sea,type Ground} from '../ground'
import {plumeMaterial} from './dust/cloud'

const {sin,cos,min,max,sqrt,exp,abs}=Math
const mass=0,veil=1,grain=2
const parcel=()=>({
 p:new T.Vector3(),v:new T.Vector3(),color:new T.Color(),depth:0,
 seed:0,age:0,life:0,radius:0,size:0,allowance:0,aspect:0,opacity:0,load:0,kind:0,floor:0,born:false
})
type Parcel=ReturnType<typeof parcel>
type Light={wet:T.IUniform<number>;sunset:T.IUniform<number>}
const sort=(a:Parcel,b:Parcel)=>b.depth-a.depth

/** Dense ground currents, lofted fine powder and short ballistic grains.
 * Separate ring buffers keep repeated footings falling in quick succession
 * from erasing every older suspension. Each frame submits one depth-sorted draw. */
export function collapseDust(scene:T.Scene,ground:Ground,lighting:Light){
 const mobile=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches
 const capacities=mobile?[49,31,42]:[91,56,84]
 const offsets=[0,capacities[0],capacities[0]+capacities[1]]
 const cursors=[0,0,0]
 const size=offsets[2]+capacities[2]
 const pool=Array.from({length:size},parcel)
 const order:Parcel[]=[]
 const geometry=new T.InstancedBufferGeometry()
 geometry.setIndex([0,2,1,1,2,3])
 geometry.setAttribute('position',new T.Float32BufferAttribute([-.5,.5,0,.5,.5,0,-.5,-.5,0,.5,-.5,0],3))
 function attribute(name:string){
  const a=new T.InstancedBufferAttribute(new Float32Array(size*4),4)
  a.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(name,a)
  return a
 }
 const spot=attribute('parcel'),optics=attribute('optics'),flow=attribute('flow')
 geometry.setDrawRange(0,0)
 geometry.instanceCount=0
 const cloud=plumeMaterial(lighting)
 const mesh=new T.Mesh(geometry,cloud.material)
 mesh.name='Derrumbe · polvo suspendido'
 mesh.userData.fracture=true
 mesh.frustumCulled=false
 mesh.receiveShadow=true
 mesh.renderOrder=3
 mesh.visible=true
 scene.add(mesh)
 const tint=new T.Color(),limestone=new T.Color('#d7c6ae'),light=new T.Color('#eedfc7')
 const eye=new T.Vector3(),local=new T.Vector3(),rotation=new T.Quaternion()
 let clock=0,volume=0,epoch=-1,last=0,serial=0,warm=true
 function floor(x:number,z:number,y:number){
  const base=ground.floor(x,z,y)
  return ground.surfaceHeight(x,z,base)
 }
 function emit(at:T.Vector3,energy:number,color:string,landed:boolean){
  if(energy<=.04||!Number.isFinite(energy)||at.y<sea&&waterAt(at.x,at.z))return
  if(clock-epoch>.073||epoch<0){epoch=clock;volume=0}
  const budget=mobile?35:61
  if(volume>=budget)return
  const wet=lighting.wet.value
  const force=clamp(energy,.12,2.4)
  const scale=sqrt(force)
  const origin=landed?ground.footHeight(at.x,at.z,at.y):floor(at.x,at.z,at.y)
  const near=landed||at.y-origin<.37
  const vertical=near?max(origin+.057,min(at.y,origin+.294)):at.y
  const seed=serial++*7.913
  tint.set(color)
  const first=near?1:.76
  const amount=mobile?.72:1
  const count=min(budget-volume,Math.ceil(amount*(near&&volume>0?11:9+14*scale)*first))
  volume+=count
  for(let n=0;n<count;n++){
   const k=n%6===1||n%6===4?grain:n%6===2||n%6===5?veil:mass
   // Rain binds the fine powder first. Preserve the cadence, positions
   // and number of heavy pieces for the same impact on a wet street.
   if(k===veil&&wet>0&&.5+.5*cos(seed+n*7.31)<wet*.88)continue
   const m=pool[offsets[k]+cursors[k]]
   cursors[k]=(cursors[k]+1)%capacities[k]
   const phase=seed+n*2.39996323
   const a=.5+.5*sin(phase*3.47+2)
   const b=.5+.5*sin(phase*7.777+.73)
   const c=.5+.5*cos(phase*13.72+6.9)
   const r=(.022+.346*b)*scale
   const push=scale*(k===mass?3.7+4.92*a:k===grain?2.54+4.3*c:1.32+2.42*b)
   const rise=near?(k===grain?1.77+2.44*a:.59+1.68*c)*(k===veil?1.34:1):-.79-1.6*c
   m.p.set(at.x+cos(phase)*r,vertical+(k===veil?.237:.071)*a,at.z+sin(phase)*r)
   m.v.set(cos(phase)*push,rise*scale,sin(phase)*push)
   m.floor=origin
   m.seed=phase%11.2
   m.kind=k
   m.load=a
   m.age=n===0?0:-b*(k===veil?.211:.089)
   m.born=near
   m.life=(k===grain?.53+.82*a:k===mass?3.79+1.92*c+force*.517:8.16+1.37*b+force*1.18)*(1-wet*.517)
   m.radius=k===grain?.003+.011*b:(.929+.894*c)*(.58+.761*scale)*(k===veil?1.55:1)
   m.opacity=(k===mass?2.31+.616*scale:k===grain?1.9:.961+.367*force)*(1-wet*.516)
   m.color.copy(tint).lerp(limestone,k===grain?.327:.59+.151*a).lerp(light,.044+.126*c)
  }
  last=clock+12.8
 }

 function update(dt:number,time:number,camera:T.Camera){
  if(warm&&clock===0&&dt===0){warm=false;return}
  warm=false
  clock+=max(0,dt)
  if(clock>last){mesh.visible=false;geometry.instanceCount=0;geometry.setDrawRange(0,0);return}
  const wet=lighting.wet.value
  const h=clamp(dt,0,.096)
  const projection=camera.projectionMatrix.elements
  camera.getWorldPosition(eye)
  camera.getWorldQuaternion(rotation).invert()
  order.length=0
  for(const m of pool){
   if(m.life<=0)continue
   m.age+=dt
   if(m.age<0)continue
   if(m.age>=m.life){m.life=0;continue}
   const age=m.age/m.life
   const grit=m.kind===grain,fine=m.kind===veil
   const rate=grit?1.327:fine?1.391:2.087
   const damp=exp(-h*rate)
   const move=(1-damp)/rate
   const swirl=m.seed+time*(fine?.814:2.211)
   const dx=.21+.417*sin(swirl)+.124*wet
   const dz=.097+.287*cos(swirl*.813)
   const weight=grit?-8.97:m.born?
    (fine?.268+.172*sin(swirl)-age*.336:1.31*exp(-((m.age-.924)**2)*4.37)-.403)-wet*.41
    :-1.372-.637*m.load
   m.p.addScaledVector(m.v,move)
   const drift=(h-move)/rate
   m.p.x+=dx*drift;m.p.z+=dz*drift;m.p.y+=weight*drift
   m.v.multiplyScalar(damp)
   m.v.x+=dx*move;m.v.z+=dz*move;m.v.y+=weight*move
   if(grit||!fine||m.age<1.53){
    const level=floor(m.p.x,m.p.z,m.p.y)
    m.floor=m.floor>level+.23?ground.footHeight(m.p.x,m.p.z,m.floor):level
   }
   if(m.p.y<=m.floor+.061){
    if(grit){m.life=0;continue}
    m.p.y=m.floor+.061
    m.v.y=max(.082,-.114*m.v.y)
    m.born=true
   }
   if(m.p.y<sea&&waterAt(m.p.x,m.p.z)){m.life=0;continue}
   const t=m.age
   m.aspect=grit?1.1:fine?.653+.191*age:(m.born?.294+(.188+.092*m.load)*(1-exp(-t*1.61)):.64)
   const radius=grit?m.radius:m.radius*(.417+.856*(1-exp(-t*(fine?1.21:2.147)))+.463*age)
   local.subVectors(m.p,eye).applyQuaternion(rotation)
   const depth=-local.z
   if(depth<.259||depth>88||abs(local.x)*projection[0]>depth+radius*projection[0]||
    abs(local.y)*projection[5]>depth+radius*projection[5])continue
   m.depth=depth
   m.size=grit?max(radius,depth*.00183):min(radius,depth*.559)
   order.push(m)
  }
  order.sort(sort)
  // Budget from the viewer outward, then blend in depth order. Reserve
  // a fraction for each layer so near-camera dust never erases the other.
  let count=0,coveredLow=0,coveredHigh=0
  const coverage=mobile?1.73:3.22
  for(let i=order.length-1;i>=0;i--){
   const m=order[i]
   const relative=m.size/m.depth
   const area=min(1,relative*projection[0])*min(1,relative*m.aspect*projection[5])
   const remaining=m.kind===mass?coverage*.59-coveredLow:coverage*.41-coveredHigh
   const fresh=min(1,m.age*(m.kind===veil?3.25:14.92))
   const present=1-sqrt(m.age/m.life)*.38
   const room=m.kind===grain?1:clamp(remaining/max(.001,area),0,1)*fresh*present
   m.allowance=room
   if(m.kind===mass)coveredLow+=area*room
   if(m.kind===veil)coveredHigh+=area*room
  }
  for(const m of order){
   const allowance=m.allowance
   if(allowance<.022)continue
   const age=m.age/m.life
   const fadeIn=min(1,m.age*(m.kind===veil?3.25:14.92))
   const fadeOut=(1-age)**(m.kind===veil?.73:1.09)
   const density=m.opacity*fadeIn*fadeOut*allowance
   spot.setXYZW(count,m.p.x,m.p.y,m.p.z,m.size)
   optics.setXYZW(count,m.color.r,m.color.g,m.color.b,density)
   flow.setXYZW(count++,m.aspect,age,m.seed,m.floor)
  }
  mesh.visible=count>0
  geometry.instanceCount=count
  geometry.setDrawRange(0,count?6:0)
  if(count)spot.needsUpdate=flow.needsUpdate=optics.needsUpdate=true
 }

 function clear(){
  mesh.visible=false
  geometry.setDrawRange(0,0);geometry.instanceCount=0
  for(const m of pool)m.life=0
  cursors.fill(0);order.length=0
  last=clock=serial=volume=0;epoch=-1
 }
 return {emit,update,clear,prime(){mesh.visible=true},dispose(){
  clear()
  mesh.removeFromParent()
  geometry.dispose()
  cloud.dispose()
 }}
}
