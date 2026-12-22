import {MathUtils} from 'three'
import {RUN_SPEED, WALK_SPEED} from '../ground'
import {ankle,hipWidth,lower,upper} from './chassis'
import {TAU} from './kiln'
import type {Motion} from './catalog'
import type {Placement} from './performance'

const {lerp,clamp,smoothstep}=MathUtils
const {abs,atan2,cos,exp,hypot,max,min,sin,sqrt}=Math
const wrap=(angle:number)=>atan2(sin(angle),cos(angle))
const ease=(t:number)=>t*t*(3-2*t)
const toeLength=.207,heelLength=.079,halfWidth=.056
const freeReach=upper+lower-.002
const freeRadius=freeReach*freeReach
type Foot={
 s:number
 // Immutable world anchor throughout the contact portion of a step.
 ax:number;az:number;ay:number;theta:number
 // Foot destination for the end of swing.
 targetX:number;targetY:number;targetZ:number
 // Last world position of the moving boot.
 wx:number;wy:number;wz:number;turn:number
 // Current placement relative to the body frame.
 x:number;y:number;z:number;yaw:number;pitch:number;roll:number
 locked:boolean;starting:boolean;settling:boolean;delay:number;weight:number;progress:number;tilt:number
}
function boot(s:number):Foot {
 return {s,ax:0,ay:0,az:0,theta:0,targetX:0,targetY:0,targetZ:0,wx:0,wy:0,wz:0,turn:0,
  x:0,y:0,z:0,pitch:0,yaw:0,roll:0,locked:false,starting:false,settling:false,delay:0,weight:0,progress:0,tilt:0}
}

function place(f:Foot,x:number,y:number,z:number,yaw:number,locked:boolean){
 f.ax=f.wx=f.targetX=x
 f.az=f.wz=f.targetZ=z
 f.ay=f.wy=f.targetY=y
 f.theta=f.turn=yaw
 f.locked=locked
 f.settling=f.starting=false
 f.roll=f.pitch=f.progress=f.tilt=0
 f.weight=locked?1:0
}

function height(p:Placement,x:number,z:number){
 const h=p.surface.footHeight(x,z,p.bodyY)
 // The toe may extend over the edge of a quay. It must not reach for
 // the bottom of the river while the opposite sole still carries weight.
 return Number.isFinite(h)&&h>p.bodyY-.395&&h<p.bodyY+.356?h:p.y
}

/** Seat the tread on the measured plane. The front and the back of a
 * boot can rest on opposite sides of a paving edge, a step, or a ramp.
 * Rotation is around the ankle, so protect both ends of the outsole. */
function seatSole(f:Foot,p:Placement){
 const a=sin(f.turn),b=cos(f.turn)
 const front=height(p,f.wx-a*toeLength,f.wz-b*toeLength)
 const back=height(p,f.wx+a*heelLength,f.wz+b*heelLength)
 const heel=height(p,f.wx,f.wz)
 const right=height(p,f.wx+b*halfWidth,f.wz-a*halfWidth)
 const left=height(p,f.wx-b*halfWidth,f.wz+a*halfWidth)
 const loaded=f.locked?1:1-smoothstep(max(0,f.wy-heel),.002,.066)
 const gradient=(front-back)/(toeLength+heelLength)
 const incline=atan2(gradient,1)
 const slope=lerp(f.pitch,clamp(incline,-.43,.45),loaded)
 const cross=(right-left)/(2*halfWidth)
 const roll=loaded*clamp(atan2(cross*cos(slope),1),-.237,.237)
 const smooth=abs(front-heel-gradient*toeLength)<.0017&&abs(incline)<.43
 const lead=smooth&&f.locked?gradient:sin(slope)
 const bank=abs(right+left-2*heel)<.002&&abs(cross)<.229&&f.locked?cross:sin(roll)*cos(slope)
 const support=max(front-toeLength*lead,back+heelLength*lead,heel,right-halfWidth*bank,left+halfWidth*bank)
 f.pitch=slope
 f.roll=roll
 f.wy=f.locked?support:max(f.wy,support)
 // Check the shortened footprint when a toe points down during recovery.
 // Otherwise the unrotated sample can lie beyond a kerb while the tread
 // itself is still travelling above the high face.
 if(!f.locked&&abs(slope)>.028){
  const reach=toeLength*cos(slope)
  const actualFront=height(p,f.wx-a*reach,f.wz-b*reach)
  f.wy=max(f.wy,actualFront-toeLength*sin(slope))
 }
 // The joint rotates about the ankle. Offset the ankle itself so the
 // contact point does not leave the plane of a ramp or a moving deck.
 const rightShift=-ankle*sin(roll)
 const forwardShift=ankle*cos(roll)*sin(slope)
 const c=cos(f.yaw),d=sin(f.yaw)
 f.x+=rightShift*c+forwardShift*d
 f.z+=forwardShift*c-rightShift*d
 f.y=f.wy-p.y+ankle*(cos(slope)*cos(roll)-1)
}

/** Two planted boot contacts, evaluated from the actual displayed
 * path. The sender and every client run this against the same meter scale.
 * No contact depends on an assumed frame or packet frequency. */
export function strides(seat:number,restWidth:number,restOffset:number){
 const feet=[boot(-1),boot(1)]
 const initial=(seat%2===0?.261:.761)
 let step=initial
 let valid=false,quiet=0,turning=0,speed=0,dirX=0,dirZ=0,lastX=0,lastY=0,lastZ=0,lastYaw=0
 let gait=0,run=0,frame=0,direction=1,rise=0,travelled=0
 const state={feet,phase:0,weight:0,pace:0,run:0,hit:false,contact:0,active:false,level:0,frame:0,grade:0}

 function reset(){
  valid=false;step=initial;frame=0;direction=1;gait=run=turning=quiet=speed=dirX=dirZ=0
  rise=travelled=state.grade=0
 }

 function tick(dt:number,m:Motion){
  const p=m.placement
  if(!p||!m.grounded||m.swimming||(m.action&128)){reset();return undefined}
  const {x,y,z,yaw}=p
  const rotor=wrap(yaw-lastYaw)
  const dx=x-lastX,dz=z-lastZ,d=hypot(dx,dz)
  dt=clamp(dt,.00001,.16)
  const snap=!valid||d>max(1.562,dt*RUN_SPEED*2.9)||abs(y-lastY)>.771
  const a=sin(yaw),b=cos(yaw)
  const directionX=b*(m.strafe??0)-a*(m.forward??m.speed)
  const directionZ=-a*(m.strafe??0)-b*(m.forward??m.speed)
  const actual=snap?clamp(m.speed,0,RUN_SPEED):min(d/dt,RUN_SPEED*1.24)
  const yawRate=snap?0:clamp(abs(rotor)/dt,0,9)
  if(snap){
   reset()
   valid=true
   speed=actual
   gait=smoothstep(actual,.037,WALK_SPEED*.767)
   run=smoothstep(actual,WALK_SPEED,RUN_SPEED)
   for(const f of feet){
    const lateral=f.s*(hipWidth+restWidth*(1-gait)),longitudinal=-f.s*restOffset*(1-gait)
    const fx=x+lateral*b+longitudinal*a,fz=z-lateral*a+longitudinal*b
    place(f,fx,height(p,fx,fz),fz,yaw-f.s*.127*(1-gait),true)
   }
  }
  // Measure grade over roughly one footfall. A discrete riser gives a
  // pulse in vertical speed, while the torso needs a sustained lean.
  const decay=exp(-dt*7)
  rise=rise*decay+(snap||d<.0001?0:y-lastY)
  travelled=travelled*decay+(snap?0:d)
  const slope=rise/max(.196,travelled)
  state.grade=lerp(state.grade,Math.sign(slope)*smoothstep(abs(slope),.09,.52),1-exp(-dt*12))
  const stairs=abs(state.grade)
  lastX=x;lastY=y;lastZ=z;lastYaw=yaw
  speed=lerp(speed,actual,1-exp(-dt*(actual>speed?22:14)))
  turning=lerp(turning,smoothstep(yawRate,.278,3.8),1-exp(-dt*11))
  const walking=actual>.036||yawRate>.29
  const starting=walking&&(quiet>.047||snap)
  if(starting){
   // The foot about to swing always starts from its present position.
   // It must not jump to the last stride's stored anchor on a restart.
   if(!snap)step=step<.5?.261:.761
   for(const f of feet){
    place(f,f.wx,f.wy,f.wz,f.turn,true)
    f.starting=(step+(f.s===1?0:.5))%1>.5
   }
  }
  quiet=walking?0:quiet+dt
  const travel=smoothstep(speed,.03,WALK_SPEED*.788)
  gait=lerp(gait,max(travel,turning*.49),1-exp(-dt*(walking?18:9)))
  // A run has a shorter contact window and a distinct suspension phase.
  run=lerp(run,smoothstep(speed,WALK_SPEED,RUN_SPEED),1-exp(-dt*12))
  if(actual>.022){
   const inv=1/max(.001,snap?hypot(directionX,directionZ):d)
   const k=snap?1:1-exp(-dt*19)
   dirX=lerp(dirX,(snap?directionX:dx)*inv,k)
   dirZ=lerp(dirZ,(snap?directionZ:dz)*inv,k)
  }
  const lateral=dirX*b-dirZ*a
  const forward=-dirX*a-dirZ*b
  const sideways=abs(lateral)
  const backward=max(0,-forward)
  if(direction*forward<-.24)direction=-direction
  // Walking across the view is a crossover step. The belt and both knees
  // turn into the direction of travel while the head keeps tracking aim.
  const goal=clamp(atan2(-direction*lateral,max(.001,direction*forward)),-1.152,1.152)
  const gain=1-exp(-dt*(walking?15:7.7))
  const heading=goal*smoothstep(speed,.026,.612)
  frame=snap?heading:lerp(frame,heading,gain)
  const facing=yaw+frame
  const front=sin(facing),right=cos(facing)
  state.frame=frame
  const stride=lerp(.415,1.496,min(1,sqrt(speed/WALK_SPEED)))+
    max(0,speed-WALK_SPEED)*.34
  const cycle=max(.35,stride*(1-.092*sideways-.073*backward)*(1-(.312-.19*run)*stairs))
  const advance=walking&&!snap?max(d/cycle,min(abs(rotor)*.279,.203)):0
  const previous=step
  step=(step+min(.497,advance))%1
  const planted=lerp(.532,.241,run)
  const lead=min(.407,cycle*planted*.5)*(.87+.13*gait)
  const steer=min(1,turning+speed/WALK_SPEED)
  const stance=hipWidth+restWidth*(1-gait)+.021*gait+.023*sideways*gait
  const yawStep=clamp(rotor/max(.012,dt)*.147,-.32,.32)
  let hit=0,weight=0,support=0,supportWeight=0,nearest=2,contact=0
  let maxY=-99
  for(const f of feet){
   const k=f.s===1?0:.5
   const previousPhase=(previous+k)%1
   const phase=(step+k)%1
   const strike=!snap&&phase<previousPhase
   const locked=phase<planted
   const liftOff=f.starting?max(planted,.761):planted
   const t=clamp((phase-liftOff)/(1-liftOff),0,1)
   const u=ease(t)
   const offset=f.s*stance
   const sideSkew=f.s*sideways*gait*.022
   const yawAhead=facing+yawStep*(1-u)
   const predicted=cycle*(1-phase)
   const left=predicted+lead
   const targetX=x+cos(yawAhead)*offset+dirX*left+sin(yawAhead)*sideSkew
   const targetZ=z-sin(yawAhead)*offset+dirZ*left+cos(yawAhead)*sideSkew
   const neutralX=x+b*f.s*(hipWidth+restWidth)-a*f.s*restOffset
   const neutralZ=z-a*f.s*(hipWidth+restWidth)-b*f.s*restOffset

   if(strike){
    // Position at the subframe of impact. Keeping this anchor fixed in
    // world space, not in the parent rig, removes the conveyor-belt slide.
    const arrival=lead-cycle*phase
    const px=x+right*offset+dirX*arrival+front*sideSkew
    const pz=z-front*offset+dirZ*arrival+right*sideSkew
    place(f,px,height(p,px,pz),pz,facing-f.s*.051,true)
    f.starting=false
    hit=f.s
   }else if(!locked&&!snap&&walking){
    if(f.locked){f.ax=f.wx;f.ay=f.wy;f.az=f.wz;f.theta=f.turn}
    f.locked=false
    f.targetX=targetX
    f.targetZ=targetZ
    f.targetY=height(p,targetX,targetZ)
    f.wx=lerp(f.ax,targetX,u)
    f.wz=lerp(f.az,targetZ,u)
    f.turn=f.theta+wrap(facing-f.s*.055-f.theta)*u
    const lift=(.112+.178*run+.022*turning+.057*stairs)*max(.21,steer)
    const arc=sin((t+.068*sin(t*Math.PI))*Math.PI)
    const climb=max(0,f.targetY-f.ay)
    const fall=max(0,f.ay-f.targetY)
    // On ascent recover the ankle before the toe crosses the next riser.
    // On descent reach forward, then lower the boot onto the tread.
    f.wy=f.ay+climb*ease(min(1,t*(1.78+.51*stairs)))-fall*ease(max(0,(t-.413)/.587))+arc*arc*lift
    const drop=sin(min(1,t/.816)*Math.PI)
    const toe=sin(max(0,(t-.598)/.402)*Math.PI)
    f.pitch=(toe*toe*.131-drop*drop*(.414+.636*run)*(1-.58*max(0,state.grade)))*(1-.545*backward)*(.24+.76*steer)
   }else if(locked&&walking){
    const target=height(p,f.ax,f.az)
    f.wx=f.ax
    f.wz=f.az
    f.wy=f.ay=target
    f.turn=f.theta
    f.locked=true
    f.pitch=0
   }
   if(!walking&&quiet>.047){
    // Settle alternating boots after input stops. An already quiet boot
    // will continue to detect a lift, disappearing slab, or moving deck.
    if(!f.settling){
     f.ax=f.wx;f.ay=f.wy;f.az=f.wz;f.theta=f.turn;f.tilt=f.pitch
     f.delay=f.locked?.162:.047
     f.settling=true
    }
    const distance=hypot(neutralX-f.ax,neutralZ-f.az)
    const targetYaw=yaw-f.s*.119
    const t=clamp((quiet-f.delay)/(.155+.066*min(1,distance*3)),0,1)
    if(t===1||distance<.0001){
     place(f,neutralX,height(p,neutralX,neutralZ),neutralZ,targetYaw,true)
    }else if(t>0){
     const u=ease(t)
     const lift=min(.058,distance*.3)
     f.wx=lerp(f.ax,neutralX,u)
     f.wz=lerp(f.az,neutralZ,u)
     f.turn=f.theta+wrap(targetYaw-f.theta)*u
     f.pitch=lerp(f.tilt,0,u)
     f.wy=lerp(f.ay,height(p,neutralX,neutralZ),u)+lift*sin(Math.PI*t)
     f.locked=false
    }
   }
   const offX=f.wx-x,offZ=f.wz-z
   f.x=offX*right-offZ*front
   f.z=offX*front+offZ*right
   f.yaw=clamp(wrap(f.turn-facing),-.872,.872)
   seatSole(f,p)
   f.progress=phase
   // Abrupt reversals and spins permit an early toe-off, never a broken
   // knee or a full step backward through the opposite hip.
   const radialX=f.x-f.s*hipWidth,radialZ=f.z
   const distance=hypot(radialX,radialZ)
   const over=distance>.443
   if(over){
    const scale=.443/distance
    f.x=f.s*hipWidth+radialX*scale
    f.z=radialZ*scale
   }
   const loaded=f.locked&&!over&&(walking||quiet<.142)
   // As the trailing foot leaves its extension limit, transfer weight
   // gradually. The heel itself remains planted until it reaches the cap.
   const release=1-smoothstep(distance,.368,.443)
   const v=loaded?max(.008,sin(Math.PI*phase/planted))*release:0
   f.weight=v
   weight+=v*f.s
   if(loaded&&phase<nearest){contact=f.s;nearest=phase}
   if(loaded){support+=f.y*v;supportWeight+=v}
   maxY=max(maxY,f.y)
  }
  state.weight=weight*gait
  state.hit=!!hit&&(speed>.14||turning>.421)
  state.phase=step*TAU
  state.pace=gait
  state.run=run
  state.contact=quiet>.18?0:contact
  state.active=walking
  state.level=supportWeight>0?support/supportWeight:min(0,maxY)
  return state
 }

 /** Pull the pelvis below the shorter available reach before solving
  * either knee. This makes the selected support an exact constraint. */
 function solveHeight(hipX:number,desired:number){
  let low=desired
  for(const f of feet){
   const x=f.x-hipX-hipWidth*f.s,z=f.z
   const horizontal=x*x+z*z
   const limit=sqrt(max(.05,freeRadius-horizontal))+ankle+f.y
   low=min(low,limit)
  }
  return max(.557,low)
 }
 return {tick,solveHeight,reset}
}
