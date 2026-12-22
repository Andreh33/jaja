import {driverDoors} from './hinges'
import {coachFinish,surfaceCodes} from './lacquer'
import {tyreContact} from './track'
import {radial} from './tread'
import * as T from 'three'
import {silhouette} from './distance'
import {pieceAt,type Ground,type Piece} from '../ground'
import type {Part,Surface} from '../city/types'

type Shape=NonNullable<Part['shape']>
type Channels=readonly [number,number,number,number]
type Host={
 scene:T.Scene
 ground:Ground
 baseShape(shape:Shape):T.BufferGeometry
 inlay:T.Material
 mat:T.Material
 crystal:T.Material
 finish:Record<Surface,Channels>
 surface(part:Part):Channels
 reflectionLayer:number
 probe?:T.CubeTexture
 lumen?:T.Texture
 lettering?(owner:Piece,matrix?:T.Matrix4):void
}
type Instance={owner:Piece;part:Part;bind:T.Matrix4}
type Address={batch:T.InstancedMesh;index:number;bind:T.Matrix4}
function parkedOnly(part:Part){
 return part.group?.startsWith('ticket-')||part.shape==='moto-stand'||part.shape==='helmet-road'
}

/** Keep all trim in the frame of the physical part that carries it.
 * A wheel, hubcap and spokes follow a single transform even when thrown,
 * and a chassis never shares a mutable GPU slot with a shop façade. */
export function cars(host:Host){
 const {scene,ground,baseShape,inlay,mat,crystal,finish,surface,reflectionLayer}=host
 const doors=driverDoors(host.lettering)
 const finishSet=coachFinish(crystal,host.probe,host.lumen)
 const indicators=new Map<number,{state:T.InstancedBufferAttribute;dash:boolean}[]>()
 const coatings=new Map<number,T.InstancedBufferAttribute[]>()
 const occupied=new Set<number>()
 const tickets=new Map<number,{piece:Piece;last?:T.Matrix4}[]>()
 const fleet=new Map<number,Piece[]>()
 const addresses=new Map<number,Address[]>()
 const groups:{chassis:Piece;near:T.Group;detail:T.Group;mid:T.Group;far:T.Group;distant:boolean;medium:boolean}[]=[]
 const frames=new Map<Shape,T.BufferGeometry>()
 const mediumShapes=new Map<Shape,T.BufferGeometry>()
 const distantShapes=new Map<Shape,T.BufferGeometry>()
 const geometries=new Set<T.BufferGeometry>()
 const batches:T.InstancedMesh[]=[]
 const parked=new T.Matrix4().makeScale(.00001,.00001,.00001).setPosition(0,-510,0)
 const transform=new T.Matrix4()
 const origin=new T.Vector3()
 let rubber:ReturnType<typeof radial>
 for(const piece of ground.pieces){
  if(piece.part.traffic!==undefined)continue // Independently modelled street fleet.
  const id=piece.part.automobile?piece.id:piece.part.carrier
  if(id===undefined)continue
  if(parkedOnly(piece.part)){
   if(!tickets.has(id))tickets.set(id,[])
   tickets.get(id)!.push({piece})
  }
  if(!fleet.has(id))fleet.set(id,[])
  fleet.get(id)!.push(piece)
 }
 function shapeBuffer(shape:Shape,part:Part,distant:boolean,medium:boolean){
  let original=frames.get(shape)
  if(!original){
   original=baseShape(shape)
   surfaceCodes(original,shape)
   frames.set(shape,original)
   geometries.add(original)
  }
  if(distant||medium){
   const cache=medium?mediumShapes:distantShapes
   if(!cache.has(shape)){
    const simple=silhouette(part,original,medium)??original
    cache.set(shape,simple)
    geometries.add(simple)
   }
   original=cache.get(shape)!
  }
  // The immutable vertex and index buffers are shared across the fleet.
  // Per-instance arrays belong to the batch and are never reused for LOD.
  const geometry=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(original.attributes))geometry.setAttribute(name,attr)
  if(original.index)geometry.setIndex(original.index)
  if(original.userData.partition)geometry.userData.partition=original.userData.partition
  geometries.add(geometry)
  return geometry
 }
 const tyres=ground.pieces.filter(o=>o.part.carrier!==undefined&&o.part.shape==='tyre')
 const contact=tyreContact(scene,ground,tyres)
 function rig(root:T.Group,pieces:Piece[],distant=false,medium=false){
  const groups=new Map<string,Instance[]>()
  const chassis=pieces.find(o=>o.part.automobile)
  const levelTyre=pieces.find(o=>o.part.shape==='tyre'||o.part.shape==='moto-wheel')
  const road=levelTyre?levelTyre.part.y-levelTyre.part.w*.5:0
  const toLocal=chassis?new T.Matrix4().makeRotationY(chassis.part.ry??0).setPosition(chassis.part.x,road,chassis.part.z).invert():undefined
  let split:ReturnType<typeof doors.define>|undefined
  if(chassis?.part.automobile&&chassis.part.automobile!=='motorcycle'&&!distant&&!medium){
   const {x,z,ry=0,automobile}=chassis.part
   const logo=pieces.find(o=>o.part.brand==='autoescuela-agora'&&o.part.w===.983)
   const tyre=pieces.find(o=>o.part.shape==='tyre')
   const level=tyre?tyre.part.y-tyre.part.w*.5:0
   split=doors.define(chassis.id,automobile,x,level,z,ry,logo)
  }
  function add(owner:Piece,part:Part,bind:T.Matrix4){
   if(part.decal&&part.d<.005)return
   if((distant||medium)&&part.shape?.startsWith('caliper-'))return
   if((medium||distant)&&part.shape?.startsWith('rearview-'))return
   if(distant&&owner.part!==part&&part.shape!=='golf-wrap'&&!part.shape?.startsWith('alloy-'))return
   const glass=part.surface==='glass'&&!part.opaque
   const key=(glass?'glass-':'')+(part.shape??'box')
   if(!groups.has(key))groups.set(key,[])
   groups.get(key)!.push({owner,part,bind})
  }
  for(const owner of pieces){
   add(owner,owner.part,new T.Matrix4())
   if(distant&&!owner.part.automobile&&owner.part.shape!=='alloy')continue
   for(const extra of owner.part.extra??[]){
    const bind=pieceAt(extra,-1).matrix.premultiply(owner.inverse)
    add(owner,extra,bind)
   }
  }
  for(const [key,items] of groups){
   const shape=items[0].part.shape??'box'
   const glass=key.startsWith('glass-')
   const g=shapeBuffer(shape,items[0].part,distant,medium)
   split?.(g,items[0].part)
   const n=items.length
   const finishes=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
   const info=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
   const block=new T.InstancedBufferAttribute(new Float32Array(n),1)
   g.setAttribute('finish',finishes)
   g.setAttribute('materialInfo',info)
   g.setAttribute('block',block)
   let coating=glass?crystal:g.hasAttribute('color')?inlay:mat
   if(g.hasAttribute('motor')){
    if(chassis&&toLocal&&!g.hasAttribute('display')){
     const weld=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
     weld.setUsage(T.DynamicDrawUsage)
     g.setAttribute('weld',weld)
     if(!coatings.has(chassis.id))coatings.set(chassis.id,[])
     coatings.get(chassis.id)!.push(weld)
     for(let i=0;i<items.length;i++){
      const part=items[i].part
      origin.set(part.x,part.y,part.z).applyMatrix4(toLocal)
      weld.setXYZW(i,origin.x,origin.y,origin.z,0)
     }
    }
    if(glass)coating=finishSet.glass
    else{
     const state=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
     state.setUsage(T.DynamicDrawUsage)
     g.setAttribute('signals',state)
     const id=pieces[0].part.carrier??pieces[0].id
     if(!indicators.has(id))indicators.set(id,[])
     indicators.get(id)!.push({state,dash:g.hasAttribute('display')})
     coating=g.hasAttribute('display')?finishSet.dash:finishSet.jacket
    }
   }
   if(!distant&&shape==='tyre'){
    const pressure=new T.InstancedBufferAttribute(new Float32Array(n),1)
    pressure.setUsage(T.DynamicDrawUsage)
    for(let i=0;i<items.length;i++){
     const {owner}=items[i]
     pressure.setX(i,contact?.stamp(owner,owner.dead?undefined:owner.matrix)??0)
    }
    g.setAttribute('pressure',pressure)
    rubber??=radial(mat)
    if(rubber)coating=rubber.material
   }
   const mesh=new T.InstancedMesh(g,coating,n)
   mesh.name=key
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   const coatingLayer=shape.startsWith('alloy-')||shape.startsWith('helm-')||shape.startsWith('caliper-')
   mesh.castShadow=!glass&&!coatingLayer
   mesh.receiveShadow=true
   if(!glass)mesh.layers.enable(reflectionLayer)
   batches.push(mesh)
   for(let index=0;index<n;index++){
    const {owner,part,bind}=items[index]
    const paint=part.map==='esmalte'?[.219,.405,13,0] as const:finish[part.surface]
    finishes.setXYZW(index,...paint)
    info.setXYZW(index,...surface(part))
    block.setX(index,shape==='box'?1:0)
    mesh.setColorAt(index,new T.Color(part.color))
    mesh.setMatrixAt(index,owner.dead?parked:transform.multiplyMatrices(owner.matrix,bind))
    if(!addresses.has(owner.id))addresses.set(owner.id,[])
    addresses.get(owner.id)!.push({batch:mesh,index,bind})
   }
   mesh.computeBoundingSphere()
   root.add(mesh)
  }
 }
 for(const [id,pieces] of fleet){
  const chassis=ground.pieces[id]
  if(!chassis?.part.automobile)continue
  const near=new T.Group(),detail=new T.Group(),mid=new T.Group(),far=new T.Group()
  near.name='Carrocería · '+chassis.part.automobile
  far.name='Silueta · '+chassis.part.automobile
  detail.name='Detalle · '+chassis.part.automobile
  mid.name='Tráfico · '+chassis.part.automobile
  near.add(detail,mid)
  rig(detail,pieces)
  rig(mid,pieces,false,true)
  mid.visible=false
  rig(far,pieces,true)
  far.visible=false
  scene.add(near,far)
  groups.push({chassis,near,detail,mid,far,distant:false,medium:false})
 }
 function update(owner:Piece,matrix?:T.Matrix4){
   const car=owner.part.carrier
   if(car!==undefined&&parkedOnly(owner.part)){
    const sale=tickets.get(car)?.find(p=>p.piece===owner)
    if(sale)sale.last=matrix
    if(occupied.has(car))matrix=parked
   }
   if(owner.part.text)doors.lettering(owner,matrix)
   const pressure=owner.part.shape==='tyre'?contact?.stamp(owner,matrix??(owner.dead?undefined:owner.matrix)):undefined
   const slots=addresses.get(owner.id)
   if(!slots)return
   for(const {batch,index,bind} of slots){
    const value=matrix??(owner.dead?undefined:owner.matrix)
    batch.setMatrixAt(index,value&&value.elements[13]>-400?transform.multiplyMatrices(value,bind):parked)
    batch.instanceMatrix.needsUpdate=true
    if(pressure!==undefined){
     const patch=batch.geometry.getAttribute('pressure')
     if(patch){patch.setX(index,pressure);patch.needsUpdate=true}
    }
    // A held part can leave the authored bounding sphere. Do not lose it
    // from the active view or the shadow map while crossing the street.
    batch.boundingSphere=null
   }
 }
 return {
  update,
  signals(id:number,lights:number,speed:number,driven=false,door=0,damage=0){
   doors.move(id,door)
   const condition=Math.fround(damage)
   for(const panel of coatings.get(id)??[]){
    if(panel.getW(0)===condition)continue
    for(let i=0;i<panel.count;i++)panel.setW(i,condition)
    panel.needsUpdate=true
   }
   if(occupied.has(id)!==driven){
    if(driven)occupied.add(id)
    else occupied.delete(id)
    const stock=tickets.get(id)
    if(stock)for(const card of stock)update(card.piece,card.last)
   }
   const panels=indicators.get(id)
   if(!panels)return
   const driving=lights&1,braking=(lights>>1)&1
   for(const {state:signals,dash} of panels){
    const direction=dash?Math.fround(speed):speed<-.24?-1:0
    const awake=dash&&(driven||Math.abs(speed)>.24)?1:0
    if(signals.getX(0)===driving&&signals.getY(0)===braking&&signals.getZ(0)===direction&&signals.getW(0)===awake)continue
    for(let i=0;i<signals.count;i++)signals.setXYZW(i,driving,braking,direction,awake)
    signals.needsUpdate=true
   }
  },
  prepare(camera:T.PerspectiveCamera){
   for(const car of groups){
    origin.setFromMatrixPosition(car.chassis.matrix)
    const range=car.distant?60:70
    const distance=origin.distanceToSquared(camera.position)
    const close=car.medium?13:17
    car.medium=distance>close*close
    car.distant=distance>range*range
    car.detail.visible=!car.medium
    car.mid.visible=car.medium
    car.near.visible=!car.distant
    car.far.visible=car.distant
   }
  },
  dispose(){
   for(const {near,far} of groups){near.removeFromParent();far.removeFromParent()}
   for(const mesh of batches)mesh.dispose()
   for(const g of geometries)g.dispose()
   rubber?.dispose();contact?.dispose()
   doors.dispose();addresses.clear();coatings.clear();indicators.clear();occupied.clear();tickets.clear();finishSet.dispose()
   frames.clear();mediumShapes.clear();distantShapes.clear()
   groups.length=batches.length=0
   geometries.clear()
   fleet.clear()
  }
 }
}
