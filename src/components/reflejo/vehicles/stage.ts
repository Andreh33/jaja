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
}
type Instance={owner:Piece;part:Part;bind:T.Matrix4}
type Address={batch:T.InstancedMesh;index:number;bind:T.Matrix4}

/** Keep all trim in the frame of the physical part that carries it.
 * A wheel, hubcap and spokes follow a single transform even when thrown,
 * and a chassis never shares a mutable GPU slot with a shop façade. */
export function cars(host:Host){
 const {scene,ground,baseShape,inlay,mat,crystal,finish,surface,reflectionLayer}=host
 const fleet=new Map<number,Piece[]>()
 const addresses=new Map<number,Address[]>()
 const groups:{chassis:Piece;near:T.Group;far:T.Group;distant:boolean}[]=[]
 const frames=new Map<Shape,T.BufferGeometry>()
 const distantShapes=new Map<Shape,T.BufferGeometry>()
 const geometries=new Set<T.BufferGeometry>()
 const batches:T.InstancedMesh[]=[]
 const parked=new T.Matrix4().makeScale(.00001,.00001,.00001).setPosition(0,-510,0)
 const transform=new T.Matrix4()
 const origin=new T.Vector3()
 let rubber:ReturnType<typeof radial>
 for(const piece of ground.pieces){
  const id=piece.part.automobile?piece.id:piece.part.carrier
  if(id===undefined)continue
  if(!fleet.has(id))fleet.set(id,[])
  fleet.get(id)!.push(piece)
 }
 function shapeBuffer(shape:Shape,part:Part,distant:boolean){
  let original=frames.get(shape)
  if(!original){
   original=baseShape(shape)
   frames.set(shape,original)
   geometries.add(original)
  }
  if(distant){
   if(!distantShapes.has(shape)){
    const simple=silhouette(part,original)??original
    distantShapes.set(shape,simple)
    geometries.add(simple)
   }
   original=distantShapes.get(shape)!
  }
  // The immutable vertex and index buffers are shared across the fleet.
  // Per-instance arrays belong to the batch and are never reused for LOD.
  const geometry=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(original.attributes))geometry.setAttribute(name,attr)
  if(original.index)geometry.setIndex(original.index)
  geometries.add(geometry)
  return geometry
 }
 function rig(root:T.Group,pieces:Piece[],distant=false){
  const groups=new Map<string,Instance[]>()
  function add(owner:Piece,part:Part,bind:T.Matrix4){
   if(part.decal&&part.d<.005)return
   if(distant&&owner.part!==part&&part.shape!=='golf-wrap')return
   const glass=part.surface==='glass'&&!part.opaque
   const key=(glass?'glass-':'')+(part.shape??'box')
   if(!groups.has(key))groups.set(key,[])
   groups.get(key)!.push({owner,part,bind})
  }
  for(const owner of pieces){
   add(owner,owner.part,new T.Matrix4())
   if(distant&&!owner.part.automobile)continue
   for(const extra of owner.part.extra??[]){
    const bind=pieceAt(extra,-1).matrix.premultiply(owner.inverse)
    add(owner,extra,bind)
   }
  }
  for(const [key,items] of groups){
   const shape=items[0].part.shape??'box'
   const glass=key.startsWith('glass-')
   const g=shapeBuffer(shape,items[0].part,distant)
   const n=items.length
   const finishes=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
   const info=new T.InstancedBufferAttribute(new Float32Array(n*4),4)
   const block=new T.InstancedBufferAttribute(new Float32Array(n),1)
   g.setAttribute('finish',finishes)
   g.setAttribute('materialInfo',info)
   g.setAttribute('block',block)
   let coating=glass?crystal:g.hasAttribute('color')?inlay:mat
   if(!distant&&shape==='tyre'){
    rubber??=radial(mat)
    if(rubber)coating=rubber.material
   }
   const mesh=new T.InstancedMesh(g,coating,n)
   mesh.name=key
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.castShadow=!glass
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
  const near=new T.Group(),far=new T.Group()
  near.name='Carrocería · '+chassis.part.automobile
  far.name='Silueta · '+chassis.part.automobile
  rig(near,pieces)
  rig(far,pieces,true)
  far.visible=false
  scene.add(near,far)
  groups.push({chassis,near,far,distant:false})
 }
 const tyres=ground.pieces.filter(o=>o.part.carrier!==undefined&&o.part.shape==='tyre')
 const contact=tyreContact(scene,ground,tyres)
 return {
  update(owner:Piece,matrix?:T.Matrix4){
   if(owner.part.shape==='tyre')contact?.stamp(owner,matrix??(owner.dead?undefined:owner.matrix))
   const slots=addresses.get(owner.id)
   if(!slots)return
   for(const {batch,index,bind} of slots){
    const value=matrix??(owner.dead?undefined:owner.matrix)
    batch.setMatrixAt(index,value&&value.elements[13]>-400?transform.multiplyMatrices(value,bind):parked)
    batch.instanceMatrix.needsUpdate=true
    // A held part can leave the authored bounding sphere. Do not lose it
    // from the active view or the shadow map while crossing the street.
    batch.boundingSphere=null
   }
  },
  prepare(camera:T.PerspectiveCamera){
   for(const car of groups){
    origin.setFromMatrixPosition(car.chassis.matrix)
    const range=car.distant?60:70
    car.distant=origin.distanceToSquared(camera.position)>range*range
    car.near.visible=!car.distant
    car.far.visible=car.distant
   }
  },
  dispose(){
   for(const {near,far} of groups){near.removeFromParent();far.removeFromParent()}
   for(const mesh of batches)mesh.dispose()
   for(const g of geometries)g.dispose()
   rubber?.dispose();contact?.dispose()
   addresses.clear()
   frames.clear();distantShapes.clear()
   groups.length=batches.length=0
   geometries.clear()
   fleet.clear()
  }
 }
}
