import {propel} from './force';
import {waterAt} from './geography'
import type {Climate} from './figures/particulate'
import * as T from 'three'
import {clamp,sea,type Ground,type Piece} from './ground'
import {fracture,recipes,type Fracture} from './figures/fracture'
import {rubble} from './figures/rubble'
import {dust} from './figures/dust'
import {chips} from './figures/chips'
import {contacts} from './figures/contacts'
import {pairs} from './figures/pairs'
import type {atlas} from './surfaces'

const {abs,min,max,sin,cos,sqrt,exp}=Math
const TAU=Math.PI*2
const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0)
const scale=new T.Vector3()
const normal=new T.Vector3(),axis=new T.Vector3(),sweep=new T.Vector3()
const spin=new T.Quaternion(),flat=new T.Quaternion()

/** Fixed-size pools retain no references to live player state. Fragment motion is purely local. */
function particle(){
 return {
   age:0,life:0,owner:-1,watchesRepair:false,rebuild:0,impact:0,sleep:0,wet:false,revision:0,carrier:false,
   pos:new T.Vector3(),v:new T.Vector3(),spin:new T.Vector3(),q:new T.Quaternion(),
   home:new T.Vector3(),rest:new T.Quaternion(),target:new T.Quaternion(),color:new T.Color(),
   recipe:recipes.lime,size:1,radius:.1,half:.1,area:0,seed:0,count:0,extent:.1,inverseMass:1,
   hull:new Float32Array(2*24),deck:0,base:0,rolling:false
 }
}
type Particle=ReturnType<typeof particle>

function layer(scene:T.Scene,capacity:number,glass:boolean,tiles?:ReturnType<typeof atlas>){
 const mesh=rubble(scene,capacity,glass,tiles)
 const particles=Array.from({length:capacity},particle)
 const active=Array<boolean>(capacity).fill(false)
 let cursor=0
 function emit(piece:Piece,contact:T.Vector3,energy:number,shape:Fracture,at:T.Vector3,rotation:T.Quaternion,frame:T.Quaternion,home:T.Vector3,rest:T.Quaternion,granular:boolean){
   const slot=cursor++%capacity
   const p=particles[slot]
   const {surface,color}=piece.part
   const recipe=recipes[surface]
   p.seed=Math.abs(sin((piece.id+21)*31.73+shape.center.x*17.73+shape.center.y*2.7))
   const theta=p.seed*TAU
   const volume=shape.area*shape.depth
   p.size=min(1,(granular?.155+p.seed*.178:glass?.79:.87)/max(.001,shape.radius))
   p.radius=shape.radius*p.size
   p.half=shape.depth*p.size*.5
   p.recipe=recipe
   p.area=shape.area*p.size*p.size
   p.count=min(shape.polygon.length,p.hull.length/2)
   for(let j=0;j<p.count;j++){
     const v=shape.polygon[j]
     p.hull[2*j]=v.x*p.size
     p.hull[2*j+1]=v.y*p.size
   }
   p.extent=min(.39,sqrt(p.area)*.417)
   p.inverseMass=1/max(.014,volume*p.size**3*recipe.mass)
   p.deck=p.base=0;p.rolling=false
   p.owner=piece.id
   p.watchesRepair=piece.dead
   p.rebuild=p.age=p.impact=p.sleep=p.revision=0
   p.wet=false;p.carrier=false
   p.color.set(color)
   p.life=3.35+1.66*p.seed+min(2,sqrt(volume)*1.48)
   p.home.set(shape.center.x,shape.center.y,0).applyQuaternion(rest).add(home)
   p.rest.copy(rest)
   p.pos.set(shape.center.x,shape.center.y,0).applyQuaternion(rotation).add(at)
   if(at.y<=0&&piece.part.y>.42)p.pos.y=max(.092,p.pos.y)
   p.q.copy(rotation)
   // Resolve the impulse from contact through the fracture centroid, biased along the skin normal.
   const load=clamp(Math.cbrt(volume*recipe.mass),.042,1.8)
   const impulse=(1.34+energy*5.22)/(.71+load)
   normal.set(0,0,1).applyQuaternion(rotation)
   p.v.copy(p.pos).sub(contact)
   const attenuation=clamp(1.17-p.v.length()*.065,.4,1)
   const outward=normal.dot(p.v)>0?1:-1
   p.v.normalize().multiplyScalar(.7+energy*.26)
   p.v.addScaledVector(normal,outward*(.19+.57*p.seed))
   p.v.x+=.24*sin(theta)
   p.v.z+=.24*cos(theta)
   p.v.y+=.51+.7*p.seed
   p.v.multiplyScalar(impulse*attenuation).clampLength(0,16.3)
   propel(p.v)
   const tumble=(2.18+energy*3.43)/(.46+load)
   p.spin.set(cos(theta),sin(theta*1.07),cos(theta*3.4)).multiplyScalar(tumble)
   p.target.identity()
   active[slot]=true
   mesh.paint(slot,shape,piece.part,p.color,p.seed,frame,p.home,p.rest)
   mesh.joints[slot].matrixWorld.compose(p.pos,p.q,scale.setScalar(p.size))
 }
 function retire(i:number){active[i]=false;mesh.remove()}
 function clear(){cursor=0;active.fill(false);mesh.remove();mesh.flush(active)}
 return {particles,mesh,active,emit,retire,clear}
}

/** Dot the bottom-facing row of the rotation matrix with each polygon point.
 * A long timber sliver can touch the road at its tip while its centre is still in the air. */
function reach(p:Particle){
 const {x,y,z,w}=p.q
 const xx=2*(x*y+w*z),yy=1-2*(x*x+z*z),zz=2*(y*z-w*x)
 let point=0
 for(let i=0;i<2*p.count;i+=2)point=min(point,p.hull[i]*xx+p.hull[i+1]*yy)
 return abs(zz)*p.half-point
}

export function shards(scene:T.Scene,ground:Ground,plop:(p:T.Vector3)=>void,tiles?:ReturnType<typeof atlas>,climate?:Climate){
 const stone=layer(scene,206,false,tiles)
 const panes=layer(scene,94,true)
 const layers=[stone,panes]
 const trace=contacts(ground)
 const collisions=pairs(stone.particles.length+panes.particles.length)
 const haze=dust(scene,ground,trace,climate)
 const splinters=chips(scene,ground,trace)
 const color=new T.Color(),splash=new T.Vector3()
 let clock=0,lastSplash=-1

 function advance(p:Particle,h:number){
    const {v,pos,q,recipe}=p
    const {mass}=recipe
    const floor=ground.floor(pos.x,pos.z,pos.y)
    const wet=floor<sea&&pos.y<sea&&waterAt(pos.x,pos.z)
    if(wet&&!p.wet&&clock-lastSplash>.09){
      plop(splash.set(pos.x,sea,pos.z));lastSplash=clock
    }
    p.wet=wet
    sweep.copy(pos)
    if(wet){
      v.y+=h*(mass<1?clamp((sea-pos.y)*58-1,-3,9):-5.4)
      v.multiplyScalar(exp(-4.4*h))
    }else{
      v.y-=h*13.72
      if(recipe.breeze>1.3){
        v.x+=h*sin(clock*3+p.seed*51)*2.1
        v.z+=h*cos(clock*2+p.seed*73)*2.4
      }
      v.multiplyScalar(exp(-h*recipe.breeze))
    }
    pos.addScaledVector(v,h)
    const rate=p.spin.length()
    if(rate>.005)q.multiply(spin.setFromAxisAngle(axis.copy(p.spin).divideScalar(rate),rate*h))
    p.spin.multiplyScalar(exp(-h*(.53+recipe.breeze)))
    const support=reach(p)
    const bottom=trace(p.owner,sweep,pos,v,p.radius,support,recipe.bounce)
    p.base=bottom
    const base=bottom+support
    if(pos.y<=base){
      pos.y=base
      if(v.y>0)return
      if(v.y<-1.51){
       const force=-v.y
       v.y=force*recipe.bounce
       p.rolling=false;p.sleep=0
       v.x*=.69;v.z*=.69
       p.spin.multiplyScalar(.59)
       if(!wet&&p.impact++===0&&force>4.4&&p.area>.085)haze.puff(sweep.set(pos.x,bottom+.042,pos.z),min(.68,.16+.026*force),p.color,clock,recipe.dust*.6,p.owner,true)
      }else{
       v.y=0
       v.multiplyScalar(exp(-8*h));p.spin.multiplyScalar(exp(-9*h))
       if(!p.rolling){
         normal.set(0,0,1).applyQuaternion(q)
         p.target.copy(q).premultiply(flat.setFromUnitVectors(normal,normal.y>=0?up:down))
         p.rolling=true
       }
       q.slerp(p.target,1-exp(-11*h))
       pos.y=bottom+reach(p)
       if(v.lengthSq()<.015&&p.spin.lengthSq()<.05){
        p.sleep+=h
        if(p.sleep>.22){
          q.copy(p.target)
          pos.y=bottom+p.half
          const part=ground.pieces[trace.support]?.part
          p.carrier=!!(part&&(part.automobile||part.motion||part.lift||part.hook||part.carrier!==undefined))
          p.revision=ground.revision
          p.deck=ground.opening
          p.v.setScalar(0);p.spin.setScalar(0)
        }
       }
      }
    }
 }

 function update(dt:number,time:number,camera?:T.Camera){
  clock=time
  trace.refresh()
  const steps=clamp(Math.ceil(dt*65),1,7)
  const h=min(dt,.11)/steps
  for(let j=0;j<steps;j++){
   collisions.clear()
   for(const l of layers){
    for(let i=0;i<l.particles.length;i++){
      if(!l.active[i])continue
      const p=l.particles[i]
      if(j===0){
        p.age+=dt
        if(p.age>=p.life){l.retire(i);continue}
        if(p.watchesRepair&&!ground.pieces[p.owner]?.dead){
          p.rebuild+=dt
          if(p.rebuild>.34){l.retire(i);continue}
        }
      }
      if(p.rebuild>0)continue
      if(p.sleep<=.22||p.carrier||p.revision!==ground.revision||p.deck!==ground.opening){
        if(p.sleep>.22)p.sleep=0
        advance(p,h)
      }
      collisions.add(p)
    }
   }
  }
  for(const l of layers){
    for(let i=0;i<l.particles.length;i++){
      if(!l.active[i])continue
      const p=l.particles[i]
      let size=p.size
      if(p.rebuild>0){
        const u=p.rebuild/.34
        p.pos.lerp(p.home,1-exp(-dt*(5+14*u)))
        p.q.slerp(p.rest,1-exp(-12*dt))
        size*=1-u*u
      }else{
        const fade=clamp((p.life-p.age)/.42,0,1)
        size*=fade*fade*(3-2*fade)
        if(p.sleep>.22)p.pos.y=p.base+p.half*size/p.size
      }
      l.mesh.joints[i].matrixWorld.compose(p.pos,p.q,scale.setScalar(max(.001,size)))
    }
    l.mesh.flush(l.active)
  }
  haze.update(dt,time,camera)
  splinters.update(dt,time)
 }
 return {
  launch(piece:Piece,point:T.Vector3,energy:number,granular=false){
    const {surface}=piece.part
    const {cells,rotation,at,frame}=fracture(piece,point,granular)
    const home=sweep,rest=spin
    const original=ground.pieces[piece.id]??piece
    original.matrix.decompose(home,rest,scale)
    rest.multiply(frame)
    const l=surface==='glass'||surface==='light'?panes:stone
    for(const cell of cells)l.emit(piece,point,energy,cell,at,rotation,frame,home,rest,granular)
    splinters.spray(piece,cells,at,rotation,point,energy,clock)
    if(recipes[surface].dust>=.17){
      // Dust begins at the actual fracture face, even when the tool hit
      // an extreme corner, a hanging shutter or a prop already in motion.
      const cm=normal.copy(point).sub(at).applyQuaternion(flat.copy(rotation).invert())
      const ext=axis.set(piece.part.w,piece.part.h,piece.part.d).applyQuaternion(flat.copy(frame).invert())
      ext.set(abs(ext.x)*.5,abs(ext.y)*.5,abs(ext.z)*.5)
      cm.clamp(sweep.copy(ext).negate(),ext).applyQuaternion(rotation).add(at)
      haze.puff(cm,energy,color.set(piece.part.color),clock,recipes[surface].dust,piece.id)
    }
  },
  update,
  clear(){for(const l of layers)l.clear();haze.clear();splinters.clear();lastSplash=-1},
  dispose(){for(const l of layers)l.mesh.dispose();haze.dispose();splinters.dispose()}
 }
}
