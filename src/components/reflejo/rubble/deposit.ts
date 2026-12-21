import {throwScale} from '../force';
import * as T from 'three'
import {clamp,type Ground,type Piece} from '../ground'

const capacity=768
const {floor,min,max,sqrt,cos,sin}=Math

/** Free-flight and two progressively shorter rebounds. Once the piece
 * is asleep the same buffer is a static pile, with no simulation or upload. */
function mineral(clock:T.IUniform<number>){
 const material=new T.MeshStandardMaterial({roughness:.846,flatShading:true})
 material.customProgramCacheKey=()=> 'reflejo.escoria.1'
 material.onBeforeCompile=shader=>{
  shader.uniforms.uGravelClock=clock
  shader.vertexShader=`
   uniform float uGravelClock;
   attribute vec4 quarry,bed,splinter,oxide;
   varying vec3 vOxide,vRock;
   mat2 rollRock(float angle){
    float c=cos(angle),s=sin(angle);
    return mat2(c,s,-s,c);
   }
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   float turn=splinter.w;
   vec3 pos=bed.xyz;
   vec3 chip=position;
   chip.x+=chip.z*(oxide.a-.58)*.86;
   chip.z+=chip.y*(oxide.a-.32)*.76;
   chip.y+=max(0.,chip.y)*(.63-oxide.a*1.41);
   chip*=splinter.xyz;
   vRock=chip+turn;
   float t=(uGravelClock-quarry.w)/bed.w;
   if(t<1.){
    float fly=clamp(t/.67,0.,1.);
    float bounce=clamp((t-.67)/.21,0.,1.);
    float skip=clamp((t-.88)/.12,0.,1.);
    float arc=fly*(1.-fly)+.119*bounce*(1.-bounce)+.027*skip*(1.-skip);
    pos.xz=mix(quarry.xz,bed.xz,fly*.821+bounce*.135+skip*.044);
    pos.y=mix(quarry.y,bed.y,fly)+arc*2.15*bed.w*bed.w;
    float tumble=1.-fly*.741-bounce*.189-skip*.070;
    chip.yz=rollRock(tumble*(7.+14.*oxide.a))*chip.yz;
    turn+=tumble*turn*1.17;
   }
   chip.xz=rollRock(turn)*chip.xz;
   vec3 transformed=pos+chip;
   vOxide=oxide.rgb*(.676+.528*position.y);
  `)
  shader.fragmentShader=`
   varying vec3 vOxide,vRock;
   float gravel(vec3 p){
    p=fract(p*vec3(.1031,.1147,.1363));
    p+=dot(p,p.yzx+31.53);
    return fract((p.x+p.y)*p.z);
   }
  `+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    float footprint=length(fwidth(vRock));
    float aggregate=(gravel(floor(vRock*52.))-.5)*(1.-smoothstep(.012,.036,footprint));
    float grains=(gravel(floor(vRock*191.))-.5)*(1.-smoothstep(.002,.016,footprint));
    diffuseColor.rgb*=vOxide*(.91+.49*grains+.53*aggregate);
   `)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor*=1.-.56*smoothstep(.03,.24,vOxide.b-vOxide.r);')
 }
 return material
}

function page(scene:T.Scene,material:T.MeshStandardMaterial){
 const g=new T.InstancedBufferGeometry()
 // A chipped wedge with two ridges. Long axes and skew vary per instance.
 const vertices=[[-1,-.28,-.35],[-.49,-.46,.86],[.8,-.25,.48],[1,.08,-.77],[-.34,.99,-.09],[.23,-.76,-.07]]
 const points:number[]=[]
 for(let i=0;i<4;i++){
  const a=vertices[i],b=vertices[(i+1)%4]
  points.push(...a,...b,...vertices[4],...b,...a,...vertices[5])
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.computeVertexNormals()
 const make=()=>new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
 const a=make(),b=make(),c=make()
 const d=new T.InstancedBufferAttribute(new Uint8Array(4*capacity),4,true).setUsage(T.DynamicDrawUsage)
 g.setAttribute('quarry',a);g.setAttribute('bed',b);g.setAttribute('splinter',c);g.setAttribute('oxide',d)
 g.instanceCount=0;g.setDrawRange(0,0)
 const mesh=new T.Mesh(g,material)
 mesh.visible=false
 mesh.receiveShadow=true
 mesh.userData.fracture=true
 mesh.name='Estrato de escombros'
 mesh.frustumCulled=false
 scene.add(mesh)
 const box=new T.Box3()
 return {mesh,g,box,a,b,c,d,owners:new Int32Array(capacity),count:0,dirty:false,key:0}
}
type Page=ReturnType<typeof page>

export function deposit(scene:T.Scene,ground:Ground){
 const clock={value:0}
 const material=mineral(clock)
 const starter=page(scene,material)
 const pages=[starter]
 const last=new Map<number,Page>()
 const live=new Set<number>()
 const release=new Set<number>()
 const source=new T.Vector3(),target=new T.Vector3(),tint=new T.Color(),origin=new T.Vector3()
 const impulse=new T.Vector3(),baseTint=new T.Color()
 const glass=new T.Color('#9ac4c3'),core=new T.Color('#c2b399')
 let revision=ground.revision,seed=1
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function alloc(key:number){
  const current=last.get(key)
  if(current&&current.count<capacity)return current
  let chunk=pages.find(candidate=>!candidate.count)
  if(!chunk){chunk=page(scene,material);pages.push(chunk)}
  if(last.get(chunk.key)===chunk)last.delete(chunk.key)
  chunk.key=key
  chunk.box.makeEmpty()
  last.set(key,chunk)
  return chunk
 }
 function spray(piece:Piece,contact:T.Vector3,energy:number,resting=false){
  if(live.has(piece.id))return
  live.add(piece.id)
  seed=Math.imul(piece.id+217,0x9e3779b1)>>>0
  const {w,h,d,surface,color}=piece.part
  const scale=clamp(Math.cbrt(w*h*d),.075,2.4)
  const pane=surface==='glass'||surface==='light'
  const blade=pane||surface==='steel'||surface==='gold'||surface==='slate'||surface==='tile'
  const fibre=surface==='wood'||surface==='cloth'||surface==='plant'
  const amount=floor(clamp(7+scale*34+sqrt(w*h+h*d+w*d)*16,8,157))
  const force=clamp(energy,.05,2.5)
  origin.setFromMatrixPosition(piece.matrix)
  const key=floor(origin.x/14)+4096*floor(origin.z/14)
  impulse.copy(origin).sub(contact).normalize()
  baseTint.set(color)
  const width=clamp(.035+scale*.132,.047,.269)
  let chunk=alloc(key)
  for(let i=0;i<amount;i++){
   if(chunk.count===capacity)chunk=alloc(key)
   const {a,b,c,d,owners}=chunk
   const j=chunk.count++
   owners[j]=piece.id
   const family=i%9
   const size=width*(family===0?.81+.41*random():family<4?.29+.33*random():.076+.215*random())
   const thick=size*(pane?.045:blade?.14:fibre?.226:.32+.31*random())
   const axis=size*(fibre?.11+.15*random():.39+.63*random())
   source.set(random()-.5,random()-.5,random()-.5).applyMatrix4(piece.matrix)
   const bearing=random()*Math.PI*2
   const range=throwScale*(.11+random()**1.91)*(.42+.51*scale+.74*force)*(family<1?.63:1.04)
   target.set(source.x+range*(cos(bearing)+impulse.x*.27),0,source.z+range*(sin(bearing)+impulse.z*.27))
   const level=ground.floor(target.x,target.z,source.y)
   const groundY=ground.surfaceHeight(target.x,target.z,level)
   target.y=groundY+thick*(.362+.277*random())
   source.y=max(source.y,target.y)
   const travel=1.493*(sqrt(.204*(source.y-target.y)+.015)+(.125+force*.23)*(.46+.86*random()))
   a.setXYZW(j,source.x,source.y,source.z,resting?clock.value-travel-1:clock.value)
   b.setXYZW(j,target.x,target.y,target.z,travel)
   c.setXYZW(j,size,thick,axis,random()*Math.PI*2)
   tint.copy(baseTint).lerp(pane?glass:core,(pane?.56:fibre?.08:blade?.1:.34)*random())
   tint.multiplyScalar(.47+.79*random())
   d.setXYZW(j,min(1,tint.r),min(1,tint.g),min(1,tint.b),random())
   source.y+=travel*travel*.543+.43
   chunk.box.expandByPoint(source);chunk.box.expandByPoint(target)
   chunk.dirty=true
  }
 }
 function watch(id:number){
  if(!ground.pieces[id]?.dead&&live.delete(id))release.add(id)
 }
 function repair(){
  for(const chunk of pages){
   const {owners,a,b,c,d}=chunk
   for(let i=chunk.count-1;i>=0;i--){
    if(!release.has(owners[i]))continue
    const end=--chunk.count
    owners[i]=owners[end]
    for(const slot of [a,b,c,d])slot.array.copyWithin(i*4,end*4,end*4+4)
    chunk.dirty=true
   }
  }
  release.clear()
 }
 function update(dt:number,_time:number,camera:T.Camera){
  clock.value+=dt
  if(revision!==ground.revision){
   if(!ground.since(revision,watch))live.forEach(watch)
   revision=ground.revision
   if(release.size)repair()
  }
  for(const p of pages){
   if(p.dirty){
    p.dirty=false
    p.g.instanceCount=p.count
    p.g.setDrawRange(0,p.count?24:0)
    p.a.needsUpdate=p.b.needsUpdate=p.c.needsUpdate=p.d.needsUpdate=true
    p.g.boundingSphere=p.box.getBoundingSphere(p.g.boundingSphere??new T.Sphere())
    p.g.boundingSphere.radius+=.54
    p.mesh.frustumCulled=true
   }
   p.mesh.visible=p.count>0&&p.box.distanceToPoint(camera.position)<56
  }
 }
 function clear(){
  while(pages.length>1){
   const p=pages.pop()!
   p.mesh.removeFromParent();p.g.dispose()
  }
  starter.mesh.visible=false
  starter.mesh.frustumCulled=false
  starter.count=starter.g.instanceCount=0
  starter.dirty=false
  starter.g.setDrawRange(0,0)
  last.clear();live.clear();release.clear()
  revision=ground.revision
  clock.value=0
 }
 return {spray,update,clear,prime(){starter.mesh.visible=true},dispose(){
  clear();starter.mesh.removeFromParent();starter.g.dispose();material.dispose()
 }}
}
