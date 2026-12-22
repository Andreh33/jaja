import {workshop} from '../src/components/reflejo/workshop'
import {Vector3,Scene} from 'three'
import {bodyAt} from '../src/components/reflejo/ground'
import {cruise} from '../src/components/reflejo/vehicles/cruise'
import {breakdown} from '../src/components/reflejo/vehicles/damage'
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Ground,works,bounds,canal} from '../src/components/reflejo/ground'
import {buildCity,type Part} from '../src/components/reflejo/city'
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics'
import {assembly,type VehicleSpec} from '../src/components/reflejo/vehicles/assembly'
import {road} from '../src/components/reflejo/poniente/routes'
import type {VehiclePose} from '../src/components/reflejo/network/types'

const fake:VehicleSpec={
 width:1.82,length:4.34,height:1.46,track:1.58,wheelbase:2.6,radius:.348,steering:.552,
 rest:{x:0,y:0,z:0,yaw:0,speed:0,steer:0,lights:0,id:34}
}
const box=(x:number,y:number,z:number,w:number,h:number,d:number,extra:Partial<Part>={}):Part=>
 ({x,y,z,w,h,d,surface:'stone',color:'#123456',...extra})
function simulation(parts:Part[]=[],init:Partial<VehiclePose>={}){
 const ground=new Ground(parts)
 const mode=vehiclePhysics(ground,fake)
 const pose={...fake.rest,...init}
 function run(count:number,throttle=1,steer=0,brake=false,h=1/60){
  let peak=0
  for(let n=0;n<count;n++){
   mode.step(pose,h,throttle,steer,brake)
   peak=Math.max(peak,mode.impact)
   assert.ok(mode.impact>=0&&mode.impact<=1)
   assert.ok([pose.x,pose.y,pose.z,pose.yaw,pose.speed,pose.steer,mode.pitch,mode.roll,mode.spin].every(Number.isFinite))
  }
  return peak
 }
 return {ground,mode,pose,run}
}

test('driving follows +Z, right is negative yaw, braking preserves lights and the horn',()=>{
 const straight=simulation([],{lights:5})
 straight.run(100)
 const {pose,mode}=straight
 assert.ok(pose.speed>8&&pose.z>7)
 assert.ok(mode.spin>0&&mode.pitch<0)
 const z=pose.z
 straight.run(1,-1)
 assert.equal(pose.lights,7)
 // Keep the wheels straight here. Throttle + handbrake + steering
 // now spins the stopped car around its front axle.
 straight.run(90,1,0,true)
 assert.equal(pose.lights,15)
 assert.equal(pose.speed,0)
 straight.run(95,-1)
 assert.ok(pose.z<z+4&&pose.speed<0)
 assert.equal(pose.lights,5)
 const left=simulation(),right=simulation()
 left.run(84,1,-1)
 right.run(84,1,1)
 assert.ok(right.pose.x<0&&right.pose.yaw<0&&right.pose.steer>0)
 assert.ok(Math.abs(left.pose.x+right.pose.x)<.001)
 assert.ok(Math.abs(left.pose.yaw+right.pose.yaw)<.001)
 assert.ok(Math.abs(left.pose.z-right.pose.z)<.001)
})

test('reverse after a stationary spin follows the new heading',()=>{
 const turning=simulation([],{lights:5})
 turning.run(100)
 turning.run(1,-1)
 turning.run(90,1,1,true)
 const {x,z,yaw,speed,lights}=turning.pose
 assert.equal(speed,0)
 assert.equal(lights,15)
 assert.ok(Math.abs(yaw)>1)
 turning.run(95,-1)
 const car=turning.pose
 const along=(car.x-x)*Math.sin(yaw)+(car.z-z)*Math.cos(yaw)
 assert.ok(along< -3&&car.speed<0)
 assert.equal(car.lights,5)
})

test('steering and braking stay stable at 20, 60 and 120 Hz',()=>{
 const positions=[20,60,120].map(hz=>{
  const drive=simulation()
  drive.run(hz,1,0,false,1/hz)
  drive.run(hz,1,.61,false,1/hz)
  drive.run(hz,0,0,true,1/hz)
  return drive.pose
 })
 for(const p of positions){
  assert.equal(p.speed,0)
  assert.ok(Math.hypot(p.x-positions[2].x,p.z-positions[2].z)<.12)
  assert.ok(Math.abs(p.yaw-positions[2].yaw)<.042)
 }
})

test('a fast car cannot tunnel through a thin wall, turns clear in reverse and can cross after destruction',()=>{
 const wall=box(0,1.3,6,16,2.4,.025)
 const f=simulation([wall],{speed:72})
 const peak=f.run(12,1,0,false,.055)
 assert.ok(peak>.8)
 assert.ok(f.pose.z+fake.length*.5<=6-wall.d*.5)
 assert.ok(f.pose.z>3.74&&f.pose.speed===0)
 f.run(50,-1)
 assert.ok(f.pose.z<2.38)
 f.ground.set(0,true)
 f.run(140)
 assert.ok(f.pose.z>6)
 const deep=simulation([box(0,1,1.23,16,2,.19)])
 deep.run(14)
 assert.equal(deep.pose.z,0)
 deep.run(80,-1)
 assert.ok(deep.pose.z< -3)
})

test('round posts, rotated walls, overhead clearance, kerbs, non-solid trim and other cars',()=>{
 const post=simulation([box(.42,.66,6,.31,1.6,.31,{shape:'cylinder'})],{speed:24})
 assert.ok(post.run(44)>.91)
 assert.ok(post.pose.z<3.69)
 const other=simulation([box(0,.64,9,1.78,1.18,4.2,{automobile:'school',ry:.1})],{speed:12})
 other.run(60)
 assert.ok(other.pose.z>4&&other.pose.z<4.92)
 const angled=simulation([box(0,.8,6,16,1.6,.17,{ry:.46})],{speed:10})
 angled.run(32)
 assert.ok(angled.pose.z<4&&angled.pose.x<0)
 const road=simulation([box(0,2.6,6,17,.4,6),box(0,.062,9,16,.124,7),box(0,.8,2,16,1.6,.17,{solid:false})])
 assert.equal(road.run(95),0)
 assert.ok(road.pose.y>.117)
 road.run(32)
 assert.ok(road.pose.y<.03)
 const barrier=simulation([box(0,.138,6,16,.276,.23)])
 assert.ok(barrier.run(102)>.33)
 assert.ok(barrier.pose.z<3.76)
})

test('the shore, basement mouths and map bounds are safe, and the lift bridge permits a retreat',()=>{
 const canalLedge=simulation([],{x:10,z:36})
 canalLedge.run(94)
 assert.ok(canalLedge.pose.z+fake.length*.5<canal.near+.00001)
 const eastern=simulation([],{x:214,yaw:Math.PI*.5})
 eastern.run(128)
 assert.ok(eastern.pose.x+fake.length*.5<=bounds.east+.00001)
 const stairs=simulation([],{x:18,z:-77,yaw:Math.PI})
 stairs.run(142)
 assert.ok(stairs.pose.z> -85&&stairs.pose.y===0)
 const pass=simulation([],{z:36})
 assert.equal(pass.run(169),0)
 assert.ok(pass.pose.z>canal.far)
 for(const side of [-1,1]){
  const lift=simulation([],{z:canal.center+side*2})
  lift.ground.opening=.329
  lift.run(81,0)
  assert.ok(side<0?lift.pose.z<canal.near:lift.pose.z>canal.far)
  assert.ok(Math.abs(lift.pose.y)<.04)
  const parked=lift.pose.z
  lift.run(60,side)
  assert.ok((lift.pose.z-parked)*side>2)
 }
})

test('all dealership exits reach the street both ways, with all doors, signs and tyre meshes present',()=>{
 const ground=new Ground(buildCity().parts.concat(works()))
 const rig=assembly(ground)
 const chassis=ground.pieces.filter(o=>o.part.automobile)
 assert.equal(chassis.length,3)
 for(const car of chassis)for(const side of [-1,1]){
  const spec=rig.spec(car.id)
  const mode=vehiclePhysics(ground,spec),pose={...spec.rest}
  const angle=()=>Math.atan2(Math.sin(pose.yaw-spec.rest.yaw),Math.cos(pose.yaw-spec.rest.yaw))
  for(let i=0;i<220;i++){
   const yaw=angle()
   const target=pose.z<16.6||Math.abs(yaw)>.2?-side*Math.PI/2:0
   mode.step(pose,1/60,pose.speed>6.8&&Math.abs(yaw)<1.46?0:1,(yaw-target)*1.71,false)
   assert.ok(mode.impact<.035,car.part.automobile+' blocked by '+mode.target?.id)
   rig.pose(pose,mode.pitch,mode.roll,mode.spin,(o,matrix)=>ground.moveVehicle(o,matrix))
  }
  assert.ok(pose.z>8&&pose.z<15)
  assert.ok((pose.x-spec.rest.x)*side>7)
  assert.ok(Math.abs(angle()+side*Math.PI/2)<.15)
  // A rotated body is centred above the road, pitched by the suspension.
  assert.ok(Math.abs(car.hull.centerX-pose.x)<.038)
  rig.pose(spec.rest,0,0,0,(o,matrix)=>ground.moveVehicle(o,matrix))
 }
})

test('four-point suspension follows the western switchbacks all the way to the mountain turnout',()=>{
 const ground=new Ground(buildCity().parts)
 const auto=ground.pieces.find(o=>o.part.automobile==='kuga')!
 const rig=assembly(ground)
 const spec=rig.spec(auto.id)
 const mode=vehiclePhysics(ground,spec)
 const p={...spec.rest,x:-133,z:87,y:0,yaw:-Math.PI/2}
 let n=0,pitch=0
 for(;n<3900;n++){
  const near=road.near(p.x,p.z)
  const target=road.at(near.at+4)
  const angle=Math.atan2(target.x-p.x,target.z-p.z)
  const command=Math.atan2(Math.sin(p.yaw-angle),Math.cos(p.yaw-angle))
  const steer=Math.min(1,Math.max(-1,command*3.47))
  const limit=6.9-Math.abs(steer)*2
  mode.step(p,1/60,p.speed>limit?0:1,steer,false)
  pitch=Math.max(pitch,Math.abs(mode.pitch))
  assert.ok(mode.impact<.02,'impact with '+mode.target?.id)
  if(near.at>road.length-1)break
 }
 assert.ok(n<3900&&p.y>31.8)
 assert.ok(pitch>.09&&pitch<.21)
})

test('only forceful contact damages a car, including at a low frame rate',()=>{
 const wall=box(0,1.3,6,16,2.4,.025)
 const f=simulation([wall],{z:3.74,speed:1.75})
 f.run(35)
 assert.equal(f.pose.damage??0,0)
 const velocities=[24,60,120].map(hz=>{
  const run=simulation([wall],{speed:17})
  run.run(hz,0,0,false,1/hz)
  assert.ok(run.pose.damage!>.18&&run.pose.damage!<.51)
  return run.pose.damage!
 })
 assert.ok(Math.max(...velocities)-Math.min(...velocities)<.004)
 const healthy=simulation(),damaged=simulation([],{damage:.78}),broken=simulation([],{damage:1,speed:4})
 healthy.run(115);damaged.run(115);broken.run(115)
 assert.ok(damaged.pose.speed<healthy.pose.speed*.66)
 assert.equal(broken.pose.speed,0)
 broken.run(25,-1)
 assert.equal(broken.pose.speed,0)
})

test('normal impacts reach the real panel and a breached wall lets the driver through',()=>{
 for(const index of [0,7]){
  const ground=new Ground([box(0,1.5,8,7,3,.12)])
  const pose={...fake.rest,speed:18}
  const spec=trafficSpec(pose,index)
  let hits=0
  const mode=vehiclePhysics(ground,spec,false,(point,radius,energy,piece)=>{
   assert.equal(piece.id,0)
   assert.ok(Math.abs(point.z-7.94)<.021)
   assert.ok(radius>1&&energy>.4)
   assert.ok(point.y>.5&&point.y<1)
   ground.set(piece.id,true)
   hits++
   return 1
  })
  for(let n=0;n<122;n++)mode.step(pose,.016,1,0,false)
  assert.equal(hits,1)
  assert.ok(pose.z>8)
  assert.ok(pose.damage!>.08)
 }
})

test('all thirteen moving vehicles keep individual damage, can be repaired and vacated',()=>{
 for(let slot=0;slot<13;slot++){
  const bus=slot<5
  const p={...fake.rest,id:0,speed:10,damage:1}
  const size=trafficSpec(p,slot)
  const ground=new Ground([box(0,.95,0,size.width,1.45,size.length,{traffic:slot,automobile:'occasion',fixed:true})])
  const body=bodyAt(-2, bus?3.9:0)
  let taken=false
  type Host=Parameters<typeof cruise>[0]
  const api=cruise({ground,body,blocks:{} as Host['blocks'],active:()=>true,room:()=>null,
   sound:{emit(){},hit(){},motor(){}},
   ride:{motion:()=>taken?undefined:p,pose:pose=>{taken=true;Object.assign(p,pose)},reset:()=>{taken=false}},
   notify(){},changed(){}})
  assert.equal(api.enter(),true)
  assert.equal(taken,true)
  assert.equal(api.panel()?.broken,true)
  api.frame(1,true)
  api.step(.033,1,0,false)
  assert.equal(api.panel()?.speed,0)
  api.control('repair',true)
  assert.ok(api.panel()!.repair>0)
  for(let j=0;j<125;j++)api.step(.033,0,0,false)
  assert.equal(api.panel()?.damage,0)
  assert.equal(api.panel()?.broken,false)
  api.step(.055,1,0,false)
  assert.ok(api.panel()!.speed>0)
  api.exit()
  assert.equal(p.damage,0)
  assert.ok(ground.safe(body,true))
  api.reset();api.dispose()
  assert.equal(taken,false)
 }
})

test('radiator and bumper fragments use bounded pools, clear and detach',()=>{
 const scene=new Scene()
 const fx=breakdown(scene,{wet:{value:0},sunset:{value:0}})
 for(let n=0;n<72;n++){
  fx.smoke({...fake.rest,damage:.9},false,.06)
  fx.hit(new Vector3(0,.4,1),1)
  fx.tick(.06)
 }
 const fragments=scene.getObjectByName('Esquirlas del parachoques') as import('three').InstancedMesh
 const cloud=scene.getObjectByName('Vapor de radiador') as import('three').Mesh<import('three').InstancedBufferGeometry>
 assert.ok(fragments.count>0&&fragments.count<=96)
 assert.ok(cloud.geometry.instanceCount>0&&cloud.geometry.instanceCount<=224)
 fx.clear()
 assert.equal(fragments.count+cloud.geometry.instanceCount,0)
 fx.dispose()
 assert.equal(scene.children.length,0)
})
test('vehicle collision destroys physical masonry and reports only its IDs to the room',()=>{
 type Host=Parameters<typeof workshop>[0]
 const pieces=[
  box(0,.64,0,1.79,1,4.2,{automobile:'school'}),
  box(0,.6,2.1,1.79,.65,.25,{carrier:0}),
  box(0,1.3,2.5,4,2.65,.23,{surface:'brick'}),
  box(.62,1.7,2.51,.7,1.3,.05,{surface:'glass'}),
  box(0,.1,2.48,5,.2,3,{fixed:true}),
 ]
 const ground=new Ground(pieces)
 const scene=new Scene()
 const events:import('../src/components/reflejo/network/types').Change[]=[]
 const tools=workshop({
  scene,ground,body:bodyAt(6,1),
  blocks:{wet:{value:0},sunset:{value:0},beacon:{uniforms:{}},update(){}} as unknown as Host['blocks'],
  sound:{breakAt(){},emit(){}} as unknown as Host['sound'],
  sparks:{burst(){}} as unknown as Host['sparks'],
  commit:event=>events.push(event),record(){},notify(){},
 })
 const face=ground.pieces[2]
 const point=new Vector3(0,.73,2.385)
 assert.equal(tools.crash(point,2.11,.87,face),2)
 assert.equal(tools.crash(point,2.11,.87,face),0)
 assert.deepEqual(events,[{kind:'break',ids:['2','3']}])
 assert.ok(!ground.pieces[0].dead&&!ground.pieces[1].dead)
 tools.dispose()
})
