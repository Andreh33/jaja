import { MathUtils, Quaternion, Vector3 } from 'three'
import { helmAngle } from '../vehicles/assembly'
import { measures, type Interior } from '../vehicles/interior'
import type { Chassis } from './chassis'

const {sin,cos,sqrt}=Math
const down=new Vector3(0,-1,0)
const cabins={school:measures('school'),kuga:measures('kuga'),occasion:measures('occasion')}
const upper=.301, forearm=.253, glove=.084, reach=forearm+glove

/** Driver root is the eye point. The car faces +Z, while the rig looks
 * along -Z. Express the mounted wheel in rig space, including column rake. */
export function drivingPose(c:Chassis,seat:number){
 const {hips,chest,head,arms,legs}=c
 const shoulder=new Vector3(),target=new Vector3(),axis=new Vector3(),bend=new Vector3()
 const upperDirection=new Vector3(),lowerDirection=new Vector3()
 const parent=new Quaternion(),sleeve=new Quaternion(),wrist=new Quaternion()
 let glance=0
 function grip(limb:Chassis['arms'][number],d:Interior,turn:number){
  const {arm,elbow,hand,rotor,s}=limb
  // Ten-to-two grip, including the rimY bottom segment of the rim.
  const neutralX=s*d.axis*cos(.246),neutralY=d.axis*sin(.246)
  const rimX=neutralX*cos(turn)+neutralY*sin(turn)
  const rimY=neutralY*cos(turn)-neutralX*sin(turn)
  target.set(rimX,d.wheel-d.eye+rimY*cos(d.recline),d.head-d.column-rimY*sin(d.recline))
  shoulder.copy(arm.position).applyQuaternion(chest.quaternion).add(chest.position).add(hips.position)
  axis.subVectors(target,shoulder)
  const length=MathUtils.clamp(axis.length(),.07,upper+reach-.0001)
  axis.normalize()
  // The elbow pole points down and slightly away from the torso. Solve
  // shoulder-to-grip analytically, without translating or scaling any bone.
  bend.set(.32*s,-1,.064)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  const across=(length*length+upper*upper-reach*reach)/(2*length)
  const low=sqrt(Math.max(0,upper*upper-across*across))
  upperDirection.copy(axis).multiplyScalar(across).addScaledVector(bend,low).normalize()
  lowerDirection.copy(axis).multiplyScalar(length-across).addScaledVector(bend,-low).normalize()
  sleeve.setFromUnitVectors(down,upperDirection)
  wrist.setFromUnitVectors(down,lowerDirection)
  arm.quaternion.copy(parent).multiply(sleeve)
  elbow.quaternion.copy(sleeve).invert().multiply(wrist)
  hand.rotation.set(0,turn*.73-s*.135,0)
  rotor.scale.setScalar(.001)
 }
 return function pilot(dt:number,steer:number,time:number,model:Interior['model']='school'){
  const d=cabins[model]
  const turn=helmAngle(Number.isFinite(steer)?steer:0)
  const t=(Number.isFinite(time)?time:0)+seat*.847
  glance=MathUtils.damp(glance,turn,8,MathUtils.clamp(dt,0,.12))
  const breath=.003*sin(t*2.18)
  hips.rotation.set(0,0,0)
  chest.rotation.set((model==='kuga'?.242:.165)+breath,-.044*glance,.02*glance)
  chest.position.z=0
  head.rotation.set(-chest.rotation.x+.008*sin(t*2.7),-.098*glance+.013*sin(t*1.35),-.031*glance)
  // Place the eye centre behind the visor, regardless of tilt or gaze.
  hips.position.set(0,.013,-.078).applyQuaternion(head.quaternion).add(head.position)
    .applyQuaternion(chest.quaternion).add(chest.position).negate()
  parent.copy(chest.quaternion).invert()
  for(const limb of arms)grip(limb,d,turn)
  for(const {thigh,calf,shoe,s} of legs){
   // Rest the left boot on the footrest and extend the accelerator ankle.
   const pedal=s>0?.021*cos(t*2.28):0
   const thighAngle=1.733+(s>0?.015:.049)
   const shin=s>0?.727:.633
   thigh.rotation.set(thighAngle,-s*.098,s*.018,'YXZ')
   calf.rotation.set(shin-thighAngle,0,0)
   shoe.rotation.set(-shin+(s>0?.15:.12)+pedal,0,0)
  }
 }
}
