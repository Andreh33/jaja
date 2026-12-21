import * as T from 'three'
import {recipes,type Fracture} from './fracture'
import type {Part} from '../city'
import {surface as coating,type atlas} from '../surfaces'
import {pigment} from '../pigment'

/**
 * A shared skeleton stores a rigid matrix per cell. Mutate the mesh only for a new fracture.
 * The renderer uploads moving matrices through the bone texture, including in its depth pass.
 */
const verticesPerCell=180
type Point3=[number,number,number]
const X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3()
const {min,max}=Math
const point=new T.Vector3(),vector=new T.Vector3()
function shader(glass:boolean,tiles?:ReturnType<typeof atlas>){
 const m=new T.MeshStandardMaterial({roughness:1,vertexColors:true,transparent:glass,depthWrite:!glass,
   opacity:glass?.74:1,envMapIntensity:glass?2.16:.81})
 m.customProgramCacheKey=()=> 'relief-debris2-'+Number(glass)+'-'+Number(!!tiles)
 m.onBeforeCompile=s=>{
   if(tiles){s.uniforms.finishSheet=tiles.albedo;s.uniforms.mapped=tiles.active}
   s.vertexShader='attribute vec4 finish;attribute vec4 pattern;varying vec4 vTile;varying vec4 vCut;varying vec3 vLocal;\n'+s.vertexShader.replace(
     '#include <begin_vertex>', '#include <begin_vertex>\n vCut=finish;vTile=pattern; vLocal=position;')
   s.fragmentShader=`
     ${tiles?pigment:''}
     varying vec4 vCut;
     varying vec4 vTile;
     varying vec3 vLocal;
     float mineral(vec3 spot) {
       vec3 h=fract(spot*.1031);
       h+=dot(h,h.yzx+31.13);
       return fract((h.x+h.y)*h.z);
     }
   `+s.fragmentShader.replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    float rough=vCut.x;
    float core=vCut.z;
    float wood=vCut.w;
    vec3 uv=vLocal*mix(vec3(79.),vec3(7.,218.,163.),wood);
    float surface=1.-smoothstep(.24,1.3,length(fwidth(uv)));
    float grain=mineral(floor(uv))-.5;
    float aggregate=mineral(floor(uv*.2))-.5;
    float dirt=grain*.38*surface+aggregate*.3*(1.-smoothstep(.38,1.9,length(fwidth(uv*.2))));
    float wear=dirt*mix(.4,1.3,core);
    diffuseColor.rgb*=1.+wear;
    ${tiles?`
      float materialIndex=floor(vTile.z+.5);
      float weight=mapped*vTile.w;
      vec3 raw=pickSurface(materialIndex,vTile.xy);
      float variation=detailValue(materialIndex,raw);
      vec3 pigment=grainColour(materialIndex,raw,variation,weight);
      diffuseColor.rgb*=mix(vec3(1.),pigment,(1.-core)*vTile.w);
      rough-=variation*.19*(1.-core)*weight;
    `:''}
    metalnessFactor=vCut.y;
    roughnessFactor=clamp(rough+wear*.28,.08,1.);
    roughnessFactor=mix(roughnessFactor,.89,core*.33*(1.-metalnessFactor));
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    ${tiles?`
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 tx=cross(dy,normal),ty=cross(normal,dx);
      float k=dot(dx,tx);
      float height=(variation*(1.-core)*.013+wear*.009)*weight;
      vec3 amount=sign(k)*(dFdx(height)*tx+dFdy(height)*ty);
      normal=normalize(normal-amount/max(abs(k),.0000001));
    `:''}
    ${glass?`
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float sky=smoothstep(-.29,.21,ray.y);
      float glint=smoothstep(.935,.999,dot(ray,normalize(vec3(.39,.56,.67))));
      diffuseColor.a=clamp(.38+edge*.56+core*.64+.21*sky,.29,.95);
      diffuseColor.rgb*=mix(vec3(.47,.59,.63),vec3(.81,1.,1.24),sky);
      totalEmissiveRadiance+=vec3(.27,.69,.78)*(.059+.36*edge+core*.61+sky*.12)
         + vec3(1.,.89,.71)*glint*1.07;
    `:`
      totalEmissiveRadiance+=vec3(.68,.53,.42)*edge*.023;
    `}
   `)
 }
 return m
}

export function rubble(scene:T.Scene,capacity:number,glass:boolean,tiles?:ReturnType<typeof atlas>){
 const geometry=new T.BufferGeometry()
 const count=capacity*verticesPerCell
 const attr=(name:string,a:T.BufferAttribute)=>{
   geometry.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
   return a
 }
 const positions=attr('position',new T.BufferAttribute(new Float32Array(count*3),3))
 const normals=attr('normal',new T.BufferAttribute(new Int16Array(count*3),3,true))
 const colors=attr('color',new T.BufferAttribute(new Uint16Array(count*3),3,true))
 const finish=attr('finish',new T.BufferAttribute(new Uint8Array(count*4),4,true))
 const pattern=attr('pattern',new T.BufferAttribute(new Float32Array(count*4),4))
 const skin=new T.BufferAttribute(new Uint8Array(count*4),4)
 const weights=new T.BufferAttribute(new Uint8Array(count*4),4,true)
 geometry.setAttribute('skinIndex',skin)
 geometry.setAttribute('skinWeight',weights)
 const arrays=[positions,normals,colors,finish,pattern]
 const joints=Array.from({length:capacity},()=>new T.Bone())
 const index=new T.BufferAttribute(new Uint16Array(count),1).setUsage(T.DynamicDrawUsage)
 geometry.setIndex(index)
 for(let i=0;i<count;i++){
   skin.setX(i,Math.floor(i/verticesPerCell))
   weights.setX(i,1)
 }
 const material=shader(glass,tiles)
 const mesh=new T.SkinnedMesh(geometry,material)
 mesh.name=glass?'Vidrio cortado':'Cascotes'
 mesh.userData.fracture=true
 geometry.setDrawRange(0,0)
 mesh.visible=false
 mesh.castShadow=!glass
 mesh.receiveShadow=true
 mesh.frustumCulled=false
 mesh.boundingSphere=new T.Sphere(new T.Vector3(),1000)
 mesh.bind(new T.Skeleton(joints))
 scene.add(mesh)
 const tint=new T.Color(),body=new T.Color(),core=new T.Color()
 const lengths=new Uint16Array(capacity)
 let start=count,end=0,used=0,needsIndex=true
 let offset=0
 function paint(slot:number,shape:Fracture,part:Part,color:T.Color,seed:number,frame:T.Quaternion,home:T.Vector3,rotation:T.Quaternion){
  const {surface}=part
  const r=recipes[surface]
  const [tile,metres,,influence]=coating(part)
  const mineral=surface==='stone'||surface==='brick'||surface==='lime'||surface==='slate'
  const shift=mineral?0:part.x*.594+part.z*.791+part.y*.254
  const origin=mineral?home:point.set(shape.center.x,shape.center.y,0).applyQuaternion(frame)
  const basis=mineral?rotation:frame
  vector.set(0,0,1).applyQuaternion(basis)
  const horizontal=Math.abs(vector.y)>.65
  const width=horizontal||Math.abs(vector.x)<=.65?'x':'z'
  const height=horizontal?'z':'y'
  const swap=surface==='wood'&&part.h>part.w&&tile!==12
  const u=swap?height:width,v=swap?width:height
  const ux=origin[u]/metres+shift-Math.floor(origin[u]/metres+shift)
  const uy=origin[v]/metres-Math.floor(origin[v]/metres)
  const splinter=surface==='wood'
  const crease=surface==='plant'||surface==='cloth'
  const initial=slot*verticesPerCell
  offset=initial
  const grain=Number(splinter)
  body.copy(color).multiplyScalar(.86+.19*seed)
  core.setHex(r.core).lerp(body,glass?.21:.35)
  function tri(p:Point3,q:Point3,s:Point3,inner:boolean,brightness:number){
    X.fromArray(p);Y.fromArray(q);Z.fromArray(s)
    Y.sub(X).cross(Z.sub(X)).normalize()
    tint.copy(inner?core:body).multiplyScalar(brightness)
    for(const a of [p,q,s]){
      positions.setXYZ(offset,a[0],a[1],a[2])
      normals.setXYZ(offset,Y.x,Y.y,Y.z)
      colors.setXYZ(offset,min(1,tint.r),min(1,tint.g),min(1,tint.b))
      finish.setXYZW(offset,r.grain,r.metal,Number(inner),grain)
      vector.fromArray(a).applyQuaternion(basis)
      pattern.setXYZW(offset,ux+vector[u]/metres,uy+vector[v]/metres,tile,influence)
      offset++
    }
  }

  // A shallow crown on masonry breaks up the otherwise perfectly coplanar split edges.
  const half=shape.depth*.5
  const crown=glass?0:crease?.043:Math.min(.009,half*.064)
  const front:Point3=[0,0,half+crown],back:Point3=[0,0,-half]
  const masonry=mineral||surface==='tile'
  const outline=shape.polygon.slice()
  // Chip an irregular middle section out of long brittle edges, keeping the old face coordinates.
  if(masonry&&!glass){
    const limit=min(10,outline.length+3)
    for(let i=outline.length;i<limit;i++){
     let longest=-1,split=0
     for(let j=0;j<outline.length;j++){
       const a=outline[j],b=outline[(j+1)%outline.length]
       const d=(a.x-b.x)**2+(a.y-b.y)**2
       if(d>longest){longest=d;split=j}
     }
     if(longest<.043)break
     const a=outline[split],b=outline[(split+1)%outline.length]
     const loss=.88+.093*Math.abs(Math.sin(seed*48+i*1.74))
     const t=.42+.19*Math.sin(seed*14+i*6.92)
     outline.splice(split+1,0,{x:loss*(a.x+(b.x-a.x)*t),y:loss*(a.y+(b.y-a.y)*t)})
    }
  }
  const cuts=outline.map(({x,y},i)=>{
    const chip=glass?.008:Math.min(.4,half*1.21)
    const inset=1-chip*(.49+.46*Math.sin(i*12.32+seed))
    const fold=crease?.069*Math.sin(i*1.22+seed):0
    const nick=masonry||splinter?.012+.076*Math.abs(Math.sin(seed*17+i*1.3)):0
    const a:Point3=[x*(1-nick),y*(1-nick),half+fold]
    const b:Point3=[x*inset,y*inset,-half*(masonry?.54+.46*Math.abs(Math.sin(seed*14+i*2.7)):1)+fold]
    const c:Point3=[x,y,half*(.23+.6*Math.sin(i*4.923+seed*3.1))+fold]
    return {a,b,c}
  })
  // 10 edges × up to 6 triangles × 3 vertices. Collapse only the shortest exceptional edges.
  while(cuts.length>10){
    let best=0,metric=Infinity
    for(let i=0;i<cuts.length;i++){
      const length=X.fromArray(cuts[i].a).distanceToSquared(Y.fromArray(cuts[(i+1)%cuts.length].a))
      if(length<metric){best=i;metric=length}
    }
    cuts.splice(best,1)
  }
  for(let i=0;i<cuts.length;i++){
    const p=cuts[i],q=cuts[(i+1)%cuts.length]
    const k=1+.12*Math.sin(seed*48+i*1.74)
    tri(front,p.a,q.a,false,.76+.24*k)
    tri(back,q.b,p.b,false,.61+.23*k)
    if(masonry||splinter){
      tri(p.a,p.c,q.c,true,k*1.02)
      tri(p.a,q.c,q.a,true,k*1.13)
      tri(p.c,p.b,q.b,true,k*.82)
      tri(p.c,q.b,q.c,true,k*.94)
    }else{
      tri(p.a,p.b,q.b,true,k*.93)
      tri(p.a,q.b,q.a,true,k*1.09)
    }
  }
  lengths[slot]=offset-initial
  start=min(initial,start);end=max(offset,end)
  needsIndex=true
 }

 function flush(visible:readonly boolean[]){
   if(needsIndex){
     used=0
     for(let i=0;i<capacity;i++){
       if(!visible[i])continue
       const base=i*verticesPerCell
       for(let j=0;j<lengths[i];j++)index.setX(used++,base+j)
     }
     geometry.setDrawRange(0,used)
     mesh.visible=used>0
     index.needsUpdate=true
     needsIndex=false
   }
   if(end>start){
     for(const a of arrays){
      // Keep one pending range even if a camera is paused while remote edits arrive.
      const last=a.updateRanges[0]
      const lo=min(start*a.itemSize,last?.start??Infinity)
      const hi=max(end*a.itemSize,last?last.start+last.count:0)
      a.clearUpdateRanges()
      a.addUpdateRange(lo,hi-lo)
      a.needsUpdate=true
     }
     start=count;end=0
   }
 }
 return {
   joints,paint,flush,
   remove(){needsIndex=true},
   dispose(){
    mesh.removeFromParent()
    mesh.skeleton.dispose()
    geometry.dispose()
    material.dispose()
   }
 }
}
