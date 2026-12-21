import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Ground} from '../src/components/reflejo/ground'
import {collapseDust} from '../src/components/reflejo/rubble/dust'

function studio(wet=0){
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(54,16/9,.03,460)
 camera.position.set(1.7,1.81,10.7)
 camera.lookAt(0,.71,0)
 const climate={wet:{value:wet},sunset:{value:0}}
 const surface=collapseDust(scene,new Ground([]),climate)
 const mesh=scene.children[0] as T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
 const g=mesh.geometry
 const place=new T.Vector3(0,.057,0)
 let clock=0
 function pass(frames:number){
  for(let i=0;i<frames;i++)surface.update(1/60,clock+=1/60,camera)
 }
 function scan(){
  const p=g.attributes.parcel,f=g.attributes.flow,a=g.attributes.optics
  const depth=new T.Vector3()
  camera.updateMatrixWorld(true)
  let distance=Infinity,span=0,load=0,lift=0,grains=0,cores=0,fines=0
  for(let j=0;j<g.instanceCount;j++){
   depth.set(p.getX(j),p.getY(j),p.getZ(j)).applyMatrix4(camera.matrixWorldInverse)
   assert.ok(distance>=-depth.z-.000001)
   distance=-depth.z
   const x=p.getX(j),z=p.getZ(j)
   const size=p.getW(j)
   assert.ok(p.getY(j)>=f.getW(j)-.001)
   assert.ok([x,z,size,a.getW(j),f.getZ(j)].every(Number.isFinite))
   if(f.getX(j)>1){grains++;continue}
   if(f.getX(j)>=.58){fines++;lift+=p.getY(j)}
   else cores++
   span=Math.max(span,Math.hypot(x,z)+size)
   load+=a.getW(j)
  }
  return {span,load,lift:lift/Math.max(1,fines),grains,cores,fines}
 }
 return {surface,mesh,g,place,climate,pass,scene,scan,camera}
}

test('airborne mineral fines outlast the low current, rise gradually and fade away by twelve seconds',()=>{
 const {surface,mesh,g,place,scan,pass,climate}=studio()
 surface.prime()
 assert.ok(mesh.visible&&mesh.receiveShadow&&!mesh.castShadow&&mesh.userData.fracture)
 assert.equal(g.instanceCount,0)
 assert.equal(g.drawRange.count,0)
 assert.ok(mesh.material.transparent&&mesh.material.lights&&!mesh.material.depthWrite)
 assert.equal(mesh.material.uniforms.wet,climate.wet)
 assert.equal(mesh.material.uniforms.sunset,climate.sunset)
 surface.emit(place,1.5,'#aa8c65',true)
 pass(8)
 const start=scan()
 pass(43)
 const full=scan()
 assert.ok(full.cores>0&&full.fines>0&&start.grains>0)
 assert.ok(full.span>1.5*start.span)
 pass(227)
 const suspended=scan()
 assert.equal(suspended.grains,0)
 assert.ok(suspended.lift>full.lift)
 pass(194)
 const persistent=scan()
 assert.ok(persistent.fines>0&&persistent.cores===0&&persistent.load<full.load)
 pass(313)
 assert.equal(g.instanceCount,0)
 assert.equal(mesh.visible,false)
 surface.dispose()
})

test('increased energy raises loading while rain shortens the visible suspension',()=>{
 function sample(energy:number,rain:number){
  const {surface,scan,pass,place}=studio(rain)
  surface.emit(place,energy,'#997954',true)
  pass(32)
  const front=scan()
  pass(353)
  const trail=scan()
  surface.dispose()
  return {front,trail}
 }
 const low=sample(.26,0),dry=sample(1.87,0),wet=sample(1.87,1)
 assert.ok(dry.front.span>low.front.span)
 assert.ok(dry.front.load>low.front.load)
 assert.ok(wet.front.load<dry.front.load)
 assert.ok(wet.trail.fines===0&&dry.trail.fines>0)
})

test('a barrage reuses the same bounded buffers, never clouds underwater or behind the camera, and fully disposes',()=>{
 const {scene,camera,mesh,g,place,pass,scan,surface}=studio()
 const slots=g.getAttribute('flow')
 surface.emit(new T.Vector3(11,-1.23,45),1.2,'#cd9955',true)
 pass(24)
 assert.equal(g.instanceCount,0)
 assert.ok(slots.count<=231)
 for(let j=0;j<115;j++){
  surface.emit(place.set(Math.sin(j*.52),.06,Math.cos(j*.46)),2.03,'#a87551',true)
  pass(3)
  assert.ok(g.instanceCount<=slots.count)
  assert.equal(slots,g.getAttribute('flow'))
  scan()
 }
 assert.equal(scene.children.length,1)
 camera.lookAt(0,1.9,19)
 pass(1)
 assert.equal(g.instanceCount,0)
 camera.lookAt(0,.71,0)
 pass(1)
 assert.ok(g.instanceCount>0)
 surface.clear()
 pass(1)
 assert.equal(g.instanceCount,0)
 let released=0
 const signal=()=>released++
 g.addEventListener('dispose',signal)
 mesh.material.addEventListener('dispose',signal)
 mesh.material.uniforms.silt.value.addEventListener('dispose',signal)
 surface.dispose()
 assert.equal(released,3)
 assert.equal(scene.children.length,0)
})
