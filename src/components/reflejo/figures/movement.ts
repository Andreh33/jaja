import type {Gait} from './performance'
import {inertia} from './inertia'
import {strides} from './stride'
import {swimmer} from './swim'
import {WALK_SPEED,RUN_SPEED} from '../ground'
import {Euler,MathUtils,Quaternion,Vector3,type Object3D} from 'three'
import {mannerisms} from './mannerisms'
import {drivingPose,type DriverLoad} from './pilot'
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
 leg.calf.rotation.set(knee,0,0)
 // Unwind the knee and the lateral hip roll before setting the sole plane.
 leg.shoe.rotation.set(-angle-knee,heading,-yaw,'XZY')
 if(toe)leg.shoe.rotateX(toe)
 if(roll)leg.shoe.rotateZ(roll)
}

const xAxis=new Vector3(1,0,0)
// The boots travel behind the player as the pelvis tips forward. Solve each
// knee from the ankle target on every frame: interpolating joint angles
// directly would bury both feet halfway through a change in posture.
function crawling(){
 const down=new Vector3(0,-1,0),aim=new Vector3(),knee=new Vector3(),bend=new Vector3()
 const thigh=new Quaternion(),shin=new Quaternion(),foot=new Quaternion()
 const angle=new Euler()
 return (leg:Chassis['legs'][number],x:number,y:number,z:number,hipY:number,prone:number,drive:number,effort:number,pitch:number,heading:number,roll:number)=>{
  const side=leg.s
  const spread=side*(.205+.067*effort+.097*drive)
  const reach=.806-.096*Math.max(0,drive)
  const toe=1.022*prone
  const sole=Math.max(ankle*cos(toe)+.194*sin(toe),.073*cos(toe)+.214*sin(toe))
  aim.set(lerp(x,spread,prone),y*(1-prone)+sole-hipY,lerp(z,Math.sqrt(reach*reach-spread*spread),prone))
  const length=clamp(aim.length(),.074,upper+lower-.00001)
  aim.normalize()
  const along=(length*length+upper*upper-lower*lower)/(2*length)
  const width=Math.sqrt(Math.max(0,upper*upper-along*along))
  bend.set(side*(.141+.95*prone),-.51*prone,-1+prone)
  bend.addScaledVector(aim,-bend.dot(aim)).normalize()
  const floor=clamp((.108-hipY-along*aim.y)/width,-1,1)
  if(bend.y<floor){
   // Find the outward point on the intersection circle at knee height.
   const horizontal=Math.hypot(aim.x,aim.z)
   if(horizontal>.0001){
    const y=Math.min(floor,horizontal),fwd=-aim.y*y/horizontal
    const cross=side*Math.sqrt(Math.max(0,1-y*y-fwd*fwd))
    bend.set((aim.x*fwd+aim.z*cross)/horizontal,y,(aim.z*fwd-aim.x*cross)/horizontal)
   }
  }
  knee.copy(aim).multiplyScalar(along).addScaledVector(bend,width)
  thigh.setFromUnitVectors(down,knee.normalize())
  shin.setFromUnitVectors(down,aim.multiplyScalar(length).addScaledVector(knee,-upper).normalize())
  // The target vectors are in the untipped pelvis frame.
  leg.thigh.quaternion.setFromAxisAngle(xAxis,1.36*prone).multiply(thigh)
  leg.calf.quaternion.copy(thigh).invert().multiply(shin)
  foot.setFromEuler(angle.set(pitch*(1-prone)-toe,lerp(heading,side*.11,prone),roll*(1-prone),'YXZ'))
  leg.shoe.quaternion.copy(shin).invert().multiply(foot)
 }
}

export function movement(c:Chassis,mechanism:ReturnType<typeof skull>,cast:Cast,seat:number){
 let phase=seat*Math.PI, pace=0, lean=0, side=0, facing=0, air=0, swim=0, lift=0, crouch=0
 let charge=0,pulse=0,restore=0,hello=0,grip=0,aim=0
 let landing=0,sprint=0,windUp=0,flight=0,spin=0,bank=0
 let low=0,prone=0,crawl=0
 const {hips,chest,head,arms,legs}=c
 const {update,kind}=mechanism
 const paddle=swimmer(c,seat)
 const crawlLeg=crawling()
 const act=mannerisms(kind,c,seat)
 const countIn=[-.78,.89,-.58,.22,-.95][kind] // Weight on the left or right leg in the resting pose.
 const baseWidth=[.066,.055,.083,.045,.086][kind]
 const turn=[.15,-.078,.104,.05,-.13][kind]
 const {tint,pulse:signal}=cast
 const path=strides(seat,baseWidth,countIn*.081)
 const shoePoint=new Vector3(),toePoint=new Vector3()
 const stride:{-readonly [K in keyof Gait]:Gait[K]}={phase,pace:0,run:0,weight:0,drive:0,rise:0,contact:0}
 const kinetics=inertia()
 const sit=drivingPose(c,seat)
 const bounds=cast.root.getObjectByName('Traje') as import('three').SkinnedMesh
 const standing=bounds.boundingSphere!.clone()
 let seated=false,seatAge=0,airLead=1,brace=0,load=0,loadAge=1
 function pilot(dt:number,steer:number,time:number,model?:Interior['model']|'motorcycle'|'horse',passenger=false,mount=1,loads?:DriverLoad,custom=false){
  if(!seated){
   seated=true
   low=prone=0
   seatAge=brace=load=0
   loadAge=1
   path.reset();kinetics.reset()
   pace=lean=side=facing=air=swim=lift=crouch=charge=pulse=restore=hello=grip=aim=0
   landing=sprint=windUp=flight=bank=0
   stride.pace=stride.run=stride.weight=stride.drive=stride.rise=stride.contact=0
   stride.grade=stride.brace=stride.impact=0
   stride.stroke=stride.travel=stride.plantX=stride.plantY=stride.plantZ=stride.plantYaw=stride.plantSide=undefined
   bounds.boundingSphere!.center.set(0,-.47,-.25)
   tint.value.set('#4ae4d7')
   signal.value=.085
  }
  seatAge=Math.min(1,seatAge+clamp(dt,0,.12))
  sit(dt,steer,time,model,seatAge,passenger,mount,loads,custom)
  update(time,dt,0,0,0,0,0)
 }
 function animate(dt:number,m:Motion){
  if(seated){
   seated=false
   cast.root.rotation.set(0,cast.root.rotation.y,0,'YXZ')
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
  const lowered=m.posture==='crouching'||m.posture==='prone'
  low=lowered||low>.0001?ease(low,lowered?1:0,18):0
  prone=m.posture==='prone'||prone>.0001?ease(prone,m.posture==='prone'?1:0,15):0
  const squat=Math.max(0,low-prone)
  stride.crouching=squat
  stride.prone=prone
  if(prone)crawl=(crawl+dt*Math.min(m.speed,1.1)*7.3)%TAU
  const moving=lock(m.speed/(m.placement?WALK_SPEED:4.85))
  pace=contact?.pace??ease(pace,moving,15)
  sprint=contact?.run??ease(sprint,m.placement?lock((m.speed-WALK_SPEED)/(RUN_SPEED-WALK_SPEED)):lock((m.speed-4.85)/3.5))
  facing=ease(facing,clamp(forward,-1,1),17)
  side=ease(side,clamp(lateral,-1,1),17)
  aim=ease(aim,clamp(m.aim,-1.15,1.15),16)
  lean=ease(lean,pace*facing)
  const airborne=!onLand&&!m.swimming&&!(flags&128)
  if(airborne&&air<.05)airLead=cos(phase)>=0?1:-1
  if(onLand&&landing>0){load=landing;loadAge=0}
  landing=airborne?MathUtils.smoothstep(-m.vy,1.3,10):0
  brace=ease(brace,landing,airborne?13:19)
  // Absorb a landing over several frames, then extend the knees. Both
  // hands follow the same load, including an impact with no forward speed.
  loadAge+=dt
  const impact=onLand?load*MathUtils.smoothstep(loadAge,0,.078)*(1-MathUtils.smoothstep(loadAge,.078,.332)):0
  crouch=.106*impact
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
  const grade=contact?.grade??0
  const running=step*sprint
  const drive=running*cos(phase-.22)
  const lateralRoll=sin(phase+.3)*.051*step+side*pace*.089+.023*drive
  const hipX=.021*weight+shift*.036+resting*.006*sin(t*1.41)-flight*.078*bank
  const restHeight=hipHeight+breath-crouch-charge*.022
  const compression=lerp(.027+.066*cos(phase-.104)**2,.043+.097*cos(phase-.66)**2,sprint)
  // On steep stairs the displayed root already follows the incline.
  // Absorb the tread discontinuity in the knees instead of lifting the
  // whole torso twice. The trailing ankle still limits maximum reach.
  const stairs=abs(grade)
  const target=restHeight-step*compression+(contact?.level??0)*(.69-.602*stairs)-.075*stairs
  const extension=stairs>.3?Math.min(target,hips.position.y+2.01*dt):target
  const height=contact?path.solveHeight(hipX,extension):
   lerp(restHeight-.061*step*cos(phase)**2-.037*sprint+swim*(sin(t*5)*.045-.051),.938+breath*.6,flight)
  const frame=(contact?.frame??0)*(1-prone)
  // Keep the head above the authoritative player position. Fold the
  // knees first, then extend the legs behind the body while going prone.
  const crawlEffort=prone*lock(m.speed/.8)
  const hipY=lerp(lerp(height,.449+breath-.027*step+(contact?.level??0)*.62,low),
    .157+breath+.012*crawlEffort*sin(crawl*2),prone)
  const setback=.11*squat+.589*prone
  hips.position.set(hipX*cos(frame)+.019*crawlEffort*sin(crawl),hipY+(contact?0:flight*.011*bank*bank),setback+(contact?-hipX*sin(frame):.094*flight))
  hips.rotation.set(-1.36*prone,frame,contact?0:flight*(-bank*.275+.017*sin(m.time*2.7)))
  for(const leg of legs){
    if(prone){
     const drive=leg.s*Math.sin(crawl)*crawlEffort
     const f=contact?.feet[leg.s===1?1:0]
     crawlLeg(leg,(f?.x??leg.s*.151)-hipX-leg.s*hipWidth,f?.y??0,(f?.z??0)-setback,hipY,prone,drive,crawlEffort,f?.pitch??0,f?.yaw??0,f?.roll??0)
     continue
    }
    if(contact){
     const f=contact.feet[leg.s===1?1:0]
     stance(leg,f.x-hipX-leg.s*hipWidth,hipY-ankle-f.y,f.z-setback,f.pitch,f.yaw,f.roll)
     continue
    }
    const s=leg.s, foot=s*cos(phase), recovery=Math.max(0,-s*weight)
    const stride=foot*step
    const lead=airLead*s
    const skip=air*(lead===1?.13+.086*lift:.108-.071*lift)*(1-.73*brace)
    const kick=swim*sin(phase)*s*.097
    const x=lerp(side*stride*.19+s*(air*.071+swim*.078+abs(side)*step*.085+baseWidth*resting)-hips.position.x,s*.062,flight)
    const z=lerp(-s*shift*.081-facing*stride*(.309+.089*sprint)+air*(lead===1?-.239:.17)*(1-.6*brace)+swim*.319+kick,.554+s*.032*sin(t*3.1),flight)
    const y=lerp(hipY-ankle-recovery*(.206+sprint*.096)-skip-swim*.089,.506+s*.029*cos(t*3.1),flight)
    const toe=lerp(-recovery*(.28+sprint*.24)*facing-air*(lead===1?.17:.54)*(1-.92*brace)-swim*.75,-1.03,flight)
    stance(leg,x,y,z-setback,toe,-s*.136*resting)
  }

  const response=kinetics.step(dt,m.forward??m.speed,m.placement?.yaw??0)
  const freeBalance=(1-low)*(1-power)*(1-air)*(1-swim)*(1-flight)
  const turnLoad=freeBalance*response.bank
  const forwardLoad=freeBalance*response.pitch
  const effort=.105*forwardLoad+.125*grade*lean+.121*impact+.068*brace+.028*running*cos(2*phase-1.42)
  const bow=lerp((lean+.37*abs(side)*pace)*(.137+sprint*.221)+swim*.36+effort,.411,flight)
  chest.rotation.set(-bow+(aim*.19+pulse*.11+.018*sin(t*2.35)-.032*resting)*(1-flight),-.123*step*cos(phase)+.161*side*(1-flight)-.105*pulse+turn*resting,lateralRoll*(1-flight)+hello*.051+shift*.064)
  chest.rotation.z+=turnLoad*.128
  chest.rotation.y+=turnLoad*.083
  chest.rotation.y-=frame*.655+.064*drive
  chest.position.z=(-bow*.114-.043*flight)*(1-low)
  chest.rotation.x+=-.394*squat+.26*prone
  head.rotation.set(aim*.34+bow*.81-.071*resting+.021*sin(3.13*t)+.031*weight,-chest.rotation.y-frame-.142*side+.113*sin(1.38*t)*(1-pace),-lateralRoll*.7-.11*hello-shift*.105)

  head.rotation.x+=.037*forwardLoad
  head.rotation.z-=.074*turnLoad
  head.rotation.y+=.19*turnLoad
  const front=facing*cos(frame)-side*sin(frame)
  for(const {arm,elbow,hand,rotor,s} of arms){
    const right=s>0
    const swing=-s*cos(phase-.147)*step
    let x=-.215+step*(.073+.165*sprint)+swing*(.453+sprint*.321)*front+.031*sin(t*2.35)+s*.17*shift
    let z=s*(.14+.083*pace+.019*sin(t*2.35+.3*s)+.042*resting) +shift*.04
    let bend=.39+step*.377+.494*sprint+.116*front*swing-s*.139*shift
    let twist=s*(.132*resting-.204*step*sprint)
    // Let the elbow lead the recovering wrist. The uphill arm travels
    // higher, while a downhill step opens the elbows for balance.
    const pump=running*(.5-.5*s*cos(phase-.354))
    x+=freeBalance*(response.lag*.098-response.pitch*.074)
    z+=.115*turnLoad
    bend+=.135*forwardLoad
    x+=.087*pump+.092*grade*swing+.172*impact-.093*brace*s*airLead
    bend+=.244*pump-.089*running-.138*brace
    z+=s*(.113*Math.max(0,-grade)+.094*impact+.052*pump)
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
    hand.rotation.set(-.087*pump*(1-working),0,-s*(.11*resting+.25*flight*(1-working)))
    const flare=right?Math.max(charge*(.57+windUp*.58),pulse*.82,restore):restore
    rotor.scale.setScalar(Math.max(.001,flare))
    rotor.rotation.set(.53*sin(t*4.5),s*spin,.36*cos(t*4.5))
  }
  if(low)head.rotation.x+=.39*squat+1.078*prone
  const flourish=act(dt,onLand&&m.speed<.09&&flags===0&&!m.posture,!!(flags&8),1-power)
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
  stride.grade=grade
  stride.brace=brace
  stride.impact=impact
  stride.contact=contact?.contact??(onLand?(weight>0?1:-1):0)
  if(prone>.5)stride.contact=0
  stride.plantX=stride.plantY=stride.plantZ=stride.plantYaw=stride.plantSide=undefined
  if(prone>.5)return false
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
