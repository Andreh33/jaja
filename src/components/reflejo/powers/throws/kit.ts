import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type Vec=[number,number,number]
export const tau=Math.PI*2
export const {sin,cos,abs,min,max}=Math
const center=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),temp=new T.Vector3()
const q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color(),up=new T.Vector3(0,1,0)

/** Bake small components in local space. One mesh per moving assembly. */
export class Cast{
 private coords:number[]=[]
 private colors:number[]=[]
 private normals:number[]=[]
 private indices:number[]=[]
 private put(g:T.BufferGeometry,col:string,p:Vec,s:Vec,rot?:Vec|T.Quaternion){
  const n=this.coords.length/3,attr=g.attributes
  tint.set(col)
  if(rot instanceof T.Quaternion)q.copy(rot)
  else q.setFromEuler(e.set(rot?.[0]??0,rot?.[1]??0,rot?.[2]??0))
  for(let i=0;i<attr.position.count;i++){
   temp.fromBufferAttribute(attr.position,i)
   const ao=.884+.116*temp.y
   temp.set(temp.x*s[0],temp.y*s[1],temp.z*s[2]).applyQuaternion(q)
   this.coords.push(temp.x+p[0],temp.y+p[1],temp.z+p[2])
   this.colors.push(tint.r*ao,tint.g*ao,tint.b*ao)
   temp.fromBufferAttribute(attr.normal,i)
   temp.set(temp.x/s[0],temp.y/s[1],temp.z/s[2]).normalize().applyQuaternion(q)
   this.normals.push(temp.x,temp.y,temp.z)
  }
  if(g.index)for(const i of g.index.array)this.indices.push(n+i)
  else for(let i=0;i<attr.position.count;i++)this.indices.push(n+i)
  g.dispose()
 }
 oval(c:string,p:Vec,s:Vec,rot?:Vec,detail=10){this.put(new T.SphereGeometry(1,detail,Math.max(4,Math.floor(detail*.62))),c,p,s,rot)}
 box(c:string,p:Vec,s:Vec,rot?:Vec,round=0){
  if(round)this.put(new RoundedBoxGeometry(...s,1,round),c,p,[1,1,1],rot)
  else this.put(new T.BoxGeometry(),c,p,s,rot)
 }
 tube(c:string,p:Vec,end:Vec,r:number,t=r,seg=9){
  a.fromArray(p);b.fromArray(end)
  center.lerpVectors(a,b,.5)
  const h=a.distanceTo(b)
  if(h<.00001)return
  const orient=q.setFromUnitVectors(up,b.sub(a).normalize())
  this.put(new T.CylinderGeometry(t,r,h,seg),c,[center.x,center.y,center.z],[1,1,1],orient)
 }
 ring(c:string,p:Vec,r:number,t:number,rot?:Vec,n=32){
  this.put(new T.TorusGeometry(r,t,6,n),c,p,[1,1,1],rot)
 }
 shell(c:string,p:Vec,s:Vec,start:number,span:number,rotate?:Vec){
  this.put(new T.SphereGeometry(1,7,12,start,span),c,p,s,rotate)
 }
 mesh(title:string,metal=.01){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.coords,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
  g.setIndex(this.indices)
  g.computeBoundingSphere()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:metal,roughness:.72-metal*.47,side:T.DoubleSide}))
  m.name=title;m.castShadow=true;m.receiveShadow=true
  return m
 }
}

export function random(seed:number){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
export type Model={root:T.Group;move(t:number,flight:number,bump:number):void}
