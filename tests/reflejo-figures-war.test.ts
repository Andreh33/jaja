import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,SkinnedMesh,Vector3} from 'three'
import {arsenal,type ArmsPose} from '../src/components/reflejo/war/arsenal'
import {figure} from '../src/components/reflejo/figures'
import {ally} from '../src/components/reflejo/war/ally'
import {kit} from '../src/components/reflejo/war/rules'

const ready:ArmsPose={weapon:0,aim:0,fire:0,recoil:0,load:0,throwing:0,swap:0,speed:0,visible:true}
const guns=[0,1,2,3] as const

test('every sight presents an unobstructed optical axis on phone and desktop and traces use world space',()=>{
 for(const portrait of [true,false]){
  const scene=new Scene()
  const camera=new PerspectiveCamera(70,portrait?.446:1.817,.029,853)
  camera.position.set(81.934,1.643,-41.725)
  scene.add(camera)
  const hands=arsenal(camera,portrait)
  const rig=camera.getObjectByName('Guerra · arsenal')!
  const point=new Vector3()
  for(const id of guns){
   camera.fov=kit[id].zoom
   camera.updateProjectionMatrix()
   camera.rotation.set(.092*id,-2.61+id,0,'YXZ')
   for(let j=0;j<20;j++)hands.update(1/65,j/65,{...ready,weapon:id,aim:1,speed:6.7})
   scene.updateMatrixWorld(true)
   const gun=rig.children.find(n=>n.visible&&n.getObjectByName('Mira'))!
   const sight=gun.getObjectByName('Mira')!
   assert.ok(sight)
   for(const z of [-.118,0,.051]){
    point.set(0,0,z).applyMatrix4(sight.matrixWorld).project(camera)
    assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<1e-5)
   }
   const mesh=gun.getObjectByName('Guerra · detalle') as SkinnedMesh
   assert.equal(mesh.castShadow,false)
   assert.ok(mesh.layers.test(camera.layers))
   assert.ok(mesh.geometry.index!.count/3<49000)
   const pos=mesh.geometry.attributes.position
   mesh.skeleton.update()
   let min=10
   for(let j=0;j<pos.count;j++){
    mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld).project(camera)
    if(point.z>0&&point.z<1)min=Math.min(min,Math.hypot(point.x*camera.aspect,point.y))
   }
   assert.ok(min>.147*Math.min(1,camera.aspect),'clear reticle on '+id+' min '+min)
   assert.equal(hands.muzzle(point),point)
   point.applyMatrix4(camera.matrixWorldInverse)
   assert.ok(point.z<-.49&&point.y<-.05)
   for(let j=0;j<95;j++){
    const t=j/95
    hands.update(1/60,j/60,{...ready,weapon:id,speed:5.2,fire:j%15===0?1:0,recoil:t,swap:1-t,
      load:j<55?j/55:0,throwing:j>=55?(j-55)/40:0})
    scene.updateMatrixWorld(true)
    assert.ok(Number.isFinite(hands.muzzle(point).length()))
   }
   assert.equal(rig.children.filter(n=>n.visible&&n.getObjectByName('Mira')).length,1)
  }
  hands.update(0,0,{...ready,visible:false})
  assert.equal(rig.visible,false)
  let allocations=0,released=0
  rig.traverse(node=>{
   if(!(node instanceof SkinnedMesh))return
   if(!node.skeleton.boneTexture)node.skeleton.computeBoneTexture()
   node.skeleton.boneTexture!.addEventListener('dispose',()=>released++)
   node.geometry.addEventListener('dispose',()=>released++)
   node.material.addEventListener('dispose',()=>released++)
   allocations+=3
  })
  hands.dispose()
  assert.equal(allocations,released)
  assert.equal(camera.children.length,0)
 }
})

test('co-op poses follow both handles, preserve root movement and remove the entire weapon cache',()=>{
 for(const compact of [true,false]){
  const player=figure({kind:1,color:2},3,compact)
  const {root}=player
  const rest=root.children.length
  root.position.set(-15,.092,22)
  root.rotation.y=-1.582
  const remote=ally(player)
  const p=new Vector3(),q=new Vector3()
  for(const id of guns){
   for(const pitch of [0,.5,-.88,1.13]){
    player.animate(1/60,{time:1,action:0,aim:pitch,speed:1.04,vy:0,grounded:true})
    remote.update(id,true,pitch)
    root.updateMatrixWorld(true)
    const group=root.children.filter(v=>v.visible&&v.name.startsWith('Compañero'))
    assert.equal(group.length,1)
    const skin=group[0].getObjectByName('Traje') as SkinnedMesh
    assert.ok(skin.geometry.index!.count/3<4400)
    for(const s of [-1,1]){
     const hand=root.getObjectByName('Guante '+s)!
     const elbow=root.getObjectByName('Codo '+s)!
     const shoulder=root.getObjectByName('Hombro '+s)!
     hand.getWorldPosition(p)
     elbow.getWorldPosition(q)
     assert.ok(Math.abs(p.distanceTo(q)-.253)<1e-5)
     shoulder.getWorldPosition(p)
     assert.ok(Math.abs(p.distanceTo(q)-.301)<1e-5)
     p.set(0,-.071,0).applyMatrix4(hand.matrixWorld)
     group[0].worldToLocal(p)
     q.set(0,id===3?-.109:-.068,s===1?0:id===3?-.196:-.227)
     assert.ok(p.distanceTo(q)<.061,'wrist clearance '+p.distanceTo(q))
    }
    assert.equal(root.position.x,-15)
    assert.equal(root.rotation.y,-1.582)
   }
  }
  remote.dispose()
  assert.equal(root.children.length,rest)
  player.dispose()
 }
})
