import type {Piece} from '../ground'
import type {Vehicle} from '../city/coachwork'
import type {Part} from '../city/types'
import * as T from 'three'

/** In local metres. The axis remains bolted to the car, even when the
 * automotive body has an arbitrary orientation in the world. */
export const access={
 school:  {pivot:[.805,.714],pull:[.862,.837,-.216],base:.233,top:1.357,rear:-.36,slope:.666},
 kuga:    {pivot:[.872,.776],pull:[.923,.936,-.254],base:.243,top:1.531,rear:-.392,slope:.681},
 occasion:{pivot:[.839,.724],pull:[.894,.818,-.101],base:.263,top:1.402,rear:-.227,slope:.633},
} as const

export function swing(open:number){
 const value=Math.max(0,Math.min(1,(open-.071)/.929))
 return 1.02*value
}
export function latch(open:number){
 return Math.sin(Math.PI*Math.min(1,Math.max(0,open)/.518))*.021
}

type PolygonVertex={
 x:number;y:number;z:number;nx:number;ny:number;nz:number;r:number;g:number;b:number;trim:number
}
function blend(a:PolygonVertex,b:PolygonVertex,t:number):PolygonVertex{
 const q=1-t
 return {
  x:q*a.x+t*b.x,y:q*a.y+t*b.y,z:q*a.z+t*b.z,
  nx:q*a.nx+t*b.nx,ny:q*a.ny+t*b.ny,nz:q*a.nz+t*b.nz,
  r:q*a.r+t*b.r,g:q*a.g+t*b.g,b:q*a.b+t*b.b,trim:a.trim
 }
}
type Plane=(point:PolygonVertex)=>number

function dimensions(model:Vehicle,shape:string):Plane[]{
 const {pivot:[x,z],base,top,rear,slope}=access[model]
 const a=model==='occasion',k=model==='kuga'
 const rake=a?.02:k?.046:.042
 const hipX=x-(a?.078:.135)
 const card=shape.startsWith('cards-')
 const inset=card?.035:0
 const header=top+(k?.035:a?.047:.079)
 return [
  p=>p.x-(card?hipX-.082:hipX-.022)+.187*(p.y-base),
  p=>p.y-base+inset,
  p=>top-p.y-inset*.43,
  p=>p.z-rear+(p.y-.822)*rake,
  p=>z-p.z-(card?.021:0),
  p=>header-p.y-p.z*slope,
 ]
}

/** Clip triangles at a finite set of planes. Intersections retain their
 * exact interpolated normals, so the closed door is free of a visible seam.
 * No runtime geometry creation and no extra render or shadow draw. */
export function divideDoor(g:T.BufferGeometry,part:Part,model:Vehicle,origin:T.Vector3){
 const shape=part.shape
 if(!shape||!(shape.endsWith('-skin')||shape.endsWith('-cabin')||shape.endsWith('-windows')||shape==='golf-wrap'||shape.startsWith('cards-')))return
 const {position:p,normal:n,color:colorAttr,motor}=g.attributes
 const index=g.index?.array
 if(!index||!colorAttr||!motor)return
 const planes=dimensions(model,shape)
 const {w,h,d}=part,ix=1/w,iy=1/h,iz=1/d
 const {x,y,z}=origin
 const codes=new Uint32Array(motor.array.buffer,motor.array.byteOffset,p.count)
 const samples:PolygonVertex[]=new Array(p.count)
 const read=(i:number)=>samples[i]??(samples[i]={
  x:x+p.getX(i)*w,y:y+p.getY(i)*h,z:z+p.getZ(i)*d,
  nx:n.getX(i)*ix,ny:n.getY(i)*iy,nz:n.getZ(i)*iz,
  r:colorAttr.getX(i),g:colorAttr.getY(i),b:colorAttr.getZ(i),trim:codes[i]
 })
 const flags=g.userData.partition as Uint8Array|undefined
 const fixed:PolygonVertex[]=[],leaf:PolygonVertex[]=[]
 function fan(goal:PolygonVertex[],face:PolygonVertex[]){
  for(let i=1;i<face.length-1;i++)goal.push(face[0],face[i],face[i+1])
 }
 for(let i=0;i<index.length;i+=3){
  const a=read(index[i]),b=read(index[i+1]),c=read(index[i+2])
  if(flags?.[i/3]===1){fixed.push(a,b,c);continue}
  if(flags?.[i/3]===2){leaf.push(a,b,c);continue}
  // Small features (the mirror, badge and door handle) move as complete
  // objects instead of being clipped to a plane through their thickness.
  if(Math.min(a.x,b.x,c.x)>.904&&Math.min(a.z,b.z,c.z)>.19&&Math.max(a.z,b.z,c.z)<.776&&Math.min(a.y,b.y,c.y)>.78){
   leaf.push(a,b,c)
   continue
  }
  let out=false,inside=true
  for(const dist of planes){
   const below=(dist(a)<0?1:0)+(dist(b)<0?1:0)+(dist(c)<0?1:0)
   if(below===3){out=true;break}
   if(below)inside=false
  }
  if(out){fixed.push(a,b,c);continue}
  if(inside){leaf.push(a,b,c);continue}
  let source=[a,b,c]
  for(const dist of planes){
   const keep:PolygonVertex[]=[],discard:PolygonVertex[]=[]
   let prev=source[source.length-1],prevD=dist(prev)
   for(const v of source){
    const value=dist(v)
    if((prevD<0)!==(value<0)){
     const cut=blend(prev,v,prevD/(prevD-value))
     keep.push(cut);discard.push(cut)
    }
    if(value<0)discard.push(v)
    else keep.push(v)
    prev=v;prevD=value
   }
   fan(fixed,discard)
   source=keep
   if(source.length<3)break
  }
  fan(leaf,source)
 }
 if(!leaf.length)return
 const indices:number[]=[],all:PolygonVertex[]=[]
 function pack(vertices:PolygonVertex[]){
  const seen=new Map<PolygonVertex,number>()
  for(const v of vertices){
   let i=seen.get(v)
   if(i===undefined){
    i=all.length
    all.push(v)
    seen.set(v,i)
   }
   indices.push(i)
  }
 }
 pack(fixed)
 const offset=all.length
 pack(leaf)
 const count=all.length
 const positions=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const normals=new T.BufferAttribute(new Int16Array(count*3),3,true).setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Uint8Array(count*3),3,true)
 const tags=new Uint32Array(count)
 const m=new T.Vector3()
 const source=new Float32Array(7*(count-offset))
 const {pivot:[px,pz],pull:[hx,hy,hz]}=access[model]
 for(let i=0;i<count;i++){
  const v=all[i]
  colors.setXYZ(i,v.r,v.g,v.b)
  tags[i]=v.trim
  positions.setXYZ(i,(v.x-x)*ix,(v.y-y)*iy,(v.z-z)*iz)
  m.set(v.nx*w,v.ny*h,v.nz*d).normalize()
  if(m.lengthSq()<.5)m.set(0,1,0)
  normals.setXYZ(i,m.x,m.y,m.z)
  if(i>=offset){
   const j=7*(i-offset)
   source[j]=v.x-px;source[j+1]=v.y;source[j+2]=v.z-pz
   source[j+3]=v.nx;source[j+4]=v.ny;source[j+5]=v.nz
   // Only the raised pull moves. The finger recess is part of the skin.
   source[j+6]=Math.abs(v.z-hz)<.1&&Math.abs(v.y-hy)<.027&&v.x>hx-.01?1:0
  }
 }
 g.setAttribute('position',positions)
 g.setAttribute('normal',normals)
 g.setAttribute('color',colors)
 g.setAttribute('motor',new T.BufferAttribute(new Uint8Array(tags.buffer),4,true))
 g.setIndex(indices)
 g.computeBoundingSphere()
 g.boundingSphere!.radius+=1.17
 const first=3*offset,dirty=3*(count-offset)
 return (cos:number,sin:number,pull:number)=>{
  for(let i=offset;i<count;i++){
   const j=(i-offset)*7
   const localX=source[j]+source[j+6]*pull,localZ=source[j+2]
   positions.setXYZ(i,(px-x+cos*localX-sin*localZ)*ix,(source[j+1]-y)*iy,(pz-z+sin*localX+cos*localZ)*iz)
   const nx=source[j+3],nz=source[j+5]
   m.set((cos*nx-sin*nz)*w,source[j+4]*h,(sin*nx+cos*nz)*d).normalize()
   if(m.lengthSq()<.5)m.set(0,1,0)
   normals.setXYZ(i,m.x,m.y,m.z)
  }
  positions.clearUpdateRanges();normals.clearUpdateRanges()
  positions.addUpdateRange(first,dirty);normals.addUpdateRange(first,dirty)
  positions.needsUpdate=normals.needsUpdate=true
 }
}
type DriverDoor={
 open:number
 parts:((cos:number,sin:number,pull:number)=>void)[]
 swingSign?:(cos:number,sin:number)=>void
}

export function driverDoors(draw?:(piece:Piece,matrix?:T.Matrix4)=>void){
 const doors=new Map<number,DriverDoor>()
 const labels=new Map<number,(value?:T.Matrix4)=>void>()
 function define(id:number,model:Vehicle,x:number,y:number,z:number,yaw:number,logo?:Piece){
  const door:DriverDoor={open:0,parts:[]}
  doors.set(id,door)
  const r=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
  const inverse=r.clone().invert()
  const origin=new T.Vector3()
  if(logo&&draw){
   const {pivot:[px,pz]}=access[model]
   const bind=inverse.clone().multiply(logo.matrix)
   const unbind=bind.clone().invert()
   const result=new T.Matrix4(),delta=new T.Matrix4()
   const source=new T.Matrix4()
   const matrix=new T.Matrix4()
   const paint=()=>{
    if(logo.dead&&source.equals(logo.matrix)){draw(logo);return}
    draw(logo,matrix.multiplyMatrices(source,delta))
   }
   source.copy(logo.matrix)
   labels.set(logo.id,pose=>{source.copy(pose??logo.matrix);paint()})
   door.swingSign=(cs,sn)=>{
    result.set(cs,0,-sn,px*(1-cs)+pz*sn,0,1,0,0,sn,0,cs,pz*(1-cs)-px*sn,0,0,0,1)
    delta.multiplyMatrices(unbind,result).multiply(bind)
    paint()
   }
  }
  return (g:T.BufferGeometry,part:Part)=>{
   origin.set(part.x,part.y,part.z).applyMatrix4(inverse)
   const fold=divideDoor(g,part,model,origin)
   if(fold)door.parts.push(fold)
  }
 }
 return {
  define,
  lettering(piece:Piece,matrix?:T.Matrix4){
   const rotate=labels.get(piece.id)
   if(rotate)rotate(matrix)
   else draw?.(piece,matrix)
  },
  move(id:number,value:number){
   const door=doors.get(id)
   if(!door||door.open===value)return
   door.open=value
   const angle=swing(value),cs=Math.cos(angle),sn=Math.sin(angle)
   const release=latch(value)
   for(const rotate of door.parts)rotate(cs,sn,release)
   door.swingSign?.(cs,sn)
  },
  dispose(){doors.clear();labels.clear()}
 }
}
