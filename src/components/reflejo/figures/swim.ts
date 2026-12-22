import {Euler,MathUtils,Quaternion} from 'three'
import {sea,SWIM_SPEED} from '../ground'
import {TAU} from './kiln'
import type {Motion} from './catalog'
import type {Chassis} from './chassis'
import type {Bone} from 'three'

const {sin,cos}=Math
const {lerp,damp,smoothstep}=MathUtils
export const envelope=(t:number,a:number,b:number,c:number,d:number)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d))

/** One shared cycle for the above-water and underwater views. Arms catch
 * first, the chin rises to breathe, then the feet sweep back into a glide.
 * At zero speed the same rig treads water with alternating sculling kicks. */
export function swimmer(c:Chassis,seat:number){
 const {hips,chest,head,arms,legs}=c
 const target=new Quaternion(),rotation=new Euler()
 const blend=(joint:Bone,x:number,y:number,z:number,weight:number)=>{
  target.setFromEuler(rotation.set(x,y,z,'XYZ'))
  joint.quaternion.slerp(target,weight)
 }
 let phase=seat*.137%1,travel=0
 const state={phase,impact:false,travel:0}
 function advance(dt:number,m:Motion,amount:number,force:number,grip:number){
  state.impact=false
  if(amount<.0001){travel=0;return state}
  travel=damp(travel,smoothstep(m.speed,0,SWIM_SPEED*.74),8.65,dt)
  if(m.action&128)amount*=.19
  const previous=phase
  phase=(phase+dt*(.454+.579*travel))%1
  state.impact=!!m.swimming&&m.speed>.33&&phase>=.245&&previous<.245
  state.phase=phase
  state.travel=travel
  const stroke=amount*(1-.5*grip)
  const breath=envelope(phase,.195,.458,.516,.812)
  const thrust=envelope(phase,.342,.572,.592,.868)
  const catchWater=envelope(phase,.022,.265,.321,.578)
  const pull=envelope(phase,.177,.434,.486,.744)
  const sweep=envelope(phase,.412,.666,.702,.866)
  const t=phase*TAU
  const rise=.025*sin(t)+.01*sin(m.time*3.1)
  const waist=lerp(-.691+.04*cos(t),-1.397+.139*breath,travel)
  const rib=lerp(-.301+.086*sin(t),-1.176+.268*breath,travel)
  const chin=lerp(.207+rise,.129+.106*breath+.012*sin(t),travel)
  // The rig origin stays at the visual surface sampled by the host. A
  // crouching player crossing the bank never shifts physics below the quay.
  const p=m.placement
  const level=p?MathUtils.clamp((p.surface.waterLevel?.(p.x,p.z)??sea)-p.y,-.072,.748):.66
  const dy=level+chin-.232*cos(waist)-.442*cos(rib)-.015*sin(rib)
  const dz=-.232*sin(waist)-.442*sin(rib)-.183-.041*travel
  hips.position.x=lerp(hips.position.x,.011*sin(t),amount)
  hips.position.y=lerp(hips.position.y,dy,amount)
  hips.position.z=lerp(hips.position.z,dz,amount)
  blend(hips,waist,0,.052*sin(t),amount)
  chest.position.z=lerp(chest.position.z,0,amount)
  blend(chest,rib-waist,.03*sin(t),-.046*sin(t),amount)
  blend(head,-rib-.056+.091*breath+.23*m.aim,-.051*sin(t),.018*sin(t),amount)
  for(const {thigh,calf,shoe,s} of legs){
   const tread=s*sin(t)
   const draw=lerp(.697+.51*tread,.042+.74*thrust,travel)
   const flare=lerp(.292+.111*tread,.028+.33*thrust,travel)
   const fold=lerp(-1.336-.558*tread,-.191-1.412*thrust,travel)
   blend(thigh,draw,-s*(.071+.058*sweep),s*flare,amount)
   blend(calf,fold,0,s*.121*thrust,amount)
   blend(shoe,-1.153+.814*thrust,-s*(.118+.327*sweep),s*.163*sweep,amount)
  }
  for(const {s,arm,elbow,hand} of arms){
   const scull=s*sin(t+.38)
   const weight=stroke*(1-(s>0?force:.44*grip))
   const reach=lerp(.705+.147*scull,2.493-.995*pull-.426*catchWater,travel)
   const spread=lerp(.987+.285*scull,-.047+1.08*catchWater+.453*pull,travel)
   const bend=lerp(.912+.224*scull,.113+.813*pull,travel)
   blend(arm,reach+travel*(.063-.11*pull),s*(.184*catchWater-.133*pull),s*spread,weight)
   blend(elbow,bend,-s*(.25+.2*pull),-s*lerp(.537+.195*scull,.138+1.257*pull,travel),weight)
   blend(hand,-.105-.231*catchWater,s*1.142,s*(.195+.341*catchWater),weight)
  }
  return state
 }
 return advance
}
