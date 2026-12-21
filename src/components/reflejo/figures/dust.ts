import {waterAt} from '../geography'
import * as T from 'three'
import {clamp,sea,type Ground} from '../ground'
import {particles,type Climate} from './particulate'
import type {contacts} from './contacts'

const capacity=164
const {cos,sin,exp,max,min}=Math

function fleck(){
 return {p:new T.Vector3(),v:new T.Vector3(),age:0,life:0,r:0,alpha:0,color:new T.Color(),
  seed:0,owner:-1,bound:false,mote:false,wind:0,burden:0,depth:0,size:0}
}

/** A pool of mineral suspensions and the brighter granular fines above it.
 * One draw, sorted in camera space. Opaque solids test against scene depth;
 * probes for the denser cloud centres use the same contact grid as debris. */
export function dust(scene:T.Scene,ground:Ground,trace:ReturnType<typeof contacts>,climate?:Climate){
 const motes=Array.from({length:capacity},fleck)
 const geometry=new T.InstancedBufferGeometry()
 const shape=new T.PlaneGeometry(1,1)
 geometry.setAttribute('position',shape.getAttribute('position'))
 geometry.setIndex(shape.index)
 geometry.instanceCount=0
 geometry.setDrawRange(0,0)
 const pivot=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const load=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const grain=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('pivot',pivot)
 geometry.setAttribute('load',load)
 geometry.setAttribute('grain',grain)
 const surface=particles(climate)
 const cloud=new T.Mesh(geometry,surface.mat)
 cloud.frustumCulled=false
 cloud.name='Polvo mineral'
 cloud.visible=false
 cloud.renderOrder=2
 cloud.userData.fracture=true
 cloud.receiveShadow=true
 scene.add(cloud)
 let cursor=0,last=-1,volume=0
 const warm=new T.Color('#dac6a8')
 const active:ReturnType<typeof fleck>[]=[]
 const before=new T.Vector3()
 const eye=new T.Vector3(),rotation=new T.Quaternion(),offset=new T.Vector3()

 // Transparent instances from one plume eventually interleave with other
 // plumes, so draw farthest first. The list is tiny and already allocated.
 const sortFarFirst=(a:ReturnType<typeof fleck>,b:ReturnType<typeof fleck>)=>b.depth-a.depth
 function stage(camera?:T.Camera){
  if(camera){
    camera.getWorldPosition(eye)
    camera.getWorldQuaternion(rotation).invert()
  }
  let kept=0
  for(const m of active){
    const age=clamp(m.age/m.life,0,1)
    const radius=m.mote?m.r:m.r*(.156+1.348*Math.sqrt(age))
    m.size=radius
    if(camera){
      offset.subVectors(m.p,eye).applyQuaternion(rotation)
      const depth=-offset.z
      if(depth<.115||depth>88)continue
      const matrix=camera.projectionMatrix.elements
      if(Math.abs(offset.x)*matrix[0]>depth+radius*matrix[0]||
         Math.abs(offset.y)*matrix[5]>depth+radius*matrix[5])continue
      m.depth=depth
    }
    active[kept++]=m
  }
  active.length=kept
  if(camera)active.sort(sortFarFirst)
  // Limit projected transparent coverage when the tool is used at point
  // blank range. Reduce redundant overlapping volumes before rasterisation.
  let occupied=0
  let n=0
  for(let i=0;i<active.length;i++){
    const m=active[i]
    const age=m.age/m.life
    const radius=m.size
    const transmission=m.alpha*(1-age)**1.318*min(1,age*(m.mote?31:18))
    if(camera){
      const size=Math.min(.56,radius/m.depth)
      if(!m.mote&&occupied>1.39&&size>.14)continue
      occupied+=size*size
    }
    pivot.setXYZ(n,m.p.x,m.p.y,m.p.z)
    load.setXYZW(n,m.color.r,m.color.g,m.color.b,m.mote?1:0)
    grain.setXYZW(n++,radius,transmission,age,m.seed)
  }
  active.length=n
  pivot.needsUpdate=load.needsUpdate=grain.needsUpdate=true
 }
 return {
  puff(center:T.Vector3,energy:number,tone:T.Color,time:number,strength:number,owner=-1,contact=false){
    if(strength<.17||(center.y<sea&&waterAt(center.x,center.z)))return
    if(time-last>.035||time<last){volume=0;last=time}
    if(volume>=46)return
    const rain=climate?.wet.value??0
    const source=ground.pieces[owner]
    const size=source?Math.cbrt(source.part.h*source.part.w*source.part.d):1
    const mass=clamp(.373+size*.721,.39,1.3)*(contact?.69:1)
    const count=Math.floor(3+strength*energy*11*mass)
    const n=min(46-volume,count)
    volume+=n
    for(let i=0;i<n;i++){
      const index=cursor++,m=motes[index%capacity],phase=(index+1)*2.39996323
      const u=.5+.5*sin(phase*3.1)
      const r=(.038+.264*energy*u)*mass
      const mote=i>0&&index%3===0
      m.owner=owner
      m.bound=!!source?.dead
      m.seed=phase%9
      m.wind=phase
      m.mote=mote
      m.burden=.28+.73*u
      m.p.set(center.x+r*cos(phase),center.y+.037,center.z+r*sin(phase))
      const speed=(.74+1.78*energy)*(.7+.694*u)*(mote?1.52:1)
      m.v.set(cos(phase)*speed,(contact?.51:.286)+u*(mote?2.456:1.393),sin(phase)*speed)
      m.age=0
      m.life=(mote?.93+.74*u:1.315+strength*1.12+u*.823)*(1.-rain*.49)*(contact?.617:1.)
      m.r=mote?.0039+u*.0086:(.311+u*.521)*(.597+energy*.82)*mass
      m.alpha=(mote?1.94:strength*(.351+.613*energy)*mass)*(1-rain*.551)
      m.color.copy(tone).lerp(warm,.354+u*.134)
    }
  },
  update(dt:number,time:number,camera?:T.Camera){
    const rain=climate?.wet.value??0
    active.length=0
    const h=clamp(dt,0,.114)
    for(let i=0;i<capacity;i++){
      const m=motes[i]
      if(m.age>=m.life)continue
      m.age+=dt
      if(m.bound&&!ground.pieces[m.owner]?.dead)m.life=min(m.life,m.age+.24)
      if(m.age>=m.life)continue
      const u=m.age/m.life
      const drag=m.mote?1.47:2.73
      const attenuation=exp(-h*drag)
      const integral=(1-attenuation)/drag
      const tone=m.wind+time*1.773
      const fx=(.577+.611*cos(tone))*(1.+rain)
      const fy=m.mote?-3.624-m.burden*1.17:.879-u*(1.68+m.burden)-rain*1.91
      const fz=.226*sin(tone)
      before.copy(m.p)
      m.p.addScaledVector(m.v,integral)
      const accel=(h-integral)/drag
      m.p.x+=fx*accel;m.p.y+=fy*accel;m.p.z+=fz*accel
      m.v.multiplyScalar(attenuation)
      m.v.x+=fx*integral;m.v.y+=fy*integral;m.v.z+=fz*integral
      const base=trace(m.owner,before,m.p,m.v,.053,.021,.051)
      if(m.p.y<=base+.018){
        m.p.y=base+.018
        m.v.y=max(.061,m.v.y)
        if(m.mote)m.life=min(m.life,m.age+.073)
      }
      if(m.p.y<sea&&waterAt(m.p.x,m.p.z)){m.life=0;continue}
      active.push(m)
    }
    if(active.length)stage(camera)
    cloud.visible=active.length>0
    geometry.instanceCount=active.length
    geometry.setDrawRange(0,active.length?6:0)
  },
  clear(){
    for(const m of motes)m.life=0
    active.length=0
    cloud.visible=false;geometry.setDrawRange(0,0);geometry.instanceCount=0;cursor=volume=0;last=-1
  },
  dispose(){
    cloud.removeFromParent()
    geometry.dispose();surface.dispose()
    active.length=0
  }
 }
}
