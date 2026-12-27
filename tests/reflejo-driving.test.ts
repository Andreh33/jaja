import assert from 'node:assert/strict'
import test from 'node:test'
import {Scene,type InstancedBufferGeometry,type Mesh} from 'three'
import {Ground,bodyAt} from '../src/components/reflejo/ground'
import type {VehiclePose} from '../src/components/reflejo/network/types'
import {cruise} from '../src/components/reflejo/vehicles/cruise'
import {breakdown} from '../src/components/reflejo/vehicles/damage'
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics'
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics'
import {cushionLevel,cushionNear,speedCushions} from '../src/components/reflejo/vehicles/speed-cushions'

const start:VehiclePose={x:0,y:0,z:-60,yaw:0,speed:0,steer:0,lights:0,id:44}
function drive(init:Partial<VehiclePose>={},slot=5){
 const ground=new Ground([]),p={...start,...init},spec=trafficSpec(p,slot)
 const mode=vehiclePhysics(ground,spec)
 function ticks(count:number,throttle=0,turn=0,brake=false,hz=60){
  for(let i=0;i<count;i++)mode.step(p,1/hz,throttle,turn,brake)
 }
 return {ground,mode,p,spec,ticks}
}

test('boost runs three seconds, including variable frame rate and brakes interlock',()=>{
 for(const hz of [20,60,120]){
  const {p,mode,ticks}=drive()
  assert.ok(mode.triggerNitro(p))
  assert.ok(!mode.triggerNitro(p))
  ticks(hz,0,0,false,hz)
  assert.ok(Math.abs(mode.nitro-2)<1e-6)
  assert.equal(p.speed*3.6,100)
  ticks(2*hz,0,0,false,hz)
  assert.equal(mode.nitro,0)
  ticks(hz,0,0,false,hz)
  assert.ok(p.speed*3.6<100)
  assert.ok(mode.triggerNitro(p))
  ticks(1,0,0,true)
  assert.equal(mode.nitro,0)
  mode.setStalled(true)
  ticks(12,1)
  assert.equal(p.speed,0)
  assert.ok(!mode.triggerNitro(p))
 }
 const bus=drive({},0)
 assert.ok(!bus.mode.triggerNitro(bus.p))
})
test('sliding rotates the chassis ahead of its velocity. Burnout drives only the rear axle, then bursts tyres',()=>{
 const a=drive({speed:19})
 a.ticks(20,1,1,true)
 const heading=Math.atan2(a.p.x,a.p.z-start.z)
 assert.ok(a.p.yaw<heading-.12)
 assert.ok(a.mode.drift>.7&&a.mode.tyres>0&&a.mode.tyres<.1)
 const b=drive()
 b.ticks(7*60,1,0,true)
 assert.equal(b.p.z,start.z)
 assert.equal(b.mode.spin,0)
 assert.notEqual(b.mode.rearSpin,0)
 assert.ok(b.mode.burning&&b.mode.burnout)
 b.ticks(2*60,1,0,true)
 assert.equal(b.mode.tyres,1)
 assert.ok(!b.mode.burning&&!b.mode.triggerNitro(b.p))
 b.ticks(2*60,1)
 assert.ok(b.p.speed>0&&b.p.speed<=4.6)
 b.mode.setWear(0);b.ticks(60,1)
 assert.ok(b.p.speed>8)
})
test('ambient and race cars collide by relative normal speed, including patrol, but start ghosts separate',()=>{
 const target={...start,id:2,speed:7,yaw:Math.PI,z:-54,w:1.9,h:1.48,d:4.26,bus:false}
 for(const id of [2,-1,-2,-3]){
  const {p,mode,ticks}=drive({speed:12})
  const other={...target,id}
  mode.traffic(p,id>0?[other]:undefined,id<0?[other]:[])
  ticks(13)
  assert.ok((p.damage??0)>.21)
  assert.ok(p.speed<.1)
  assert.ok(p.z<target.z-4)
 }
 const f=drive({speed:11})
 f.mode.traffic(f.p,undefined,[{...f.p,id:-1}])
 f.ticks(4)
 assert.equal(f.p.damage,undefined)
 assert.ok(f.p.speed>10)
 const g=drive()
 g.mode.traffic(g.p,[{...target,z:-56}],[])
 g.ticks(1)
 assert.ok(g.mode.impactSpeed>6&&g.p.z<start.z)
})
test('wheel contacts use the mesh height outside races and inclines alter gravity without lifting the whole car twice',()=>{
 const scene=new Scene(),bumps=speedCushions(scene)
 const group=scene.children[0]
 assert.ok(group.children.length>15)
 for(const child of group.children){
  const {x,y,z}=child.position
  const b=cushionNear(x,z)!
  assert.equal(child.rotation.y,b.yaw)
  assert.ok(Math.abs(cushionLevel(b,x,z)-y-.089)<.001)
 }
 bumps.racing(true);assert.equal(group.visible,false)
 bumps.dispose();assert.equal(scene.children.length,0)
 const level=(race:boolean)=>{
  const {mode,p,spec,ticks}=drive({x:-65,z:-9,speed:1})
  p.z-=spec.wheelbase*.5
  mode.setRacing(race)
  ticks(1)
  return p.y
 }
 assert.ok(level(false)>level(true)+.031)
 const slope=(grade:number)=>{
  const {mode,p,ground,ticks}=drive({speed:8})
  ground.extension={relativeRise:(_,z)=>grade*z,blocked:()=>false,roof:()=>0}
  ticks(20)
  assert.ok(Math.abs(mode.grade+Math.atan(grade))<1e-7)
  assert.ok(Math.abs(p.y)<.2)
  return p.speed
 }
 assert.ok(slope(-.1)>slope(.1)+.46)
})
test('burning wheels share a bounded plume buffer with radiator smoke and fade out',()=>{
 const scene=new Scene(),fx=breakdown(scene,{wet:{value:0},sunset:{value:0}})
 const {p,spec}=drive()
 const g=(scene.getObjectByName('Vapor de radiador') as Mesh<InstancedBufferGeometry>).geometry
 for(let i=0;i<180;i++){fx.tyres(p,spec,1,true,1/60);fx.tick(1/60)}
 assert.ok(g.instanceCount>40&&g.instanceCount<=224)
 let flames=0
 for(let i=0;i<g.instanceCount;i++)if(g.attributes.optics.getX(i)>1)flames++
 assert.ok(flames>0)
 fx.tick(4);fx.tick(.01)
 assert.equal(g.instanceCount,0)
 fx.dispose();assert.equal(scene.children.length,0)
})
test('dashboard tracks burst tyres independently of motor damage and the repair action restores them',()=>{
 const p={...start,id:0,z:0},ground=new Ground([{x:0,y:.9,z:0,w:1.82,h:1.43,d:4.22,color:'#333333',surface:'steel',traffic:5,automobile:'occasion',fixed:true}])
 type Host=Parameters<typeof cruise>[0]
 let taken=false
 const driver=cruise({ground,body:bodyAt(-2,0),blocks:{} as Host['blocks'],active:()=>true,room:()=>null,
  sound:{emit(){},hit(){},motor(){}},notify(){},changed(){},
  ride:{motion:()=>taken?undefined:p,pose:pose=>{taken=true;Object.assign(p,pose)},reset:()=>{taken=false}}})
 assert.ok(driver.enter()&&driver.carOnly)
 driver.frame(1,true)
 for(let i=0;i<100;i++)driver.step(.1,1,0,true)
 assert.equal(driver.panel()?.tyres,1)
 assert.equal(driver.panel()?.damage,0)
 driver.control('repair',true)
 assert.ok(driver.panel()!.repair>0)
 for(let i=0;i<40;i++)driver.step(.1,0,0,false)
 assert.equal(driver.panel()?.tyres,0)
 assert.ok(driver.triggerNitro())
 driver.setStalled(true)
 assert.ok(driver.stalled&&driver.panel()?.rpm===0&&driver.panel()?.nitro===0)
 driver.setStalled(false);driver.exit(true)
 assert.equal(driver.vehicle,undefined)
 driver.dispose()
})

test('cold idle emits from behind the car, stops at speed and frees its existing pool',()=>{
 const scene=new Scene(),light={wet:{value:0},sunset:{value:0}},fx=breakdown(scene,light)
 const {p,spec}=drive()
 p.yaw=Math.PI/2;p.speed=0
 const g=(scene.getObjectByName('Vapor de radiador') as Mesh<InstancedBufferGeometry>).geometry
 const cycle=()=>{for(let i=0;i<60;i++){fx.exhaust(p,spec,.5,1/60);fx.tick(1/60)}}
 cycle();assert.equal(g.instanceCount,0)
 light.sunset.value=1;cycle();assert.ok(g.instanceCount>1&&g.instanceCount<12)
 for(let i=0;i<g.instanceCount;i++)assert.ok(g.attributes.parcel.getX(i)<p.x-spec.length*.45)
 p.speed=22;cycle();assert.equal(g.instanceCount,0)
 fx.dispose()
})
