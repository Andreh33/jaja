import {Vector3} from 'three'
import {clamp,type Ground,type Piece} from '../ground'

const {min,max,abs,floor}=Math
const pitch=2.5
const key=(x:number,z:number)=>x*2048+z
const bin=(v:number)=>floor(v/pitch)

/**
 * The city grid is also consulted by aiming and locomotion. Use a smaller static broad phase for
 * fragments so a collapse does not perform hundreds of full neighbourhood queries every frame.
 * The live dead flag on each Piece remains authoritative. Thin inlaid paving supports debris
 * even when it deliberately has no player collision.
 */
export function contacts(ground:Ground){
 const cells=new Map<number,Piece[]>()
 const pad=.58
 for(const block of ground.pieces){
   const {part,box}=block
   const inlay=part.fixed&&part.h<.17&&box.max.y<=.17&&box.min.y>=-.11
   if(part.solid===false&&!inlay)continue
   const x0=bin(box.min.x-pad),x1=bin(box.max.x+pad)
   const z0=bin(box.min.z-pad),z1=bin(box.max.z+pad)
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
     const id=key(x,z),bucket=cells.get(id)
     if(bucket)bucket.push(block)
     else cells.set(id,[block])
   }
 }

 const normal=new Vector3()
 const empty:Piece[]=[]
 return function trace(id:number,from:Vector3,pos:Vector3,velocity:Vector3,radius:number,reach:number,bounce:number){
   const r=clamp(radius*.26,.012,.144)
   const x0=from.x,y0=from.y,z0=from.z
   const dx=pos.x-x0,dy=pos.y-y0,dz=pos.z-z0
   let top=ground.floor(pos.x,pos.z)
   const list=cells.get(key(bin(pos.x),bin(pos.z)))??empty
   let nearest=2
   for(let i=0;i<list.length;i++){
     const block=list[i]
     if(block.dead||block.id===id)continue
     const {min:a,max:b}=block.box
     if(max(x0,pos.x)+r<a.x||min(x0,pos.x)-r>b.x||max(z0,pos.z)+r<a.z||min(z0,pos.z)-r>b.z)continue
     // Horizontal landings use the actual support of the rotating cell, never the sweep sphere.
     const support=pos.x>=a.x&&pos.x<=b.x&&pos.z>=a.z&&pos.z<=b.z
     if(support&&b.y>top&&b.y<=y0+.02&&pos.y-reach<=b.y+.036){
       if(block.part.solid!==false||insideInlay(block,pos))top=b.y
     }
     if(block.part.solid===false||max(y0,pos.y)+r<a.y||min(y0,pos.y)-r>b.y)continue
     const tx=dx===0?-Infinity:((dx>0?a.x-r:b.x+r)-x0)/dx
     const ty=dy===0?-Infinity:((dy>0?a.y-r:b.y+r)-y0)/dy
     const tz=dz===0?-Infinity:((dz>0?a.z-r:b.z+r)-z0)/dz
     const hit=max(tx,ty,tz)
     if(hit<0||hit>1||hit>=nearest||(hit===ty&&dy<0&&support))continue
     const x=x0+dx*hit,y=y0+dy*hit,z=z0+dz*hit
     if(x<a.x-r-.001||x>b.x+r+.001||y<a.y-r-.001||y>b.y+r+.001||z<a.z-r-.001||z>b.z+r+.001)continue
     normal.set(tx===hit?-Math.sign(dx):0,ty===hit?-Math.sign(dy):0,tz===hit?-Math.sign(dz):0).normalize()
     nearest=hit
   }
   if(nearest<=1){
     pos.set(x0+dx*nearest,y0+dy*nearest,z0+dz*nearest).addScaledVector(normal,.002)
     velocity.addScaledVector(normal,-velocity.dot(normal)*(1+bounce)).multiplyScalar(.78)
   }
   return top
 }
}

const local=new Vector3()
function insideInlay(block:Piece,p:Vector3){
 local.copy(p).applyMatrix4(block.inverse)
 if(block.part.shape==='disc'||block.part.shape==='cylinder')return local.x*local.x+local.z*local.z<=.25
 return abs(local.x)<=.5&&abs(local.z)<=.5
}
