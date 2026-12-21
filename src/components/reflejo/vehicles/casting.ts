import {BoxGeometry,CylinderGeometry,SphereGeometry, TorusGeometry, type BufferGeometry, type Material} from 'three'
import {Workshop} from '../../district/studio'
import {Coachwork, TAU, type Surface, type XYZ} from '../../district/vehicles-kit'

export type Vec=XYZ
// centre, half-height in the normal plane of the path, half-width,
// optional height on the reverse side of the swept profile
export type Station=[number,number,number,number,number,number?]

function spline(q:number,n:number,t:(i:number)=>number){
 const x=Math.max(0,Math.min(1,q))*n
 const i=Math.min(n-1,Math.floor(x))
 const r=x-i
 const a=t(Math.max(0,i-1)),b=t(i),c=t(i+1),d=t(Math.min(n,i+2))
 return b+.5*r*(c-a+r*(2*a-5*b+4*c-d+r*(3*(b-c)+d-a)))
}

/** Workshop batched surfaces in one unit collision hull. Labels, glass
 * panels and hinges stay as separate pieces of the destructible scene. */
export class Casting{
 private readonly studio=new Workshop()
 private readonly kit=new Coachwork(this.studio,'reflejo')
 private readonly paint:Material=this.kit.paint('cast','#ffffff',0,1)

 panel(x:number,y:number,face:Surface,color:string,flip=false){
  this.kit.patch(this.paint,x,y,face,flip,color)
 }
 block(center:Vec,size:Vec,color:string,radius=.01,rpy:Vec=[0,0,0]){
  if(radius===0)this.kit.mesh(this.paint,new BoxGeometry(...size),center,rpy,[1,1,1],color)
  else this.kit.rounded(this.paint,size,1,radius,center,rpy,color)
 }
 ball(center:Vec,radius:Vec,color:string,rpy:Vec=[0,0,0],n=12){
  this.kit.mesh(this.paint,new SphereGeometry(1,n,Math.max(4,n/2)),center,rpy,radius,color)
 }
 line(points:Vec[],r:number,color:string,n=points.length*2,join=false){
  this.kit.line(this.paint,points,r,n,join,color)
 }
 pipe(at:Vec,radius:number,height:number,color:string,rotation:Vec=[0,0,0],segments=12,taper=1){
  this.kit.mesh(this.paint,new CylinderGeometry(radius*taper,radius,height,segments),at,rotation,[1,1,1],color)
 }
 ring(at:Vec,radius:number,r:number,color:string,rotation:Vec=[0,0,0],segments=18){
  this.kit.mesh(this.paint,new TorusGeometry(radius,r,5,segments),at,rotation,[1,1,1],color)
 }
 // Sweep a continuously varying elliptical profile in the drawing plane.
 // Arc normals are shared longitudinally so that highlights follow the form.
 loft(points:Station[],color:string,around=12,steps=2){
  const at=(u:number,k:number)=>spline(u,points.length-1,j=>points[j][k]??points[j][3])
  const count=(points.length-1)*steps
  const frames=Array.from({length:count+1},(_,i)=>{
   const u=i/count
   const a=Math.atan2(at(u+.001,1)-at(u-.001,1),at(u+.001,0)-at(u-.001,0))
   return {x:at(u,0),y:at(u,1),z:at(u,2),height:at(u,3),width:at(u,4),base:at(u,5),nx:-Math.sin(a),ny:Math.cos(a)}
  })
  this.panel(around,count,(u,v)=>{
   const f=frames[Math.round(v*count)]
   const c=Math.cos(TAU*u)
   const r=c*Math.max(.00025,c>=0?f.height:f.base)
   return [f.x+r*f.nx,f.y+r*f.ny,f.z+Math.sin(TAU*u)*Math.max(.00025,f.width)]
  },color)
 }

 finish(){
  const g=this.kit.batch(this.paint).geometry(this.paint)
  this.studio.dispose()
  return normalize(g)
 }
}

export function normalize(g:BufferGeometry){
  g.computeBoundingBox()
  const {min:a,max:b}=g.boundingBox!
  const w=b.x-a.x,h=b.y-a.y,d=b.z-a.z
  const x=(a.x+b.x)*.5,y=(a.y+b.y)*.5,z=(a.z+b.z)*.5
  g.userData.hull=[x,y,z,w,h,d]
  g.translate(-x,-y,-z)
  g.scale(1/w,1/h,1/d)
  const n=g.getAttribute('normal')
  for(let i=0;i<n.count;i++)if(!(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.01))n.setXYZ(i,0,1,0)
  return g
}
