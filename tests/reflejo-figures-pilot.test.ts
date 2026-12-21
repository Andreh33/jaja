import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, type SkinnedMesh } from 'three'
import { figure } from '../src/components/reflejo/figures'
import { measures } from '../src/components/reflejo/vehicles/interior'
import { helmAngle } from '../src/components/reflejo/vehicles/assembly'

test('Reflejo · driving keeps both gloves on the rotating rim, the eyes on the mount and boots above ground', () => {
 for(const kind of [0,1,2,3,4] as const){
  const rig=figure({kind,color:3},kind,kind%2===1)
  const root=rig.root
  const mesh=root.getObjectByName('Traje') as SkinnedMesh
  const initial=mesh.boundingSphere!.clone()
  for(const name of ['school','kuga','occasion'] as const){
   const d=measures(name)
   root.position.set(d.side,d.eye,d.head)
   root.rotation.y=Math.PI
   for(const steer of [-1,-.5,0,.5,1]){
    for(let i=0;i<32;i++)rig.pilot(1/60,steer,i/60,name)
    root.updateMatrixWorld(true)
    const head=root.getObjectByName('Cabeza')!
    const eye=head.localToWorld(new Vector3(0,.013,-.078))
    assert.ok(eye.distanceTo(root.position)<.00001)
    assert.equal(rig.gait().contact,0)
    const angle=helmAngle(steer)
    for(const s of [-1,1]){
      const wrist=root.getObjectByName('Guante '+s)!
      const point=wrist.localToWorld(new Vector3(0,-.084,0))
      const x=-s*d.axis*Math.cos(.246), y=d.axis*Math.sin(.246)
      const u=x*Math.cos(angle)-y*Math.sin(angle),v=y*Math.cos(angle)+x*Math.sin(angle)
      const target=new Vector3(d.side+u,d.wheel+v*Math.cos(d.recline),d.column+v*Math.sin(d.recline))
      assert.ok(point.distanceTo(target)<.002)
    }
   }
   mesh.computeBoundingBox()
   assert.ok(mesh.boundingBox!.min.y+d.eye>.11)
   assert.ok(mesh.boundingBox!.max.y+d.eye<d.roof-.04)
  }
  root.position.set(0,0,0)
  root.rotation.y=0
  rig.animate(1/30,{grounded:true,speed:0,time:0,vy:0,action:0,aim:0})
  root.updateMatrixWorld(true)
  mesh.computeBoundingBox()
  assert.ok(mesh.boundingSphere!.equals(initial))
  assert.ok(Math.abs(mesh.boundingBox!.min.y)<.001)
  assert.ok(mesh.boundingBox!.max.y>1.7)
  rig.dispose()
 }
})
