import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene} from 'three'
import {Ground,bodyAt} from '../src/components/reflejo/ground'
import {pesca} from '../src/components/reflejo/pesca'
import {amarres,canoas} from '../src/components/reflejo/canoa'
import {loadRivers} from '../src/components/reflejo/vega/cauces'
import {encounter,basicGear,methods,species,fishFor,fightStep,type Fish,type FishingGear} from '../src/components/reflejo/pesca-reglas'

test('cada método y señuelo atrae sus especies, con versiones legendarias de valor cien veces superior',()=>{
 for(const [method,m] of methods.entries())for(const lure of m.lures){
  const found=new Set<number>()
  for(let i=0;i<100;i++){
   const fish=encounter({...basicGear,method,lure},.64,false,()=>i*.01)
   found.add(fish.species)
  }
  assert.deepEqual([...found].sort(),[[0],[2,3,4],[1],[0,1,2,3,4]][method])
 }
 for(const [i,s] of species.entries()){
  const normal=fishFor(i,s.max,false)!,rare=fishFor(i,s.max,true)!
  assert.equal(rare.price,100*normal.price)
  assert.equal(rare.kg,normal.kg)
  assert.equal(fishFor(i,s.max+1,true),undefined)
  assert.equal(fishFor(i,s.min-.5,false),undefined)
 }
 assert.equal(fishFor(-1,43,true),undefined)
 assert.equal(fishFor(3,Number.NaN,false),undefined)
 assert.ok(encounter(basicGear,.5,false,()=>0).legendary)
})

const top={rod:3,lure:2,line:3,reel:3,method:1}
function simulate(gear:FishingGear,index:number,hz:number){
 const fish=fishFor(index,species[index].max,true)!
 const state={progress:0,pressure:.39,over:0,loose:0}
 let hold=true
 for(let i=0;i<50*hz;i++){
  if(state.pressure>.74)hold=false
  if(state.pressure<.34)hold=true
  const loss=fightStep(state,gear,fish,i/hz,1/hz,hold,13)
  if(loss)return {loss,time:i/hz}
  if(state.progress===1)return {time:i/hz}
 }
 throw Error('combate sin progreso')
}
test('siluro de tamaño humano, el combate más largo, exige equipo reforzado y se puede ganar con buena tensión',()=>{
 assert.ok(species[3].min>=175&&species[3].max<=195)
 for(const hz of [24,60,120]){
  for(const line of [0,1,2])assert.match(simulate({...top,line},3,hz).loss!,/sedal/)
  for(const gear of [{...top,reel:0},{...top,rod:1}])assert.match(simulate(gear,3,hz).loss!,/caña y carrete/)
  const hardest=simulate(top,3,hz)
  assert.ok(!hardest.loss&&hardest.time>8)
  for(const i of [0,1,2,4]){
   const s=simulate(top,i,hz)
   assert.ok(!s.loss&&s.time<hardest.time)
  }
 }
})

test('a bordo se guarda el remo y se lanza desde la altura del asiento. La captura espera una sola decisión',async()=>{
 const previous=globalThis.fetch
 globalThis.fetch=async path=>new Response(readFileSync('public'+String(path).split('?')[0]))
 try{await loadRivers()}finally{globalThis.fetch=previous}
 const scene=new Scene(),ground=new Ground([]),a=amarres[0],player=bodyAt(a.x,a.z,.103)
 const boat=canoas(scene,ground,true)
 const found:Fish[]=[]
 let gear={...top,method:2,lure:1}
 const game=pesca(scene,ground,true,undefined,{gear:()=>gear,boat:()=>boat.active?boat.eye:undefined,catch:fish=>found.push(fish)})
 try{
  assert.ok(boat.start(player))
  boat.update(.016,0,player)
  assert.ok(scene.getObjectByName('Guantes de remo'))
  const view=game.start(player,a.yaw)!
  assert.ok(view)
  boat.fishing(game.active);boat.update(.016,0,player)
  assert.ok(!scene.getObjectByName('Guantes de remo'))
  const tick=()=>game.update(1/30,0,player,view.yaw,view.pitch)
  assert.equal(scene.getObjectByName('Pesca · equipo')!.position.y,boat.eye)
  assert.ok(scene.getObjectByName('Aparejo · Lombriz'))
  for(let i=0;i<30;i++)boat.step(1/30,1,0)
  tick()
  assert.ok(game.active)
  assert.equal(game.status().button,'Cebo')
  game.pulse(true);game.pulse(false)
  assert.equal(game.status().button,'Lanzar')
  game.pulse(true);game.pulse(false)
  assert.equal(game.status().button,'Lance')
  gear={...basicGear,method:3}
  for(let i=0;i<600&&!found.length;i++){
   const status=game.status()
   if(status.button==='Clavar'||(status.tension??1)<.34)game.pulse(true)
   if((status.tension??0)>.74)game.pulse(false)
   tick()
  }
  assert.equal(found.length,1)
  assert.equal(found[0].species,1)
  for(let i=0;i<61;i++){game.pulse(true);game.pulse(false);tick()}
  assert.equal(found.length,1)
  assert.equal(game.status().button,'Captura')
  game.resolve(true);game.resolve(false);tick()
  assert.equal(game.status().button,'Cebo')
  game.pulse(true);game.pulse(false)
  assert.equal(game.status().button,'Lanzar')
  assert.ok(scene.getObjectByName('Aparejo · Boile con plomo'))
  boat.fishing(false);boat.update(.016,0,player)
  assert.ok(scene.getObjectByName('Guantes de remo'))
 }finally{game.dispose();boat.dispose()}
})

test('el jugador puede llevar la caña al caminar y el sedal no se estira sin límite al abandonar el lance',async()=>{
 const previous=globalThis.fetch
 globalThis.fetch=async path=>new Response(readFileSync('public'+String(path).split('?')[0]))
 try{await loadRivers()}finally{globalThis.fetch=previous}
 const scene=new Scene(),game=pesca(scene,new Ground([]),false,undefined,{gear:()=>basicGear,boat:()=>undefined,catch(){}})
 const b=bodyAt(3803.64,4508.58,0)
 try{
  const pose=game.start(b)!
  assert.ok(pose)
  const tick=()=>game.update(.05,0,b,pose.yaw,pose.pitch)
  b.x-=2;tick()
  assert.ok(game.active)
  assert.equal(scene.children[0].position.x,b.x)
  b.x+=2;tick();game.pulse(true);game.pulse(false)
  assert.equal(game.status().button,'Lanzar')
  game.pulse(true);game.pulse(false)
  // A short cast on this bank has twelve metres of spare line. Walk
  // directly away from the hook so that every step pays out more line.
  const start={x:b.x,z:b.z}
  const retreat=(distance:number)=>{
   b.x=start.x+Math.sin(pose.yaw)*distance
   b.z=start.z+Math.cos(pose.yaw)*distance
   tick()
  }
  for(let i=1;i<=59;i++){
   retreat(i*.2)
   assert.notEqual(game.status().button,'Repetir')
  }
  retreat(12.2)
  assert.equal(game.status().score,'Te alejaste del lance')
 }finally{game.dispose()}
})
