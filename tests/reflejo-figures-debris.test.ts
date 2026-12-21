import {dust} from '../src/components/reflejo/figures/dust'
import assert from 'node:assert/strict'
import test from 'node:test'
import {BufferAttribute,Color,DataTexture,Vector4,InstancedMesh,InstancedBufferGeometry,Mesh,ShaderMaterial,PerspectiveCamera,Scene,SkinnedMesh,Vector3,type MeshStandardMaterial,type BufferGeometry} from 'three'
import { Ground,pieceAt,sea } from '../src/components/reflejo/ground'
import { fracture,recipes } from '../src/components/reflejo/figures/fracture'
import { contacts } from '../src/components/reflejo/figures/contacts'
import { pairs } from '../src/components/reflejo/figures/pairs'
import { shards } from '../src/components/reflejo/shards'
import type {Part,Surface} from '../src/components/reflejo/city'

const source:Part={x:1,y:2.2,z:-1,w:3.74,h:2.82,d:.23,surface:'brick',color:'#b15540'}
const surfaces=Object.keys(recipes) as Surface[]
const near=(x:number,y:number,error=.00001)=>assert.ok(Math.abs(x-y)<error,x+' ≈ '+y)
const at=new Vector3(.42,2.1,-.7)

test('material-space cells tile a rotated slab, conserve its area and do not mutate the source',()=>{
 for(const surface of surfaces)for(const d of [.057,4.11]){
   const block=pieceAt({...source,surface,d,rx:.1,ry:.4,rz:-1.17},surfaces.indexOf(surface))
   const matrix=block.matrix.clone(),eye=at.clone()
   const result=fracture(block,eye)
   const {cells,rotation}=result
   near(rotation.length(),1)
   assert.ok(cells.length>=1&&cells.length<=17)
   assert.ok(matrix.equals(block.matrix)&&eye.equals(at))
   assert.deepEqual(fracture(block,eye),result)
   near(cells.reduce((sum,c)=>sum+c.area,0),d>1?d*source.w:source.w*source.h)
   for(const {polygon,area,center,depth,radius} of cells){
     assert.ok(polygon.length>=3&&area>0&&depth>0&&radius>0)
     for(const v of polygon){
       const p=new Vector3(v.x+center.x,v.y+center.y,0).applyQuaternion(rotation).add(result.at).applyMatrix4(block.inverse)
       assert.ok(p.toArray().every(n=>Math.abs(n)<.50001))
     }
   }
 }
})

test('glass radiates from contact, wood cleaves lengthwise and taper profiles stay inside their bounds',()=>{
 const slab={...source,w:2,h:1.75,d:.11}
 const pane=pieceAt({...slab,surface:'glass'},7)
 const a=fracture(pane,new Vector3(1,2.2,-1)),b=fracture(pane,new Vector3(1.7,2.2,-1))
 assert.notDeepEqual(a.cells,b.cells)
 assert.ok(a.cells.every(c=>c.depth<.035))
 const wood=fracture(pieceAt({...slab,surface:'wood'},8),at)
 assert.ok(wood.cells.length<a.cells.length)
 assert.ok(wood.cells.every(c=>c.radius>.76))
 for(const shape of ['cone','dome'] as const)for(const w of [2,.57]){
    const block=pieceAt({...slab,w,shape},18)
    const result=fracture(block,at)
    for(const c of result.cells)for(const v of c.polygon){
      const p=new Vector3(c.center.x+v.x,c.center.y+v.y,0).applyQuaternion(result.rotation).add(result.at).applyMatrix4(block.inverse)
      if(shape==='dome')assert.ok(p.y>=-.00001&&p.x*p.x+p.y*p.y<.25001)
      else assert.ok(Math.abs(p.x)<.25001-p.y/2)
    }
 }
})

test('sweep hits the nearest surface first, supports pavement, reacts to disappearing roofs and leaves decorative trim open',()=>{
 const g=new Ground([
    {...source,x:0,y:1,z:.27,w:3,h:2,d:.04},
    {...source,x:0,y:1,z:.09,w:3,h:2,d:.04},
    {...source,x:0,y:.055,z:0,w:8,h:.05,d:8,fixed:true,solid:false},
    {...source,x:0,y:.5,z:-.2,w:3,h:1,d:.04,solid:false}
 ])
 const trace=contacts(g)
 const start=new Vector3(0,.93,0),p=new Vector3(0,.93,.35),velocity=new Vector3(0,0,10)
 trace(-1,start,p,velocity,.07,.07,.2)
 assert.ok(velocity.z<0&&p.z<.09)
 p.set(0,.93,-.31);velocity.set(0,0,-10)
 trace(-1,start,p,velocity,.07,.07,.2)
 near(p.z,-.31);near(velocity.z,-10)
 velocity.set(0,-2,0)
 near(trace(-1,start.set(0,2.3,.09),p.set(0,2.05,.09),velocity,.1,.085,.2),2)
 g.set(1,true)
 near(trace(-1,start,p,velocity,.1,.085,.2),0)
 near(trace(-1,start.set(0,.25,0),p.set(0,.1,0),velocity,.09,.055,.2),.08)
})

test('debris impulses conserve momentum, respect relative mass and never add energy',()=>{
 const collisions=pairs(2)
 const body=(x:number,v:number,m:number)=>({
   pos:new Vector3(x,.41,0),v:new Vector3(v,0,0),spin:new Vector3(),extent:.15,half:.08,
   rolling:false,wet:false,sleep:0,age:.14,inverseMass:1/m
 })
 const a=body(-.12,2,2),b=body(.12,-6,1)
 const before=a.v.lengthSq()*2+b.v.lengthSq()
 collisions.clear();collisions.add(a);collisions.add(b)
 near(2*a.v.x+b.v.x,-2)
 assert.ok(a.v.x<b.v.x&&a.pos.distanceTo(b.pos)>.24)
 assert.ok(a.v.lengthSq()*2+b.v.lengthSq()<before)
})

type Batch=SkinnedMesh<BufferGeometry,MeshStandardMaterial>
function checkBatch(m:Batch){
 const {geometry:g}=m
 const {position,normal,pattern,skinIndex,skinWeight}=g.attributes
 const count=g.drawRange.count
 assert.ok(g.index&&count>0&&count<=g.index.count&&count%3===0)
 for(let j=0;j<count;j++){
  const i:number=g.index.getX(j)
  assert.ok(i<position.count)
  near(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i)),1,.00011)
  assert.equal(skinWeight.getX(i),1)
  assert.ok(skinIndex.getX(i)<m.skeleton.bones.length)
  assert.ok(Number.isFinite(pattern.getX(i)+pattern.getY(i)))
  assert.ok(pattern.getZ(i)>=0&&pattern.getZ(i)<16)
 }
 m.skeleton.update()
 assert.ok(m.skeleton.boneMatrices!.every(Number.isFinite))
 for(const a of Object.values(g.attributes))if(a instanceof BufferAttribute)assert.ok(a.updateRanges.length<=1)
}

test('opaque, glass, dust and chips recycle in place without rendering and free all GPU resources',()=>{
 const parts=Array.from({length:166},(_,i)=>({...source,x:i*.27,surface:surfaces[i%surfaces.length]}))
 const g=new Ground(parts),scene=new Scene(),f=shards(scene,g,()=>{})
 const stone=scene.getObjectByName('Cascotes') as Batch
 const glass=scene.getObjectByName('Vidrio cortado') as Batch
 const dust=scene.getObjectByName('Polvo mineral') as Mesh<InstancedBufferGeometry,ShaderMaterial>
 const fragments=scene.getObjectByName('Esquirlas') as InstancedMesh
 for(const m of [stone,glass,dust]){
  assert.equal(m.userData.fracture,true)
  assert.equal(m.geometry.drawRange.count,0)
 }
 assert.equal(scene.children.length,4)
 let disposed=0
 const freed=()=>disposed++
 for(const mesh of [stone,glass,dust,fragments]){
    mesh.geometry.addEventListener('dispose',freed)
    assert.ok(!Array.isArray(mesh.material))
    mesh.material.addEventListener('dispose',freed)
 }
 fragments.addEventListener('dispose',freed)
 for(const mesh of [stone,glass]){
    mesh.skeleton.computeBoneTexture()
    mesh.skeleton.boneTexture!.addEventListener('dispose',freed)
 }
 for(let i=0;i<parts.length;i++){
    const block=g.set(i,true)!
    f.launch(block,at,.93)
    f.update(.016,(i+1)*.016)
 }
 assert.ok(stone.visible&&glass.visible&&dust.visible&&fragments.visible)
 assert.ok(!stone.material.transparent&&glass.material.transparent)
 checkBatch(stone);checkBatch(glass)
 assert.ok(dust.geometry.instanceCount<=164&&fragments.count<=384)
 assert.equal(dust.geometry.drawRange.count,6)
 assert.equal(dust.receiveShadow,true)
 assert.equal(dust.material.lights,true)
 for(const name of ['pivot','load','grain'])assert.ok(dust.geometry.attributes[name].array.every(Number.isFinite))
 assert.ok(fragments.instanceMatrix.array.every(Number.isFinite))
 f.clear()
 assert.ok(scene.children.every(o=>!o.visible))
 assert.equal(fragments.count,0)
 f.dispose()
 assert.equal(scene.children.length,0)
 assert.equal(disposed,11)
})

test('repair recalls thrown fragments to the original foundation, then clears the batch',()=>{
 const g=new Ground([source])
 const scene=new Scene(),f=shards(scene,g,()=>{})
 const m=scene.getObjectByName('Cascotes') as Batch
 const block=g.set(0,true)!
 const flown={...block,matrix:block.matrix.clone().setPosition(18,1,1)}
 f.launch(flown,new Vector3(17,1,1),.3)
 f.update(1/60,0)
 const bone=m.skeleton.bones[0]
 assert.ok(m.visible&&bone.matrixWorld.elements[12]>15)
 g.set(0,false)
 for(let i=1;i<=18;i++)f.update(1/60,i/60)
 assert.ok(bone.matrixWorld.elements[12]<4)
 f.update(.08,.38)
 assert.ok(!m.visible&&m.geometry.drawRange.count===0)
 f.dispose()
})

test('water entry splashes at sea level, then all effects expire regardless of render rate',()=>{
 for(const fps of [30,60,120]){
   const scene=new Scene(),g=new Ground([{...source,x:20,y:.43,z:46,w:.49,h:.66,d:.18}])
   const splashes:Vector3[]=[]
   const f=shards(scene,g,p=>splashes.push(p.clone()))
   f.launch(g.set(0,true)!,new Vector3(20,.44,46),.09)
   for(let j=0;j<fps*8;j++)f.update(1/fps,j/fps)
   assert.ok(splashes.length>0&&splashes.every(p=>p.y===sea))
   assert.ok(scene.children.every(o=>!o.visible))
   f.dispose()
 }
})

test('a rotated wall deflects fragments along its true normal and the corner outside the wall stays empty',()=>{
 const part={...source,x:0,y:1,z:0,w:4,h:2,d:.052,ry:Math.PI/4}
 const g=new Ground([part])
 const trace=contacts(g)
 const start=new Vector3(1,.8,.45),pos=new Vector3(1,.8,1.08),v=new Vector3(0,0,9)
 trace(-1,start,pos,v,.09,.04,.45)
 near(v.z,9)
 near(pos.z,1.08)
 start.set(.046,.8,.37)
 pos.set(.046,.8,-.25)
 v.set(0,0,-8)
 trace(-1,start,pos,v,.09,.04,.45)
 assert.ok(pos.z<.09&&pos.z>-.03)
 assert.ok(v.x>4&&v.z<0&&v.z>-4)
 near(trace(-1,start.set(.91,2.24,.91),pos.set(.91,2.04,.91),v.set(0,-4,0),.09,.07,.45),0)
})

test('a rounded post rejects empty corners and can turn a glancing blow on either side',()=>{
 const trace=contacts(new Ground([{...source,x:0,y:1,z:0,w:.5,h:2,d:.5,shape:'cylinder'}]))
 const from=new Vector3(),p=new Vector3(),v=new Vector3()
 for(const s of [-1,1]){
  trace(-1,from.set(s*.23,.45,.44),p.set(s*.23,.45,.211),v.set(0,0,-9),.064,.05,.22)
  near(v.z,-9)
  trace(-1,from.set(s*.23,.45,.44),p.set(s*.23,.45,-.08),v.set(0,0,-9),.064,.05,.22)
  assert.ok(p.z<.17&&p.z>.117&&v.x*s>2)
 }
})

test('debris follow a moving car roof between cells, with no phantom support left behind',()=>{
 const g=new Ground([{...source,x:0,y:.79,z:0,w:1.9,h:.58,d:3,automobile:'school'}])
 const trace=contacts(g)
 const p=new Vector3(),start=new Vector3(),v=new Vector3()
 const roof=(x:number)=>trace(-1,start.set(x,1.31,0),p.set(x,1.1,0),v.set(0,-3,0),.08,.054,.21)
 near(roof(0),1.08)
 assert.equal(trace.support,0)
 const c=g.pieces[0]
 for(const x of [3.7,27.42,-.45,0]){
  const delta=new Vector3(x-c.part.x,0,0)
  c.part.x=x
  c.matrix.setPosition(x,c.part.y,0)
  c.box.translate(delta)
  trace.refresh()
  near(roof(x-delta.x),Math.abs(delta.x)>.95?0:1.08)
  near(roof(x),1.08)
  assert.equal(trace.support,0)
  near(roof(x+1.5),0)
 }
})

test('inlaid tile and inclined walkway heights agree with the live foot surface',()=>{
 const tile:Part={...source,x:0,y:.026,z:0,w:8,h:.112,d:8,solid:false,fixed:true,extra:[
  {...source,x:0,y:.078,z:0,w:2,h:.068,d:3,shape:'weatheredPaver',solid:false}
 ]}
 const ramp:Part={...source,x:12,y:.55,z:0,w:4,h:.149,d:2,rz:.218,tread:.22}
 const g=new Ground([tile,ramp])
 const trace=contacts(g)
 const p=new Vector3(),start=new Vector3(),v=new Vector3()
 for(const x of [.19,1.97,10.64,12,13.07]){
  const y=g.footHeight(x,0,x<10?0:.92)
  const top=trace(-1,start.set(x,y+.34,0),p.set(x,y+.019,0),v.set(0,-5,0),.09,.04,.18)
  near(top,y)
 }
})

test('suspended dust sorts in view space, keeps a metric size, and culls behind the camera',()=>{
 const scene=new Scene()
 const camera=new PerspectiveCamera(65,1.77,.04,320)
 const ground=new Ground([])
 const fog=dust(scene,ground,contacts(ground))
 const mesh=scene.getObjectByName('Polvo mineral')
 assert.ok(mesh instanceof Mesh&&mesh.geometry instanceof InstancedBufferGeometry)
 const g=mesh.geometry
 const warm=new Color('#cc9966')
 for(const z of [-3,4,-24,-8]){
  fog.puff(new Vector3(0,0,z),.71,warm,0,.81)
 }
 fog.update(1/60,0,camera)
 const position=g.getAttribute('pivot'),grain=g.getAttribute('grain')
 assert.ok(g.instanceCount>16)
 for(let i=0;i<g.instanceCount;i++){
  const z=position.getZ(i)
  assert.ok(z<0)
  if(i)assert.ok(z>=position.getZ(i-1))
  assert.ok(grain.getX(i)>0&&grain.getY(i)>0)
 }
 camera.rotation.y=Math.PI
 fog.update(1/60,.0167,camera)
 assert.ok(g.instanceCount>0)
 for(let i=0;i<g.instanceCount;i++)assert.ok(position.getZ(i)>0)
 camera.rotation.y=Math.PI/2
 fog.update(1/60,.0334,camera)
 assert.equal(g.instanceCount,0)
 assert.equal(mesh.visible,false)
 fog.dispose()
})

test('rain lowers dust concentration, water suppresses the plume and repaired joints clear it',()=>{
 const run=(wet:number)=>{
  const scene=new Scene(),ground=new Ground([source])
  const field=new DataTexture(new Uint8Array([255,255,255,255]),1,1)
  const beacon={angularField:{value:field},lampOrigin:{value:new Vector3()},lampDirection:{value:new Vector4()}}
  const sample=dust(scene,ground,contacts(ground),{wet:{value:wet},sunset:{value:0},beacon})
  const block=ground.set(0,true)!
  const mesh=scene.getObjectByName('Polvo mineral')
  assert.ok(mesh instanceof Mesh&&mesh.geometry instanceof InstancedBufferGeometry)
  const g=mesh.geometry
  const tone=new Color(source.color)
  sample.puff(new Vector3(0,sea-.2,45),1,tone,0,1)
  sample.update(.02,.02)
  assert.equal(g.instanceCount,0)
  sample.puff(at,.92,tone,.05,.97,block.id)
  for(let i=0;i<24;i++)sample.update(1/60,.06+i/60)
  const a=g.getAttribute('grain')
  const alpha=Array.from({length:g.instanceCount},(_,i)=>a.getY(i)).reduce((sum,x)=>sum+x,0)
  assert.ok(alpha>0)
  ground.set(0,false)
  for(let i=0;i<16;i++)sample.update(1/60,1+i/60)
  assert.equal(g.instanceCount,0)
  let released=0,shared=0
  field.addEventListener('dispose',()=>shared++)
  mesh.material.uniforms.flecks.value.addEventListener('dispose',()=>released++)
  sample.dispose()
  assert.equal(released,1)
  assert.equal(shared,0)
  field.dispose()
  return alpha
 }
 const dry=run(0),rain=run(1)
 assert.ok(rain<dry*.56)
})
