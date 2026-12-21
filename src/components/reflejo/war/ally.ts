import * as T from 'three'
import {workshop,H,TAU,carbon,metal,rubber,glass,lamp,enamel,energy} from '../figures/kiln'
import type {figure} from '../figures'
import type {Gun} from './rules'

type Model=ReturnType<typeof figure>
type V=[number,number,number]
const bore:V=[H,0,0]
const black='#232728',iron='#3e4547',nickel='#7c8481',amber='#da9a33'

/** One low-poly skinned draw for a teammate's weapon and flare. The
 * origins of the two handles are also the two wrist IK constraints. */
export function prop(id:Gun){
 const w=workshop(true)
 const frame=w.bone(w.rig,'Cuerpo de arma')
 const flash=w.bone(frame,'Fogonazo')
 const tone=['#353d42','#6f4a32','#75816c','#65705a'][id]
 const front=[-.535,-.557,-.692,-.559][id]
 const h=id===3?.061:.027
 const left=id===3?-.196:-.227
 const grip=id===3?-.109:-.068
 const part=(paint:string,f:number,x:number,y:number,z:number,r:number,rise:number,length:number,n=10,e=.29)=>
  w.puck(frame,paint,f,[x,y,z],[r,length,rise],bore,n,e)
 if(id===3){
  part(tone,enamel,0,0,-.098,h,h,.367,21,1)
  for(const z of [-.452,-.176,.199,.251])part(iron,metal,0,0,z,h+.006,h+.006,.011,19,1)
  part(amber,enamel,0,0,-.392,h+.001,h+.001,.009,14,1)
  w.oval(frame,tone,metal,[0,0,front+.024],[.052,.051,.093],undefined,15)
 }else{
  part(iron,metal,0,0,.165,.019,.02,.119)
  part(black,rubber,0,-.018,.216,.031,.042,.054)
  part(tone,carbon,0,0,-.035,h,.032,.146,19)
  part(iron,metal,0,-.027,-.058,.026,.014,.096,14)
  part(iron,metal,0,0,-.286,.014,.014,-front-.286,16,1)
  part(black,metal,0,0,front+.016,.019,.019,.028,13,1)
  part(nickel,metal,0,0,front,.021,.021,.002)
  part(tone,id===0?carbon:metal,0,0,-.257,.024,.024,id===2?.158:.104,13,.549)
  if(id===1)part(black,rubber,0,-.036,-.294,.014,.015,.191,13,1)
  for(let i=0;i<6;i++)part(iron,rubber,0,0,left-.067+i*.021,.025,.025,.004,11,.596)
  if(id!==1)w.bar(frame,iron,carbon,[0,-.037,-.095],[0,id===2?-.106:-.17,-.117],.018,.031,true)
  for(const s of [-1,1]){
   part(nickel,metal,s*.027,0,-.057,.001,.01,.038)
   part(amber,enamel,s*.027,-.015,-.039,.002,.0017,.017)
  }
 }
 for(const z of [0,left])w.bar(frame,black,carbon,[0,grip-.048,z],[0,-h+.013,z],.019,.021,true)
 const optic=h+.047
 part(iron,metal,0,h+.016,-.016,.02,.015,.036)
 part(black,carbon,0,optic,-.031,.029,.03,id===1?.018:id===2?.117:.082,16,1)
 const eye=id===1?-.05:id===2?-.152:-.115
 part('#37505b',glass,0,optic,eye,.025,.025,.004,16,1)
 part(amber,enamel,0,optic,eye+.012,.031,.032,.002,16,1)
 if(id!==1)w.puck(frame,iron,metal,[0,optic+.036,-.027],[.012,.011,.012])
 for(let i=0;i<7;i++){
  const a=i/7*TAU,r=.029+.017*Math.cos(i*8)
  const p:V=[r*Math.cos(a),r*Math.sin(a),-.063-.061*(1+Math.cos(i*5))]
  const side:V=[.037*Math.sin(a),-.037*Math.cos(a),-.013]
  w.sheet(flash,amber,energy,[0,0,0],side,p)
  w.sheet(flash,'#ffb347',lamp,[0,0,0],p,side)
 }
 w.oval(flash,'#ffeb9c',lamp,[0,0,-.054],[.031,.029,.071])
 const cast=w.fire(1.71)
 cast.root.name='Compañero · '+['M4','Corredera','Tirador','Lanzacohetes'][id]
 flash.position.z=front
 return {cast,flash,left,grip}
}

/** Both hands follow the same rigid frame. The player's body transform
 * is assigned by interpolation outside this function, so solve strictly
 * in chest space. This avoids reading the preceding frame's world pose. */
export function ally(player:Model){
 const root=player.root
 const node=(name:string)=>root.getObjectByName(name) as T.Bone
 const chest=node('Peto'),hips=node('Cadera'),head=node('Cabeza')
 const arms=[-1,1].map(s=>({
  s,arm:node('Hombro '+s),elbow:node('Codo '+s),hand:node('Guante '+s),rotor:node('Corona '+s),
  plane:new T.Vector3(),wrist:new T.Vector3()
 }))
 const cache=new Map<Gun,ReturnType<typeof prop>>()
 const down=new T.Vector3(0,-1,0)
 const direction=new T.Vector3(),offset=new T.Vector3(),pole=new T.Vector3(),joint=new T.Vector3()
 const turn=new T.Quaternion(),local=new T.Quaternion(),elbowTurn=new T.Quaternion(),handTurn=new T.Quaternion()
 const angles=new T.Euler(0,0,0,'YXZ')
 const a=.301,b=.253
 let last:ReturnType<typeof prop>|undefined,held=false,fired=-200,idle=0
 function update(id:Gun,shot:boolean,pitch:number){
  let current=cache.get(id)
  if(!current){
   current=prop(id)
   const mask=root.getObjectByName('Traje')?.layers.mask??1
   current.cast.root.traverse(n=>{n.layers.mask=mask})
   cache.set(id,current)
   root.add(current.cast.root)
  }
  if(last&&last!==current)last.cast.root.visible=false
  const {cast,flash,grip,left}=current
  const weapon=cast.root
  weapon.visible=true
  last=current
  const now=performance.now()
  if(shot&&(!held||now-fired>=105))fired=now
  held=shot
  const t=(now-fired)/88
  const blast=t>=1?0:(1-t)**2
  const kick=Math.sin(Math.PI*Math.min(1,t))*(1-Math.min(1,t))
  flash.scale.setScalar(Math.max(.00001,Math.sqrt(blast)*(id===3?1.54:1)))
  flash.rotation.z=fired
  cast.pulse.value=3.47*blast
  const aim=T.MathUtils.clamp(pitch,-1.03,1.08)
  idle=now*.0024
  const gait=player.gait()
  const prone=gait.prone??0,low=gait.crouching??0
  const bob=gait.weight*(1-prone)
  // Lead with the left shoulder, regardless of sidestep or backward travel.
  const lean=-.373*low+.397*prone
  chest.rotation.set((.201-.115*prone)*aim-.067+.029*bob+lean,-hips.rotation.y-.257+.161*prone,.026*bob,'YXZ')
  head.rotation.set((.629-.252*prone)*aim+.074-lean+1.36*prone,.221-.13*prone,-.038-.028*bob,'YXZ')
  turn.setFromEuler(angles.set(aim+.086*kick+.006*Math.sin(idle),-.047,-.053+.029*bob))
  local.copy(hips.quaternion).multiply(chest.quaternion)
  offset.copy(chest.position).applyQuaternion(hips.quaternion).add(hips.position)
  const anchor=id===3?.189:.119
  // The barrel stays on the sight line while the shoulders pivot forward.
  weapon.position.set(anchor+.026*prone,.253+.003*Math.cos(idle)-.02*low-.137*prone,-.107-.084*low-.256*prone)
  weapon.position.add(direction.set(-.024,.012,-.149+.036*kick).applyQuaternion(turn)).add(offset)
  weapon.quaternion.copy(turn)
  for(const {s,arm,elbow,hand,rotor,wrist,plane} of arms){
   const fwd=s===-1
   wrist.set(s*.025,grip+.017,(fwd?left:0)+.078).applyQuaternion(turn)
   wrist.add(weapon.position).sub(offset).applyQuaternion(elbowTurn.copy(local).invert())
   direction.copy(wrist).sub(arm.position)
   const length=T.MathUtils.clamp(direction.length(),.082,a+b-.00005)
   direction.normalize()
   const along=(length*length+a*a-b*b)/(2*length)
   const width=Math.sqrt(Math.max(0,a*a-along*along))
   pole.set(s*((fwd?.58:1.04)+.5*prone),-1+.35*prone,.37-.91*prone)
   plane.copy(pole).addScaledVector(direction,-direction.dot(pole)).normalize()
   joint.copy(direction).multiplyScalar(along).addScaledVector(plane,width)
   arm.quaternion.setFromUnitVectors(down,joint.normalize())
   joint.multiplyScalar(a)
   direction.multiplyScalar(length).sub(joint).normalize()
   elbowTurn.setFromUnitVectors(down,direction)
   elbow.quaternion.copy(arm.quaternion).invert().multiply(elbowTurn)
   handTurn.setFromEuler(angles.set(1.317,-.036,.045*s))
   hand.quaternion.copy(local).multiply(elbowTurn).invert().multiply(turn).multiply(handTurn)
   rotor.scale.setScalar(.0001)
  }
 }
 return {
  update,
  dispose(){
   for(const item of cache.values())item.cast.dispose()
   cache.clear()
   last=undefined
  }
 }
}
