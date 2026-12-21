import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {figure} from '../src/components/reflejo/figures'
import {tennis,validTennisEvent,nearCourt,type TennisEvent} from '../src/components/reflejo/tennis'
import {launch,marker,score,base,net,axis} from '../src/components/reflejo/tennis/rally'

function play(){
 const a=new T.Scene(),b=new T.Scene()
 const swings:TennisEvent[]=[]
 const west=tennis(a,e=>{assert.ok(validTennisEvent(e));swings.push(e);east.receive(0,e);east.receive(0,e)})
 const east=tennis(b,e=>{assert.ok(validTennisEvent(e));swings.push(e);west.receive(1,e);west.receive(1,e)})
 const models=Array.from({length:4},(_,i)=>figure({kind:1,color:i},i%2,true))
 const [one,two,three,four]=models
 a.add(one.root,two.root);b.add(three.root,four.root)
 const ra=new Map([[1,two]]),rb=new Map([[0,three]])
 west.join(0);east.join(1)
 for(const [i,m] of models.entries()){
  const start=west.start(i%2)
  m.root.position.set(start.x,.161,start.z)
  m.root.rotation.y=start.yaw
  assert.ok(nearCourt(m.root.position))
 }
 let time=0
 function tick(count=1){
  for(let i=0;i<count;i++){
   time+=1/60
   for(const m of models)m.animate(1/60,{speed:0,time,vy:0,grounded:true,action:0,aim:0})
   west.update(1/60,time,0,one,ra)
   east.update(1/60,time,1,four,rb)
  }
 }
 function close(){west.dispose();east.dispose();for(const m of models)m.dispose()}
 return {west,east,swings,one,two,a,tick,close}
}

test('duplicate packets do not duplicate strokes, and both players can rally at their baselines',()=>{
 const {one,two,west,east,tick,close,swings}=play()
 tick(10)
 assert.ok(one.root.getObjectByName('Raqueta 0'))
 assert.ok(two.root.getObjectByName('Raqueta 1'))
 assert.equal(west.status().side,-1)
 assert.equal(east.status().side,1)
 east.hit();tick()
 assert.equal(swings.filter(e=>e.kind==='hit').length,0)
 west.hit()
 tick()
 for(let n=0;n<6;n++){
  const player=n%2===0?east:west
  let i=0
  while(swings.filter(e=>e.kind==='hit').length<n+2&&++i<194){
   if(i%11===1)player.hit()
   tick()
  }
  assert.ok(i<194,'rally '+n+' '+JSON.stringify(swings))
 }
 assert.ok(swings.every(e=>e.kind!=='point'))
 tick(195)
 assert.equal(west.status().score,'15 · 0')
 assert.equal(west.status().score,east.status().score)
 east.leave();tick()
 assert.equal(west.status().waiting,true)
 assert.equal(two.root.getObjectByName('Raqueta 1'),undefined)
 east.join(1);tick()
 assert.equal(west.status().score,'0 · 0')
 west.disconnect(1)
 assert.equal(west.status().waiting,true)
 close()
})

test('double bounce scores one point, ends a game and passes service to the other seat',()=>{
 const {west,east,tick,close}=play()
 tick()
 for(let j=0;j<4;j++){
  west.hit()
  tick(321)
  assert.equal(west.status().score,east.status().score)
 }
 assert.equal(west.status().server,1)
 assert.equal(east.status().server,1)
 east.hit();tick(214)
 assert.equal(west.status().score,'0 · 15')
 assert.equal(west.status().score,east.status().score)
 close()
})

test('serve and rally clear the tape, land on clay and end after a second bounce or a fault',()=>{
 const v=new T.Vector3()
 for(const s of [-1,1])for(const serve of [true,false]){
  const e:TennisEvent={kind:'hit',x:net+s*11.88,y:serve?2.19:.32,z:axis-.9,n:2,a:0,b:0,power:.65,target:3.71}
  const ball=launch(e,serve,s)
  const crossing=ball.first*(net-e.x)/(ball.tx-e.x)
  assert.ok(ball.at(crossing,v).y>1.31)
  assert.ok(Math.abs(ball.at(ball.first,v).y-base)<1e-6)
  assert.ok(ball.at(ball.first+.08,v).y>base)
  assert.ok(Math.abs(ball.at(ball.finish,v).y-base)<1e-6)
  assert.equal(launch({...e,target:4.71},serve,s).out,true)
  assert.equal(validTennisEvent({...e,target:Infinity}),false)
  assert.equal(validTennisEvent({...e,n:NaN}),false)
 }
 assert.equal(score(3,3),'Iguales')
 assert.equal(marker(5,4),0)
 assert.equal(marker(6,4),-1)
})
