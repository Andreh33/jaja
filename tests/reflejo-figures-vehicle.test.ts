import {tyreContact} from '../src/components/reflejo/vehicles/track'
import {coachwork} from '../src/components/reflejo/city/panels'
import {silhouette} from '../src/components/reflejo/vehicles/distance'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Frame,Q,p} from '../src/components/reflejo/city/kit'
import type {City} from '../src/components/reflejo/city'
import {Ground} from '../src/components/reflejo/ground'
import {BoxGeometry,InstancedMesh,Matrix4,MeshBasicMaterial,PerspectiveCamera,Scene,Vector3} from 'three'
import {cars} from '../src/components/reflejo/vehicles/stage'
import {showroomCar} from '../src/components/reflejo/vehicles/garage'

const models=['school','kuga','occasion'] as const
const near=(x:number,y:number,epsilon=.0001)=>assert.ok(Math.abs(x-y)<epsilon,`Expected ${y}, got ${x}`)

test('every drivable body is a single centred chassis and owns all four tyre contacts, lettering and trim',()=>{
 for(const yaw of [0,Q,-Q,2*Q]){
  const registry:City={parts:[],places:[]}
  const bay=new Frame(registry,-12,.27,53,yaw)
  bay.box(0,0,0,.47,.77,.48,p.lead)
  const tree=models.map((model,i)=>{
   const frame=bay.at(i*4.9,0,-1.7)
   const start=registry.parts.length
   showroomCar(frame,model)
   const end=registry.parts.length
   return {model,frame,start,end}
  })
  const g=new Ground(registry.parts)
  assert.equal(g.pieces.filter(o=>o.part.automobile).length,3)
  assert.ok(!g.pieces[0].part.automobile)
  for(const {model,frame,start,end} of tree){
   const chassis=g.pieces[start]
   const members=g.pieces.slice(start+1,end)
   assert.equal(chassis.part.automobile,model)
   assert.equal(chassis.part.carrier,undefined)
   near(frame.x,chassis.part.x)
   near(frame.z,chassis.part.z)
   near(frame.yaw,chassis.part.ry??0)
   for(const member of members)assert.equal(member.part.carrier,start)
   for(const host of [chassis,...members]){
    for(const trim of host.part.extra??[])assert.equal(trim.carrier,start)
   }
   const tyres=members.filter(o=>o.part.shape==='tyre')
   assert.equal(tyres.length,4)
   const track=new Set<number>(),wheels=new Set<number>()
   for(const tyre of tyres){
    const dx=tyre.part.x-frame.x,dz=tyre.part.z-frame.z
    near(tyre.box.min.y,frame.y+(model==='school'?.092:.106))
    track.add(Math.round((dx*Math.cos(yaw)-dz*Math.sin(yaw))*1000))
    wheels.add(Math.round((dx*Math.sin(yaw)+dz*Math.cos(yaw))*1000))
   }
   assert.equal(track.size,2)
   assert.equal(wheels.size,2)
   assert.ok(members.filter(o=>o.part.brand&&o.part.decal).length>=(model==='school'?6:2))
   assert.ok(members.some(o=>o.part.surface==='glass'))
  }
 }
})

test('car LOD changes only across the hysteresis band and follows a thrown part with its attached trim',()=>{
 const scene=new Scene(),registry:City={parts:[],places:[]}
 const f=new Frame(registry)
 const chassis=f.box(0,.68,0,1.88,.89,4.14,p.steel,{automobile:'school'})
 const panel=f.box(.84,.9,.22,.11,.73,1.23,p.steel,{carrier:0})
 f.trimOn(panel).box(.921,1,.144,.021,.047,.212,p.nickel,{carrier:0})
 f.box(0,.76,1.314,1.794,.554,.044,p.glass,{carrier:0})
 const ground=new Ground(registry.parts)
 const lens=new PerspectiveCamera()
 const mat=new MeshBasicMaterial()
 const stage=cars({
   scene,ground,baseShape:()=>new BoxGeometry(),mat,inlay:mat,crystal:mat,
   finish:new Proxy({} as Parameters<typeof cars>[0]['finish'],{get:()=>[.5,.5,.5,.5]}),
   surface:()=>[1,2,3,4],reflectionLayer:5
 })
 const nearView=scene.getObjectByName('Carrocería · school')!
 const farView=scene.getObjectByName('Silueta · school')!
 for(const [distance,far] of [[65,false],[72,true],[64,true],[59,false]] as const){
  lens.position.set(chassis.x,chassis.y,chassis.z+distance)
  stage.prepare(lens)
  assert.equal(nearView.visible,!far)
  assert.equal(farView.visible,far)
 }
 const detail=nearView.getObjectByName('box')!
 assert.ok(detail instanceof InstancedMesh&&detail.layers.isEnabled(5))
 const body=ground.pieces[1]
 const matrix=body.matrix.clone().setPosition(-5,.75,2)
 const tmp=new Matrix4()
 const trim=new Vector3()
 body.dead=true
 stage.update(body,matrix)
 detail.getMatrixAt(2,tmp)
 trim.setFromMatrixPosition(tmp)
 near(trim.x,-4.919)
 near(trim.y,.85)
 near(trim.z,1.924)
 stage.update(body)
 detail.getMatrixAt(2,tmp)
 assert.ok(tmp.elements[13]<-400)
 body.dead=false
 stage.update(body)
 detail.getMatrixAt(2,tmp)
 near(tmp.elements[13],1)
 let matReleased=false
 mat.addEventListener('dispose',()=>matReleased=true)
 stage.dispose()
 assert.equal(scene.children.length,0)
 assert.equal(matReleased,false)
 mat.dispose()
})

test('wheel patches meet the pavement and disappear if their tyre is lost or lifted',()=>{
 const scene=new Scene()
 const registry:City={parts:[],places:[]}
 const f=new Frame(registry)
 f.pave(0,0,3,7,p.slate,.092)
 showroomCar(f,'school')
 const g=new Ground(registry.parts)
 const wheels=g.pieces.filter(o=>o.part.shape==='tyre')
 const contact=tyreContact(scene,g,wheels)!
 const shadow=scene.getObjectByName('Contacto · Neumáticos')
 assert.ok(shadow instanceof InstancedMesh)
 const m=new Matrix4()
 for(let i=0;i<4;i++){
  const o=wheels[i]
  shadow.getMatrixAt(i,m)
  near(m.elements[12],o.part.x)
  near(m.elements[13],.095)
  near(m.elements[14],o.part.z)
  near(m.elements[9],1)
 }
 contact.stamp(wheels[2])
 shadow.getMatrixAt(2,m)
 assert.ok(m.elements[13]<-400)
 contact.stamp(wheels[2],wheels[2].matrix)
 shadow.getMatrixAt(2,m)
 near(m.elements[13],.095)
 contact.stamp(wheels[2],wheels[2].matrix.clone().setPosition(-.71,1,.33))
 shadow.getMatrixAt(2,m)
 assert.ok(m.elements[13]<-400)
 contact.dispose()
 assert.equal(scene.children.length,0)
})

test('compressed body shells preserve every family and reduce vertex traffic outside the near view',()=>{
 for(const model of models){
  const registry:City={parts:[],places:[]}
  showroomCar(new Frame(registry),model)
  let nearFaces=0,farFaces=0
  for(const p of registry.parts){
   if(!p.shape)continue
   const full=coachwork(p.shape)
   if(!full)continue
   const shape=silhouette(p,full)
   if(shape){
    const verts=shape.getAttribute('position')
    assert.ok(shape.index&&shape.index.count>0)
    assert.ok(shape.index.array.every(v=>v>=0&&v<verts.count))
    assert.ok(verts.array.every(v=>Number.isFinite(v)&&Math.abs(v)<.501))
    assert.ok(shape.getAttribute('normal').array.every(Number.isFinite))
   }
   const tris=(full.index?.count??full.getAttribute('position').count)/3
   nearFaces+=tris
   farFaces+=shape?.index?shape.index.count/3:tris
   shape?.dispose()
   full.dispose()
  }
  assert.ok(farFaces<nearFaces*.32,model+' '+farFaces+' / '+nearFaces)
 }
})
