import * as T from 'three'

export type Effect='break'|'repair'|'jump'|'splash'|'wave'
type Flash={
 kind:Effect
 follow?:T.Object3D
 at:T.Vector3
 age:number
 span:number
 color:T.Color
 scale:number
 count:number
 start:number
}

const {sin,cos,PI}=Math
const TAU=2*PI
const palettes={
 break:[0xff9134,0xffdb89,0xfff0cf],
 repair:[0x27baa7,0x68f8e9,0xc0fff2],
 jump:[0xd9b78c,0xf5ebcc,0xfff4d0],
 splash:[0x43cedf,0x8feaff,0xd1f9ff],
 wave:[0xffcb61,0xffeea7,0xfffbdf]
}
const colors=Object.fromEntries(Object.entries(palettes).map(([id,p])=>[id,p.map(hex=>new T.Color(hex))]))
const duration={break:.75,repair:.88,jump:.33,splash:.8,wave:1.04}
const pieces={break:36,repair:30,jump:12,splash:29,wave:12}
const capacity=12
const maxDust=36*capacity
const hash=(n:number)=>{const a=Math.sin(n*12.9898)*43758.5453;return a-Math.floor(a)}
const unique=Array.from({length:47},(_,j)=>hash(1+j))

/** Three retained batches. The renderer never needs to allocate or retire individual particles. */
export function effects(scene:T.Scene){
 const origin=new T.Vector3(),size=new T.Vector3(),tint=new T.Color(),angles=new T.Euler()
 const q=new T.Quaternion(),m=new T.Matrix4(),group=new T.Group()
 group.name='Ecos'
 scene.add(group)
 const material=new T.MeshBasicMaterial({toneMapped:false})
 function batch(name:string,geometry:T.BufferGeometry,capacity:number){
   const b=new T.InstancedMesh(geometry,material,capacity)
   b.name=name
   b.frustumCulled=false
   b.visible=false
   b.count=0
   b.setColorAt(0,tint)
   b.instanceColor!.setUsage(T.DynamicDrawUsage)
   b.instanceMatrix.setUsage(T.DynamicDrawUsage)
   group.add(b)
   return b
 }
 const dust=batch('Escamas',new T.OctahedronGeometry(1),maxDust)
 const hoops=batch('Ondas',new T.TorusGeometry(1,.018,5,56).rotateX(-PI/2),capacity*3)
 const arcs=batch('Corona',new T.TorusGeometry(1,.031,5,10,PI*.32).rotateX(-PI/2),capacity*8)
 const batches=[dust,hoops,arcs]
 const flashes:Flash[]=Array.from({length:capacity},()=>({
  kind:'wave',at:new T.Vector3(),age:0,span:0,color:new T.Color(),scale:0,count:0,start:0
 }))
 let cursor=0

 function burst(point:T.Vector3,color:string,kind:Effect,strength:number,follow?:T.Object3D){
  const value=T.MathUtils.clamp(strength,0,1)
  const f=flashes[cursor%capacity]
  f.start=cursor++*2.71
  f.kind=kind
  f.follow=kind==='wave'?follow:undefined
  f.at.copy(point)
  f.color.set(color)
  f.age=0
  f.span=duration[kind]*(.82+.18*value)
  f.scale=.53+.47*value
  f.count=Math.ceil(pieces[kind]*(.56+.44*value))
 }

 function emit(b:T.InstancedMesh,f:Flash,x:number,y:number,z:number,r:number,h:number,twist:number,pitch=0,roll=0){
  origin.set(x,y,z).add(f.at)
  size.set(r,h,r)
  q.setFromEuler(angles.set(pitch,twist,roll,'YXZ'))
  b.setMatrixAt(b.count,m.compose(origin,q,size))
  b.setColorAt(b.count++,tint)
 }

 function animate(f:Flash,clock:number){
  const {kind:k,count:n,scale:s,color}=f
  const p=f.age/f.span
  const smooth=1-(1-p)**3
  const palette=colors[k]
  const rebuild=k==='repair',water=k==='splash',hello=k==='wave',jump=k==='jump'
  // Rings spread from contact. Restoring parts winds them back to the original point.
  if(water||jump||rebuild){
   const loops=jump?1:3
   for(let j=0;j<loops;j++){
    const stage=p*1.36-.18*j
    if(stage<=0||stage>=1)continue
    const radius=rebuild?(1.9*(1-stage)**1.5+.05)*s:(.14+(jump?.56:1.26)*(1-(1-stage)**2))*s
    tint.copy(palette[2-j]).lerp(color,.17)
    emit(hoops,f,0,rebuild?.11+stage*.89:.032+j*.009,0,radius,.9*(1-stage)+.23,0)
   }
  }
  // The central bead and the three ripples form the workshop's rising-sun mark.
  if(hello&&f.follow){
   const fade=Math.min(1,p*8,(1-p)*5)
   const size=.133*s*fade
   tint.set(0xffcb57)
   emit(dust,f,0,.24+.1*smooth,0,size,size,clock)
   for(let i=0;i<3;i++){
     tint.copy(palette[2-i]).lerp(color,.28)
     emit(hoops,f,0,.13+.1*smooth-.047*i,0,(.224-.047*i)*s*fade,.67*fade,0)
   }
  }
  if(rebuild||hello){
    const span=hello?1:.86
    if(p<span){
     const u=p/span
     const ring=hello?.37*s*(.37+.63*smooth):(1-u)*2.24*s
     const height=hello?.12*smooth:.26+1.1*(1-u)
     const turning=clock*(rebuild?3.5:1)+f.start
     for(let j=0;j<4;j++){
      const a=turning+j*PI/2
      tint.copy(palette[1+j%2]).lerp(color,hello?.71:.31)
      const radius=ring*(1-.12*u)*Math.min(1,(1-u)*4)
      emit(arcs,f,0,height,0,radius,.8*(1-u)+.11,a,hello?.37:.25)
      if(!hello){
        tint.copy(palette[j%2])
        emit(arcs,f,0,height+.075,0,radius*.73,.71*(1-u)+.06,-a,.89)
      }
     }
    }
  }

  for(let i=0;i<n;i++){
   const h=unique[i],v=unique[i+4],sizeSeed=unique[i+10]
   const u=p*(1+.36*v)
   if(u>=1)continue
   const a=f.start+TAU*(i+.33*h)/n+(rebuild?u*2.3:hello?u*1.5:0)
   const travel=1-(1-u)**2
   const extent=s*(.38+.62*h)
   const life=Math.min(1,(1-u)*4)
   let r,y,b,w
   if(rebuild){
    r=(1-u)*extent*2.33
    y=extent*(1+sin(a*2))*(1-u)+.75*sin(u*PI)
    b=.028;w=.084
   }else if(water){
    r=u*extent*1.55
    y=4*u*(1-u)*(.26+v*1.08)*s
    b=.026;w=.056
   }else if(jump){
    r=.18+travel*extent*.51
    y=.06+.48*u*(1-u)*s
    b=.022;w=.016
   }else if(hello){
    r=extent*(.38+.23*travel)
    y=.14+.31*u*s+.125*sin(a*3+clock*3)
    b=.03;w=.056
   }else{
    r=extent*travel*(1.9+1.1*v)
    y=u*extent*(5.32*v-5.75*u)
    b=.011;w=.051
   }
   const diameter=life*s*(.51+.73*sizeSeed)
   tint.copy(palette[i%3]).lerp(color,hello?.58:i%3===0?.73:.09)
   const pitch=hello?.15*sin(a):water?(1-u)*.74:rebuild?.42:jump?u*4:Math.atan2((1-u)*(3.8+2.2*v),5.32*v-11.5*u)
   emit(dust,f,r*sin(a),y,r*cos(a),diameter*b,diameter*w,a,pitch)
  }
 }

 return {
  burst,
  update(dt:number,time:number){
   for(const b of batches)b.count=0
   for(const f of flashes){
    if(f.age>=f.span)continue
    f.age+=dt
    if(f.follow){
      f.at.copy(f.follow.position)
      f.at.y+=2
    }
    if(f.age<f.span)animate(f,time)
    else f.follow=undefined
   }
   for(const b of batches){
     b.visible=b.count>0
     if(!b.visible)continue
     b.instanceMatrix.needsUpdate=true
     b.instanceColor!.needsUpdate=true
   }
  },
  dispose(){
    group.removeFromParent()
    for(const b of batches){b.geometry.dispose();b.dispose()}
    for(const f of flashes)f.follow=undefined
    material.dispose()
    group.clear()
  }
 }
}
