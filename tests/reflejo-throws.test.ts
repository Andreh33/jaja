import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { Ground, bodyAt, type Piece } from '../src/components/reflejo/ground'
import { instrument } from '../src/components/reflejo/sound'
import { oddities } from '../src/components/reflejo/powers/throws'

const keys=['granja-orea','megias-frutas','gigantes-street-food','precios-locos','05-maquinaria']
function trial(){
 const scene=new Scene()
 const ground=new Ground(Array.from({length:11},(_,i)=>({
   x:0,y:1.55,z:5+i*4,w:6,h:3.1,d:.24,surface:'brick',color:'#f87245'
 })))
 const body=bodyAt(0,0)
 const hits:{radius:number;id?:number}[]=[]
 const tools={detonate(p:Vector3,radius:number,force:number,o?:Piece){
   assert.ok(p.toArray().every(Number.isFinite)&&radius>0&&force>0)
   assert.ok(arguments.length<=4)
   if(o)ground.set(o.id,true)
   hits.push({radius,id:o?.id})
   return o?1:0
 }}
 const fx=oddities(scene,ground,tools as Parameters<typeof oddities>[2],instrument(ground))
 const cast=(name:string)=>fx.cast(name,new Vector3(0,1.56,0),new Vector3(0,0,1))
 const advance=(duration:number,fps:number)=>{
  for(let i=0;i<duration*fps;i++)fx.update(1/fps,i/fps,body)
  scene.updateMatrixWorld(true)
  scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 }
 return {fx,cast,hits,scene,advance}
}

test('Reflejo · emu changes targets, melon bursts after two rebounds, refrigerator folds and saw crosses walls',()=>{
 for(const fps of [30,60]){
  for(const key of keys){
   const {fx,cast,hits,scene,advance}=trial()
   cast(key)
   const projectile=scene.children[0].children[1]
   assert.ok(projectile)
   advance(1,fps)
   if(key==='granja-orea'){
    const beak=projectile.getObjectByName('Mandíbula')!
    const shin=projectile.getObjectByName('Tarso de tres dedos 1')!
    const before=shin.matrixWorld.clone()
    assert.ok(beak)
    advance(.26,fps)
    assert.ok(!before.equals(shin.matrixWorld))
    advance(31,fps)
    assert.ok(scene.children[0].children.includes(projectile))
    assert.ok(new Set(hits.map(h=>h.id)).size>3)
   }else if(key==='precios-locos'){
    assert.ok(projectile.getObjectByName('Puerta del frigorífico')!.rotation.y>.19)
    assert.ok(projectile.getObjectByName('Condensador y carcasa')!.scale.y<1)
   }
   advance(8,fps)
   if(key==='megias-frutas'){
    assert.equal(hits.length,3)
    assert.ok(hits[2].radius>hits[0].radius)
   }
   if(key==='05-maquinaria')assert.equal(hits.length,11)
   assert.ok(hits.length>=2)
   assert.equal(scene.children[0].children.length,1)
   fx.dispose()
   assert.equal(scene.children.length,0)
  }
 }
})

test('Reflejo · special throws use bounded, reusable assemblies and ignore unknown projects',()=>{
 const {fx,scene,cast,advance}=trial()
 cast('other')
 assert.equal(scene.children[0].children.length,1)
 for(let i=0;i<36;i++)cast(keys[i%keys.length])
 advance(.2,30)
 assert.ok(scene.children[0].children.length<=9)
 fx.clear()
 assert.equal(scene.children[0].children.length,1)
 cast('granja-orea')
 const emu=scene.children[0].children[1]
 cast('granja-orea')
 assert.equal(scene.children[0].children[1],emu)
 fx.dispose();fx.dispose()
 cast('05-maquinaria')
 assert.equal(scene.children.length,0)
})
