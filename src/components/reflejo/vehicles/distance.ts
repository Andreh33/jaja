import {BufferAttribute,BufferGeometry,CylinderGeometry,LatheGeometry,Vector2} from 'three'
import type {Part} from '../city/types'

function tire(close=false){
 const path=[[.334,-.32],[.351,-.481],[.433,-.49],[.5,-.294],[.5,.294],[.433,.49],[.351,.481],[.334,.32],[.334,-.32]]
 const geometry=new LatheGeometry(path.map(([x,y])=>new Vector2(x,y)),close?27:16)
 const uv=geometry.attributes.uv
 const rows=[0,5,77,166,346,435,507,512,512]
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)+.125,rows[i%path.length]/512)
 return geometry
}

/** Cut panels have shared boundaries. Replacing the average of boundary
 * vertices independently per piece would open slits along the bonnet,
 * windscreen and the door vinyl. Lock the visible edge of a stamping. */
function seam(source:BufferGeometry,shape:string,code:Uint32Array,medium:boolean){
 const position=source.getAttribute('position')
 const locked=new Uint8Array(position.count)
 if(shape.endsWith('-wrap')){
  const colour=source.attributes.color
  for(let i=0;i<position.count;i++){
   // Both edges of each of the four analytic ribbons.
   locked[i]=i===0||i===position.count-1||colour.getY(i)!==colour.getY(i-1)||colour.getY(i)!==colour.getY(i+1)?1:0
  }
  return locked
 }
 const list=source.index!.array
 const edges=new Set<number>()
 function mark(x:number,y:number){
  const key=x<y?65536*x+y:65536*y+x
  if(!edges.delete(key))edges.add(key)
 }
 for(let i=0;i<list.length;i+=3){
  const a=list[i],b=list[i+1],c=list[i+2]
  const tag=code[a]>>>24
  if(tag!==0&&tag!==21&&tag!==8&&!(medium&&(tag===4||tag===5||tag===7||tag===18)))continue
  mark(a,b);mark(b,c);mark(c,a)
 }
 for(const edge of edges){
  const a=Math.floor(edge/65536),b=edge&65535
  // Preserve stamped boundary vertices. For very distant bodywork
  // interior creases and microscopic cuts may share their nearest edge.
  if(!medium&&(code[a]>>>24)!==8&&Math.abs(position.getY(a)-position.getY(b))<.006&&Math.abs(position.getZ(a)-position.getZ(b))<.005)continue
  locked[a]=locked[b]=1
 }
 return locked
}

/** Merge sub-pixel geometry in metric cells. Separate the bright and dark
 * skins so rubber seals and glass edges retain their characteristic lines.
 * This runs only once per vehicle family. The authoring mesh is untouched. */
export function silhouette(part:Part,source:BufferGeometry,medium=false):BufferGeometry|undefined{
 if(medium&&(part.surface==='glass'||part.shape==='golf-wrap'))return
 if(part.shape==='tyre')return tire(medium)
 if(part.shape==='alloy')return medium?undefined:new CylinderGeometry(.5,.5,1,16)
 const {position,normal,color,motor}=source.attributes
 if(!source.index||!color||source.index.count<3200)return
 const {w,h,d}=part
 const exterior=part.shape?.endsWith('-skin')||part.shape?.endsWith('-cabin')||part.shape?.endsWith('-wrap')
 const optics=part.shape?.endsWith('-front')||part.shape?.endsWith('-rear')
 const midStep=optics?.024:exterior?.029:part.shape?.startsWith('alloy-')?.023:.067
 const step=medium?midStep:optics?.071:part.surface==='glass'?.108:.093
 const preserve=motor?new Uint32Array(motor.array.buffer,motor.array.byteOffset,position.count):undefined
 const body=exterior||part.shape?.endsWith('-front')||part.shape?.endsWith('-rear')||part.shape?.endsWith('-windows')
 const locked=preserve&&body?seam(source,part.shape!,preserve,medium):undefined
 const finish:number[]=[]
 const remap=new Uint16Array(position.count)
 const compressed=new Map<number,number>()
 const positions:number[]=[],normals:number[]=[],colors:number[]=[],weights:number[]=[]
 const size=1/step
 for(let i=0;i<position.count;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  const r=color.getX(i),g=color.getY(i),b=color.getZ(i)
  const ix=Math.round(x*w*size),iy=Math.round(y*h*size),iz=Math.round(z*d*size)
  const family=preserve?(preserve[i]>>>24):r+g+b>.6?1:0
  // Preserve the polished icon on each grille. The strokes occupy only a
  // few millimetres and share cells with plastic or the grille itself.
  const insignia=optics&&Math.abs(x*w)<.162&&((part.shape?.endsWith('-rear')?y>.179:y>.074))&&(family===2||family===15)
  const grade=insignia&&medium?32+i:family
  const hash=locked?.[i]||grade>=32?Number.MAX_SAFE_INTEGER-i:((ix*512+iy)*512+iz)*32+grade
  let k=compressed.get(hash)
  if(k===undefined){
   k=weights.length
   compressed.set(hash,k)
   weights.push(1)
   if(preserve)finish.push(preserve[i])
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
 if(preserve)result.setAttribute('motor',new BufferAttribute(new Uint8Array(new Uint32Array(finish).buffer),4,true))
 result.setIndex(faces)
 return result
}
