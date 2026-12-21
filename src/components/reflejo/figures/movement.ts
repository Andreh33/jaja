import type {Gait} from './performance'
import {strides} from './stride'
import {swimmer} from './swim'
import {WALK_SPEED,RUN_SPEED} from '../ground'
import {MathUtils,Vector3,type Object3D} from 'three'
import {mannerisms} from './mannerisms'
import {drivingPose} from './pilot'
import type {Interior} from '../vehicles/interior'
import {upper,lower,hipWidth,hipHeight,ankle,type Chassis} from './chassis'
import {dampness,H,TAU} from './kiln'
import type {skull} from './heads'
import type {Motion} from './catalog'
import type {workshop} from './kiln'

const {clamp,lerp}=MathUtils
const {cos,sin,abs}=Math
const lock=(v:number)=>clamp(v,0,1)
type Cast=ReturnType<ReturnType<typeof workshop>['fire']>

/**
 * Work in the hip frame. Solve the knee in the front plane then roll the entire chain sideways.
 * Counter-rotate the sole so it stays flat on contact. Reach clamps stop kicks pulling joints apart.
 */
function stance(leg:Chassis['legs'][number],x:number,y:number,z:number,toe:number,heading:number,roll=0){
 const dy=Math.max(.08,y)
 const reach=Math.min(upper+lower-.0001,Math.hypot(x,dy,z))
 const yaw=Math.atan2(x,dy)
 const tilt=Math.atan2(-z,Math.hypot(x,dy))
 const knee=-Math.acos(clamp((reach*reach-upper*upper-lower*lower)/(2*upper*lower),-1,1))
 const angle=tilt+Math.atan2(-lower*sin(knee),upper+lower*cos(knee))
 leg.thigh.rotation.set(angle,0,yaw,'ZXY')
 leg.calf.rotation.x=knee
 // Unwind the knee and the lateral hip roll before setting the sole plane.
 leg.shoe.rotation.set(-angle-knee,heading,-yaw,'XZY')
 if(toe)leg.shoe.rotateX(toe)
 if(roll)leg.shoe.rotateZ(roll)
}

export function movement(c:Chassis,mechanism:ReturnType<typeof skull>,cast:Cast,seat:number){
 let phase=seat*Math.PI, pace=0, lean=0, side=0, facing=0, air=0, swim=0, lift=0, crouch=0
 let charge=0,pulse=0,restore=0,hello=0,grip=0,aim=0
 let landing=0,sprint=0,windUp=0,flight=0,spin=0,bank=0
 const {hips,chest,head,arms,legs}=c
 const {update,kind}=mechanism
 const paddle=swimmer(c,seat)
 const act=mannerisms(kind,c,seat)
 const countIn=[-.78,.89,-.58,.22,-.95][kind] // Weight on the left or right leg in the resting pose.
 const baseWidth=[.066,.055,.083,.045,.086][kind]
 const turn=[.15,-.078,.104,.05,-.13][kind]
 const {tint,pulse:signal}=cast
 const path=strides(seat,baseWidth,countIn*.081)
 const shoePoint=new Vector3(),toePoint=new Vector3()
 const stride:{-readonly [K in keyof Gait]:Gait[K]}={phase,pace:0,run:0,weight:0,drive:0,rise:0,contact:0}
 const sit=drivingPose(c,seat)
 const bounds=cast.root.getObjectByName('Traje') as import('three').SkinnedMesh
 const standing=bounds.boundingSphere!.clone()
 let seated=false
 function pilot(dt:number,steer:number,time:number,model?:Interior['model']){
  if(!seated){
   seated=true
   path.reset()
   pace=lean=side=facing=air=swim=lift=crouch=charge=pulse=restore=hello=grip=aim=0
   landing=sprint=windUp=flight=bank=0
   stride.pace=stride.run=stride.weight=stride.drive=stride.rise=stride.contact=0
   stride.stroke=stride.travel=stride.plantX=stride.plantY=stride.plantZ=stride.plantYaw=stride.plantSide=undefined
   bounds.boundingSphere!.center.set(0,-.47,-.25)
   tint.value.set('#4ae4d7')
   signal.value=.085
  }
  sit(dt,steer,time,model)
  update(time,dt,0,0,0,0,0)
 }
 function animate(dt:number,m:Motion){
  if(seated){
   seated=false
   bounds.boundingSphere!.copy(standing)
  }
  dt=clamp(dt,0,.16)
  dampness(cast.weather,dt,m.time,m.wet,m.swimming)
  const contact=path.tick(dt,m)
  const ease=(v:number,d:number,rate=13)=>lerp(v,d,1-Math.exp(-dt*rate))
  const flags=m.action,t=m.time+seat*.37
  flight=ease(flight,flags&128?1:0,9)
  bank=ease(bank,clamp(m.bank??0,-1,1),12)
  const forward=(m.forward??m.speed)/Math.max(1,m.speed)
  const lateral=(m.strafe??0)/Math.max(1,m.speed)
  const onLand=m.grounded&&!m.swimming
  const moving=lock(m.speed/(m.placement?WALK_SPEED:4.85))
  pace=contact?.pace??ease(pace,moving,15)
  sprint=contact?.run??ease(sprint,m.placement?lock((m.speed-WALK_SPEED)/(RUN_SPEED-WALK_SPEED)):lock((m.speed-4.85)/3.5))
  facing=ease(facing,clamp(forward,-1,1),17)
  side=ease(side,clamp(lateral,-1,1),17)
  aim=ease(aim,clamp(m.aim,-1.15,1.15),16)
  lean=ease(lean,pace*facing)
  if(onLand&&landing>0)crouch=Math.max(crouch,.075*landing)
  landing=onLand?0:lock(-m.vy/7)
  crouch=ease(crouch,0,11)
  air=ease(air,!m.grounded&&!m.swimming?1:0,17)
  swim=ease(swim,m.swimming?1:0,m.swimming?18:16)
  lift=ease(lift,clamp(m.vy/7,-1,1),14)
  windUp=flags&64?lock(windUp+dt/.84):0
  charge=ease(charge,flags&64?1:0,flags&64?5:21)
  pulse=ease(pulse,flags&2?1:0,flags&2?23:12)
  restore=ease(restore,flags&4?1:0,14)
  hello=ease(hello,flags&8?1:0,13)
  grip=ease(grip,flags&16?1:0,16)
  const lastPhase=phase
  phase=contact?.phase??(phase+dt*((1.5+moving*.32+sprint*.58)*TAU*pace+(1-pace)*swim*6))%TAU
  const power=Math.max(charge,pulse,restore,grip*.55)
  signal.value=.1+power*1.65+hello*.5+.07*sin(3*t)+.18*charge*sin(14*t)
  tint.value.set(restore>.25?'#5ae7f5':Math.max(charge,pulse)>.25?'#ff8b38':'#4ae4d7')

  spin=(spin+dt*(4+windUp*2))%TAU
  const step=pace*(1-air)*(1-swim)*(1-flight)
  const breath=cos(t*2.35)*.0035
  const resting=(1-pace)*(1-air)*(1-swim)*(1-flight)*(1-power)
  const shift=countIn*resting
  const weight=contact?.weight??sin(phase)*step
  const lateralRoll=sin(phase+.3)*.051*step+side*pace*.089
  const hipX=.021*weight+shift*.036+resting*.006*sin(t*1.41)-flight*.078*bank
  const restHeight=hipHeight+breath-crouch-charge*.022
  const compression=lerp(.027+.066*cos(phase-.104)**2,.043+.097*cos(phase-.66)**2,sprint)
  const target=restHeight-step*compression+(contact?.level??0)*.69
  const height=contact?path.solveHeight(hipX,target):
   lerp(restHeight-.061*step*cos(phase)**2-.037*sprint+swim*(sin(t*5)*.045-.051),.938+breath*.6,flight)
  const frame=contact?.frame??0
  hips.position.set(hipX*cos(frame),height+(contact?0:flight*.011*bank*bank),contact?-hipX*sin(frame):.094*flight)
  hips.rotation.set(0,frame,contact?0:flight*(-bank*.275+.017*sin(m.time*2.7)))
  for(const leg of legs){
    if(contact){
     const f=contact.feet[leg.s===1?1:0]
     stance(leg,f.x-hipX-leg.s*hipWidth,height-ankle-f.y,f.z,f.pitch,f.yaw,f.roll)
     continue
    }
    const s=leg.s, foot=s*cos(phase), recovery=Math.max(0,-s*weight)
    const stride=foot*step
    const skip=air*(s===1?.13+.086*lift:.108-.071*lift)
    const kick=swim*sin(phase)*s*.097
    const x=lerp(side*stride*.19+s*(air*.071+swim*.078+abs(side)*step*.085+baseWidth*resting)-hips.position.x,s*.062,flight)
    const z=lerp(-s*shift*.081-facing*stride*(.309+.089*sprint)+air*(s===1?-.239:.17)+swim*.319+kick,.554+s*.032*sin(t*3.1),flight)
    const y=lerp(height-ankle-recovery*(.206+sprint*.096)-skip-swim*.089,.506+s*.029*cos(t*3.1),flight)
    const toe=lerp(-recovery*(.28+sprint*.24)*facing-air*(s===1?.17:.54)-swim*.75,-1.03,flight)
    stance(leg,x,y,z,toe,-s*.136*resting)
  }

  const bow=lerp((lean+.37*abs(side)*pace)*(.137+sprint*.221)+swim*.36,.411,flight)
  chest.rotation.set(-bow+(aim*.19+pulse*.11+.018*sin(t*2.35)-.032*resting)*(1-flight),-.123*step*cos(phase)+.161*side*(1-flight)-.105*pulse+turn*resting,lateralRoll*(1-flight)+hello*.051+shift*.064)
  chest.rotation.y-=frame*.655
  chest.position.z=-bow*.114-.043*flight
  head.rotation.set(aim*.34+bow*.81-.071*resting+.021*sin(3.13*t)+.031*weight,-chest.rotation.y-frame-.142*side+.113*sin(1.38*t)*(1-pace),-lateralRoll*.7-.11*hello-shift*.105)

  const front=facing*cos(frame)-side*sin(frame)
  for(const {arm,elbow,hand,rotor,s} of arms){
    const right=s>0
    const swing=-s*cos(phase-.147)*step
    let x=-.215+step*(.073+.165*sprint)+swing*(.453+sprint*.321)*front+.031*sin(t*2.35)+s*.17*shift
    let z=s*(.14+.083*pace+.019*sin(t*2.35+.3*s)+.042*resting) +shift*.04
    let bend=.39+step*.377+.494*sprint+.116*front*swing-s*.139*shift
    let twist=s*(.132*resting-.204*step*sprint)
    x+=air*(.34-lift*.54)
    z+=s*air*(.721-.137*lift)
    bend+=air*(.11+.28*lift)
    x=lerp(x,.52+.78*cos(phase)*s,swim)
    z=lerp(z,s*(.933+sin(phase)*s*.59),swim)
    bend=lerp(bend,.63+.51*cos(phase+.52)*s,swim)
    x=lerp(x,.411,flight)
    z=lerp(z,s*1.337,flight)
    bend=lerp(bend,.428,flight)
    const working=right?Math.max(restore,pulse,charge,grip):Math.max(restore,grip)
    const aimAngle=H+aim-chest.rotation.x+swim*.751
    x=lerp(x,aimAngle-.19-.5*charge+.12*pulse+.18*restore*sin(t*16),working)
    z=lerp(z,s*(.14+.15*grip+.21*restore+.17*Math.max(0,aim)),working)
    bend=lerp(bend,.31+.74*charge-.22*pulse+.15*restore,working)
    twist=lerp(twist,s*.65,working)
    arm.rotation.set(x,0,z,'XYZ')
    elbow.rotation.set(bend,twist,0)
    hand.rotation.set(0,0,-s*(.11*resting+.25*flight*(1-working)))
    const flare=right?Math.max(charge*(.57+windUp*.58),pulse*.82,restore):restore
    rotor.scale.setScalar(Math.max(.001,flare))
    rotor.rotation.set(.53*sin(t*4.5),s*spin,.36*cos(t*4.5))
  }
  const flourish=act(dt,onLand&&m.speed<.09&&flags===0,!!(flags&8),1-power)
  update(t,dt,pace,air,power,lateralRoll,flourish)
  const water=paddle(dt,m,contact?0:swim,power,grip)
  stride.stroke=m.swimming?water.phase:undefined
  stride.travel=m.swimming?water.travel:undefined
  stride.phase=phase
  stride.pace=step
  stride.run=sprint
  stride.drive=front
  stride.weight=weight
  stride.rise=height-hipHeight
  stride.contact=contact?.contact??(onLand?(weight>0?1:-1):0)
  stride.plantX=stride.plantY=stride.plantZ=stride.plantYaw=stride.plantSide=undefined
  if(contact){
   if(contact.hit&&m.placement){
    const {x,y,z,yaw}=m.placement
    const s=contact.contact===-1?-1:1
    const shoe=legs[s===1?1:0].shoe
    // Solve the last local matrices explicitly. The engine can still
    // have last frame's world position while it is asking for this pose.
    shoePoint.set(0,-ankle,.033)
    toePoint.set(0,-ankle,-.151)
    for(let b:Object3D|null=shoe;b&&b!==cast.root;b=b.parent){
     b.updateMatrix()
     shoePoint.applyMatrix4(b.matrix)
     toePoint.applyMatrix4(b.matrix)
    }
    stride.plantX=x+cos(yaw)*shoePoint.x+sin(yaw)*shoePoint.z
    stride.plantY=y+shoePoint.y
    stride.plantZ=z-sin(yaw)*shoePoint.x+cos(yaw)*shoePoint.z
    stride.plantYaw=yaw+Math.atan2(shoePoint.x-toePoint.x,shoePoint.z-toePoint.z)
    stride.plantSide=s
   }
   return contact.hit
  }
  if(m.swimming)return water.impact
  // Alternate left and right touchdown even when the frame delta crosses a full-cycle boundary.
  return m.grounded&&m.speed>.56&&((lastPhase<Math.PI)!==(phase<Math.PI))
 }
 return {animate,pilot,gait:()=>stride}
}
