import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,SkinnedMesh,Vector3} from 'three'
import {gauntlets} from '../src/components/reflejo/gauntlets'
import {figure} from '../src/components/reflejo/figures'
import {wing} from '../src/components/reflejo/figures/wing'

const avatar={kind:1,color:2} as const

test('first-person gloves share heel phase, turn at the camera seam and lift the dial without a second mesh',()=>{
 for(const portrait of [false,true]){
  const scene=new Scene()
  const camera=new PerspectiveCamera(portrait?79:68,portrait?.492:1.75,.05,480)
  scene.add(camera)
  const hands=gauntlets(camera,avatar,portrait)
  const rig=scene.getObjectByName('Guantes de campo')!
  const skin=rig.getObjectByName('Traje')!
  assert.ok(skin instanceof SkinnedMesh)
  assert.ok(!skin.castShadow&&skin.layers.isEnabled(2))
  assert.ok(skin.skeleton.bones.length>=50)
  assert.ok(skin.geometry.index.count/3<59000)
  const right=rig.getObjectByName('Pulso')!
  const left=rig.getObjectByName('Restauración')!
  const needle=right.getObjectByName('Segundos')!
  for(let n=0;n<62;n++){
   hands.update(1/60,n/60,true,-1,0,0,false,0,false,false,6.68,false,false,
    {phase:0,weight:0,drive:1,pace:1,run:1,rise:-.09,contact:1})
  }
  assert.ok(left.position.z<right.position.z)
  hands.update(1/60,1.05,true,-1,0,0,false,0,false,false,6.68,false,false,
   {phase:Math.PI,weight:0,drive:1,pace:1,run:1,rise:-.09,contact:-1})
  assert.ok(left.position.z>right.position.z)
  const low=right.position.y
  for(let i=0;i<75;i++){
   camera.rotation.y=i<35?Math.PI-.0002:-Math.PI+.0002
   hands.update(1/60,1.1+i/60,true,-1,0,0,false,0,false,false,0,false,true)
  }
  assert.ok(right.position.y>low+.18)
  const current=new Date()
  const angle=needle.rotation.z+(current.getSeconds()+current.getMilliseconds()/1000)*Math.PI/30
  assert.ok(Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))<.03)
  const before=right.position.clone()
  camera.rotation.y=Math.PI-.001
  hands.update(1/60,2.4,true,-1,0,0,false,0,false,false,0,false,true)
  assert.ok(before.distanceTo(right.position)<.02)
  for(const dt of [0,.001,.04,.16,.02]){
   hands.update(dt,3,true,.82,.22,.21,true,1,false,false,0,true)
   scene.updateMatrixWorld(true)
   for(const b of skin.skeleton.bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
  }
  hands.update(0,4,false,-1,0,0,false,0,false,false,0,false)
  assert.equal(rig.visible,false)
  let releases=0
  skin.skeleton.computeBoneTexture()
  skin.skeleton.boneTexture!.addEventListener('dispose',()=>releases++)
  skin.geometry.addEventListener('dispose',()=>releases++)
  skin.material.addEventListener('dispose',()=>releases++)
  hands.dispose()
  assert.equal(releases,3)
  assert.equal(scene.children.length,1)
 }
})

test('both hands hold the moving glider handles across turns and release on a closed wing',()=>{
 const model=figure(avatar,0,true),sail=wing(avatar)
 assert.ok(!sail.root.visible)
 for(const bank of [0,1,-1,.3]){
  for(let i=0;i<70;i++){
   model.animate(1/60,{speed:14,vy:0,grounded:false,action:129,time:i/60,aim:0,bank})
   sail.update(1/60,i/60,true,bank)
  }
  assert.ok(sail.root.visible)
  for(const s of [-1,1]){
   const palm=model.root.getObjectByName('Guante '+s)!.localToWorld(new Vector3(-s*.012,-.083,0))
   const handle=sail.root.getObjectByName('Mando '+s)!.getWorldPosition(new Vector3())
   assert.ok(palm.distanceTo(handle)<.008)
  }
 }
 for(let i=0;i<23;i++)sail.update(1/60,i/60,false,0)
 assert.ok(!sail.root.visible)
 sail.dispose()
 model.dispose()
})

test('climbing out plants both open hands before they drop below the camera',()=>{
 const scene=new Scene()
 const camera=new PerspectiveCamera(68,1.71,.05,480)
 scene.add(camera)
 const hands=gauntlets(camera,avatar,false)
 const rig=scene.getObjectByName('Guantes de campo')!
 const arms=['Restauración','Pulso'].map(name=>rig.getObjectByName(name)!)
 const take=(t:number)=>{
  hands.update(1/60,t,true,-1,0,0,false,0,false,false,0,false,false,undefined,t)
  return arms.map(node=>node.position.clone())
 }
 for(let i=0;i<60;i++)take(-1)
 const rest=take(-1)
 const lead=take(.11)
 const support=take(.27)
 const release=take(.66)
 const done=take(1)
 for(let i=0;i<2;i++){
  assert.ok(support[i].y>rest[i].y+.129)
  assert.ok(release[i].y<support[i].y-.206)
  assert.ok(done[i].distanceTo(rest[i])<.018)
 }
 assert.ok(lead[0].distanceTo(rest[0])>lead[1].distanceTo(rest[1]))
 assert.ok(support[0].x<0&&support[1].x>0)
 hands.dispose()
})
