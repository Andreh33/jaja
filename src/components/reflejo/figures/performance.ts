import {waterAt} from '../geography'
import {clamp,RUN_SPEED,sea,type Body} from '../ground'
import type {Pose} from '../network/types'
import type {Motion} from './catalog'

export type GroundProbe={
 footHeight(x:number,z:number,bodyY:number):number
 waterLevel?(x:number,z:number):number|undefined
}
export type Placement={x:number;y:number;z:number;yaw:number;bodyY:number;surface:GroundProbe}
export type Gait={
 /** Blend weights used by the teammate weapon's shoulder and wrist solver. */
 readonly crouching?:number
 readonly prone?:number
 /** Radians. A right heel strike occurs at 0, left at π. */
 phase:number
 /** Ranges from zero at rest to one when both feet are in motion. */
 pace:number
 /** Approaches one as the avatar breaks into a run. */
 run:number
 /** Fraction of weight on one foot, left=-1, right=+1. */
 weight:number
 /** Direction of the contralateral arm swing, negative while walking backwards. */
 drive:number
 /** Lift of the planted sole and hip relative to the visual feet in metres. */
 rise:number
 /** Signed climbing effort, preparation for contact and landing compression. */
 readonly grade?:number
 readonly brace?:number
 readonly impact?:number
 /** Active contact or 0 during flight. */
 contact:number
 /** Centre of the loaded heel at the end of the contact frame, in world metres. */
 readonly plantX?:number
 readonly plantY?:number
 readonly plantZ?:number
 readonly plantYaw?:number
 readonly plantSide?:-1|1
 /** Fraction of a complete breaststroke and transition out of treading water. */
 readonly stroke?:number
 readonly travel?:number
}

// A passenger is still relative to the carriage. Omitting world placement
// also releases both planted feet before the next platform or tunnel cut.
export function passengerPerformance(aim:number,time:number):Motion{
 return {speed:0,grounded:true,vy:0,action:0,aim,time}
}

export function localPerformance(body:Body,yaw:number,pitch:number,action:number,time:number,bank:number,
 y:number,surface:GroundProbe,x=body.x,z=body.z):Motion{
 const a=Math.sin(yaw),b=Math.cos(yaw)
 return {speed:Math.hypot(body.vx,body.vz),
  forward:-a*body.vx-b*body.vz,strafe:b*body.vx-a*body.vz,grounded:body.grounded,
  vy:body.vy,swimming:body.swimming,aim:pitch,bank,action,time,
  placement:{x,y,z,yaw,bodyY:body.y,surface}}
}

export function remotePerformance(v:Pose,previous:Pose,dt:number,time:number,y:number,surface:GroundProbe):Motion{
 const a=Math.sin(v.yaw),b=Math.cos(v.yaw)
 const x=v.x-previous.x,z=v.z-previous.z,h=v.y-previous.y
 // Consume the position which the room interpolator will actually display.
 // A map warp, new player, or long pause is not a continuous step.
 const flying=Boolean(v.action&128),limit=flying?21:RUN_SPEED
 const elapsed=Math.max(.001,dt)
 const delta=Math.hypot(x,z)
 const jumped=delta>Math.max(1.7,elapsed*limit*2.7)||Math.abs(h)>3.6
 const scale=jumped?0:Math.min(1/elapsed,limit/Math.max(.00001,delta))
 const forward=(-a*x-b*z)*scale,strafe=(b*x-a*z)*scale
 const speed=delta*scale
 const water=surface.waterLevel?.(v.x,v.z)??(waterAt(v.x,v.z)?sea:undefined)
 return {
  speed,forward,strafe,grounded:!(v.action&1),vy:jumped?0:clamp(h/elapsed,-29,14),
  aim:v.pitch,bank:flying?clamp(strafe/Math.max(14,speed),-1,1):0,action:v.action,time,
  swimming:water!==undefined&&v.y<water+.02&&!flying,placement:{x:v.x,y,z:v.z,yaw:v.yaw,bodyY:v.y,surface}
 }
}
