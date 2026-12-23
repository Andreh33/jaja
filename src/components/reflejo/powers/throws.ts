import {propel,blastScale} from '../force';
import * as T from 'three'
import { bounds, waterAt } from '../geography'
import type { Body, Ground, Piece } from '../ground'
import type { instrument } from '../sound'
import type { workshop } from '../workshop'
import { avian } from './throws/emu'
import { appliance, melon, burger, saw } from './throws/objects'
import { shreds } from './throws/shred'
import type { Model } from './throws/kit'

const profiles={
 'granja-orea':       {build:avian,speed:8.1,lift:2.1,radius:.35,duration:35},
 'precios-locos':     {build:appliance,speed:21,lift:4.7,radius:.92,duration:4.4},
 'megias-frutas':     {build:melon,speed:18.4,lift:3.71,radius:.565,duration:5.7},
 'gigantes-street-food':{build:burger,speed:14.2,lift:2.64,radius:.81,duration:6.25},
 '05-maquinaria':     {build:saw,speed:22.3,lift:0,radius:.93,duration:3.6},
} as const
type Key=keyof typeof profiles
type Shot={
 key:Key;model:Model;p:T.Vector3;v:T.Vector3;age:number;yaw:number;spin:number;bump:number
 hits:number;cooldown:number;rest:number;target?:Piece;last?:Piece;seek:number;aim:T.Vector3;heading:T.Vector3
}
const {sin,cos,hypot,min,max,abs,atan2,PI}=Math
const up=new T.Vector3(0,1,0)
const impact=new T.Vector3(),direction=new T.Vector3(),nearest=new T.Vector3(),temp=new T.Vector3()
const solid=(o:Piece)=>!o.dead&&(!o.part.fixed||o.part.group==='vega-casa')&&o.part.motion===undefined&&o.part.carrier===undefined
const structure=(o:Piece)=>solid(o)&&o.part.solid!==false&&o.part.h>.52&&o.part.w+o.part.d>.84
type Toolset=ReturnType<typeof workshop>
type Sound=ReturnType<typeof instrument>

/** The throw itself is short-lived. Only standard damage goes on the wire,
 * so late arrivals get the same broken city without replaying projectiles. */
export function oddities(scene:T.Scene,ground:Ground,tools:Toolset,sound:Sound){
 const space=new T.Group()
 space.name='Objetos del distrito'
 scene.add(space)
 const fragments=shreds(space)
 const active:Shot[]=[]
 const pool=new Map<Key,Model[]>()
 let disposed=false
 function release(index:number){
  const [shot]=active.splice(index,1)
  shot.model.root.visible=false
  shot.model.root.removeFromParent()
  pool.get(shot.key)!.push(shot.model)
 }
 function cast(id:string,from:T.Vector3,dir:T.Vector3){
  if(disposed||!Object.hasOwn(profiles,id)||!Number.isFinite(from.lengthSq()+dir.lengthSq())||dir.lengthSq()<.0001)return
  const key=id as Key
  const spec=profiles[key]
  // Keep the bird independent of rapid successive throws and reuse all
  // meshes, including full articulated hierarchies, within a single scene.
  const limit=key==='granja-orea'?1:3
  const prior=active.filter(s=>s.key===key)
  if(prior.length>=limit)release(active.indexOf(prior[0]))
  if(active.length>=8)release(active.findIndex(s=>s.key!=='granja-orea'))
  if(!pool.has(key))pool.set(key,[])
  const model=pool.get(key)!.pop()??spec.build()
  const root=model.root
  const heading=dir.clone().normalize()
  const yaw=atan2(heading.x,heading.z)
  const v=heading.clone().multiplyScalar(spec.speed)
  v.y+=spec.lift
  if(key!=='granja-orea')propel(v)
  const p=root.position
  const offset=spec.radius+.56
  const near=ground.ray(from,heading,offset,'aim',solid)
  p.copy(from).addScaledVector(heading,max(.04,min(offset,near.length-.14)))
  if(key==='granja-orea'){
   const level=ground.footHeight(p.x,p.z,from.y-1.54)
   p.y=max(level+.06,from.y-1.41)
   v.y=min(6,max(1.7,v.y))
  }
  root.rotation.set(0,yaw,0,'YXZ')
  root.scale.setScalar(1)
  root.visible=true
  model.move(0,1,0)
  space.add(root)
  active.push({key,model,p,v,age:0,yaw,spin:0,bump:0,hits:0,cooldown:0,rest:0,seek:0,
   aim:new T.Vector3(),heading})
  sound.hit(key==='05-maquinaria'?'steel':'swoop',0,.49,key==='granja-orea'?1.54:.89)
 }
 function hit(at:T.Vector3,r:number,power:number,piece?:Piece){
  if(piece&&tools.strikeWall){tools.strikeWall(at,min(1.95,r),power,piece);return}
  tools.detonate(at,r,power,piece)
 }
 function acquire(o:Shot,body:Body){
  let score=Infinity
  o.seek=.47
  o.target=undefined
  temp.copy(o.p);temp.y+=1.02
  for(const a of ground.local(o.p.x,o.p.z,26)){
   if(!structure(a)||a===o.last||a.box.min.y>o.p.y+1.91||a.box.max.y<o.p.y+.41)continue
   a.box.clampPoint(temp,nearest)
   const x=nearest.x-o.p.x,z=nearest.z-o.p.z,d=hypot(x,z)
   const facing=(x*o.heading.x+z*o.heading.z)/max(.1,d)
   const cost=d+min(5,abs(a.box.min.y-o.p.y))-.92*facing+
    (o.last?0:4.27*(1-facing))+(a.part.surface==='glass'||a.part.surface==='brick'?-1.26:0)
   if(cost<score){
    score=cost
    o.target=a
    o.aim.copy(nearest)
   }
  }
  if(!o.target){
   const distance=hypot(body.x-o.p.x,body.z-o.p.z)
   const yaw=o.yaw+.97*sin(o.age*1.14)
   if(distance>24)o.aim.set(body.x-4*cos(yaw),body.y,body.z-4*sin(yaw))
   else o.aim.set(o.p.x+7*sin(yaw),o.p.y,o.p.z+7*cos(yaw))
  }
 }
 function charge(o:Shot,dt:number,body:Body){
  const {p,v,model}=o
  o.seek-=dt
  if(o.target?.dead||!o.target&&o.seek<=0)acquire(o,body)
  const dx=o.aim.x-p.x,dz=o.aim.z-p.z,reach=hypot(dx,dz)
  const yaw=atan2(dx,dz),turn=yaw-o.yaw
  o.yaw+=atan2(sin(turn),cos(turn))*min(1,dt*11.1)
  const close=reach<1.38
  const tempo=close?.08:reach<2.1?3.5:8.26
  v.x=T.MathUtils.damp(v.x,sin(o.yaw)*tempo,18,dt)
  v.z=T.MathUtils.damp(v.z,cos(o.yaw)*tempo,18,dt)
  v.y-=13.8*dt
  p.addScaledVector(v,dt)
  const next=ground.footHeight(p.x,p.z,p.y+.043)
  if(waterAt(p.x,p.z)&&next<-.61){
   p.x-=v.x*dt*2;p.z-=v.z*dt*2
   o.target=undefined;o.seek=.55;o.yaw+=PI;o.aim.set(body.x,body.y,body.z)
  }else if(p.y<=next){p.y=next;v.y=0}
  if(o.target&&close&&o.cooldown<=0){
   o.hits++
   o.cooldown=o.hits%3===0?.81:.39
   o.bump=1
   const force=o.hits%3===0||o.age<.61
   o.target.box.clampPoint(temp.set(p.x,p.y+1.04,p.z),impact)
   if(impact.distanceToSquared(temp)<5.5){
    fragments.burst(impact,'feather',1.31)
    hit(impact,force?2.16:1.04,force?.88:.51,o.target)
    sound.hit(force?'wood':'jump',0,.32,force?.69:1.82)
   }
   o.last=o.target
   if(o.target.dead||force){o.target=undefined;o.seek=.28}
  }
  model.root.rotation.y=o.yaw
  const peck=sin(PI*max(0,1-o.bump))
  model.move(o.age,v.y>0?1:0,peck)
  model.root.scale.setScalar(min(1,o.age*5,(35-o.age)*2.4))
 }
 function projectile(o:Shot,dt:number){
  const {model,p,v,key}=o
  const wheel=key==='05-maquinaria',fridge=key==='precios-locos',fruit=key==='megias-frutas'
  const spec=profiles[key]
  const rad=spec.radius
  if(o.rest>0){
   o.rest-=dt
   if(o.rest<=0)return false
   model.root.scale.setScalar(min(1,o.rest*3.1))
   model.move(o.age,0,fridge?.92:o.bump)
   return true
  }
  if(!wheel)v.y-=13.06*dt
  const travel=v.length()*dt
  direction.copy(v).normalize()
  const step=ground.ray(p,direction,travel+rad*.81,'aim',solid)
  let collision=step.item
  if(wheel&&!collision){
   // The teeth span almost two metres. Probe both edges to catch joints
   // and narrow horizontal beams the spindle ray misses.
   for(const dy of [-.68,.67]){
    const edge=ground.ray(temp.copy(p).addScaledVector(up,dy),direction,travel+.71,'aim',solid)
    if(edge.item){collision=edge.item;step.point.copy(edge.point);break}
   }
  }
  if(o.cooldown<=0&&tools.hitPeople?.(p,direction,min(travel,step.length),v.length(),rad*.8)){
   fragments.burst(p,wheel?'steel':fridge?'ice':fruit?'melon':'bread',2.4)
   sound.hit(fridge||wheel?'steel':'rubber',0,.66,.85)
   return false
  }
  p.addScaledVector(v,dt)
  const level=ground.footHeight(p.x,p.z,p.y-rad)
  if(waterAt(p.x,p.z)&&level<-.8&&p.y<-.83){sound.hit('water',0,.6);return false}
  const floor=p.y-rad<=level&&v.y<=0
  if(floor)p.y=level+rad+.001
  if(wheel){
   if(floor)v.y=0
   if(collision&&o.cooldown<=0){
    fragments.burst(step.point,'steel',5.51)
    hit(step.point,1.016,.87,collision)
    o.cooldown=.054
    if(++o.hits%3===1)sound.hit('steel',0,.18,2.4)
   }
   o.spin+=dt*31
   model.root.rotation.x=-Math.atan2(v.y,hypot(v.x,v.z))
   model.move(o.age,1,0)
   return o.hits<32
  }
  if((floor||collision)&&(o.cooldown<=0||collision&&collision!==o.last)){
   if(collision)o.last=collision
   o.hits++;o.bump=1;o.cooldown=fruit?.17:.19
   if(collision)impact.copy(step.point)
   else impact.set(p.x,level,p.z)
   if(fridge){
    hit(impact,2.84,.93,collision)
    fragments.burst(impact,'ice',4.31)
    sound.hit('steel',0,.65,.76)
    v.multiplyScalar(.47)
    v.y=3.36
    if(o.hits>=2){o.rest=1.35;p.y=level+.49;o.spin=PI*.5}
   }else if(fruit){
    const burst=o.hits>=3||o.age>3.64
    hit(impact,burst?3.21*blastScale:1.49,burst?1:.49,collision)
    sound.hit(burst?'water':'rubber',0,.59,burst?.66:1.61)
    if(burst){fragments.burst(impact,'melon',5.15);return false}
    if(collision){v.x*=-.75;v.z*=-.75}
    v.y=5.81-o.hits*.61
   }else{
    hit(impact,collision?2.39:1.07,collision?.93:.4,collision)
    if(collision){
     fragments.burst(impact,'bread',3.24)
     v.multiplyScalar(.83)
     v.y=2.61
     if(o.hits>8)return false
    }else{
     v.y=o.hits===1?2.81:0
     o.cooldown=.43
    }
   }
  }
  if(fridge&&o.hits)v.multiplyScalar(Math.exp(-dt*.87))
  if(!fridge&&!fruit&&o.hits)v.multiplyScalar(Math.exp(-dt*.29))
  o.spin+=dt*(fridge?4.13:hypot(v.x,v.z)/rad)
  model.root.rotation.set(o.spin,o.yaw,fridge?.44*sin(o.age*3.4):fruit?.28:PI*.5+.068*sin(o.spin),'YXZ')
  model.move(o.age,floor?0:1,fridge&&o.hits?max(.62,o.bump):o.bump)
  return true
 }
 function update(dt:number,time:number,body:Body){
  if(disposed||!Number.isFinite(dt+time)||dt<=0)return
  const step=min(.2,dt)
  for(let i=active.length-1;i>=0;i--){
   const o=active[i]
   o.age+=step;o.cooldown-=step;o.bump=max(0,o.bump-step*3.41)
   if(o.age>=profiles[o.key].duration||o.p.x<bounds.west||o.p.x>bounds.east||o.p.z<bounds.north||o.p.z>bounds.south||o.p.y< -15){
    release(i);continue
   }
   if(o.key==='granja-orea')charge(o,step,body)
   else if(!projectile(o,step))release(i)
  }
  fragments.update(step)
 }
 function clear(){
  while(active.length)release(active.length-1)
  fragments.clear()
 }
 function dispose(){
  if(disposed)return
  disposed=true
  clear()
  for(const models of pool.values())for(const {root} of models){
   root.traverse(o=>{if(o instanceof T.Mesh){o.material.dispose();o.geometry.dispose()}})
   root.clear()
  }
  pool.clear()
  fragments.dispose()
  space.removeFromParent()
 }
 return {cast,update,clear,dispose}
}
