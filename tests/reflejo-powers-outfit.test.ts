import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {figure} from '../src/components/reflejo/figures'
import {outfit} from '../src/components/reflejo/powers/outfit'

test('equipment tracks harness and ankles, preserves the reflection mask and never stacks meshes on swaps',()=>{
 for(const kind of [0,1,2,3,4] as const){
  const model=figure({kind,color:3},1,true)
  const {root}=model
  const scene=new T.Scene()
  scene.add(root)
  const suit=root.getObjectByName('Traje')!
  suit.layers.enable(5)
  const gear=outfit(model)
  gear.update('granja-orea',0)
  const bag=root.getObjectByName('Orea · mochila de campo')!
  assert.equal(bag.parent,root.getObjectByName('Peto'))
  assert.ok(bag.visible)
  gear.update('mayor',.1)
  const sash=root.getObjectByName('Alcaldía · medalla y banda')!
  assert.ok(!bag.visible&&sash.visible)
  assert.equal(sash.parent,root.getObjectByName('Peto'))
  gear.update('zonasport',.2)
  const shoe=root.getObjectByName('Zona Sport · izquierda')!
  assert.ok(!bag.visible&&!sash.visible&&shoe.visible)
  assert.equal(shoe.parent,root.getObjectByName('Pie -1'))
  gear.update('granja-orea',.3)
  assert.ok(bag.visible&&!sash.visible&&!shoe.visible)
  gear.update('autoescuela-agora',.4)
  assert.ok(!bag.visible&&!sash.visible&&!shoe.visible)
  let resident=0,freed=0
  root.traverse(node=>{
   if(!(node instanceof T.Mesh)||node===suit)return
   assert.equal(node.layers.mask,suit.layers.mask)
   assert.equal(node.onBeforeRender,suit.onBeforeRender)
   node.geometry.addEventListener('dispose',()=>freed++)
   node.material.addEventListener('dispose',()=>freed++)
   resident+=2
   if(node.material.map){
    node.material.map.addEventListener('dispose',()=>freed++)
    resident++
   }
  })
  gear.dispose()
  assert.equal(freed,resident)
  assert.equal(root.getObjectByName('Zona Sport · izquierda'),undefined)
  assert.equal(root.getObjectByName('Orea · mochila de campo'),undefined)
  model.dispose()
  assert.equal(scene.children.length,0)
 }
})

test('the heel trail follows the gait, clears on teleport and stops cleanly at rest',()=>{
 const model=figure({kind:1,color:2},0)
 const gear=outfit(model)
 const {root}=model
 let time=0
 function walk(speed:number,frames:number){
  for(let i=0;i<frames;i++){
   root.position.z-=speed/60
   model.animate(1/60,{time:time+=1/60,grounded:true,speed,vy:0,action:0,aim:0})
   gear.update('zonasport',time)
  }
 }
 walk(0,6)
 const strip=root.getObjectByName('Zona Sport · estela 1') as T.Mesh
 assert.ok(!strip.visible)
 walk(17,89)
 assert.ok(strip.visible&&strip.geometry.drawRange.count>40)
 const coordinates=strip.geometry.attributes.position
 assert.ok(coordinates.array.every(Number.isFinite))
 root.position.x+=83
 walk(17,1)
 assert.equal(strip.visible,false)
 walk(17,16)
 assert.ok(strip.visible)
 walk(0,87)
 assert.ok(!strip.visible)
 walk(11,60)
 gear.update('',time)
 assert.ok(!strip.visible)
 assert.equal(strip.geometry.drawRange.count,0)
 gear.dispose()
 model.dispose()
})
