import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, type Mesh, type InstancedMesh } from 'three'
import { Ground } from '../src/components/reflejo/ground'
import { craters } from '../src/components/reflejo/rubble/crater'

test('Reflejo · impact accepts only traversable supporting surfaces, leaves collisions intact and can be repaired', () => {
 const scene=new Scene()
 const ground=new Ground([
  {x:3,y:1,z:0,w:1,d:1,h:2,color:'#bc935a',surface:'stone'},
  {x:-4,y:.062,z:0,w:2,d:2,h:.124,color:'#ba9163',surface:'brick',fixed:true,solid:false},
 ])
 const effect=craters(scene,ground)
 for(const point of [[0,0,47],[0,0,136],[0,3,0],[0,-4,0],[3,0,0],[223,0,0],[0,0,NaN]]){
  assert.equal(effect.strike(new Vector3(...point),1),false)
 }
 const at=new Vector3(-4,0,0)
 const floor=ground.footHeight(-4,0,0)
 assert.equal(effect.strike(at,1),true)
 assert.equal(ground.revision,0)
 assert.equal(ground.footHeight(-4,0,0),floor)
 const sign=scene.getObjectByName('Corte radial') as Mesh
 assert.equal(sign.position.y,floor)
 assert.ok(sign.geometry.attributes.position.count>360)
 assert.ok(sign.geometry.attributes.position.array.every(Number.isFinite))
 assert.ok(sign.geometry.attributes.normal.array.every(Number.isFinite))
 const debris=scene.getObjectByName('Cascotes') as InstancedMesh
 assert.ok(debris.visible&&debris.count>0)
 for(let n=0;n<100;n++)effect.update(.02,n*.02)
 assert.ok(!debris.visible&&!scene.getObjectByName('Destello')!.visible)
 assert.equal(effect.repair(new Vector3(13,0,10)),false)
 assert.equal(effect.repair(at),true)
 assert.equal(effect.repair(at),false)
 effect.dispose()
 effect.dispose()
 assert.equal(scene.children.length,0)
 assert.equal(effect.strike(at,1),false)
})

test('Reflejo · quiet rejoin generates identical stone, suppresses old flashes and bounds the history', () => {
 const scene=new Scene()
 const effect=craters(scene,new Ground([]))
 const p=new Vector3(0,0,0)
 const marks=()=>scene.children[0].children.filter(o=>o.name==='Corte radial') as Mesh[]
 assert.equal(effect.strike(p,.25,true),true)
 const geometry=marks()[0].geometry
 const original=geometry.attributes.position.array.slice()
 let disposals=0
 geometry.addEventListener('dispose',()=>disposals++)
 effect.clear()
 assert.equal(disposals,1)
 effect.strike(p,.25,true)
 assert.deepEqual(marks()[0].geometry.attributes.position.array,original)
 assert.equal(scene.getObjectByName('Cascotes')!.visible,false)
 for(let i=1;i<=24;i++)effect.strike(p.set(i*3,0,0),1,true)
 assert.equal(marks().length,16)
 assert.ok(scene.children[0].children.every(o=>o.name==='Corte radial'||!o.visible))
 effect.clear()
 assert.equal(marks().length,0)
 effect.dispose()
})
