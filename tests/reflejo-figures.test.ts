import assert from 'node:assert/strict'
import test from 'node:test'
import {Color,Group,InstancedMesh,Scene,SkinnedMesh,Vector3,type BufferGeometry,type MeshStandardMaterial} from 'three'
import {effects,figure,figurines,glazes,type Motion} from '../src/components/reflejo/figures'

const kinds=[0,1,2,3,4] as const
const still:Motion={grounded:true,vy:0,action:0,aim:0,speed:0,time:0}
const pose=(model:ReturnType<typeof figure>,motion:Partial<Motion>,ticks=60,dt=1/60)=>{
 let steps=0
 for(let i=0;i<ticks;i++){
   if(model.animate(dt,{...still,...motion,time:i*dt}))steps++
 }
 model.root.updateMatrixWorld(true)
 return steps
}

test('five explorers keep one skin each, including helmets, packs, badges, gloves and charge rings',()=>{
 assert.equal(figurines.length,5)
 assert.equal(new Set(glazes.map(v=>v.color)).size,8)
 for(const i of kinds){
  for(const light of [false,true]){
   const model=figure({kind:i,color:(i+4)%8},i,light)
   const {root}=model
   assert.equal(root.name,figurines[i].name+' 0'+(i+1))
   let count=0
   root.traverse(obj=>{if(obj instanceof SkinnedMesh)count++})
   assert.equal(count,1)
   const mesh=root.getObjectByName('Traje') as SkinnedMesh<BufferGeometry,MeshStandardMaterial>
   assert.ok(mesh instanceof SkinnedMesh)
   assert.ok(mesh.castShadow&&mesh.receiveShadow)
   const {geometry:g,skeleton}=mesh
   assert.ok(g.index)
   const {position,normal,skinIndex,skinWeight,color}=g.attributes
   const bytes=Object.values(g.attributes).reduce((sum,a)=>sum+a.array.byteLength,g.index.array.byteLength)
   assert.ok(bytes<(light?280000:945000))
   assert.ok(g.index.count/3<(light?11000:39000))
   assert.ok(g.index.array.every(v=>v<position.count))
   let paint=false,blends=0
   const swatch=new Color(glazes[(i+4)%8].color)
   for(let j=0;j<position.count;j++){
      assert.ok(Math.abs(Math.hypot(normal.getX(j),normal.getY(j),normal.getZ(j))-1)<.0001)
      assert.ok(skinIndex.getX(j)<skeleton.bones.length)
      assert.ok(skinIndex.getY(j)<skeleton.bones.length)
      assert.ok(Math.abs(skinWeight.getX(j)+skinWeight.getY(j)-1)<1e-6)
      if(skinWeight.getX(j)>0&&skinWeight.getY(j)>0)blends++
      if(!paint)paint=Math.abs(swatch.r-color.getX(j))+Math.abs(swatch.g-color.getY(j))+Math.abs(swatch.b-color.getZ(j))<.0001
   }
   assert.ok(paint)
   assert.ok(blends>(light?325:1100))
   pose(model,{})
   mesh.computeBoundingBox()
   assert.ok(Math.abs(mesh.boundingBox!.min.y)<.001)
   assert.ok(mesh.boundingBox!.max.y>=1.70&&mesh.boundingBox!.max.y<1.74)
   const visor=root.getObjectByName('Cabeza')!
   assert.ok(visor.getWorldPosition(new Vector3()).y>1.54)
   let releases=0
   g.addEventListener('dispose',()=>releases++)
   mesh.material.addEventListener('dispose',()=>releases++)
   skeleton.computeBoneTexture()
   skeleton.boneTexture!.addEventListener('dispose',()=>releases++)
   const scene=new Scene()
   scene.add(root)
   model.dispose()
   assert.equal(releases,3)
   assert.equal(scene.children.length,0)
  }
 }
})

test('the planted sole follows the walking surface and footsteps follow gait at 30, 60 and 120 fps',()=>{
 const p=new Vector3()
 for(const fps of [30,60,120]){
   const model=figure({kind:1,color:2},0)
   const feet=[-1,1].map(s=>model.root.getObjectByName('Pie '+s)!)
   for(const direction of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    let count=0
    for(let i=0;i<fps;i++){
      const speed=4.85
      const step=model.animate(1/fps,{...still,speed,forward:Math.cos(direction)*speed,strafe:Math.sin(direction)*speed,time:i/fps})
      count+=Number(step)
      const bottom=Math.min(...feet.map(v=>v.getWorldPosition(p).y))
      assert.ok(Math.abs(bottom-.085)<.001)
    }
    assert.ok(count>=3&&count<=4)
   }
   assert.equal(pose(model,{speed:5,grounded:false,vy:4,action:1},fps,1/fps),0)
   assert.ok(feet.every(v=>v.getWorldPosition(p).y>.13))
   assert.ok(pose(model,{speed:3.7,swimming:true},fps,1/fps)>0)
   model.dispose()
 }
})

test('five distinct greetings, head mechanisms and cyclic idle poses stay finite on a long frame',()=>{
 const poses=new Set<string>()
 const tools=['Visera','Regulador','Frontal','Alerón','Óptica']
 for(const kind of kinds){
  const model=figure({kind,color:kind},0)
  const {root}=model
  const head=root.getObjectByName(tools[kind])!
  root.updateMatrixWorld(true)
  const start=head.matrix.clone()
  pose(model,{action:8},35)
  poses.add(root.getObjectByName('Guante 1')!.getWorldPosition(new Vector3()).toArray().map(v=>v.toFixed(2)).join())
  pose(model,{speed:8.35,action:33,grounded:false,vy:7})
  assert.ok(!head.matrix.equals(start))
  pose(model,{action:64})
  const hand=root.getObjectByName('Corona 1')!
  assert.ok(hand.scale.x>1)
  pose(model,{},420)
  assert.ok(hand.scale.x<.01)
  for(const action of [0,2,4,8,16,32,64,127]){
    pose(model,{action,speed:8.35,aim:1.21,strafe:8.35,forward:0},20,.4)
    root.traverse(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite)))
  }
  model.dispose()
 }
 assert.equal(poses.size,5)
})

test('the effect pool stays bounded, follows a moving greeting and releases its three batches',()=>{
 const scene=new Scene()
 const fx=effects(scene)
 const group=scene.getObjectByName('Ecos')!
 const batches=group.children as InstancedMesh[]
 assert.equal(batches.length,3)
 let frees=0
 for(const b of batches){
   b.addEventListener('dispose',()=>frees++)
   b.geometry.addEventListener('dispose',()=>frees++)
 }
 const owner=new Group(),at=new Vector3()
 fx.burst(at,'#ff815e','wave',1,owner)
 owner.position.set(6,1,0)
 fx.update(.1,.1)
 const dust=batches[0]
 assert.ok(dust.instanceMatrix.array[12]>5.4)
 assert.ok(dust.instanceMatrix.array[13]>3)
 for(const k of ['jump','splash','wave','break','repair'] as const){
   for(let i=0;i<100;i++)fx.burst(at,'#73ffe9',k,1,owner)
   fx.update(.14,.14)
   for(const b of batches){
     assert.ok(b.count<=b.instanceMatrix.count)
     assert.ok(b.instanceMatrix.array.every(Number.isFinite))
   }
 }
 fx.update(1.3,1.3)
 assert.ok(batches.every(b=>!b.visible&&b.count===0))
 fx.dispose()
 assert.equal(frees,6)
 assert.equal(scene.children.length,0)
})
