import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { helmAngle } from '../vehicles/assembly'
import {bikeAxle,bikeEye,bikeRadius,bikeSteering} from '../vehicles/motorcycles'
import { measures, type Interior } from '../vehicles/interior'
import { upper as femur, lower as shin, hipWidth, type Chassis } from './chassis'

const {sin,cos,sqrt}=Math
const down=new Vector3(0,-1,0)
const cabins={school:measures('school'),kuga:measures('kuga'),occasion:measures('occasion')}
export type DriverLoad={longitudinal:number;lateral:number;compression:number}
const streetCabin={...cabins.occasion,wheel:-.355,eye:0,column:.394,head:0,axis:.172,recline:.307}
const upper=.301, forearm=.253, glove=.084, reach=forearm+glove
const {smoothstep}=MathUtils

// The driver's door starts opening at .94 seconds remaining. Lower the
// eye before crossing the sill, then let the seat cushion take the load.
// The caller has already set the final orientation, including player input.
export function board(camera:PerspectiveCamera,start:Vector3,eye:Vector3,remaining:number){
 const t=.94-remaining
 if(t>=.78){camera.position.copy(eye);return}
 const crossing=smoothstep(t,.186,.642)
 const amount=smoothstep(start.distanceToSquared(eye),.018,.33)
 const duck=amount*smoothstep(t,.092,.408)*(1-smoothstep(t,.414,.634))
 const settle=amount*smoothstep(t,.501,.641)*(1-smoothstep(t,.641,.78))
 camera.position.lerpVectors(start,eye,crossing)
 camera.position.y-=duck*(Math.max(0,camera.position.y-eye.y)+.062)+settle*.025
 camera.rotation.x-=.056*duck
 camera.rotation.z+=.049*duck-.016*settle
}

/** Driver root is the eye point. The car faces +Z, while the rig looks
 * along -Z. Express the mounted wheel in rig space, including column rake. */
export function drivingPose(c:Chassis,seat:number){
 const {hips,chest,head,arms,legs}=c
 const shoulder=new Vector3(),target=new Vector3(),axis=new Vector3(),bend=new Vector3()
 const upperDirection=new Vector3(),lowerDirection=new Vector3()
 const parent=new Quaternion(),sleeve=new Quaternion(),wrist=new Quaternion()
 let glance=0
 function grip(limb:Chassis['arms'][number],d:Interior,turn:number,entering:number){
  const {s}=limb
  // Ten-to-two grip, including the rimY bottom segment of the rim.
  const neutralX=s*d.axis*cos(.246),neutralY=d.axis*sin(.246)
  const rimX=neutralX*cos(turn)+neutralY*sin(turn)
  const rimY=neutralY*cos(turn)-neutralX*sin(turn)
  target.set(rimX,d.wheel-d.eye+rimY*cos(d.recline),d.head-d.column-rimY*sin(d.recline))
  if(s<0&&entering){
   // Brace at the door with the left palm while the right holds the rim.
   target.x-=entering*.234
   target.y-=entering*.071
   target.z+=entering*.296
  }
  reachTarget(limb,turn)
 }
 function reachTarget({arm,elbow,hand,rotor,s}:Chassis['arms'][number],turn:number){
  shoulder.copy(arm.position).applyQuaternion(chest.quaternion).add(chest.position).add(hips.position)
  axis.subVectors(target,shoulder)
  // The elbow pole points down and slightly away from the torso.
  bend.set(.32*s,-1,.064)
  solve(upper,reach)
  arm.quaternion.copy(parent).multiply(sleeve)
  elbow.quaternion.copy(sleeve).invert().multiply(wrist)
  hand.rotation.set(0,turn*.73-s*.135,0)
  rotor.scale.setScalar(.001)
 }
 // Two-bone solution shared by elbow and knee, without stretching bones.
 function solve(first:number,second:number){
  const length=MathUtils.clamp(axis.length(),.07,first+second-.0001)
  axis.normalize()
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  const across=(length*length+first*first-second*second)/(2*length)
  const low=sqrt(Math.max(0,first*first-across*across))
  upperDirection.copy(axis).multiplyScalar(across).addScaledVector(bend,low).normalize()
  lowerDirection.copy(axis).multiplyScalar(length-across).addScaledVector(bend,-low).normalize()
  sleeve.setFromUnitVectors(down,upperDirection)
  wrist.setFromUnitVectors(down,lowerDirection)
 }
 const forkAxis=new Vector3(0,1,.39).normalize()
 function ride(steer:number,time:number){
  // The head is over the tank, the pelvis over the saddle and both
  // hands track the moving ends of the same inclined handlebar.
  const turn=-steer*bikeSteering
  hips.position.set(0,.906-bikeEye.y,.28+bikeEye.z)
  hips.rotation.set(0,0,0)
  chest.position.z=0
  chest.rotation.set(-.687+.004*sin(time*2.35),turn*.45,0)
  head.rotation.set(-chest.rotation.x,turn*.19,0)
  parent.copy(chest.quaternion).invert()
  for(const limb of arms){
   target.set(.324*limb.s,1.016-bikeRadius,bikeAxle-.397).applyAxisAngle(forkAxis,turn)
   target.y+=bikeRadius-bikeEye.y
   target.z+=bikeEye.z-bikeAxle
   reachTarget(limb,turn)
  }
  for(const {thigh,calf,shoe,s} of legs){
   // Knees clear the sides of the tank, boots turn back onto the pegs.
   axis.set(s*(.226-hipWidth),.435-.906,.214-.28)
   bend.set(.45*s,0,-1)
   solve(femur,shin)
   thigh.quaternion.copy(sleeve)
   calf.quaternion.copy(sleeve).invert().multiply(wrist)
   shoe.quaternion.copy(wrist).invert()
   shoe.rotateX(-.09)
  }
 }
 // Root is the saddle. Reach the reins from a soft elbow. Set the near
 // foot into its iron first, then lift the other knee over the cantle.
 function saddle(steer:number,time:number,progress:number){
  const near=progress<0?-1:1, t=Math.abs(progress)
  const push=smoothstep(t,.12,.65),across=smoothstep(t,.54,.91)
  const rise=Math.sin(Math.PI*smoothstep(t,.22,.93))
  const rock=.017*sin(time*4)
  hips.position.set(near*(.93-.4*push-.53*across),-.676+.742*push+.127*rise,.036)
  hips.rotation.set(0,0,0)
  chest.position.z=0
  chest.rotation.set(-.13-.36*rise+rock,steer*.174,near*.225*(1-across))
  head.rotation.set(.122+.262*rise-rock,-steer*.217,-near*.07*rise)
  parent.copy(chest.quaternion).invert()
  for(const limb of arms){
   target.set(.14*limb.s+near*(1-across)*.104,.198+.185*across,-.272-.125*across)
   reachTarget(limb,steer)
  }
  for(const {thigh,calf,shoe,s} of legs){
   const swing=s===near?0:Math.sin(Math.PI*smoothstep(t,.38,.96))
   const tuck=s===near?smoothstep(t,0,.33):smoothstep(t,.47,.97)
   axis.set(s*(.384-hipWidth)-hips.position.x*(s===near?tuck:across)+s*.18*swing,
     -.75+.578*swing+(s===near?.43*tuck*(1-push):0),-.116+.493*swing)
   bend.set(.45*s,0,-1)
   solve(femur,shin)
   thigh.quaternion.copy(sleeve)
   calf.quaternion.copy(sleeve).invert().multiply(wrist)
   shoe.quaternion.copy(wrist).invert()
   shoe.rotateX(-.065)
  }
 }
 return function pilot(dt:number,steer:number,time:number,model:Interior['model']|'motorcycle'|'horse'='school',age=1,passenger=false,mount=1,load?:DriverLoad,custom=false){
  if(model==='horse'){saddle(steer,time,mount);return}
  if(model==='motorcycle'){ride(steer,time);return}
  const d=custom?streetCabin:cabins[model]
  const turn=helmAngle(Number.isFinite(steer)?steer:0)
  const dive=load?.longitudinal??0,bank=load?.lateral??0,squat=load?.compression??0
  const t=(Number.isFinite(time)?time:0)+seat*.847
  glance=MathUtils.damp(glance,turn,8,MathUtils.clamp(dt,0,.12))
  const breath=.003*sin(t*2.18)
  const sit=passenger?0:1-smoothstep(age,0,.382),pull=passenger?0:1-smoothstep(age,.153,.488)
  hips.rotation.set(0,0,0)
  chest.rotation.set((model==='kuga'?.242:.165)+breath-.323*sit-.079*dive-.042*squat,-.044*glance+.127*pull,.02*glance+.111*sit+.064*bank)
  chest.position.z=0
  head.rotation.set(-chest.rotation.x+.008*sin(t*2.7)-.148*sit,-.098*glance+.013*sin(t*1.35)+.133*pull,-.031*glance-.067*sit-.093*bank)
  // Place the eye centre behind the visor, regardless of tilt or gaze.
  hips.position.set(0,.013,-.078).applyQuaternion(head.quaternion).add(head.position)
    .applyQuaternion(chest.quaternion).add(chest.position).negate()
  hips.position.x-=.158*sit
  hips.position.y-=.063*sit
  hips.position.z-=.105*sit
  parent.copy(chest.quaternion).invert()
  for(const limb of arms){
   if(!passenger)grip(limb,d,turn,pull)
   else{
    // Rest both hands on the lap. Keep each elbow close to its own seat.
    target.set(limb.s*.109,-.538+breath,-.302)
    reachTarget(limb,0)
   }
  }
  for(const {thigh,calf,shoe,s} of legs){
   // Rest the left boot on the footrest and extend the accelerator ankle.
   const pedal=!passenger&&s>0?-.088*dive+.01*cos(t*2.28):0
   const tuck=s<0?1-smoothstep(age,.058,.413):0
   const thighAngle=1.733+(s>0?.015:.049)+tuck*.161
   const shin=passenger?.258:s>0?.727:.633-.432*tuck
   thigh.rotation.set(thighAngle,-s*.098+tuck*.297,s*.018,'YXZ')
   calf.rotation.set(shin-thighAngle,0,0)
   shoe.rotation.set(-shin+(s>0?.15:.12)+pedal,0,0)
  }
 }
}
