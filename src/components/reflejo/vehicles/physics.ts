import {Vector3} from 'three'
import type {VehiclePose} from '../network/types'
import type {VehicleSpec} from './assembly'
import {bikeLean} from './motorcycles'
import {canal,waterAt} from '../geography'
import {clamp,type Ground,type Piece} from '../ground'
import {supportTop,rampOffset} from '../city/pavement'
import {footprint,planarContact,type Contact} from '../contact'

const {sin,cos,abs,min,max,hypot,exp,atan2,tan}=Math
const TAU=Math.PI*2
const coast=(v:number,delta:number)=>v>0?max(0,v-delta):min(0,v+delta)
type Shape={x:number;z:number;s:number;c:number;w:number;l:number}

/** Project both rectangles on the four candidate axes. The smallest
 * separating vector points out of the obstacle. Round posts use the exact
 * nearest point on the moving car, not the diagonal of their bounding box. */
function overlap(car:Shape,o:Piece,out:Contact){
 const h=o.hull
 if(o.part.motion||o.part.automobile)footprint(o.part,o.matrix,h)
 const {u,v,across:a,along:b}=h
 const {x,z,s,c,w,l}=car
 const dx=x-h.centerX,dz=z-h.centerZ
 const side=dx*c-dz*s,along=dx*s+dz*c
 if(h.round&&abs(a-b)<.00001){
  const px=side-clamp(side,-w,w),pz=along-clamp(along,-l,l)
  const d=px*px+pz*pz
  if(d>=a*a)return false
  if(d>.000000001){
   const length=Math.sqrt(d)
   out.x=(px*c+pz*s)/length
   out.z=(pz*c-px*s)/length
   out.depth=a-length
   return true
  }
 }
 const dot=abs(c*u-s*v),cross=abs(s*u+c*v)
 const p=w+a*dot+b*cross-abs(side)
 if(p<=0)return false
 const q=l+a*cross+b*dot-abs(along)
 if(q<=0)return false
 const one=dx*u+dz*v,two=dz*u-dx*v
 const m=a+w*dot+l*cross-abs(one)
 if(m<=0)return false
 const n=b+w*cross+l*dot-abs(two)
 if(n<=0)return false
 const depth=min(p,q,m,n)
 if(depth===p){out.x=side<0?-c:c;out.z=side<0?s:-s}
 else if(depth===q){out.x=along<0?-s:s;out.z=along<0?-c:c}
 else if(depth===m){out.x=one<0?-u:u;out.z=one<0?-v:v}
 else{out.x=two<0?v:-v;out.z=two<0?-u:u}
 out.depth=depth
 return true
}

type Impact=(point:Vector3,radius:number,energy:number,piece:Piece)=>number
const soft=new Set(['cloth','glass','plant','light'])
const yielding=new Set(['wood','lime','tile','rubber'])
export function vehiclePhysics(ground: Ground, spec: VehicleSpec, turbo=false,smash?:Impact){
 const bus=spec.length>8
 const bike=!!spec.motorcycle
 const strike=new Vector3()
 let lastCrash:Piece|undefined,delay=0,impactSpeed=0
 const loss=bus?.78:1
 const car:Shape={x:0,z:0,s:0,c:1,w:spec.width*.5,l:spec.length*.5}
 const span=hypot(car.w,car.l)
 const axle=spec.wheelbase*.5,track=spec.track*.5
 const touch={x:0,z:0,depth:0}
 const point={x:0,z:0}
 let pitch=0,roll=0,spin=0,impact=0,target:Piece|undefined
 let rollLoad=0,pitchLoad=0,roadPitch=0,roadRoll=0
 let worst=0,nx=0,nz=0,obstacle:Piece|undefined

 // The floor under each tyre excludes the vehicle itself. A stock exhaust
 // or the wheel sitting in this cell must never ratchet the chassis upwards.
 function support(x:number,z:number,y:number){
  const base=ground.floor(x,z,y)
  let level=ground.surfaceHeight(x,z,base)
  point.x=x;point.z=z
  for(const item of ground.local(x,z,.045)){
   const part=item.part
   if(item.dead||part.solid===false||part.automobile||part.carrier!==undefined||item.box.max.y<=level)continue
   if(item.box.min.y>y+.209)continue
   const h=supportTop(item,x,z)
   if(h<=level||h>y+.209||!planarContact(point,item,.044))continue
   level=h+(part.tread&&part.rz?rampOffset(part,x,z):0)
  }
  return level
 }

 function terrain(x:number,z:number,y:number,s:number,c:number){
  const fx=s*axle,fz=c*axle,lx=c*track,lz=-s*track
  if(bike){
   const front=support(x+fx,z+fz,y),back=support(x-fx,z-fz,y)
   const level=(front+back)*.5
   if(abs(front-back)>.69||abs(level-y)>.34)return NaN
   roadPitch=atan2(back-front,spec.wheelbase)
   return level
  }
  const fl=support(x+fx+lx,z+fz+lz,y),fr=support(x+fx-lx,z+fz-lz,y)
  const bl=support(x-fx+lx,z-fz+lz,y),br=support(x-fx-lx,z-fz-lz,y)
  const high=max(fl,fr,bl,br),low=min(fl,fr,bl,br)
  const mean=(fl+fr+bl+br)*.25
  if(low<y-.91||high>y+.91||mean<y-.374||mean>y+.34||high-low>1.46)return NaN
  roadPitch=atan2(bl+br-fl-fr,4*axle)
  roadRoll=atan2(fl+bl-fr-br,4*track)
  return mean
 }

 function deepest(depth:number,x:number,z:number,o?:Piece){
  if(depth<=worst)return
  worst=depth;nx=x;nz=z;obstacle=o
 }

 function collision(x:number,z:number,s:number,c:number,y:number){
  car.x=x;car.z=z;car.s=s;car.c=c
  worst=0;obstacle=undefined
  const width=abs(c)*car.w+abs(s)*car.l
  const length=abs(s)*car.w+abs(c)*car.l
  const bounds=ground.limits(x,z)
  deepest(bounds.west+width-x,1,0)
  deepest(x+width-bounds.east,-1,0)
  deepest(bounds.north+length-z,0,1)
  deepest(z+length-bounds.south,0,-1)
  const lower=y+(bus?.269:.188),upper=y+spec.height-.013
  for(const piece of ground.local(x,z,span)){
   const part=piece.part
   if(piece.id===spec.rest.id||piece.dead||part.solid===false||part.carrier!==undefined)continue
   const box=piece.box
   if(box.max.y<=lower||box.min.y>=upper||box.min.x>=x+width||box.max.x<=x-width||box.min.z>=z+length||box.max.z<=z-length)continue
   if(!overlap(car,piece,touch))continue
   if(part.tread&&supportTop(piece,x,z)<y+.2)continue
   deepest(touch.depth,touch.x,touch.z,piece)
  }
  return worst
 }
 function water(x:number,z:number){
  return waterAt(x,z)&&!(z<=canal.far&&abs(x)<1.995&&ground.opening<.082)
 }
 function edge(x:number,z:number,s:number,c:number){
  if(z+span<canal.near)return false
  const fx=s*car.l,fz=c*car.l,sx=c*car.w,sz=-s*car.w
  return water(x+fx+sx,z+fz+sz)||water(x+fx-sx,z+fz-sz)||
   water(x-fx+sx,z-fz+sz)||water(x-fx-sx,z-fz-sz)||water(x,z)
 }
 function note(speed:number,item?:Piece){
  const strength=clamp(speed/13.8,0,1)
  if(speed>impactSpeed){
   impactSpeed=speed
   target=item
   impact=strength
  }
 }

 // Should a remote player lift the bridge under this vehicle, retreat
 // along the leaf rather than let the tide immobilize it mid-channel.
 // Walk the same short distances as ordinary travel, testing obstructions
 // en route. Never teleport across a car waiting at the gate.
 let bank=0
 function withdraw(pose:VehiclePose,h:number){
  const s=sin(pose.yaw),c=cos(pose.yaw)
  const half=abs(s)*car.w+abs(c)*car.l
  const onLeaf=abs(pose.x)<2.06&&pose.z+half>canal.near&&pose.z-half<canal.far
  if(!onLeaf||ground.opening<.082){bank=0;return false}
  if(!bank)bank=pose.z<canal.center?-1:1
  const end=bank<0?canal.near-half-.025:canal.far+half+.025
  const dz=bank*min(abs(end-pose.z),h*9.15)
  pose.speed=0
  pose.steer*=exp(-h*12)
  pose.lights|=2
  if(collision(pose.x,pose.z+dz,s,c,pose.y)===0){
   pose.z+=dz
   spin=(spin+c*dz/spec.radius)%TAU
   const gap=max(0,bank<0?pose.z-canal.near:canal.far-pose.z)
   const slope=min(.205,ground.opening*1.32)
   pose.y=tan(slope)*gap
   roadPitch=bank*c*slope*min(1,gap/axle)
   roadRoll=bank*s*slope*min(1,gap/track)
  }
  return true
 }
 // Only the velocity normal to the surface is dissipated. Sliding along
 // a kerb, or leaning on the same panel, does not repeatedly add damage.
 function crash(pose:VehiclePose,speed:number,item?:Piece){
  if(speed<=impactSpeed||speed<2.1)return 0
  const side=nx*car.c-nz*car.s,along=nx*car.s+nz*car.c
  let lateral=0,longitudinal=0
  if(item){
   const dx=item.hull.centerX-car.x,dz=item.hull.centerZ-car.z
   lateral=clamp(dx*car.c-dz*car.s,-car.w,car.w)
   longitudinal=clamp(dx*car.s+dz*car.c,-car.l,car.l)
  }
  if(abs(side)>.075)lateral=-Math.sign(side)*car.w
  if(abs(along)>.075)longitudinal=-Math.sign(along)*car.l
  strike.set(car.x+car.c*lateral+car.s*longitudinal,pose.y+(bus?.83:.651),car.z-car.s*lateral+car.c*longitudinal)
  if(item){
   // Project onto the real, oriented face, not the world-aligned box.
   strike.x+=nx*worst;strike.z+=nz*worst
   strike.applyMatrix4(item.inverse).clampScalar(-.5,.5).applyMatrix4(item.matrix)
  }
  if(!item||delay>0&&item===lastCrash)return 0
  lastCrash=item;delay=.208
  const part=item.part
  const brittle=soft.has(part.surface),fragile=yielding.has(part.surface)
  const hardness=brittle?.194:fragile?.647:part.automobile?.88:1
  const amount=min(.69,(.0094*(speed-2)+.00069*(speed-2)**2)*loss*hardness)
  pose.damage=min(1,(pose.damage??0)+amount)
  const threshold=(part.group==='vega-mobiliario'?5.4:brittle?3.7:fragile?5.8:part.surface==='steel'?10.8:8.36)*(bus?.76:1)
  if(!smash||(part.fixed&&part.group!=='vega-mobiliario'&&part.group!=='vega-casa')||part.automobile||part.tread||speed<threshold)return 0
  const energy=clamp((speed-threshold)/18+.354+(bus?.153:0),.35,1.22)
  const radius=(brittle?.591:.779)+energy*(bus?1.52:1.209)
  if(!smash(strike,radius,energy,item)||!item.dead)return 0
  return brittle?.81:fragile?.599:.334
 }
 function move(pose:VehiclePose,h:number,throttle:number,steering:number,lock:boolean){
  if(withdraw(pose,h))return
  const v=pose.speed
  const magnitude=abs(v)
  const brake=v*throttle<0
  const grip=1/(1+.00535*magnitude*magnitude)
  // Limit lateral acceleration on two wheels instead of snapping into a
  // full-lock turn at speed. The bike can still turn tightly while parking.
  const limit=bike?Math.min(1,Math.atan(8.45*spec.wheelbase/Math.max(1,v*v))/spec.steering):
    lock?max(.57,grip):max(.154,grip)
  pose.steer+=(steering*limit-pose.steer)*(1-exp(-h*(abs(steering)>.01?10:14)))
  const damage=pose.damage??0
  // Keep enough torque in the low gear to back out of a crushed façade.
  const power=1-.816*damage**1.46*(throttle<0?.16:1)
  const pull=(throttle>0?(bike?9.8:bus?3.8:turbo?17.9:7.34):bike?2.1:bus?2.91:4.83)*power
  const start=lock||damage>=1?coast(v,h*(bus?9.8:14.64)):brake?coast(v,h*(bus?10.73:15.3)*abs(throttle)):v+throttle*h*pull
  const speed=clamp(coast(start,h*((abs(throttle)>.04?.261:1.04)+(turbo?.0052:bus?.0071:bike?.0077:.0117)*v*v)),bike?-1.65:bus?-5.15:-8.6,bike?34:bus?22.1:turbo?54:27.5)
  pose.speed=speed
  const distance=(v+speed)*.5*h
  if(abs(distance)<1e-8)return
  const yawStep=-distance*tan(pose.steer*spec.steering)/spec.wheelbase*(lock&&!bike?1.32:1)
  const yaw=pose.yaw+yawStep
  const s=sin(yaw),c=cos(yaw)
  const forward=pose.yaw+yawStep*.5
  const drift=yawStep*axle*(lock?.397:.915)
  const dx=distance*sin(forward)+drift*cos(forward),dz=distance*cos(forward)-drift*sin(forward)
  let x=pose.x+dx,z=pose.z+dz
  const previousPitch=roadPitch,previousRoll=roadRoll
  let hit=false,accepted=true
  // Resolve shallow contacts tangentially. If the rotated outline cannot
  // turn in the available space, keep the old pose so reverse stays usable.
  for(let n=0;n<4;n++){
   const penetration=collision(x,z,s,c,pose.y)
   if(penetration<=0)break
   if(n===0&&penetration>.26){
    // A solid restored around a parked car is already intersecting.
    // Permit only a movement that makes the previous overlap smaller.
    const original=collision(pose.x,pose.z,sin(pose.yaw),cos(pose.yaw),pose.y)
    if(original>penetration+1e-8)break
    accepted=false
    note(abs(speed),obstacle)
    break
   }
   const inward=max(0,-(dx*nx+dz*nz))
   if(n===0){
    const normal=clamp(inward/max(.00001,abs(distance)),0,1)
    const closing=abs(speed)*normal
    const through=crash(pose,closing,obstacle)
    note(closing,obstacle)
    pose.speed*=max(through,1-normal*normal-.045)
    hit=true
    if(through>0)continue
   }
   if(n===3||penetration>.26){accepted=false;break}
   x+=nx*(penetration+.00012)
   z+=nz*(penetration+.00012)
  }
  const altitude=accepted&&!edge(x,z,s,c)?terrain(x,z,pose.y,s,c):NaN
  if(!Number.isFinite(altitude)){
   roadPitch=previousPitch;roadRoll=previousRoll
   if(!hit)note(abs(speed))
   pose.speed=0
   return
  }
  spin=(spin+((x-pose.x)*s+(z-pose.z)*c)/spec.radius)%TAU
  pose.x=x;pose.z=z;pose.y=altitude
  pose.yaw=yaw>Math.PI?yaw-TAU:yaw< -Math.PI?yaw+TAU:yaw
  pitchLoad+=(-clamp((pose.speed-v)/h,-18,9)*.00184-pitchLoad)*(1-exp(-h*12))
  const bankAngle=bike?bikeLean(pose.speed,pose.steer):clamp(yawStep*speed/h,-14,14)*.00266
  rollLoad+=(bankAngle-rollLoad)*(1-exp(-h*(bike?8:14)))
 }

 function step(pose:VehiclePose,dt:number,throttle:number,steering:number,handbrake:boolean){
  impact=impactSpeed=0;target=undefined
  if(!(dt>0)||!Number.isFinite(dt))return
  dt=min(dt,.1)
  delay=max(0,delay-dt)
  if((pose.damage??0)>=1)handbrake=true
  steering=clamp(steering,-1,1)
  throttle=clamp(throttle,-1,1)
  const braking=handbrake||pose.speed*throttle<-.01
  pose.lights=(pose.lights&5)|(braking?2:0)|(handbrake?8:0)
  const count=Math.ceil(dt*max(90,(abs(pose.speed)+1)/.157))
  const h=dt/count
  for(let j=0;j<count;j++)move(pose,h,throttle,steering,handbrake)
  if(abs(pose.speed)<.005){pitchLoad*=exp(-dt*12);rollLoad*=exp(-dt*14)}
  pitch+=(roadPitch+pitchLoad-pitch)*(1-exp(-dt*16))
  roll+=(roadRoll+rollLoad-roll)*(1-exp(-dt*15))
 }
 return {step,free(x:number,z:number,yaw:number,y:number){return collision(x,z,sin(yaw),cos(yaw),y)===0&&Number.isFinite(terrain(x,z,y,sin(yaw),cos(yaw)))},get spin(){return spin},get pitch(){return pitch},get roll(){return roll},
  strike,get impactSpeed(){return impactSpeed},get impact(){return impact},get target(){return target}}
}
