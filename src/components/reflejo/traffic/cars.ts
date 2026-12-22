import {wear} from '../vehicles/abrasion'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {compact} from '../vehicles/q2'
import {compactSizes,type CompactPart} from '../vehicles/compact'
import {surfaceCodes} from '../vehicles/lacquer'
import {silhouette} from '../vehicles/distance'
import {cab,runningGear} from './cabin'

const palette=['#c52d23','#edede8','#335876','#587160','#e99123','#53545b','#143344','#adbdc5']
const coats=['#f0aa69','#dbd0c3','#2e728d','#bd3d34','#9baf8c','#da9448','#3d4854','#e6d6c1']
const complexion=['#bd7e57','#9b5942','#e1b594','#d29c71','#7b4937','#e8b390','#ad7855','#c5966e']
const hair=['#382821','#181818','#4a3326','#d7b186','#241c1a','#bcb7b3','#3d2517','#714639']
const wheelbase=2.601
type Level='near'|'medium'|'far'
type Source=Map<CompactPart,T.BufferGeometry>

function* stamping(source:Source,level:Level){
 const windows:T.BufferGeometry[]=[],body:T.BufferGeometry[]=[]
 for(const [shape,g] of source){
  const [x,y,z,w,h,d]=compactSizes[shape]
  const glass=shape==='q2-windows'||shape.endsWith('lens')
  if(level==='far'&&glass&&shape!=='q2-windows')continue
  const density=level==='far'&&(shape==='q2-front'||shape==='q2-rear')?1.65:1
  const reduced=level==='near'?undefined:silhouette({x,y,z,w:w*density,h:h*density,d:d*density,shape,color:'#ffffff',surface:glass?'glass':'steel'},g,level==='medium')
  const part=reduced??g.clone()
  const keep=['position','normal','color','motor']
  for(const name in part.attributes)if(!keep.includes(name))part.deleteAttribute(name)
  for(const name of keep){
   const src=part.attributes[name]
   // Cloned float attributes can already be merged directly.
   if(src instanceof T.BufferAttribute && src.array instanceof Float32Array && !src.normalized)continue
   const size=src.itemSize
   const data=new T.Float32BufferAttribute(new Float32Array(src.count*size),size)
   for(let j=0;j<src.count;j++)for(let k=0;k<size;k++)data.setComponent(j,k,src.getComponent(j,k))
   part.setAttribute(name,data)
  }
  part.scale(w,h,d)
  part.translate(x,y,z)
  if(level==='far'&&glass){
   const tint=part.attributes.color
   for(let i=0;i<tint.count;i++)tint.setXYZ(i,.043,.066,.094)
  }
  if(glass&&level!=='far')windows.push(part)
  else body.push(part)
  yield
 }
 const shell=mergeGeometries(body)
 const panes=windows.length?mergeGeometries(windows):undefined
 for(const part of [...windows,...body])part.dispose()
 return {shell,panes}
}

function coach(i:number){
 const paint={value:new T.Color(palette[i])}
 const state={value:new T.Vector2()}
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.289,metalness:.33,side:T.DoubleSide})
 mat.customProgramCacheKey=()=> 'commuter-v2'
 mat.onBeforeCompile=s=>{
  s.uniforms.motorTone=paint;s.uniforms.drive=state
  s.vertexShader='attribute vec4 motor;varying vec4 vTrim;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTrim=motor;')
  s.fragmentShader='varying vec4 vTrim;uniform vec3 motorTone;uniform vec2 drive;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   float piece=floor(vTrim.w*255.+.5);
   roughnessFactor=vTrim.x;
   metalnessFactor=vTrim.y;
   if(piece==0.)diffuseColor.rgb=motorTone;
   if(piece==4.||piece==19.)totalEmissiveRadiance+=diffuseColor.rgb*(.43+drive.x*3.1);
   if(piece==5.||piece==18.)diffuseColor.rgb=vec3(.357,.004,.004);
   if(piece==5.||piece==18.)totalEmissiveRadiance+=vec3(.891,.0028,.001)*(.091+drive.y*1.739+drive.x*.211);
  `).replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   vec3 worldRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
   float sky=smoothstep(-.032,.137,worldRay.y);
   float strip=1.-smoothstep(.004,.033+fwidth(worldRay.y),abs(worldRay.y-.21));
   totalEmissiveRadiance+=vec3(.74,.867,1.)*(.029*sky+strip*.081+rim*rim*.053)*(1.-drive.x*.869)*vTrim.z;
  `)
 }
 return {mat,state}
}

function rider(i:number){
 const shirt={value:new T.Color(coats[i])},skin={value:new T.Color(complexion[i])},locks={value:new T.Color(hair[i])}
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.713})
 material.customProgramCacheKey=()=> 'commuter-cab-1'
 material.onBeforeCompile=s=>{
  s.uniforms.shirt=shirt;s.uniforms.skinTone=skin;s.uniforms.hairTone=locks
  s.vertexShader='uniform vec3 shirt,skinTone,hairTone;\n'+s.vertexShader.replace('#include <color_vertex>',`
   #include <color_vertex>
   if(distance(color,vec3(.102,.219,.13))<.021)vColor.rgb=shirt;
   if(distance(color,vec3(.591,.25,.13))<.021)vColor.rgb=skinTone;
   if(distance(color,vec3(.034,.018,.012))<.0039)vColor.rgb=hairTone;
  `)
 }
 return material
}

/** Two castings shared by all eight cars. Only local transforms, lamps
 * and pigments vary. No per-frame geometry generation or texture loads. */
export function* buildCommuterCars(mobile:boolean){
 const source:Source=new Map()
 for(const shape of Object.keys(compactSizes) as CompactPart[]){
  const g=compact[shape]()
  surfaceCodes(g,shape)
  source.set(shape,g)
  yield
 }
 const near=yield* stamping(source,mobile?'medium':'near')
 const far=yield* stamping(source,'far')
 for(const g of source.values())g.dispose()
 yield
 const glass=new T.MeshStandardMaterial({color:'#7396a7',roughness:.139,metalness:.133,transparent:true,opacity:.236,depthWrite:false,envMapIntensity:1.04})
 const alloy=new T.MeshStandardMaterial({vertexColors:true,roughness:.392,metalness:.245,side:T.DoubleSide})
 const wheel=runningGear(!mobile),simple=runningGear(false)
 yield
 const seats=cab(!mobile),empty=cab(!mobile,false)
 yield
 const pad=new T.PlaneGeometry(2.449,4.676)
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 center;void main(){center=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 center;void main(){
    vec2 uv=abs(center),d=uv*uv;
    float cover=exp(-3.2*dot(d,d));
    vec2 edge=(uv-vec2(.631,.559))*vec2(12.,17.);
    gl_FragColor=vec4(.008,.011,.014,cover*.55+.599*exp(-dot(edge,edge)));
  }`})
 const entries=palette.map((_,i)=>{
  const root=new T.Group()
  root.name='Tráfico · '+(i+1)
  const {mat,state}=coach(i),person=rider(i)
  const shell=new T.Mesh(near.shell,mat)
  shell.name='Carrocería'
  shell.castShadow=shell.receiveShadow=true
  shell.layers.enable(5)
  const damage={value:0}
  const pane=glass.clone()
  pane.side=T.DoubleSide;pane.forceSinglePass=true
  wear(mat,damage,false,'car');wear(pane,damage,true,'car');wear(person,damage,false,'car')
  const glazing=new T.Mesh(near.panes!,pane)
  glazing.name='Cristales'
  glazing.layers.enable(5)
  const cabin=new T.Mesh(seats,person)
  cabin.name='Conductor y asientos'
  cabin.receiveShadow=true
  const shadow=new T.Mesh(pad,shade)
  shadow.rotation.x=-Math.PI*.5;shadow.position.y=.008
  shadow.renderOrder=-2
  root.add(shell,cabin,glazing,shadow)
  const wheels=new T.InstancedMesh(wheel,alloy,4)
  wheels.name='Ruedas'
  wheels.layers.enable(5)
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage)
  wheels.receiveShadow=true
  wheels.boundingSphere=new T.Sphere(new T.Vector3(0,.338,0),2.021)
  root.add(wheels)
  return {root,shell,wheels,cabin,glazing,shadow,state,mat,person,damage,pane,low:false}
 })
 const at=new T.Matrix4(),rotation=new T.Euler()
 const cutoff=mobile?18:32
 function motion(i:number,wheelAngle:number,steering:number,braking:boolean,distance=0,night=0,condition=0){
  const item=entries[i]
  if(!item)return
  item.damage.value=T.MathUtils.clamp(condition,0,1)
  const low=distance>(item.low?cutoff-3:cutoff+3)
  const {shell,wheels,cabin,glazing,state,shadow}=item
  if(item.low!==low){
   item.low=low
   shell.geometry=low?far.shell:near.shell
   wheels.geometry=low?simple:wheel
   cabin.visible=glazing.visible=!low
  }
  shadow.visible=distance<65
  state.value.set(night,braking?1:0)
  const steer=Math.tan(-T.MathUtils.clamp(steering,-1,1)*.551)
  for(let n=0;n<4;n++){
   const side=n%2?1:-1,x=.772*side
   const front=n>1
   const yaw=front?Math.atan2(steer*wheelbase,wheelbase-x*steer):0
   at.makeRotationFromEuler(rotation.set(wheelAngle,yaw,side<0?Math.PI:0,'YXZ'))
   at.setPosition(x,.338,front?1.274:-1.327)
   wheels.setMatrixAt(n,at)
  }
  wheels.instanceMatrix.needsUpdate=true
 }
 for(let i=0;i<entries.length;i++)motion(i,0,0,false)
 return {cars:entries.map(e=>e.root),motion,pilot(i:number,visible:boolean){entries[i].cabin.geometry=visible?seats:empty},dispose(){
  for(const e of entries){e.root.removeFromParent();e.wheels.dispose();e.mat.dispose();e.pane.dispose();e.person.dispose();e.root.clear()}
  for(const g of [near.shell,far.shell,near.panes,pad,wheel,simple,seats,empty])g?.dispose()
  for(const material of [shade,glass,alloy])material.dispose()
 }}
}

export function commutersCars(mobile:boolean){
 const job=buildCommuterCars(mobile)
 for(;;){
  const step=job.next()
  if(step.done)return step.value
 }
}
