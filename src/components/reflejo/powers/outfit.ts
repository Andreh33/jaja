import * as T from 'three'
import {figurines,type figure} from '../figures'
import {mayor,orea,runner} from './outfit/kit'

type Gear=ReturnType<typeof orea>
type Model=ReturnType<typeof figure>

function wake(body:T.Group,foot:T.Object3D,side:number){
 const slots=26,sub=4
 const age=new Float32Array(slots)
 const points=Array.from({length:slots},()=>new T.Vector3())
 const p=new T.Vector3(),v=new T.Vector3()
 const matrix=new T.Matrix4(),normal=new T.Vector3()
 const geo=new T.BufferGeometry()
 const positions=new T.Float32BufferAttribute(new Float32Array(slots*sub*2*3),3).setUsage(T.DynamicDrawUsage)
 const tones=new T.Float32BufferAttribute(new Float32Array(slots*sub*2*3),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',positions)
 geo.setAttribute('color',tones)
 const indices:number[]=[]
 for(let i=0;i<slots*sub-1;i++){
  const j=2*i
  indices.push(j,j+1,j+2,j+2,j+1,j+3)
 }
 geo.setIndex(indices)
 geo.setDrawRange(0,0)
 const mat=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,vertexColors:true,
  blending:T.AdditiveBlending,toneMapped:false})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Zona Sport · estela '+side
 mesh.frustumCulled=false
 mesh.visible=false
 body.add(mesh)
 let head=slots-1,count=0,stamp=-1
 function reset(){stamp=-1;count=0;mesh.visible=false;geo.setDrawRange(0,0)}
 function update(time:number,pace:number){
  if(time<stamp||time-stamp>.21)reset()
  if(stamp===time)return
  foot.updateWorldMatrix(true,false)
  matrix.copy(body.matrixWorld).invert()
  p.set(side*.032,-.032,.099).applyMatrix4(foot.matrixWorld)
  if(count&&points[head].distanceToSquared(p)>2.98)reset()
  if(pace>.16&&time-stamp>.008){
   head=(head+1)%slots
   points[head].copy(p)
   age[head]=time
   count=Math.min(slots,count+1)
   stamp=time
  }
  normal.set(.55*side,.84,0)
  let valid=0
  for(let i=0;i<count;i++){
   const j=(head-i+slots)%slots
   const elapsed=time-age[j]
   if(elapsed>.204)break
   valid++
  }
  count=valid
  let drawn=0
  for(let i=0;i<valid-1;i++){
   const j=(head-i+slots)%slots
   const c=points[j],b=points[(j-1+slots)%slots]
   const a=i===0?c:points[(j+1)%slots]
   const d=i+2<valid?points[(j-2+slots)%slots]:b
   const t0=age[j],t1=age[(j-1+slots)%slots]
   for(let k=0;k<sub;k++){
    const u=k/sub,h=u*u,g=u*h
    v.set(0,0,0).addScaledVector(a,h-.5*(g+u)).addScaledVector(c,1+1.5*g-2.5*h)
     .addScaledVector(b,.5*u+2*h-1.5*g).addScaledVector(d,.5*(g-h)).applyMatrix4(matrix)
    const life=Math.max(0,1-(time-t0+(t0-t1)*u)/.204)
    const size=.023*life
    const ix=drawn*2
    positions.setXYZ(ix,v.x-size*normal.x,v.y-size*normal.y,v.z)
    positions.setXYZ(ix+1,v.x+size*normal.x,v.y+size*normal.y,v.z)
    const fade=life**4
    tones.setXYZ(ix,.015*fade,.21*fade,.47*fade)
    tones.setXYZ(ix+1,.32*fade,.63*fade,.005*fade)
    drawn++
   }
  }
  mesh.visible=drawn>1
  geo.setDrawRange(0,Math.max(0,drawn-1)*6)
  if(mesh.visible)positions.needsUpdate=tones.needsUpdate=true
 }
 return {mesh,update,reset,dispose(){mesh.removeFromParent();geo.dispose();mat.dispose()}}
}

/** All items hang from the real animated harness and ankles, including in
 * mirrors. Make an item only on first use and keep it through quick swaps. */
export function outfit(model:Model){
 const body=model.root
 const suit=body.getObjectByName('Traje') as T.SkinnedMesh
 const chest=body.getObjectByName('Peto')!
 const kind=figurines.findIndex(f=>body.name.startsWith(f.name))
 const gear=new Map<string,Gear[]>()
 const wakes:ReturnType<typeof wake>[]=[]
 let active=''
 function prepare(object:T.Object3D){
  if(!(object instanceof T.Mesh))return
  object.layers.mask=suit.layers.mask
  object.onBeforeRender=suit.onBeforeRender
  object.onAfterRender=suit.onAfterRender
 }
 function mount(item:Gear,node:T.Object3D){
  node.add(item.root)
  item.root.traverse(prepare)
  return item
 }
 function equip(id:string){
  const tools:Gear[]=[]
  if(id==='granja-orea')tools.push(mount(orea(),chest))
  if(id==='mayor')tools.push(mount(mayor([.301,.301,.301,.229,.353][kind]??.353),chest))
  if(id==='zonasport')for(const s of [-1,1]){
   const shoe=body.getObjectByName('Pie '+s)!
   tools.push(mount(runner(s),shoe))
   const strand=wake(body,shoe,s)
   prepare(strand.mesh)
   strand.mesh.onAfterRender=(...args)=>{
    suit.onAfterRender(...args)
    strand.mesh.material.depthWrite=false
   }
   wakes.push(strand)
  }
  gear.set(id,tools)
  return tools
 }
 function update(key:string,time:number){
  const id=key==='mayor'||key==='zonasport'||key==='granja-orea'?key:''
  if(active!==id){
   const old=gear.get(active)
   if(old)for(const item of old)item.root.visible=false
   for(const strand of wakes)strand.reset()
   active=id
  }
  if(!id)return
  const tools=gear.get(id)??equip(id)
  const {pace,run}=model.gait()
  for(const item of tools){
   item.root.visible=true
   item.update(time,pace)
  }
  if(id==='zonasport')for(const strand of wakes)strand.update(time,run)
 }
 return {update,dispose(){
  for(const strand of wakes)strand.dispose()
  for(const tools of gear.values())for(const item of tools)item.dispose()
  wakes.length=0;gear.clear();active=''
 }}
}
