import * as T from 'three'

const {sin,cos,PI,max,min}=Math
const count=24
const slots=4
const velocity=new T.Vector3(),position=new T.Vector3(),scale=new T.Vector3()
const rotation=new T.Quaternion(),turn=new T.Euler(),matrix=new T.Matrix4(),color=new T.Color()

function pressure(){
 const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
 const layers=[
  [.11,.18,0],[.45,.086,.011],[.685,.06,.098],[.818,.045,.36],
  [.87,.04,.57],[.895,.03,.43],[1,.018,0],
 ]
 const n=48
 for(let i=0;i<=n;i++){
  const a=PI*2*i/n,noise=1+.016*sin(7*a)+.02*sin(5*a+3.1)
  for(let j=0;j<layers.length;j++){
   const [r,h,alpha]=layers[j]
   vertices.push(r*noise*cos(a),h,r*noise*sin(a))
   colors.push(1,.644,.29,alpha*(.8+.2*cos(12*a)))
   if(i===n||j===layers.length-1)continue
   const k=i*layers.length+j
   indices.push(k,k+1,k+layers.length,k+1,k+layers.length+1,k+layers.length)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 geo.setIndex(indices)
 return geo
}

/** Independent burst slots share all three geometries and one instance pool.
 * Fragment paths are analytic so playback stays identical at 24 or 120 Hz. */
export function ejecta(root:T.Group){
 const material=new T.MeshStandardMaterial({roughness:.89,flatShading:true,metalness:.024})
 const flying=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),material,slots*count)
 flying.name='Cascotes'
 flying.frustumCulled=false
 flying.instanceMatrix.setUsage(T.DynamicDrawUsage)
 flying.visible=false
 root.add(flying)
 const air=pressure()
 const flame=new T.IcosahedronGeometry(1,1)
 const bursts=Array.from({length:slots},()=>{
  const front=new T.Mesh(air,new T.MeshBasicMaterial({
   transparent:true,blending:T.AdditiveBlending,vertexColors:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
  }))
  const flash=new T.Mesh(flame,new T.MeshBasicMaterial({
   color:'#ffb54d',transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,
  }))
  front.name='Frente de presión'
  flash.name='Destello'
  front.visible=flash.visible=false
  root.add(front,flash)
  const chips=Array.from({length:count},()=>({v:new T.Vector3(),radius:0,spin:0,shade:new T.Color()}))
  return {front,flash,chips,center:null as T.Vector3|null,age:0,radius:0,power:0}
 })
 let cursor=0
 function emit(center:T.Vector3,radius:number,power:number,tint:T.Color){
  const burst=bursts[cursor]
  cursor=(cursor+1)%slots
  const {front,flash,chips}=burst
  front.position.copy(center);front.position.y+=.031
  flash.position.copy(center);flash.position.y+=.16*radius
  front.visible=flash.visible=true
  burst.center=center
  burst.age=0;burst.power=power;burst.radius=radius
  for(let i=0;i<count;i++){
   const c=chips[i],a=2*PI*(i+Math.random())/count
   const speed=1.46+Math.random()*1.84
   c.v.set(speed*sin(a),1.99+Math.random()*4.1,speed*cos(a)).multiplyScalar(.45+.65*power)
   c.spin=(Math.random()-.5)*47
   c.radius=(.029+Math.random()**2*.085)*radius
   c.shade.copy(tint).lerp(color.set(i%4===0?'#f8aa58':'#c6af8e'),.125+Math.random()*.55)
  }
  update(0)
 }
 function update(dt:number,time=0){
  let index=0
  for(const hit of bursts){
   if(!hit.center)continue
   const {front,flash,chips,center,power,radius}=hit
   const t=hit.age+=dt
   const wave=min(1,t/.292)
   front.visible=wave<1
   if(front.visible){
    const size=radius*(.37+3.46*(1-(1-wave)**2))
    front.scale.set(size,.55+wave*.74,size)
    front.material.opacity=(1-wave)**1.36*(.41+.42*power)
   }
   flash.visible=t<.138
   if(flash.visible){
    const size=radius*(.66+.36*sin(t*49))*(1+.04*cos(time*151))
    flash.scale.set(size,size*.57,size)
    flash.material.opacity=(1-t/.138)**1.74
   }
   if(t>1.18){hit.center=null;continue}
   for(const chip of chips){
    velocity.copy(chip.v)
    const impact=2*velocity.y/17.46
    const age=t-impact
    if(age>.39)continue
    const h=age>0?max(0,age*(.26*velocity.y-8.73*age)):t*(velocity.y-8.73*t)
    const travel=min(t,impact)+max(age,0)*.24+radius*.12
    position.copy(center)
    position.x+=velocity.x*travel
    position.z+=velocity.z*travel
    position.y+=h+chip.radius*.53
    const radiusNow=chip.radius*(1-Math.max(0,age/.39)**2)
    scale.set(radiusNow*.81,radiusNow*.46,radiusNow)
    rotation.setFromEuler(turn.set(chip.spin*travel,chip.spin*.41*t,chip.spin*travel*.62))
    matrix.compose(position,rotation,scale)
    flying.setMatrixAt(index,matrix)
    flying.setColorAt(index++,chip.shade)
   }
  }
  flying.visible=index>0
  flying.count=index
  if(index){
   flying.instanceMatrix.needsUpdate=true
   flying.instanceColor!.needsUpdate=true
  }
 }
 function stop(center:T.Vector3){
  for(const burst of bursts)if(burst.center===center){
   burst.center=null
   burst.front.visible=burst.flash.visible=false
   update(0)
  }
 }
 function dispose(){
  for(const {front,flash} of bursts){
   front.material.dispose()
   flash.material.dispose()
  }
  flying.dispose()
  flying.geometry.dispose()
  material.dispose()
  air.dispose()
  flame.dispose()
  root.clear()
 }
 return {emit,stop,update,dispose}
}
