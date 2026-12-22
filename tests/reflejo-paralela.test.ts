import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,SkinnedMesh,Vector3} from 'three'
import {shotgun} from '../src/components/reflejo/hunt/shotgun'

test('la paralela usa un solo dibujo, retrocede, expulsa solo vainas gastadas y se desmonta',()=>{
 for(const mobile of [false,true]){
  const camera=new PerspectiveCamera(65,mobile?.53:1.75,.055,835)
  const gun=shotgun(camera,mobile)
  const root=camera.children[0]
  const find=(name:string)=>root.getObjectByName(name)!
  assert.equal(root.children.filter(o=>o instanceof SkinnedMesh).length,1)
  gun.update(.016,true,false,false,0)
  const z=find('Báscula').position.z
  gun.fire()
  gun.update(.016,true,false,false,0)
  assert.ok(find('Báscula').position.z>z)
  camera.updateMatrixWorld(true)
  const at=find('Fogonazo').getWorldPosition(new Vector3()).project(camera)
  assert.ok(Math.abs(at.x)<.2&&Math.abs(at.y)<.2)
  for(let i=0;i<34;i++)gun.update(.016,true,false,false,i/60)
  assert.ok(find('Cañones paralelos').rotation.x<-.6)
  assert.equal(find('Vaina -1').scale.x,1)
  assert.ok(find('Vaina 1').scale.x<.001)
  assert.equal(find('Cartucho 1').scale.x,1)
  gun.update(.016,true,true,true,0)
  assert.ok(!find('Cañones paralelos').rotation.x)
  gun.update(.016,false,false,false,0)
  assert.ok(!root.visible)
  gun.dispose()
  assert.equal(camera.children.length,0)
 }
})
