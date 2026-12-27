import {leavingRamp} from './practice'
import {Vector3} from 'three'
import type {VehiclePose} from '../network/types'
import type {VehicleSpec} from './assembly'
import {bikeLean} from './motorcycles'
import {canal,waterAt} from '../geography'
import {clamp,type Ground,type Piece} from '../ground'
import {supportTop,rampOffset} from '../city/pavement'
import {footprint,planarContact,type Contact} from '../contact'
import {movingCars} from './moving-cars'
import {blockedSlide,maxSlideSpeed,resolveImpact,slideRatio} from './collision-response'
import {rollover} from './rollover'
import {isPatrol} from './pursuit'
import {cushionNear,cushionLevel,type Cushion} from './speed-cushions'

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
 const touring=!bus&&!bike
 const flip=rollover(spec.width,spec.height)
 const handling=spec.handling??{pull:7.34,cornering:9.75,braking:12}
 const moving=movingCars()
 let racing=false,stalled=false,pursuing=false,cushion:Cushion|undefined
 let soil=0,wet=0,lowRange=false;
 let nitro=0,wear=0,skid=0,drift=0,slipSpin=0,grade=0,crossGrade=0,burnout=false
 let velocity:((id:number)=>VehiclePose|undefined)|undefined
 let transfer:((id:number,vx:number,vz:number,yawRate:number)=>void)|undefined
 let sideSpeed=0,spinRate=0,unoccupied=false
 const contacts=new Map<number,number>()
 function impulse(p:VehiclePose,vx:number,vz:number,rate:number,parked=false){
  if(!Number.isFinite(vx)||!Number.isFinite(vz)||!Number.isFinite(rate))return
  const c=cos(p.yaw),s=sin(p.yaw)
  const kick=vx*c-vz*s
  if(touring)flip.strike(kick)
  unoccupied ||= parked
  const fore=vx*s+vz*c
  brace=clamp(brace-fore*.078,-1,1)
  pitchRate=clamp(pitchRate-fore*.06,-1.7,1.7)
  const along=p.speed+fore
  if(unoccupied){
   const cap=bus?7:maxSlideSpeed,ratio=cap/max(cap,hypot(along,sideSpeed+kick))
   p.speed=along*ratio;sideSpeed=(sideSpeed+kick)*ratio
   p.steer=0
  }else{
   p.speed=clamp(along,bike?-1.65:bus?-5.15:-8.6,bike?34:bus?22.1:turbo?54:100/3.6)
   sideSpeed=clamp(sideSpeed+kick,-13,13)
  }
  spinRate=clamp(spinRate+rate,-3.9,3.9)
  rollRate=clamp(rollRate+kick*.17,-2.3,2.3)
 }
 const strike=new Vector3()
 let lastCrash:number|undefined,delay=0,impactSpeed=0
 const loss=bus?.78:1
 const car:Shape={x:0,z:0,s:0,c:1,w:spec.width*.5,l:spec.length*.5}
 const span=hypot(car.w,car.l)
 const axle=spec.wheelbase*.5,track=spec.track*.5
 const touch={x:0,z:0,depth:0}
 const point={x:0,z:0}
 let pitch=0,roll=0,spin=0,impact=0,target:Piece|undefined
 let rollLoad=0,pitchLoad=0,roadPitch=0,roadRoll=0
 // Taller chassis settle over a longer stroke. Use fixed parameters per
 // controller so changing the colour or the wheel model cannot change grip.
 const softness=clamp((spec.height-1.23)/.67,0,1)
 const spring=371-98*softness,damping=26-4*softness
 const droop=.078+.031*softness,bump=.092+.037*softness
 let heave=0,springSpeed=0,flightDrift=0,brace=0
 const inertia={lateral:0,longitudinal:0,compression:0}
 let twist=0,pitchRate=0,rollRate=0,shiftTime=0,shiftDirection=0
 // Per-wheel travel relative to the sprung chassis, rear pair first.
 const travel=[0,0,0,0]
 let air=false,vy=0,distanceAir=0,landed=0,lastDistance=0,launchSlope=0
 let worst=0,nx=0,nz=0,obstacle:Piece|undefined

 // The floor under each tyre excludes the vehicle itself. A stock exhaust
 // or the wheel sitting in this cell must never ratchet the chassis upwards.
 function support(x:number,z:number,y:number){
  const base=ground.floor(x,z,y)
  let level=ground.surfaceHeight(x,z,base)
  if(cushion)level=max(level,cushionLevel(cushion,x,z))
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
  twist=(fl-fr-bl+br)*.25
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
  for(const piece of moving.active){
   if(overlap(car,piece,touch))deepest(touch.depth,touch.x,touch.z,piece)
  }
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
  if(!item||delay>0&&item.id===lastCrash)return 0
  // The pursuing unit meters its own impacts. Keep separation and sound,
  // but do not also apply ordinary crash damage on every police nudge.
  if(pursuing&&isPatrol(item.id)&&item.part.automobile)return 0
  lastCrash=item.id;delay=.208
  const part=item.part
  const brittle=soft.has(part.surface),fragile=yielding.has(part.surface)
  const hardness=brittle?.194:fragile?.647:part.automobile?.88:1
  const amount=min(.69,(.0094*(speed-2)+.00069*(speed-2)**2)*loss*hardness)
  pose.damage=min(1,(pose.damage??0)+amount)
  if(touring&&!part.automobile){
   brace=clamp(brace-along*speed*.061*hardness,-1,1)
   pitchRate=clamp(pitchRate-along*speed*.055*hardness,-1.75,1.75)
   rollRate=clamp(rollRate+side*speed*.06*hardness,-1.55,1.55)
  }
  const threshold=(part.group==='vega-mobiliario'?5.4:brittle?3.7:fragile?5.8:part.surface==='steel'?10.8:8.36)*(bus?.76:1)
  if(!smash||(part.fixed&&part.group!=='vega-mobiliario'&&part.group!=='vega-casa')||part.automobile||part.tread||speed<threshold)return 0
  const energy=clamp((speed-threshold)/18+.354+(bus?.153:0),.35,1.22)
  const radius=(brittle?.591:.779)+energy*(bus?1.52:1.209)
  if(!smash(strike,radius,energy,item)||!item.dead)return 0
  return brittle?.81:fragile?.599:.334
 }
 // Horizontal momentum is conserved in flight. Stick/keys adjust attitude,
 // never the range. Resolve the lowest corner first, also on a bank.
 function flight(p:VehiclePose,h:number,throttle:number,steering:number){
  const s=sin(p.yaw),c=cos(p.yaw)
  const dx=(sin(p.yaw+flightDrift)*p.speed+c*sideSpeed)*h,dz=(cos(p.yaw+flightDrift)*p.speed-s*sideSpeed)*h
  const x=p.x+dx,z=p.z+dz
  if(edge(x,z,s,c)||collision(x,z,s,c,p.y)>.001){
   if(obstacle)crash(p,max(0,-(dx*nx+dz*nz)/h),obstacle)
   note(abs(p.speed),obstacle);p.speed=sideSpeed=0
  }else{
   p.x=x;p.z=z;distanceAir+=hypot(dx,dz)
  }
  spin=(spin+p.speed*h/spec.radius)%TAU
  p.y+=vy*h-4.905*h*h;vy-=9.81*h
  roadPitch=clamp(roadPitch+(.31*throttle+.31*(clamp(-vy*.024,-.23,.25)-roadPitch))*h,-.4,.4)
  roadRoll=clamp(roadRoll+(.46*steering-.38*roadRoll)*h,-.38,.38)
  const nose=sin(pitch)*axle,side=sin(roll)*track
  let level=-Infinity,mean=0
  for(let i=0;i<4;i++){
   const a=i>1?1:-1,b=i%2?1:-1
   const y=support(p.x+a*axle*s+b*track*c,p.z+a*axle*c-b*track*s,p.y)
   level=max(level,y+a*nose-b*side);mean+=y*.25
  }
  if(vy<=0&&p.y<=level+.014){
   landed=-vy;lastDistance=distanceAir;air=false;vy=launchSlope=0
   springSpeed=-min(3.1,landed*.47)
   flightDrift=0
   p.y=mean
   const base=terrain(p.x,p.z,mean,s,c)
   if(Number.isFinite(base))p.y=base
   else roadPitch=roadRoll=twist=0
   pitchRate=clamp(pitchRate-.31*landed* Math.sign(pitch||1),-2.8,2.8)
   rollRate=clamp(rollRate-.28*landed*Math.sign(roll),-2.4,2.4)
   if(landed>9)p.damage=min(1,(p.damage??0)+min(.38,(landed-9)*.033))
  }
 }
 function move(pose:VehiclePose,h:number,throttle:number,steering:number,lock:boolean){
  if(air){flight(pose,h,throttle,steering);return}
  if(withdraw(pose,h))return
  const v=pose.speed
  const magnitude=abs(v)
  const damaged=(pose.damage??0)>=1
  if(lock||throttle<0||damaged||wear>=1||stalled)nitro=0
  const boost=nitro>1e-8
  if(boost){throttle=1;nitro=max(0,nitro-h)}
  // The same input brakes and selects reverse. Briefly hold the stop
  // before engaging another gear. Releasing the key cancels the shift.
  if(shiftTime>0){
   if(lock||throttle*shiftDirection<=0||boost)shiftTime=0
   else{shiftTime=max(0,shiftTime-h);throttle=0}
  }
  // Bleed rear grip gradually. Tyre condition, surface and weight
  // transfer change where the slide begins. Opposite lock arrests it.
  const limitAt=(abs(skid)>.04?5:11.5)*(1-.13*wet-.12*wear-.085*soil)
  const rear=touring&&lock&&wear<1?clamp((magnitude-limitAt+1.6)/3.2,0,1)*clamp((abs(steering)-.08)*5,0,1):0
  const loose=rear>0
  burnout=touring&&lock&&throttle>.25&&magnitude<.06&&!damaged&&wear<1&&!stalled
  const slip=burnout?1:loose?min(1,magnitude*.072)*abs(steering)*rear*(handling.awd?.68:1):0
  drift+=(slip-drift)*(1-exp(-h*(slip>drift?19:5)))
  wear=min(1,wear+h*slip*(burnout?.113:.047))
  slipSpin=(slipSpin+h*slip*(burnout?46:17))%TAU
  if(wear>=1)steering*=.57
  const brake=v*throttle<0
  const grip=1/(1+.00535*magnitude*magnitude)
  // The tighter the bend, the less of the tyre's capacity remains for
  // braking. Preserve full-lock manoeuvres at walking pace and the separate
  // handbrake slide. A tall crossover reaches its limit before the coupé.
  const rubber=(1-.23*wear*wear)*(1-.11*wet-soil*(handling.awd?.08+.05*wet:.19+.13*wet))
  const lateral=handling.cornering*rubber*(brake?1-.19*abs(throttle):1)
  const limit=bike?Math.min(1,Math.atan(8.45*spec.wheelbase/Math.max(1,v*v))/spec.steering):
    lock?max(.57,grip):bus?max(.154,grip):min(grip,Math.atan(lateral*spec.wheelbase/max(1,v*v))/spec.steering)
  const response=abs(steering)>.01?10:14
  pose.steer+=(steering*limit-pose.steer)*(1-exp(-h*(touring&&!lock?response*(.78+.22*grip):response)))
  const damage=pose.damage??0
  // Keep enough torque in the low gear to back out of a crushed façade.
  const power=(1-.816*damage**1.46*(throttle<0?.16:1))*(wear>=1?.41:1)
  // Four driven wheels help the Sierra start on slopes, tapering to normal thrust at speed.
  const traction=lowRange?1.38:handling.awd?1+max(0,1-magnitude/12)*(.09+min(.17,max(0,-sin(grade))))-.05*soil:1-soil*(.23+.14*wet)
  const pull=(throttle>0?(bike?9.8:bus?3.8:turbo?17.9:handling.pull*traction):bike?2.1:bus?2.91:4.83)*power
  const gravity=abs(v)>.04||throttle?9.81*sin(grade):0
  const load=touring&&brake?min(1,v*v*abs(tan(pose.steer*spec.steering))/(spec.wheelbase*handling.cornering)):0
  const stopping=touring?handling.braking*rubber*(1-.18*load*load):bus?10.73:15.3
  const start=lock||damage>=1?coast(v,h*(loose?5.8:bus?9.8:14.64)):brake?coast(v,h*stopping*abs(throttle)):v+h*((boost?42:throttle*pull)+gravity)
  // Rolling resistance on lift-off is lower than the power curve's
  // high-rpm falloff. Avoid applying that falloff again on the brakes.
  const rolling=touring&&(abs(throttle)<.04||brake||lock)
  const drag=rolling?(brake||lock?.29:1.04)+.0031*v*v:
    (abs(throttle)>.04?.261:1.04)+(turbo?.0052:bus?.0071:bike?.0077:.0117)*v*v
  const remaining=unoccupied?slideRatio(hypot(v,sideSpeed),h):1
  const speed=unoccupied?v*remaining:lowRange?clamp(coast(start,h*(drag+(throttle?0:3.1))),-3.1,5.9):clamp(coast(start,h*drag),bike?-1.65:bus?-5.15:wear>=1?-3.2:-8.6,boost?100/3.6:bike?34:bus?22.1:wear>=1?4.6:turbo?54:27.5)
  if(touring&&brake&&!lock&&speed===0){shiftTime=.157;shiftDirection=Math.sign(throttle)}
  pose.speed=speed
  const distance=(v+speed)*.5*h
  if(abs(distance)<1e-8&&!moving.active.length&&!sideSpeed&&!spinRate&&!(burnout&&abs(pose.steer)>.02)){skid=0;return}
  const rotation=-distance*tan(pose.steer*spec.steering)/spec.wheelbase*(lock&&!bike?1.32:1)
  // A surge of power can outrun the steering rack. Saturate lateral
  // acceleration even during that transient, without snapping the wheels.
  const maxYaw=lateral*h/max(1,magnitude)
  const steerStep=loose?clamp(rotation,-2.53*h,2.53*h):touring&&!lock?clamp(rotation,-maxYaw,maxYaw):rotation
  // With the front wheels held, a smoking rear axle sweeps around them.
  const donut=burnout?-pose.steer*h*2.9*(1-.18*wear):0
  const yawStep=steerStep+spinRate*h+donut
  const correct=skid*steering<0?min(1,abs(steering)):0
  // A sliding rear axle cannot recover full grip in a single frame.
  // Countersteer aligns it sooner, particularly on a loose wet surface.
  const sliding=clamp(abs(skid)*3.2,0,1)
  const decay=(9-6.55*rear-3.1*sliding*(1-rear)+4.82*correct)*(1-.18*wet-.15*wear-.085*soil)
  skid=clamp((skid-rear*yawStep)*exp(-h*decay),-.71,.71)
  if(touring&&!burnout&&sliding>.1)drift=max(drift,min(1,abs(skid)*1.44)*min(1,magnitude/8))
  const yaw=pose.yaw+yawStep
  const s=sin(yaw),c=cos(yaw)
  const forward=unoccupied?pose.yaw:pose.yaw+yawStep*.5+skid
  const sweep=unoccupied?sideSpeed*h*(1+remaining)*.5:steerStep*axle*(lock?.397:.915)+sideSpeed*h-donut*axle*.83
  if(unoccupied){
   // Keep the momentum in world axes while the struck body spins.
   pose.speed=speed*cos(yawStep)+sideSpeed*remaining*sin(yawStep)
   sideSpeed=sideSpeed*remaining*cos(yawStep)-speed*sin(yawStep)
  }else sideSpeed=coast(sideSpeed*exp(-h*1.35),h*5.7*rubber)
  spinRate=coast(spinRate*exp(-h*2.65),h*.58*rubber)
  const dx=distance*sin(forward)+sweep*cos(forward),dz=distance*cos(forward)-sweep*sin(forward)
  let x=pose.x+dx,z=pose.z+dz
  const previousPitch=roadPitch,previousRoll=roadRoll,previousTwist=twist
  let hit=false,accepted=true
  // Resolve shallow contacts tangentially. If the rotated outline cannot
  // turn in the available space, keep the old pose so reverse stays usable.
  for(let n=0;n<4;n++){
   const penetration=collision(x,z,s,c,pose.y)
   if(penetration<=0)break
   // Remove only the struck post or fence. Recheck the same position for
   // masonry behind it without consuming an iteration or a crash impulse.
   if(obstacle?.part.breakaway!==undefined&&smash){
    strike.set(x,pose.y+.48,z).applyMatrix4(obstacle.inverse).clampScalar(-.5,.5).applyMatrix4(obstacle.matrix)
    if(smash(strike,.12,.58,obstacle)&&obstacle.dead){n--;continue}
   }
   const dynamic=obstacle?.part.automobile&&obstacle.id<0
   if(n===0&&penetration>.26&&!dynamic){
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
    const normal=clamp(inward/max(.00001,hypot(dx,dz)),0,1)
    let closing=unoccupied?inward/h:abs(speed)*normal
    let response:ReturnType<typeof resolveImpact>
    let separated=false
    if(obstacle?.part.automobile){
     const other=dynamic?moving.active.find(p=>p===obstacle):undefined
     const p=dynamic?undefined:velocity?.(obstacle.id)
     const vx=dx/h-(other?.vx??(p?p.speed*sin(p.yaw):0))
     const vz=dz/h-(other?.vz??(p?p.speed*cos(p.yaw):0))
     closing=max(0,-nx*vx-nz*vz)
     // The struck car consumes its impulse on its next simulation tick.
     // Resolve any remaining penetration but keep the post-impact momentum.
     separated=contacts.get(obstacle.id)===.21&&!!(other?other.onImpact:transfer)
     // Never give the same contact a second kick during solver substeps.
     if(!contacts.has(obstacle.id)&&!(pursuing&&isPatrol(obstacle.id))){
      response=resolveImpact(car,obstacle.hull,nx,nz,vx,vz,spinRate)
      if(response){
       contacts.set(obstacle.id,.21)
       const {x,z,yaw,otherX,otherZ,otherYaw}=response
       impulse(pose,x,z,yaw)
       if(other)other.onImpact?.(otherX,otherZ,otherYaw)
       else transfer?.(obstacle.id,otherX,otherZ,otherYaw)
      }
     }
    }
    const through=crash(pose,closing,obstacle)
    note(closing,obstacle)
    if(closing>0&&!response&&!separated){
     if(unoccupied){
      pose.speed+=(nx*s+nz*c)*closing*remaining
      sideSpeed+=(nx*c-nz*s)*closing*remaining
     }else pose.speed*=max(through,1-normal*normal-.045)
    }
    if(closing>2)nitro=0
    hit=true
    if(through>0)continue
   }
   if(n===3||penetration>(dynamic?1.39:.26)){accepted=false;break}
   x+=nx*(penetration+.00012)
   z+=nz*(penetration+.00012)
  }
  const canLaunch=touring&&!unoccupied&&!flip.active&&!stalled&&!hit&&accepted&&abs(speed)>8&&pose.x>350
  const lip=canLaunch&&leavingRamp(x,z,yaw,speed,axle)
  if(lip&&-speed*tan(previousPitch)>1.4){
   air=true;distanceAir=0;nitro=0;flightDrift=skid;vy=min(9.2,-speed*tan(previousPitch))
   flight(pose,h,throttle,steering);return
  }
  const altitude=accepted&&!edge(x,z,s,c)&&!(unoccupied&&blockedSlide(ground,x,z,pose.y,s,c,car.w,car.l))?terrain(x,z,pose.y,s,c):NaN
  if(!Number.isFinite(altitude)){
   roadPitch=previousPitch;roadRoll=previousRoll;twist=previousTwist
   if(!hit)note(abs(speed))
   pose.speed=sideSpeed=spinRate=0
   return
  }
  spin=(spin+((x-pose.x)*s+(z-pose.z)*c)/spec.radius)%TAU
  // A convex crest may unload both axles at speed. Exclude short
  // pedestrian crossings, water edges, walls and missing height data.
  if(canLaunch&&!cushion&&launchSlope>1.8&&speed*tan(roadPitch)>-.45&&
     pose.y>.68&&abs(roadRoll)<.09&&abs(previousRoll)<.09){
   air=true;distanceAir=0;flightDrift=skid;vy=min(6,launchSlope);launchSlope=0;nitro=0
   flight(pose,h,throttle,steering);return
  }
  launchSlope+=(-speed*tan(roadPitch)-launchSlope)*(1-exp(-h*12))
  pose.x=x;pose.z=z;pose.y=altitude
  pose.yaw=yaw>Math.PI?yaw-TAU:yaw< -Math.PI?yaw+TAU:yaw
  pitchLoad+=(-clamp((pose.speed-v)/h,-18,9)*(.00164+softness*.00073)-pitchLoad)*(1-exp(-h*12))
  const bankAngle=bike?bikeLean(pose.speed,pose.steer):clamp(yawStep*speed/h,-14,14)*(.00235+softness*.00122)
  rollLoad+=(bankAngle-rollLoad)*(1-exp(-h*(bike?8:14)))
 }

 function step(pose:VehiclePose,dt:number,throttle:number,steering:number,handbrake:boolean,pursuit=false){
  pursuing=pursuit;landed=0
  impact=impactSpeed=0;target=undefined
  if(!(dt>0)||!Number.isFinite(dt))return
  dt=min(dt,.1)
  cushion=racing?undefined:cushionNear(pose.x,pose.z)
  // Vega's terrain shader already displaces vertices (including bodywork).
  // Apply its slope to gravity and the camera, never twice to the chassis.
  const rise=ground.extension?.relativeRise
  if(rise){
   const {x,z,yaw}=pose,s=sin(yaw),c=cos(yaw)
   grade=atan2(rise(x-s*axle,z-c*axle)-rise(x+s*axle,z+c*axle),2*axle)
   crossGrade=atan2(rise(x+c*track,z-s*track)-rise(x-c*track,z+s*track),2*track)
  }else grade=crossGrade=0
  if(flip.active){throttle=steering=nitro=0;handbrake=true}
  flip.step(dt)
  if(flip.stranded){pose.speed=0;sideSpeed=spinRate=0}
  if(stalled){pose.speed=throttle=0;handbrake=true}
  delay=max(0,delay-dt)
  for(const [id,left] of contacts)if(left<=dt)contacts.delete(id);else contacts.set(id,left-dt)
  if((pose.damage??0)>=1)handbrake=true
  steering=clamp(steering,-1,1)
  throttle=clamp(throttle,-1,1)
  const braking=handbrake||pose.speed*throttle<-.01||(shiftTime>0&&throttle*shiftDirection>0)
  pose.lights=(pose.lights&5)|(braking?2:0)|(handbrake?8:0)
  const count=Math.ceil(dt*max(90,(abs(pose.speed)+abs(sideSpeed)+1)/.157))
  const h=dt/count
  for(let j=0;j<count;j++){
   const wasAir=air,oldHeight=pose.y,oldX=pose.x,oldZ=pose.z
   move(pose,h,throttle,steering,handbrake)
   if(air||abs(pose.speed)<.005){pitchLoad*=exp(-h*12);rollLoad*=exp(-h*14)}
   if(!touring)continue
   // React at the exact substep a tyre crosses the lip, not at the end
   // of the render frame. Road height remains authoritative for collision.
   // Remove the climb predicted by the wheel contact plane. A car on
   // steady grade should settle on its springs, not keep compressing them.
   const forward=sin(pose.yaw),along=cos(pose.yaw)
   const dx=pose.x-oldX,dz=pose.z-oldZ
   const grade=-(dx*forward+dz*along)*tan(roadPitch)+(dx*along-dz*forward)*tan(roadRoll)
   const delta=pose.y-oldHeight-grade
   if(!wasAir&&!air&&abs(delta)<.17)heave=clamp(heave-delta*.68,-bump*.75,droop*.75)
   springSpeed-=h*(spring*heave+springSpeed*(heave>0?damping:damping*.78))
   heave=clamp(heave+springSpeed*h,-bump*.91,droop*.85)
   pitchRate+=h*((roadPitch+pitchLoad-pitch)*spring-damping*pitchRate)
   rollRate+=h*((roadRoll+rollLoad-roll)*(305-68*softness)-22*rollRate)
   pitch+=h*pitchRate
   roll+=h*rollRate
   brace*=exp(-h*7.8)
  }
  if(touring){
   inertia.longitudinal=clamp(26*pitchLoad+brace,-1,1)
   inertia.lateral=clamp(24*rollLoad+rollRate*.23,-1,1)
   inertia.compression=clamp(-heave/bump,-1,1)
   // Reconstruct the four contact heights, including diagonal articulation
   // when a single tyre passes over a raised strip or a dropped kerb.
   const cp=cos(pitch),up=max(.7,cp*cos(roll))
   const nose=axle*(sin(pitch)-tan(roadPitch))
   const side=track*(tan(roadRoll)-cp*sin(roll))
   for(let i=0;i<4;i++){
    const a=i>1?1:-1,b=i%2?1:-1
    travel[i]=air?-droop:clamp((a*nose+b*side+a*b*twist+spec.radius*(1-up)-heave)/up,-droop,bump)
   }
  }else{
   pitch+=(roadPitch+pitchLoad-pitch)*(1-exp(-dt*16))
   roll+=(roadRoll+rollLoad-roll)*(1-exp(-dt*15))
  }
 }
 return {step,free(x:number,z:number,yaw:number,y:number){return collision(x,z,sin(yaw),cos(yaw),y)===0&&Number.isFinite(terrain(x,z,y,sin(yaw),cos(yaw)))},get spin(){return spin},get pitch(){return pitch},get roll(){return roll+flip.angle},get lift(){return flip.lift},get rolling(){return flip.active},get stranded(){return flip.stranded},right(){flip.recover()},
  get airborne(){return air},get climb(){return air?vy:undefined},get landing(){return landed},get range(){return lastDistance},
  bump(across:number,along:number,amount:number){
   // A patrol contact is already metered by pursuit. Apply the body
   // reaction once and never apply a second change to engine health.
   const load=clamp(amount*4.4,0,1)
   rollRate=clamp(rollRate-across*load*2.7,-2.1,2.1)
   pitchRate=clamp(pitchRate+along*load*2.1,-2.2,2.2)
   brace=clamp(brace+along*load*1.7,-1,1)
  },
  inertia,get heave(){return heave},get slipAngle(){return skid},
  get suspension():readonly number[]|undefined{return touring?travel:undefined},
  setRacing(active:boolean){racing=active;if(active)lowRange=false},
  traffic:moving.update,
  velocities(read:(id:number)=>VehiclePose|undefined,send?:typeof transfer){velocity=read;transfer=send},
  received(id:number,p:VehiclePose,x:number,z:number,rate:number){
   if(contacts.has(id)||air||hypot(x,z)>31)return false
   contacts.set(id,.33);impulse(p,x,z,rate)
   p.damage=min(1,(p.damage??0)+max(0,hypot(x,z)-1.5)*.021)
   lastCrash=id;delay=.33
   return true
  },
  impulse,get sliding(){return !!(sideSpeed||spinRate||flip.active)},
  setStalled(active:boolean){stalled=active;if(active)nitro=0},
  cutPower(){nitro=0},
  get lowRange(){return lowRange},
  toggleLowRange(pose:VehiclePose){
   if(!handling.awd||racing||nitro>0||abs(pose.speed)>.5)return false;
   lowRange=!lowRange;
   return true;
  },
  triggerNitro(pose:VehiclePose){
   if(air||lowRange||!touring||stalled||wear>=1||nitro>1e-8||pose.speed<0||pose.speed>=100/3.6||(pose.damage??0)>=1)return false
   nitro=3;return true
  },
  surface(unpaved:boolean,raining:boolean,dt:number){
   const k=1-exp(-min(.1,max(0,dt))*7);
   soil+=(Number(unpaved)-soil)*k;wet+=(Number(raining)-wet)*k;
  },
  setWear(value:number){wear=clamp(value,0,1)},
  get rearSpin(){return spin+slipSpin},get grade(){return grade},get crossGrade(){return crossGrade},
  get stalled(){return stalled},get nitro(){return nitro<1e-8?0:nitro},get drift(){return drift},
  get tyres(){return wear},get burning(){return wear>=.74&&wear<1&&drift>.22},get burnout(){return burnout},
  strike,get impactSpeed(){return impactSpeed},get impact(){return impact},get target(){return target}}
}
