import {Vector3} from 'three'
import {clamp,type Ground,type Piece} from '../ground'
import {footprint} from '../contact'
import {rampOffset} from '../city/pavement'

const {min,max,abs,floor,sqrt}=Math
const pitch=2.5
const key=(x:number,z:number)=>x*2048+z
const bin=(v:number)=>floor(v/pitch)

/** A smaller neighbourhood than the street grid keeps hundreds of
 * fragments from scanning the entire shop on every movement. Mobile
 * members change buckets only on crossing a boundary. */
function neighbourhood(ground:Ground){
 const cells=new Map<number,Piece[]>()
 const moving:{block:Piece;x0:number;x1:number;z0:number;z1:number}[]=[]
 const pad=.64
 const empty:Piece[]=[]
 function insert(block:Piece,x0:number,x1:number,z0:number,z1:number){
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
   const id=key(x,z),bucket=cells.get(id)
   if(bucket)bucket.push(block)
   else cells.set(id,[block])
  }
 }
 for(const block of ground.pieces){
   const {part,box}=block
   if(part.solid===false)continue
   const x0=bin(box.min.x-pad),x1=bin(box.max.x+pad)
   const z0=bin(box.min.z-pad),z1=bin(box.max.z+pad)
   insert(block,x0,x1,z0,z1)
   if(part.motion||part.lift||part.hook||part.automobile||part.carrier!==undefined){
    moving.push({block,x0,x1,z0,z1})
   }
 }
 function update(){
  for(const entry of moving){
   const {block}=entry
   const {box,matrix,hull}=block
   footprint(block.part,matrix,hull)
   const x0=bin(box.min.x-pad),x1=bin(box.max.x+pad)
   const z0=bin(box.min.z-pad),z1=bin(box.max.z+pad)
   if(x0===entry.x0&&x1===entry.x1&&z0===entry.z0&&z1===entry.z1)continue
   for(let x=entry.x0;x<=entry.x1;x++)for(let z=entry.z0;z<=entry.z1;z++){
    const id=key(x,z)
    const bucket=cells.get(id)!
    const index=bucket.indexOf(block)
    if(index>=0){
     bucket[index]=bucket[bucket.length-1]
     bucket.pop()
     if(!bucket.length)cells.delete(id)
    }
   }
   entry.x0=x0;entry.x1=x1;entry.z0=z0;entry.z1=z1
   insert(block,x0,x1,z0,z1)
  }
 }
 function near(pos:Vector3){
  return cells.get(key(bin(pos.x),bin(pos.z)))??empty
 }
 return {near,update}
}

/** Continuous collision in the same oriented footprint used by character
 * motion. Swept centres handle walls and posts. For a landing the lowest
 * point of the actual rotating fragment controls contact with the roof. */
export function contacts(ground:Ground){
 const {near,update}=neighbourhood(ground)
 const normal=new Vector3()
 function trace(id:number,from:Vector3,pos:Vector3,velocity:Vector3,radius:number,reach:number,bounce:number){
   const r=clamp(radius*.26,.012,.144)
   const x0=from.x,y0=from.y,z0=from.z
   const dx=pos.x-x0,dy=pos.y-y0,dz=pos.z-z0
   let top=ground.floor(pos.x,pos.z,pos.y)
   // Include the very same pavement field as the boots. A painted border
   // has no side wall, yet its top may hold a chip a few cm above asphalt.
   if(top===0&&pos.y-reach<.209){
    const seam=ground.surfaceHeight(pos.x,pos.z,0)
    if(seam<=y0+.032&&pos.y-reach<=seam+.041)top=seam
   }
   const list=near(pos)
   let nearest=2
   trace.support=-1
   const loX=min(x0,pos.x)-r,hiX=max(x0,pos.x)+r
   const loZ=min(z0,pos.z)-r,hiZ=max(z0,pos.z)+r
   const loY=min(y0,pos.y)-max(r,reach)-.04,hiY=max(y0,pos.y)+r
   for(let i=0;i<list.length;i++){
     const block=list[i]
     if(block.dead||block.id===id)continue
     const {min:a,max:b}=block.box
     if(hiX<a.x||loX>b.x||hiZ<a.z||loZ>b.z||loY>b.y||hiY<a.y)continue
     const {centerX,centerZ,u,v,across,along,round}=block.hull
     const lx=(x0-centerX)*u+(z0-centerZ)*v,lz=(z0-centerZ)*u-(x0-centerX)*v
     const vx=dx*u+dz*v,vz=dz*u-dx*v
     const ex=lx+vx,ez=lz+vz
     const support=round?ex*ex/(across*across)+ez*ez/(along*along)<=1:
      abs(ex)<=across&&abs(ez)<=along
     if(support&&b.y>top){
       const roof=block.part.rz&&block.part.tread?b.y+rampOffset(block.part,pos.x,pos.z):b.y
       if(roof>top&&roof<=y0+.02&&pos.y-reach<=roof+.036){
        top=roof
        trace.support=block.id
       }
     }
     if(min(y0,pos.y)-r>b.y)continue
     const ty=dy===0?-Infinity:((dy>0?a.y-r:b.y+r)-y0)/dy
     const width=across+r,length=along+r
     let hit:number,nx=0,ny=0,nz=0
     if(round){
       // The side wall of an elliptical post is a quadratic in sweep time.
       const ww=1/(width*width),ll=1/(length*length)
       const qa=vx*vx*ww+vz*vz*ll,qb=lx*vx*ww+lz*vz*ll
       const qc=lx*lx*ww+lz*lz*ll-1
       const discr=qb*qb-qa*qc
       if(discr<0)continue
       const edge=qa>1e-14?(-qb-sqrt(discr))/qa:-Infinity
       hit=max(edge,ty)
       if(hit<0||hit>1||hit>=nearest)continue
       const x=lx+vx*hit,z=lz+vz*hit
       if(hit===ty){
        if((dy<0&&support)||x*x*ww+z*z*ll>1.00001)continue
        ny=-Math.sign(dy)
       }else{
        nx=x*ww;nz=z*ll
       }
     }else{
       const tx=abs(vx)<1e-12?-Infinity:((vx>0?-width:width)-lx)/vx
       const tz=abs(vz)<1e-12?-Infinity:((vz>0?-length:length)-lz)/vz
       hit=max(tx,ty,tz)
       if(hit<0||hit>1||hit>=nearest||(hit===ty&&dy<0&&support))continue
       if(abs(lx+vx*hit)>width+.0001||abs(lz+vz*hit)>length+.0001)continue
       if(hit===tx)nx=-Math.sign(vx)
       if(hit===ty)ny=-Math.sign(dy)
       if(hit===tz)nz=-Math.sign(vz)
     }
     const y=y0+dy*hit
     if(y<a.y-r-.001||y>b.y+r+.001)continue
     normal.set(nx*u-nz*v,ny,nx*v+nz*u).normalize()
     nearest=hit
   }
   if(nearest<=1){
     pos.set(x0+dx*nearest,y0+dy*nearest,z0+dz*nearest).addScaledVector(normal,.002)
     const approaching=velocity.dot(normal)
     if(approaching<0)velocity.addScaledVector(normal,-approaching*(1+bounce)).multiplyScalar(.78)
   }
   return top
 }
 trace.refresh=update
 trace.support=-1
 return trace
}
