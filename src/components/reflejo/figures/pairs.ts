import {Vector3} from 'three'

type Body={
 pos:Vector3
 v:Vector3
 spin:Vector3
 extent:number
 half:number
 inverseMass:number
 rolling:boolean
 sleep:number
 age:number
 wet:boolean
}

/**
 * Broad phase on the street plane. Insert centers once per physics step and walk only the nine
 * adjacent columns. A fragment responds to collisions according to the mass of its neighbour.
 * Flat pieces use the road as a constraint once they land instead of catapulting one another.
 */
export function pairs(capacity:number){
 const heads=new Int16Array(1024)
 const next=new Int16Array(capacity)
 const items:Body[]=[]
 const unit=.92
 const id=(x:number,z:number)=>((x*73856093)^(z*19349663))&1023
 const {floor,abs,min,max,sqrt}=Math
 const normal=new Vector3(),velocity=new Vector3(),turn=new Vector3()
 let n=0
 function clear(){heads.fill(-1);n=0}
 function add(p:Body){
  if(p.age<.09||p.wet||p.extent<.026)return
  const x=floor(p.pos.x/unit),z=floor(p.pos.z/unit)
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    let k=heads[id(i,j)]
    while(k!==-1){
      const other=items[k]
      k=next[k]
      if(p.sleep>.22&&other.sleep>.22)continue
      if(floor(other.pos.x/unit)!==i||floor(other.pos.z/unit)!==j)continue
      const threshold=p.extent+other.extent
      const flat=p.rolling&&other.rolling
      if(abs(p.pos.y-other.pos.y)>(flat?p.half+other.half:threshold))continue
      normal.copy(p.pos).sub(other.pos)
      if(flat)normal.y=0
      const squared=normal.lengthSq()
      if(squared>=threshold*threshold||squared<1e-8)continue
      const distance=sqrt(squared)
      normal.divideScalar(distance)
      const speed=velocity.copy(p.v).sub(other.v).dot(normal)
      if(speed>0)continue
      const left=p.sleep>.22?0:p.inverseMass
      const right=other.sleep>.22?0:other.inverseMass
      const split=left/max(left+right,1e-6)
      const restitution=flat?.045:.28
      const impulse=min(13,-speed*(1+restitution))
      const correction=min(.06,(threshold-distance)*.37)
      if(left>0){
        p.v.addScaledVector(normal,impulse*split)
        p.pos.addScaledVector(normal,correction*split)
      }
      if(right>0){
        other.v.addScaledVector(normal,-impulse*(1-split))
        other.pos.addScaledVector(normal,-correction*(1-split))
      }
      if(!flat&&speed<-.8){
        turn.crossVectors(normal,velocity)
        if(left>0)p.spin.multiplyScalar(.94).addScaledVector(turn,split*.47)
        if(right>0)other.spin.multiplyScalar(.94).addScaledVector(turn,-(1-split)*.47)
      }
    }
  }
  const bucket=id(x,z)
  next[n]=heads[bucket]
  items[n]=p
  heads[bucket]=n++
 }
 return {add,clear}
}
