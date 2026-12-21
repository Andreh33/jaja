import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3} from 'three'
import {figure,type Motion} from '../src/components/reflejo/figures'
import {strides} from '../src/components/reflejo/figures/stride'
import {ankle} from '../src/components/reflejo/figures/chassis'
import {localPerformance,passengerPerformance,remotePerformance} from '../src/components/reflejo/figures/performance'
import {bodyAt,Ground,RUN_SPEED,sea,WALK_SPEED} from '../src/components/reflejo/ground'
import {walkingClock} from '../src/components/reflejo/locomotion'
import type {Pose} from '../src/components/reflejo/network/types'

const flat={footHeight(){return 0}}
const near=(a:number,b:number,epsilon=1e-6)=>assert.ok(Math.abs(a-b)<epsilon,`Expected ${b}, got ${a}`)
const avatar={kind:0,color:3} as const
const pose=(z=0):Pose=>({x:0,y:0,z,yaw:0,pitch:0,action:0})

test('interpolated positions are sampled identically on the local and remote rig in any heading',()=>{
 const body=bodyAt(5,8,2)
 const dt=1/57
 const velocity=new Vector3()
 for(const yaw of [-3.14,-2.61,-.77,0,.54,3.14]){
  const p={...pose(),x:4,y:2,z:5,yaw,pitch:.6}
  velocity.set(-1.11,0,-1.69).applyAxisAngle(new Vector3(0,1,0),yaw)
  body.vx=velocity.x
  body.vz=velocity.z
  const previous={...p,x:p.x-body.vx*dt,z:p.z-body.vz*dt}
  const a=localPerformance(body,yaw,p.pitch,p.action,0,0,2.035,flat,p.x,p.z)
  const b=remotePerformance(p,previous,dt,0,2.035,flat)
  near(a.forward!,1.69)
  near(a.strafe!,-1.11)
  near(a.speed,b.speed)
  near(a.forward!,b.forward!)
  near(a.strafe!,b.strafe!)
  assert.deepEqual(a.placement,b.placement)
  assert.equal(a.grounded,b.grounded)
 }
 const jump=remotePerformance({...pose(),action:1},pose(),dt,1,0,flat)
 assert.equal(jump.grounded,false)
 const tunnel=remotePerformance({...pose(),x:0,z:-64,y:-4},pose(),dt,1,-4,flat)
 assert.equal(tunnel.swimming,false)
 const water=remotePerformance({...pose(),x:0,z:45,y:sea},pose(),dt,1,sea,flat)
 assert.equal(water.swimming,true)
 const flight=remotePerformance({...pose(),x:14*dt,action:129},pose(),dt,1,0,flat)
 near(flight.bank!,1)
 const warp=remotePerformance({...pose(-55),y:4},pose(),dt,1,4,flat)
 near(warp.speed,0)
 near(warp.vy,0)
})

test('heel strikes match travel in metres at 24 to 144 frames per second, including diagonal and reverse steps',()=>{
 const model=figure(avatar,0,true)
 const feet=[-1,1].map(s=>({s,joint:model.root.getObjectByName('Pie '+s)!,prev:new Vector3(),loaded:false}))
 const point=new Vector3()
 for(const [forward,strafe] of [[WALK_SPEED,0],[RUN_SPEED,0],[0,WALK_SPEED],[0,-RUN_SPEED],[-WALK_SPEED,0],[1.67,-1.67],[.42,.09]]){
  const hits:number[]=[]
  for(const hz of [24,60,144]){
   const dt=1/hz
   let count=0,fixed=0
   model.animate(dt,{time:0,aim:0,speed:0,grounded:false,vy:1,action:1})
   const body=bodyAt(0,0)
   body.vx=strafe
   body.vz=-forward
   for(let i=0;i<3*hz;i++){
    body.x=i*dt*strafe
    body.z=-i*dt*forward
    const m=localPerformance(body,0,0,0,i*dt,0,0,flat)
    const impact=model.animate(dt,m)
    model.root.position.set(body.x,0,body.z)
    model.root.updateMatrixWorld(true)
    const {contact,phase}=model.gait()
    if(impact){
     count++
     assert.notEqual(contact,0)
     assert.equal(contact,phase<Math.PI?1:-1)
    }
    for(const f of feet){
     const loaded=f.s===contact
     point.set(0,-ankle,0).applyMatrix4(f.joint.matrixWorld)
     if(loaded&&f.loaded&&i>0){
      assert.ok(point.distanceTo(f.prev)<.00001,`slipped ${point.distanceTo(f.prev)} m at ${hz} fps`)
      fixed++
     }
     if(loaded)near(point.y,0)
     f.prev.copy(point)
     f.loaded=loaded
     for(const z of [-.194,.072]){
      point.set(0,-ankle,z).applyMatrix4(f.joint.matrixWorld)
      assert.ok(point.y>=-.00001,`sole buried ${-point.y} m`)
     }
    }
   }
   assert.ok(fixed>=hz*.56)
   hits.push(count)
  }
  assert.ok(Math.max(...hits)-Math.min(...hits)<=1)
 }
 model.dispose()
})

test('support follows the incline of a ramp, pauses at zero speed and does not carry an old anchor across portals',()=>{
 const model=figure(avatar,1,true)
 const foot=new Vector3()
 const surface={footHeight(x:number,z:number){return .079*x-.149*z}}
 const body=bodyAt(0,0)
 const dt=1/60
 for(let i=0;i<260;i++){
  const t=i*dt
  body.vz=i<178?-WALK_SPEED:0
  body.z+=body.vz*dt
  body.y=surface.footHeight(body.x,body.z)
  const m=localPerformance(body,0,0,0,t,0,body.y,surface)
  model.animate(dt,m)
  model.root.position.set(body.x,body.y,body.z)
  model.root.updateMatrixWorld(true)
  const {contact}=model.gait()
  if(!contact)continue
  const shoe=model.root.getObjectByName('Pie '+contact)!
  for(const z of [-.194,.072])for(const x of [-.052,.052]){
   foot.set(x,-ankle,z).applyMatrix4(shoe.matrixWorld)
   near(foot.y,surface.footHeight(foot.x,foot.z),.0004)
  }
 }
 assert.equal(model.gait().contact,0)
 assert.ok(model.gait().pace<.001)
 const next=bodyAt(-87,95)
 assert.equal(model.animate(dt,localPerformance(next,2,0,0,5,0,0,flat)),false)
 assert.ok(Math.abs(model.gait().rise)<.01)
 model.dispose()
})

test('the feet follow the actual 120 Hz physics sample at changing frame times and leave no sound after braking',()=>{
 const body=bodyAt(0,0)
 const ground=new Ground([])
 const frames=walkingClock(body,ground)
 const path=strides(0,.075,.045)
 let distance=0,hits=0,stoppedHits=0,t=0
 for(let i=0;i<180;i++){
  const dt=[1/30,1/59,1/120,1/144,1/48][i%5]
  t+=dt
  const speed=t<1.6?WALK_SPEED:0
  const sample=frames.tick(dt,true,d=>{
   body.vz+=(-speed-body.vz)*(1-Math.exp(-d*(speed?16:28)))
   ground.advance(body,d)
  })
  const m:Motion=localPerformance(body,0,0,0,t,0,sample.level,ground,sample.x,sample.z)
  const state=path.tick(dt,m)!
  if(state.hit)hits++
  if(t>2&&state.hit)stoppedHits++
  for(const f of state.feet){
   if(state.contact!==f.s)continue
   near(f.wx,f.x+sample.x)
   near(f.wz,f.z+sample.z)
  }
  distance=-sample.z
 }
 // Acceleration takes slightly longer than braking.
 near(distance,WALK_SPEED*(1.6-1/16+1/28),.09)
 assert.ok(hits>=4&&hits<=6)
 assert.equal(stoppedHits,0)
})

test('a wet footprint is stamped under the striking heel in world coordinates, even before the root matrix updates',()=>{
 const model=figure(avatar,2,true)
 const point=new Vector3()
 const toe=new Vector3()
 const body=bodyAt(-22,-7,.16)
 const surface={footHeight(x:number,z:number){return .16+.047*Math.sin(x+z)}}
 let count=0
 for(let i=0;i<450;i++){
  const t=i/72
  const yaw=2.8+1.175*t
  body.vx=-WALK_SPEED*Math.sin(yaw)
  body.vz=-WALK_SPEED*Math.cos(yaw)
  body.x+=body.vx/72
  body.z+=body.vz/72
  const y=surface.footHeight(body.x,body.z)
  const hit=model.animate(1/72,localPerformance(body,yaw,0,0,t,0,y,surface))
  model.root.position.set(body.x,y,body.z)
  model.root.rotation.y=yaw
  model.root.updateMatrixWorld(true)
  const state=model.gait()
  if(!hit){
   assert.equal(state.plantX,undefined)
   assert.equal(state.plantSide,undefined)
   continue
  }
  count++
  assert.equal(state.plantSide,state.contact)
  const shoe=model.root.getObjectByName('Pie '+state.plantSide)!
  point.set(0,-ankle,.033).applyMatrix4(shoe.matrixWorld)
  toe.set(0,-ankle,-.151).applyMatrix4(shoe.matrixWorld)
  near(state.plantX!,point.x)
  near(state.plantY!,point.y)
  near(state.plantZ!,point.z)
  const delta=state.plantYaw!-Math.atan2(point.x-toe.x,point.z-toe.z)
  near(Math.cos(delta),1)
 }
 assert.ok(count>16)
 model.dispose()
})

test('a breaststroke puts the pelvis below water and alternates a wide catch, kick, breath and glide',()=>{
 for(const hz of [30,90]){
  const model=figure(avatar,0,true)
  const dt=1/hz
  const p=new Vector3()
  const body=bodyAt(-6,45,sea-.66)
  body.swimming=true
  body.vz=-2.83
  const joint=(name:string)=>model.root.getObjectByName(name)!.getWorldPosition(p)
  let catches=0,glides=0,kick=0,breath=0,open=0
  for(let i=0;i<5*hz;i++){
   const impact=model.animate(dt,localPerformance(body,0,0,0,i*dt,0,body.y,flat))
   model.root.position.set(0,body.y,0)
   model.root.updateMatrixWorld(true)
   const {stroke,plantSide,contact}=model.gait()
   assert.ok(stroke!==undefined&&stroke>=0&&stroke<1)
   assert.equal(contact,0)
   assert.equal(plantSide,undefined)
   if(i<hz)continue
   const y=joint('Cabeza').y-sea
   breath=Math.max(breath,y)
   assert.ok(y>.091&&y<.255)
   assert.ok(joint('Cadera').y<sea)
   const toes=joint('Pie 1').z
   if(toes>1.17)glides++
   if(toes<.98)kick++
   if(impact){
    catches++
    open=Math.max(open,joint('Guante 1').x)
    assert.ok(stroke>=.24&&stroke<.29)
   }
  }
  assert.ok(catches>=4&&catches<=5&&glides>hz&&kick>hz*.17&&breath>.21&&open>.515)
  body.vz=0
  for(let i=0;i<hz;i++){
   const hit=model.animate(dt,localPerformance(body,0,0,0,5+i*dt,0,body.y,flat))
   assert.equal(hit,false)
  }
  assert.ok(joint('Cabeza').y>sea+.154&&joint('Cadera').y<sea-.305)
  model.dispose()
 }
})

test('Fenfe · train travel produces no footfalls and walking resumes on the platform',()=>{
 const model=figure(avatar,0,true),dt=1/60
 const body=bodyAt(0,0)
 const walk=(start:number)=>{
  let steps=0
  body.vx=WALK_SPEED
  for(let i=0;i<100;i++){
   body.x+=dt*body.vx
   if(model.animate(dt,localPerformance(body,0,0,0,start+i*dt,0,0,flat)))steps++
  }
  return steps
 }
 assert.ok(walk(0)>1)
 for(let i=0;i<180;i++){
  body.x+=44.88*dt
  model.root.position.x=body.x
  assert.equal(model.animate(dt,passengerPerformance(0,2+i*dt)),false)
 }
 assert.ok(model.gait().pace<.001)
 assert.ok(walk(6)>1)
 model.dispose()
})
