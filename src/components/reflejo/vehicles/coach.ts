import {BufferAttribute,BoxGeometry,CylinderGeometry,TorusGeometry,SphereGeometry,Vector3,type BufferGeometry,type Material} from 'three'
import {Workshop} from '../../district/studio'
import {Coachwork,type XYZ,type Surface} from '../../district/vehicles-kit'
import {role,trimCode} from './lacquer'
import {type Hull} from './interior'
export {role}
export type Point=XYZ
export const quarter=Math.PI*.5,tau=2*Math.PI
export const signed=(n:number,p:number)=>Math.sign(n)*Math.abs(n)**p
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const turn:Point=[quarter,0,0]
export const ink='#0e1013',leather='#27292b',night='#14171a',satin='#a8afb4',steel='#656971',
 shell='#333638',carbon='#1e2125',ivory='#dfebf4',aluminium='#d6dbe0'
type Finish=typeof role[keyof typeof role]
const origin:Point=[0,0,0]

/** Store the material finish per vertex and preserve the map's authored
 * part dimensions. Each composite can be lifted, thrown or shattered. */
export class CabinMaker{
 private readonly room=new Workshop()
 private readonly kit=new Coachwork(this.room,'cabina')
 private readonly paint:Material=this.kit.paint('tone','#ffffff',0,1)
 private readonly batch=this.kit.batch(this.paint)
 private readonly codes:number[]=[]
 private readonly labels:number[]=[]
 private boundary=0
 private readonly partitions:number[]=[]
 /** Mark explicit jamb/lining ranges outside the plane-cut skin. */
 force(part:'fixed'|'swing'|'cut'){
  const end=this.batch.indices.length
  const code=part==='fixed'?1:part==='swing'?2:0
  for(let i=this.boundary;i<end;i+=3)this.partitions[i/3]=code
  this.boundary=end
 }
 private tag(finish:Finish,label=0){
  const n=this.batch.position.length/3,grade=trimCode(finish)
  while(this.codes.length<n){this.codes.push(grade);this.labels.push(label)}
 }
 patch(x:number,y:number,face:Surface,color:string,finish:Finish,flip=false,label=0){
  this.kit.patch(this.paint,x,y,face,flip,color)
  this.tag(finish,label)
 }
 box(center:Point,size:Point,hue:string,finish:Finish,radius=0,rotation:Point=origin){
  if(radius===0)this.kit.mesh(this.paint,new BoxGeometry(...size),center,rotation,[1,1,1],hue)
  else this.kit.rounded(this.paint,size,1,radius,center,rotation,hue)
  this.tag(finish)
 }
 line(points:Point[],r:number,hue:string,finish:Finish,n=points.length*2,join=false){
  this.kit.line(this.paint,points,r,n,join,hue)
  this.tag(finish)
 }
 pipe(center:Point,r:number,h:number,hue:string,finish:Finish,turns:Point=turn,n=16,taper=1){
  this.kit.mesh(this.paint,new CylinderGeometry(r*taper,r,h,n),center,turns,[1,1,1],hue)
  this.tag(finish)
 }
 ring(center:Point,r:number,d:number,hue:string,finish:Finish,n=24,rotation:Point=origin){
  this.kit.mesh(this.paint,new TorusGeometry(r,d,5,n),center,rotation,[1,1,1],hue)
  this.tag(finish)
 }
 oval(center:Point,r:Point,hue:string,finish:Finish,n=16,rotation:Point=origin){
  this.kit.mesh(this.paint,new SphereGeometry(1,n,Math.max(4,n/2)),center,rotation,r,hue)
  this.tag(finish)
 }
 finish(hull:Hull,screenOffset=0):BufferGeometry{
  this.paint.userData.needsUV=this.labels.some(Boolean)
  const g=this.batch.geometry(this.paint)
  const [x,y,z,w,h,d]=hull
  g.translate(-x,-y,-z)
  g.scale(1/w,1/h,1/d)
  const n=g.getAttribute('normal'),v=new Vector3()
  for(let i=0;i<n.count;i++){
   v.fromBufferAttribute(n,i)
   if(!(v.lengthSq()>.01))n.setXYZ(i,0,1,0)
  }
  g.setAttribute('motor',new BufferAttribute(new Uint8Array(new Uint32Array(this.codes).buffer),4,true))
  if(this.paint.userData.needsUV){
   g.setAttribute('display',new BufferAttribute(new Uint8Array(this.labels.map(v=>v?v+screenOffset:0)),1))
  }
  if(this.partitions.length)g.userData.partition=new Uint8Array(this.partitions)
  this.room.dispose()
  return g
 }
}
