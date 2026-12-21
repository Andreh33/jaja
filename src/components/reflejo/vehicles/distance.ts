import {BufferAttribute,BufferGeometry,CylinderGeometry,LatheGeometry,Vector2} from 'three'
import type {Part} from '../city/types'

function tire(){
 const path=[[.334,-.32],[.351,-.481],[.433,-.49],[.5,-.294],[.5,.294],[.433,.49],[.351,.481],[.334,.32],[.334,-.32]]
 return new LatheGeometry(path.map(([x,y])=>new Vector2(x,y)),16)
}

/** Merge sub-pixel geometry in metric cells. Separate the bright and dark
 * skins so rubber seals and glass edges retain their characteristic lines.
 * This runs only once per vehicle family. The authoring mesh is untouched. */
export function silhouette(part:Part,source:BufferGeometry):BufferGeometry|undefined{
 if(part.shape==='tyre')return tire()
 if(part.shape==='alloy')return new CylinderGeometry(.5,.5,1,16)
 const {position,normal,color}=source.attributes
 if(!source.index||!color||source.index.count<3200)return
 const {w,h,d}=part
 const step=part.surface==='glass'?.13:.107
 const remap=new Uint16Array(position.count)
 const compressed=new Map<number,number>()
 const positions:number[]=[],normals:number[]=[],colors:number[]=[],weights:number[]=[]
 const size=1/step
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const r=color.getX(i),g=color.getY(i),b=color.getZ(i)
  const ix=Math.round(x*w*size),iy=Math.round(y*h*size),iz=Math.round(z*d*size)
  const grade=r+g+b>.6?1:0
  const hash=((ix*512+iy)*512+iz)*2+grade
  let k=compressed.get(hash)
  if(k===undefined){
   k=weights.length
   compressed.set(hash,k)
   weights.push(1)
   positions.push(x,y,z)
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i))
   colors.push(r,g,b)
  }else{
   const a=k*3
   weights[k]++
   positions[a]+=x;positions[a+1]+=y;positions[a+2]+=z
   normals[a]+=normal.getX(i);normals[a+1]+=normal.getY(i);normals[a+2]+=normal.getZ(i)
   colors[a]+=r;colors[a+1]+=g;colors[a+2]+=b
  }
  remap[i]=k
 }
 const n=new Int16Array(normals.length)
 const c=new Uint8Array(colors.length)
 for(let k=0;k<weights.length;k++){
  const j=k*3
  const length=Math.hypot(normals[j],normals[j+1],normals[j+2])
  const weight=1/weights[k]
  for(let i=0;i<3;i++){
   positions[j+i]*=weight
   c[j+i]=Math.min(255,Math.round(colors[j+i]*255*weight))
   n[j+i]=length>1e-8?Math.round(normals[j+i]*32767/length):i===1?32767:0
  }
 }
 const list=source.index.array,faces:number[]=[]
 const seen=new Set<number>()
 for(let i=0;i<list.length;i+=3){
  const a=remap[list[i]],b=remap[list[i+1]],c=remap[list[i+2]]
  if(a===b||b===c||a===c)continue
  const hash=a<b&&a<c?(a*65536+b)*65536+c:b<c?(b*65536+c)*65536+a:(c*65536+a)*65536+b
  if(seen.has(hash))continue
  seen.add(hash)
  faces.push(a,b,c)
 }
 if(!faces.length)return
 const result=new BufferGeometry()
 result.setAttribute('position',new BufferAttribute(new Float32Array(positions),3))
 result.setAttribute('normal',new BufferAttribute(n,3,true))
 result.setAttribute('color',new BufferAttribute(c,3,true))
 result.setIndex(faces)
 return result
}
