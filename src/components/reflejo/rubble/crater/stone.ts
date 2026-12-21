import * as T from 'three'
import { bounds, waterAt } from '../../geography'
import type { Ground } from '../../ground'
import { planarContact } from '../../contact'

// Pick the actual stone, asphalt or paving hue rather than a universal stamped texture.
export function substrate(ground:Ground,at:T.Vector3){
 const tint=new T.Color('#938270')
 let best=.208
 for(const o of ground.local(at.x,at.z,.13)){
  const p=o.part
  if(o.dead||p.motion||p.h>.45||p.w<.24||p.d<.24||!planarContact(at,o,.06))continue
  const gap=Math.abs(o.box.max.y-at.y)
  if(gap>=best)continue
  best=gap
  tint.set(p.color)
 }
 tint.lerp(new T.Color('#817469'),.29)
 return tint
}

type Point=[number,number,number]
const {sin,cos,abs,max}=Math
const black=new T.Color('#231917'),ochre=new T.Color('#9c7048'),lime=new T.Color('#dbc6a0')

/** Randomness is fixed in world coordinates. Concentric torn rings have
 * different profiles, with a dark core, a sheared face, separated lips of
 * paving, exposed aggregate and hairline cracks beyond the rim. */
export function scar(ground:Ground,at:T.Vector3,r:number,tint:T.Color){
 const count=27+Math.floor(r*16)
 // Every angular sector has at most 66 triangles. Construct directly into
 // typed arrays to avoid short-lived boxed arrays when replaying a room.
 const position=new Float32Array(count*66*9),colors=new Float32Array(position.length)
 let cursor=0
 const seed=Math.imul(Math.round(at.x*101),197)^Math.imul(Math.round(at.z*103),163)
 let state=seed
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const tintA=tint.clone().lerp(ochre,.34)
 const tintB=tint.clone().lerp(lime,.36)
 const base=tint.clone().lerp(black,.82)
 const vertex=(p:Point,c:T.Color,a:number)=>{
  position[cursor]=p[0];colors[cursor++]=c.r*a
  position[cursor]=p[1];colors[cursor++]=c.g*a
  position[cursor]=p[2];colors[cursor++]=c.b*a
 }
 function tri(p:Point,q:Point,u:Point,c:T.Color,low:number,high=low,middle=(low+high)*.5){
  vertex(p,c,low);vertex(q,c,middle);vertex(u,c,high)
 }
 // Pavement, terrain and props are independent. If the centre and two
 // rings lie on a common plane, avoid hundreds of repeated collision
 // probes. Fall back to the full survey near cambers, kerbs or landings.
 let planar=true
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  const d=r*(i%2?.76:1.55)
  const x=at.x+d*cos(a),z=at.z+d*sin(a)
  if(abs(ground.footHeight(x,z,at.y)-at.y)>.001){planar=false;break}
 }
 const sample=(x:number,z:number)=>{
  const X=x+at.x,Z=z+at.z
  if(waterAt(X,Z)||X<=bounds.west||X>=bounds.east||Z<=bounds.north||Z>=bounds.south)return -.22
  if(planar)return 0
  const h=ground.footHeight(X,Z,at.y)-at.y
  return abs(h)<.17?h:0
 }
 function pt(angle:number,distance:number,h:number):Point{
  const x=cos(angle)*distance*r,z=sin(angle)*distance*r
  return [x,sample(x,z)+.0045+h*r,z]
 }
 function lerp(a:Point,b:Point,t:number,raise=0):Point{
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+raise,a[2]+(b[2]-a[2])*t]
 }
 const arc=Math.PI*2/count
 const ring=(i:number)=>{
  const a=(i+rand()*.57)*arc
  const f=.96+.095*sin(3*a+seed)+.087*cos(5*a)+.28*(rand()-.5)
  const lift=.034+.048*rand()+.074*rand()**3
  return {
   a,f,
   core:pt(a,.218*f,.001+rand()*.006),
   bed:pt(a,.449*f,.015+rand()*.015),
   face:pt(a,.592*f,.019+rand()*.026),
   torn:pt(a,.634*f,lift*(.63+rand()*.28)),
   rim:pt(a,.769*f,lift),
   edge:pt(a,.96*f,.003+rand()*.019),
   skirt:pt(a,1.13*f,.001)
  }
 }
 const rings=Array.from({length:count},(_,i)=>ring(i))
 const center:Point=[0,.006,0]
 for(let i=0;i<count;i++){
  const p=rings[i],q=rings[(i+1)%count]
  const ambient=.67+rand()*.47
  tri(center,q.core,p.core,black,.21,.53,.42)
  function band(a:Point,b:Point,c:Point,d:Point,tint:T.Color,k:number,l:number){
   tri(a,b,c,tint,k*ambient,l*ambient,k*ambient)
   tri(c,b,d,tint,l*ambient,l*ambient,k*ambient)
  }
  band(p.core,q.core,p.bed,q.bed,base,.26,.57)
  band(p.bed,q.bed,p.face,q.face,base,.46,1.23)
  band(p.face,q.face,p.torn,q.torn,tintA,.15,.57)
  band(p.torn,q.torn,p.rim,q.rim,base,.12,.19)
  band(p.rim,q.rim,p.edge,q.edge,base,.28,.46)
  band(p.edge,q.edge,p.skirt,q.skirt,tint,.24,.68)
  // Lift a few paving plates away from their sheared bed, adding a bright
  // bevel and a thin seam where the exposed aggregate catches the sun.
  const gap=.012+rand()*.048
  const jolt=(.009+.046*rand()**1.6)*r
  const a=lerp(p.torn,q.torn,gap,jolt),b=lerp(q.torn,p.torn,gap,jolt)
  const c=lerp(p.rim,q.rim,gap,jolt+.003),d=lerp(q.rim,p.rim,gap,jolt+.003)
  band(p.torn,q.torn,a,b,tintA,.18,.79)
  band(a,b,c,d,rand()>.57?tintB:tintA,.35,.92)
  const e=lerp(p.edge,q.edge,gap,.002),f=lerp(q.edge,p.edge,gap,.002)
  const mid=lerp(lerp(c,e,.55),lerp(d,f,.49),.43,jolt*.32)
  tri(c,d,mid,tint,1.22,.84)
  tri(c,mid,e,tint,.93,.56)
  tri(d,f,mid,tint,.78,.62)
  tri(e,mid,f,tint,.45,.57)
  band(p.rim,p.edge,c,e,tintA,.17,.65)
  band(q.rim,q.edge,d,f,tintA,.23,.69)
  if(rand()>.36){
   let a=p.a,dist=p.f*.985
   const steps=3+Math.floor(4*rand())
   let left=pt(a-.011,dist,.012),right=pt(a+.011,dist,.012)
   for(let j=1;j<=steps;j++){
    const width=.009*(1-j/steps)
    dist+=.061+.117*rand()
    a+=(rand()-.5)*.136
    const end=pt(a-width,dist,.002),other=pt(a+width,dist,.002)
    if(max(abs(end[1]-left[1]),abs(other[1]-right[1]))>.047)break
    tri(left,right,end,base,.43,1.19)
    if(j<steps)tri(end,right,other,base,.93)
    left=end;right=other
   }
  }
  // Split chips have independent profiles, a lighter top and black undercut.
  for(let n=0;n<4;n++){
   const a=p.a+rand()*arc,d=n===0?.07+rand()*.56:.86+rand()**1.91*.862
   const w=.014+rand()**2*.128*(1.684-d*.74)
   const foot=pt(a,d,n===0?.006+d*.043:.004)
   const z=foot[2],x=foot[0],y=foot[1],s=w*r
   const chip=(u:number,v:number,h:number):Point=>[x+s*(u*cos(a)+v*sin(a)),y+h*s,z+s*(v*cos(a)-u*sin(a))]
   const p0=chip(-.73,-.34,0),p1=chip(-.34,.62,0),p2=chip(.58,.373,0),p3=chip(.39,-.61,0)
   const p4=chip(-.37,-.14,.28+rand()*.18),p5=chip(.32,.23,.18+rand()*.16)
   const shade=n===0?base:rand()>.36?tintA:tintB
   tri(p0,p1,p4,shade,.24,.83)
   tri(p1,p2,p4,shade,.45,.76)
   tri(p2,p5,p4,shade,.72,1.03)
   tri(p3,p0,p4,shade,.21,.53)
   tri(p3,p4,p5,shade,.54,.79)
   tri(p2,p3,p5,shade,.19,.56)
   if(n!==0){
    const s0=chip(-.91,-.26,-.006),s1=chip(-.69,.738,-.006),s2=chip(.63,.316,-.006),s3=chip(.415,-.61,-.006)
    tri(s0,s1,s2,base,.59,.78)
    tri(s2,s3,s0,base,.88,.62)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(position.subarray(0,cursor),3))
 g.setAttribute('color',new T.BufferAttribute(colors.subarray(0,cursor),3))
 g.computeVertexNormals()
 g.computeBoundingSphere()
 return g
}
