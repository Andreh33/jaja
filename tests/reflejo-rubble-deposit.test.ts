import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Ground} from '../src/components/reflejo/ground'
import {deposit} from '../src/components/reflejo/rubble/deposit'

function studio(n=4){
 const ground=new Ground(Array.from({length:n},(_,i)=>({
  x:3+i%3,z:2,y:1.75,w:2.32,h:2.66,d:.381,
  surface:i%3===0?'brick':i%3===1?'glass':'wood',color:['#a35b36','#8fb6c9','#ad7644'][i%3]
 })))
 const scene=new T.Scene()
 const camera=new T.PerspectiveCamera(54,16/9,.03,460)
 const pile=deposit(scene,ground)
 const impact=new T.Vector3(3,.96,2)
 const chunks=()=>scene.children as T.Mesh<T.InstancedBufferGeometry,T.MeshStandardMaterial>[]
 const pass=(seconds=1/60)=>pile.update(seconds,seconds,camera)
 const total=()=>chunks().reduce((s,c)=>s+c.geometry.instanceCount,0)
 function spray(id:number,rest=false){
  ground.set(id,true)
  pile.spray(ground.pieces[id],impact,1.22,rest)
 }
 return {ground,scene,camera,pile,impact,chunks,pass,total,spray}
}

test('permanent gravel is owned by individual repairs, never a lifetime or global ring buffer',()=>{
 const {ground,pile,camera,chunks,total,pass,spray}=studio(115)
 pile.prime()
 assert.equal(chunks().length,1)
 const first=chunks()[0]
 assert.ok(first.visible&&first.userData.fracture&&first.receiveShadow)
 assert.equal(first.geometry.drawRange.count,0)
 spray(0)
 pass()
 const one=total()
 assert.ok(one>70&&one<=160)
 spray(0)
 pass()
 assert.equal(total(),one)
 for(let i=1;i<115;i++)spray(i)
 pass()
 assert.equal(total(),115*one)
 const slots=chunks().map(c=>c.geometry.getAttribute('bed') as T.InstancedBufferAttribute)
 const versions=slots.map(a=>a.version)
 camera.position.set(190,123,-170)
 pass(355)
 assert.ok(chunks().every(c=>!c.visible))
 camera.position.set(0,1.83,6.11)
 pass()
 assert.ok(chunks().every(c=>c.visible))
 assert.equal(total(),115*one)
 assert.deepEqual(slots.map(a=>a.version),versions)
 ground.set(2,false)
 ground.set(48,false)
 pass()
 assert.equal(total(),113*one)
 pile.clear()
 assert.equal(total(),0)
 assert.equal(chunks().length,1)
 spray(1,true)
 pass()
 assert.equal(total(),one)
 pile.dispose()
 assert.equal(chunks().length,0)
})

test('relocated debris follows the landing transform and restores identical beds without replaying flights',()=>{
 const {ground,pile,chunks,pass,spray}=studio(2)
 ground.pieces[0].matrix.setPosition(32,2.1,3)
 function extract(sleep:boolean){
  spray(0,sleep)
  pass()
  const g=chunks()[0].geometry
  const p=g.attributes.quarry,q=g.attributes.bed,s=g.attributes.splinter
  const data:number[]=[]
  let smallest=Infinity,longest=0
  for(let i=0;i<g.instanceCount;i++){
   assert.ok(p.getX(i)>30&&q.getX(i)>26)
   assert.ok(q.getY(i)>=0&&q.getY(i)<.37)
   assert.equal(p.getW(i)+q.getW(i)<0,sleep)
   smallest=Math.min(smallest,s.getX(i));longest=Math.max(longest,s.getX(i))
   data.push(q.getX(i),q.getY(i),q.getZ(i),s.getX(i),s.getY(i),s.getZ(i))
  }
  assert.ok(longest>smallest*6&&data.length>0&&data.every(Number.isFinite))
  return data
 }
 const flight=extract(false)
 pile.clear()
 assert.deepEqual(extract(true),flight)
 pile.dispose()
})

test('repair history overflow and repeated re-breaks retain only existing damage',()=>{
 const {ground,pile,chunks,pass,spray,total}=studio(3)
 spray(0)
 pass()
 const count=total()
 spray(1)
 for(let j=0;j<2222;j++){ground.set(2,true);ground.set(2,false)}
 ground.set(0,false)
 pass()
 assert.equal(count,total())
 spray(0)
 pass()
 assert.equal(total(),2*count)
 let disposed=0
 const first=chunks()[0]
 first.geometry.addEventListener('dispose',()=>disposed++)
 first.material.addEventListener('dispose',()=>disposed++)
 pile.dispose()
 assert.equal(disposed,2)
})
