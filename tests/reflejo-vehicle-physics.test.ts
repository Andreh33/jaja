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
 straight.run(90,1,1,true)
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
