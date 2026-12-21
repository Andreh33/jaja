import {waterAt} from '../geography'
import * as T from 'three'
import {clamp,sea,type Ground,type Piece} from '../ground'
import {recipes,type Fracture} from './fracture'
import type {contacts} from './contacts'

const {cos,sin,abs,min,max}=Math
const TAU=Math.PI*2
const limit=384
function speck(){
 return {
   age:0,duration:0,owner:-1,watchesRepair:false,
   position:new T.Vector3(),velocity:new T.Vector3(),scale:new T.Vector3(),
   angle:new T.Euler(),tumble:new T.Vector3(),color:new T.Color(),origin:new T.Vector3(),
   floor:0,bright:false,resting:false,skip:.2,deck:0,revision:0,carrier:false
 }
}

/** Small-scale spall from the exposed core. Asymmetric triangular prisms all share one batch.
 * A narrow wooden fibre and a flake of tile use different axes of the same low-poly template. */
export function chips(scene:T.Scene,g:Ground,trace:ReturnType<typeof contacts>){
 const vertices=[
  [-.57,-.39,.46],[.52,-.41,.11],[.09,-.36,-.62],
  [-.47,.31,.29],[.22,.15,.13],[.04,.46,-.26]
 ]
 const triangles=[
  0,2,1, 3,4,5,
  0,1,4, 0,4,3,
  1,2,5, 1,5,4,
  2,0,3, 2,3,5
 ]
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(triangles.flatMap(i=>vertices[i]),3))
 geometry.computeVertexNormals()
 const material=new T.MeshStandardMaterial({roughness:.71,metalness:.157})
 const mesh=new T.InstancedMesh(geometry,material,limit)
 mesh.name='Esquirlas'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.setColorAt(0,new T.Color())
 mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
 mesh.count=0
 mesh.visible=false
 mesh.frustumCulled=false
 mesh.receiveShadow=true
 scene.add(mesh)

 const pieces=Array.from({length:limit},speck)
 const previous=new T.Vector3()
 const rotation=new T.Quaternion(),m=new T.Matrix4(),tint=new T.Color(),size=new T.Vector3()
 let cursor=0,last=-1,quota=0
 function spray(block:Piece,cells:Fracture[],at:T.Vector3,q:T.Quaternion,point:T.Vector3,power:number,clock:number){
  const {surface,color}=block.part
  if(!cells.length||surface==='cloth'||surface==='plant'||surface==='rubber')return
  if(clock-last>.041){last=clock;quota=0}
  const translucent=surface==='glass'||surface==='light'
  const metal=surface==='steel'||surface==='gold'
  const maxCount=min(max(2,Math.round(cells.length*(.8+1.23*power)*(metal?.31:1))),152-quota)
  quota+=maxCount
  const recipe=recipes[surface]
  const wood=surface==='wood'
  const core=tint.setHex(recipe.core)
  for(let i=0;i<maxCount;i++){
   const j=cursor++%limit,p=pieces[j]
   const cell=cells[i%cells.length],corner=cell.polygon[(j+i)%cell.polygon.length]
   p.position.set(
    cell.center.x+corner.x*.97,
    cell.center.y+corner.y*.97,
    cell.depth*.46*(j%2?1:-1)
   ).applyQuaternion(q).add(at)
   p.position.y=max(g.floor(p.position.x,p.position.z,p.position.y)+.032,p.position.y)
   const phase=2.39996323*j+block.id*.73
   const rand=.5+.5*sin(j*91.83+block.id*3.1)
   const r=.021+(.036+.071*power)*rand
   p.color.set(color).lerp(core,.42+rand*.36).multiplyScalar(.52+rand*.85)
   p.scale.set(wood?r*2.7:r,translucent?r*.098:wood?r*.25:r*.46,r*(wood?.34:.95-rand*.23))
   p.origin.copy(at)
   p.watchesRepair=block.dead
   p.owner=block.id
   p.resting=false;p.carrier=false
   p.skip=recipe.bounce
   p.bright=translucent||metal
   p.age=0
   p.duration=1.35+rand*1.93+(p.bright?.47:0)
   p.angle.set(phase,phase*1.32,phase*.82)
   p.tumble.set(cos(phase)*17,sin(phase*1.34)*24,cos(phase*1.54)*21)
   p.velocity.copy(p.position).sub(point).normalize()
   p.velocity.x+=.66*cos(phase)
   p.velocity.z+=.66*sin(phase)
   p.velocity.y+=.19+.86*rand
   p.velocity.multiplyScalar((2.26+power*4.9)*(.66+abs(sin(phase*6.912))*.61))
   p.floor=g.floor(p.position.x,p.position.z,p.position.y)
  }
 }

 function update(dt:number,time:number){
  mesh.count=0
  const steps=clamp(Math.ceil(dt*37),1,4)
  const h=min(dt,.103)/steps
  const drag=Math.exp(-1.03*h)
  for(let i=0;i<limit;i++){
   const p=pieces[i]
   if(p.age>=p.duration)continue
   p.age+=dt
   if(p.age>=p.duration)continue
   const {position,velocity,angle,tumble,scale}=p
   if(p.watchesRepair&&!g.pieces[p.owner]?.dead){
     p.duration=min(p.duration,p.age+.23)
     position.lerp(p.origin,1-Math.exp(-dt*11))
   }else if(!p.resting||p.revision!==g.revision||p.deck!==g.opening||p.carrier){
    p.resting=false
    for(let n=0;n<steps&&!p.resting;n++){
     previous.copy(position)
     velocity.y-=h*15.3
     velocity.multiplyScalar(drag)
     position.addScaledVector(velocity,h)
     angle.x+=h*tumble.x;angle.y+=h*tumble.y;angle.z+=h*tumble.z
     const floor=g.floor(position.x,position.z,position.y)
     if(floor<sea&&position.y<sea&&waterAt(position.x,position.z)){p.age=p.duration;break}
     p.floor=trace(p.owner,previous,position,velocity,scale.x,.5*scale.y,p.skip)
     if(position.y<=p.floor+scale.y*.5&&velocity.y<0){
       position.y=p.floor+scale.y*.5
       velocity.y=-velocity.y*p.skip
       velocity.x*=.57;velocity.z*=.57
       tumble.multiplyScalar(.57)
       if(velocity.y<.68){
         p.resting=true
         p.revision=g.revision;p.deck=g.opening
         const part=g.pieces[trace.support]?.part
         p.carrier=!!(part&&(part.automobile||part.motion||part.lift||part.hook||part.carrier!==undefined))
         velocity.setScalar(0)
         tumble.setScalar(0)
         angle.x=0;angle.z=0;angle.y%=TAU
       }
     }
    }
   }
   if(p.age>=p.duration)continue
   const fade=clamp((p.duration-p.age)/.37,0,1)
   size.copy(scale).multiplyScalar(max(.001,fade))
   if(p.resting&&(!p.watchesRepair||g.pieces[p.owner]?.dead))position.y=p.floor+size.y*.5
   tint.copy(p.color)
   if(p.bright&&!p.resting){
    const flash=max(0,cos(i*13.72+time*19.1))**12
    tint.multiplyScalar(.91+flash*2.2)
   }
   rotation.setFromEuler(angle)
   mesh.setMatrixAt(mesh.count,m.compose(position,rotation,size))
   mesh.setColorAt(mesh.count++,tint)
  }
  mesh.visible=mesh.count>0
  if(mesh.visible){mesh.instanceColor!.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true}
 }

 return {spray,update,clear(){
    for(const p of pieces)p.duration=0
    cursor=quota=mesh.count=0
    last=-1
    mesh.visible=false
 },dispose(){
   mesh.removeFromParent()
   mesh.dispose();geometry.dispose();material.dispose()
 }}
}
