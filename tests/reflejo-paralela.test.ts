import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,SkinnedMesh,Vector3} from 'three'
import {shotgun} from '../src/components/reflejo/hunt/shotgun'
import {hunting} from '../src/components/reflejo/hunt/game'
import {reserves} from '../src/components/reflejo/hunt/reserves'
import {bodyAt,Ground} from '../src/components/reflejo/ground'
import {instrument} from '../src/components/reflejo/sound'
import {account} from '../src/components/reflejo/vehicles/account'
import {buttons} from '../src/components/reflejo/war/buttons'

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

for(const mobile of [false,true])test('El punto de mira coincide con el disparo al andar y agacharse en '+(mobile?'vertical':'horizontal'),()=>{
 const camera=new PerspectiveCamera(mobile?79:68,mobile?.44:1.75,.055,835)
 const ground=new Ground([]),scene=new Scene(),sign=reserves[0].sign
 const body=bodyAt(sign.x,sign.z)
 const hunt=hunting({scene,camera,ground,mobile,body,wallet:account(),sound:instrument(ground),room:()=>null,notify(){}})
 const mouse=buttons((key,down)=>{if(key==='scope')hunt.aim(down);else if(down)hunt.fire()})
 const run=(frames:number)=>{for(let i=0;i<frames;i++)hunt.update(1/60,true,i/60)}
 try{
  hunt.join(0)
  camera.position.set(body.x,1.58,body.z);camera.rotation.set(-.3,1.35,0,'YXZ')
  if(mobile)hunt.aim(true)
  else mouse.set(2)
  body.vx=2
  for(let i=0;i<2;i++){
   run(44)
   assert.ok(hunt.panel()?.sighted)
   assert.ok(hunt.zoom<.7)
   camera.updateMatrixWorld(true)
   const front=camera.getObjectByName('Cañones paralelos')!
   const bead=front.localToWorld(new Vector3(0,.035,-.681)).project(camera)
   assert.ok(Math.hypot(bead.x,bead.y)<.0001)
   hunt.lower()
  }
  if(mobile)hunt.fire()
  else{mouse.set(3);mouse.set(3);mouse.set(2)}
  assert.equal(hunt.panel()?.ammo,1)
  assert.ok(hunt.panel()?.scope)
  hunt.load();run(24)
  assert.ok(hunt.panel()?.reload&&!hunt.panel()?.sighted)
  run(88)
  assert.ok(hunt.panel()?.sighted)
  assert.equal(hunt.panel()?.ammo,2)
  if(mobile)hunt.aim(false)
  else mouse.set(0)
  run(30)
  assert.ok(!hunt.panel()?.sighted&&hunt.zoom>.99)
  hunt.aim(true);run(25)
  hunt.update(0,false,2)
  assert.ok(!hunt.panel()?.scope)
  assert.equal(hunt.zoom,1)
  hunt.stop();assert.equal(hunt.panel(),undefined)
 }finally{hunt.dispose()}
 assert.equal(camera.children.length,0)
 assert.equal(scene.children.length,0)
})
