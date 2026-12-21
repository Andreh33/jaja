import {assembly} from '../src/components/reflejo/vehicles/assembly'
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

test('driving matrices retain every vehicle mount, front differential steer and exact rest transform',()=>{
 for(const yaw of [0,Q,-Q,2*Q]){
  const registry:City={parts:[],places:[]}
  const bay=new Frame(registry,-12,.27,53,yaw)
  const ids=models.map((model,i)=>{
   const id=registry.parts.length
   showroomCar(bay.at(i*4.9,0,-1.7),model)
   return id
  })
  const g=new Ground(registry.parts)
  const sim=assembly(g)
  for(const id of ids){
   const spec=sim.spec(id),eye=sim.seat(id)
   assert.ok(eye.y>1.1&&eye.y<spec.height&&eye.x>0&&eye.z<0)
   near(eye.yaw,Math.PI)
   assert.ok(spec.track>1.4&&spec.track<1.7)
   assert.ok(spec.wheelbase>2.48&&spec.wheelbase<2.8)
   assert.ok(spec.radius>.32&&spec.radius<.39)
   const poses=new Map<number,Matrix4>()
   let frontL=0,frontR=0
   sim.pose({...spec.rest,x:2,y:4,z:6,yaw:0,steer:1},0,0,1.14,(part,matrix)=>{
    assert.equal(part.part.carrier??part.id,id)
    poses.set(part.id,matrix)
    if(part.part.shape==='tyre'){
     const p=new Vector3().setFromMatrixPosition(matrix)
     const axis=new Vector3(0,1,0).transformDirection(matrix)
     near(p.y,4+spec.radius)
     if(p.z<6)near(axis.z,0)
     else if(p.x<2)frontR=Math.abs(axis.z)
     else frontL=Math.abs(axis.z)
    }
   })
   assert.ok(frontR>frontL&&frontL>.31)
   for(let j=0;j<20;j++){
    sim.pose({...spec.rest,x:20*j,y:2-j,z:110,yaw:j*.5,steer:.42},.16,-.05,j,()=>{})
   }
   sim.pose(spec.rest,0,0,0,(part,matrix)=>{
    assert.equal(poses.get(part.id),matrix)
    for(let i=0;i<16;i++)near(matrix.elements[i],part.matrix.elements[i],.000001)
   })
  }
 }
})

test('three camera ranges preserve livery, live instruments and real door pivots through every turn',()=>{
 for(const model of models){
  const scene=new Scene()
  const registry:City={parts:[],places:[]}
  const bay=new Frame(registry,-11,.11,53,-Q)
  showroomCar(bay,model)
  const ground=new Ground(registry.parts)
  const rig=assembly(ground)
  const mat=new MeshBasicMaterial()
  const labels=new Map<number,Matrix4>()
  const stage=cars({
   scene,ground,baseShape:s=>coachwork(s)??new BoxGeometry(),mat,inlay:mat,crystal:mat,
   finish:new Proxy({} as Parameters<typeof cars>[0]['finish'],{get:()=>[.5,.5,.5,.5]}),
   surface:()=>[1,2,3,4],reflectionLayer:5,
   lettering(piece,m){labels.set(piece.id,(m??piece.matrix).clone())}
  })
  const chassis=ground.pieces[0]
  const close=scene.getObjectByName('Detalle · '+model)!
  const middle=scene.getObjectByName('Tráfico · '+model)!
  const far=scene.getObjectByName('Silueta · '+model)!
  const lens=new PerspectiveCamera()
  for(const [range,med,distant] of [[2,false,false],[18,true,false],[15,true,false],[12,false,false],[74,true,true]] as const){
   lens.position.set(chassis.part.x,chassis.part.y,chassis.part.z+range)
   stage.prepare(lens)
   assert.equal(close.visible,!med)
   assert.equal(middle.visible,med)
   assert.equal(far.visible,distant)
  }
  const gauges=close.getObjectByName('fascia-'+model)
  assert.ok(gauges instanceof InstancedMesh)
  const attrs=gauges.geometry.attributes
  assert.ok(attrs.uv&&attrs.display)
  const slots=[...new Set(attrs.display.array)].sort()
  const face=model==='school'?1:model==='kuga'?3:5
  assert.deepEqual(slots,[0,face,face+1])
  const shell=close.getObjectByName(model==='school'?'golf-skin':model==='kuga'?'kuga-skin':'q2-skin')
  assert.ok(shell instanceof InstancedMesh)
  const pos=shell.geometry.getAttribute('position')
  const closed=pos.array.slice()
  const matrices=new Map<number,Matrix4>()
  const car={...rig.spec(chassis.id).rest,steer:.57,x:144,z:-88,yaw:1.04}
  rig.pose(car,.04,.031,0,(piece,m)=>{matrices.set(piece.id,m.clone());stage.update(piece,m)})
  const decal=ground.pieces.find(o=>o.part.brand&&o.part.w===.983)
  const stamp=decal&&labels.get(decal.id)!.clone()
  stage.signals(chassis.id,3,14.82,true,1)
  near(attrs.signals.getX(0),1)
  near(attrs.signals.getY(0),1)
  near(attrs.signals.getZ(0),14.82)
  near(attrs.signals.getW(0),1)
  if(decal)assert.ok(labels.get(decal.id)!.elements.some((x,i)=>Math.abs(x-stamp!.elements[i])>.17))
  let delta=0
  for(let i=0;i<pos.count;i++)delta=Math.max(delta,pos.getX(i)-closed[3*i])
  assert.ok(delta>.36)
  const normal=shell.geometry.getAttribute('normal')
  for(let i=0;i<normal.count;i++){
   const len=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
   assert.ok(len>.99&&len<1.01)
  }
  stage.signals(chassis.id,0,-.55,false,0)
  near(attrs.signals.getZ(0),-.55)
  for(let i=0;i<closed.length;i++)near(pos.array[i],closed[i],.000001)
  if(decal)for(let i=0;i<16;i++)near(labels.get(decal.id)!.elements[i],stamp!.elements[i])
  let hubs=0,brakes=0
  rig.pose(car,.04,.031,.855,(piece,m)=>{
   const previous=matrices.get(piece.id)!
   if(piece.part.shape==='tyre'){
    hubs++
    assert.ok(previous.elements.some((x,i)=>Math.abs(x-m.elements[i])>.01))
   }
   if(piece.part.shape?.startsWith('caliper-')){
    brakes++
    for(let i=0;i<16;i++)near(m.elements[i],previous.elements[i])
   }
  })
  assert.equal(brakes,4)
  assert.equal(hubs,4)
  stage.dispose()
  assert.equal(scene.children.length,0)
  mat.dispose()
 }
})
