import * as T from 'three'
import {random,cos,sin,tau,min,max} from './kit'

export type Debris='melon'|'bread'|'ice'|'steel'|'feather'
const colors={
 melon:['#bd3021','#fe5840','#a52421','#fc7363','#e6ebb9','#599739','#1c5326','#140e0b'],
 bread:['#c47329','#eec275','#f3ab1c','#72831d','#b52615','#592915'],
 ice:['#b8e3ee','#eefbfc','#accdd4','#687877','#9cbaa8'],
 steel:['#5c6872','#f6a442','#fac870','#d78035','#dee2e2'],
 feather:['#3b2b1f','#826441','#b69965','#604832']
}

export function shreds(group:T.Group){
 const count=140
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({roughness:.71}),count)
 mesh.name='Astillas y pulpa'
 mesh.frustumCulled=false;mesh.visible=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 group.add(mesh)
 const chip=Array.from({length:count},()=>({p:new T.Vector3(),v:new T.Vector3(),s:new T.Vector3(),color:new T.Color(),age:0,end:0,spin:0}))
 let head=0
 const r=random(4087)
 function burst(p:T.Vector3,kind:Debris,size:number){
  const n=kind==='melon'?48:kind==='bread'?31:kind==='steel'?7:kind==='feather'?6:19
  const palette=colors[kind]
  for(let i=0;i<n;i++){
   const o=chip[head],a=tau*(i+r())/n,rr=size*(.35+.79*r())
   head=(head+1)%count
   o.age=0;o.end=.34+.65*r()
   o.p.copy(p)
   o.v.set(cos(a)*rr,2.4+r()*2.6,sin(a)*rr)
   o.spin=(r()-.5)*24
   const h=kind==='steel'?.016:.024+.083*r()
   o.s.set(h*.67,h*(kind==='feather'?2.43:.59),h*(kind==='steel'?6:1.32))
   o.color.set(palette[Math.floor(r()*palette.length)])
  }
 }
 const mat=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3()
 function update(dt:number){
  let n=0
  for(const o of chip){
   if(o.age>=o.end)continue
   o.age+=dt
   o.v.y-=dt*12.98
   o.p.addScaledVector(o.v,dt)
   s.copy(o.s).multiplyScalar(min(1,max(.001,(o.end-o.age)*5)))
   q.setFromEuler(e.set(o.spin*o.age,o.spin,o.spin*o.age*.732))
   mesh.setMatrixAt(n,mat.compose(o.p,q,s))
   mesh.setColorAt(n++,o.color)
  }
  mesh.visible=n>0;mesh.count=n
  if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true}
 }
 return {burst,update,clear(){for(const o of chip)o.end=0;mesh.visible=false;mesh.count=0},
  dispose(){mesh.removeFromParent();mesh.dispose();mesh.material.dispose();mesh.geometry.dispose()}}
}
