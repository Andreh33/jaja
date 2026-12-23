import {measures} from './interior'
import {bikeAxle,bikeEye,bikeRadius,bikeSteering} from './motorcycles'
import {Euler,MathUtils,Matrix4,Quaternion,Vector3} from 'three'
import type {Ground,Piece} from '../ground'
import type {VehiclePose} from '../network/types'

export type VehicleSpec={
 width:number;length:number;height:number;wheelbase:number;track:number;radius:number;steering:number;rest:VehiclePose;motorcycle?:boolean
 handling?:{pull:number;cornering:number;braking:number;awd?:boolean}
}
export type Seat={x:number;y:number;z:number;yaw:number}
export type ApplyPart=(part:Piece,matrix:Matrix4)=>void

type Mount={piece:Piece;local:Matrix4;world:Matrix4;wheel?:Vector3;fixed?:boolean;rim?:Matrix4}
export function helmAngle(steer:number){return MathUtils.clamp(steer,-1,1)*1.72}
type Car={spec:VehicleSpec;seat:Seat;parts:Mount[]}

const unit=new Vector3(1,1,1)

/** The eyes and the steering hub have separate positions. Positive Z
 * faces the bonnet; the cabin's left seat is positive X in this basis. */
function driverSeat(model:NonNullable<Piece['part']['automobile']>):Seat{
 if(model==='motorcycle')return bikeEye
 const d=measures(model)
 return {x:d.side,y:d.eye,z:d.head,yaw:Math.PI}
}

/** Capture the authored rest matrices once. Subsequent poses use rigid
 * local-to-world composition, never the previous frame, even after long
 * sessions or a remote correction. The centre of the footprint is the
 * origin, with Y on the road and positive Z facing the bonnet. */
export function assembly(ground:Pick<Ground,'pieces'>){
 const cars=new Map<number,Car>()
 const parts=new Map<number,Piece[]>()
 for(const piece of ground.pieces){
  const owner=piece.part.automobile?piece.id:piece.part.carrier
  if(owner===undefined)continue
  if(!parts.has(owner))parts.set(owner,[])
  parts.get(owner)!.push(piece)
 }
 const v=new Vector3(),q=new Quaternion(),a=new Euler()
 for(const [id,members] of parts){
  const chassis=ground.pieces[id]
  const model=chassis?.part.automobile
  if(!model)continue
  const bike=model==='motorcycle'
  const tyres=members.filter(o=>o.part.shape===(bike?'moto-wheel':'tyre'))
  if(!tyres.length)continue
  const {x,z,ry:yaw=0}=chassis.part
  const radius=tyres[0].part.w*.5
  const y=tyres[0].part.y-radius
  const rest={id,x,y,z,yaw,speed:0,steer:0,lights:0}
  const inverse=new Matrix4().makeRotationY(yaw).setPosition(x,y,z).invert()
  const mounts:Mount[]=[]
  let rear=Infinity,front=-Infinity,right=Infinity,left=-Infinity,height=0
  for(const piece of members){
   const local=new Matrix4().multiplyMatrices(inverse,piece.matrix)
   const mount:Mount={piece,local,world:new Matrix4()}
   mount.fixed=piece.part.shape?.startsWith('caliper-')
   if(piece.part.shape==='tyre'||piece.part.shape==='moto-wheel'||piece.part.shape==='alloy'||mount.fixed){
    const center=v.setFromMatrixPosition(local)
    mount.wheel=center.clone()
    left=Math.max(left,center.x);right=Math.min(right,center.x)
    front=Math.max(front,center.z);rear=Math.min(rear,center.z)
    local.setPosition(0,0,0)
   }
   if(piece.part.shape?.startsWith('helm-')){
    // Strip out nonuniform socket dimensions *before* rotating the rim.
    // The local Z axis passes through the centre of its horn button.
    const {w,h,d}=piece.part
    mount.rim=local.clone().scale(v.set(1/w,1/h,1/d))
    local.makeScale(w,h,d)
   }
   height=Math.max(height,piece.box.max.y-y)
   mounts.push(mount)
  }
  const width=model==='kuga'?1.854:model==='school'?1.799:1.794
  const length=model==='kuga'?4.674:model==='school'?4.312:4.22
  const spec=bike?
   {width:chassis.part.w,length:chassis.part.d,height:1.72,wheelbase:front-rear,track:0,radius,steering:bikeSteering,rest,motorcycle:true}:
   {width,length,height,wheelbase:front-rear,track:left-right,radius,steering:.552,rest}
  cars.set(id,{spec,seat:driverSeat(model),parts:mounts})
 }
 const root=new Matrix4(),axle=new Matrix4(),fork=new Matrix4()
 // The fork pivots about the raked head tube through the front axle.
 const rake=new Vector3(0,1,-.39).normalize(),hub=new Vector3(0,bikeRadius,bikeAxle)
 function car(id:number){
  const item=cars.get(id)
  if(!item)throw new RangeError('Chasis desconocido '+id)
  return item
 }
 return {
  spec(id:number){return car(id).spec},
  seat(id:number){return car(id).seat},
  /** Angles in radians. A positive steering command turns right, pitch
   * lowers the bonnet and roll lowers the passenger side. Each callback
   * receives one persistent matrix per part, valid until the next pose. */
  pose(value:VehiclePose,pitch:number,roll:number,spin:number,update:ApplyPart,rearSpin=spin,suspension?:readonly number[],flat=false){
   const {spec,parts}=car(value.id)
   q.setFromEuler(a.set(pitch,value.yaw,roll,'YXZ'))
   root.compose(v.set(value.x,value.y,value.z),q,unit)
   // Ackermann geometry: the tyre inside the bend steers more sharply.
   const tangent=Math.tan(-MathUtils.clamp(value.steer,-1,1)*spec.steering)
   if(spec.motorcycle){
    q.setFromAxisAngle(rake,Math.atan(tangent))
    v.copy(hub).applyQuaternion(q).negate().add(hub)
    fork.compose(v,q,unit)
   }
   for(const {piece,local,world,wheel,fixed,rim} of parts){
    if(wheel){
     const angle=wheel.z>0&&!spec.motorcycle?Math.atan2(tangent*spec.wheelbase,spec.wheelbase-wheel.x*tangent):0
     q.setFromEuler(a.set(fixed?0:wheel.z<0?rearSpin:spin,angle,0,'YXZ'))
     const stroke=suspension?.[(wheel.z>0?2:0)+(wheel.x>0?1:0)]??0
     const burst=flat&&wheel.z<0&&!spec.motorcycle
     axle.compose(v.set(wheel.x,wheel.y+stroke-(burst?.18*spec.radius:0),wheel.z),q,unit)
     if(burst&&piece.part.shape==='tyre')axle.scale(v.set(1.19,.82,.82))
     if(spec.motorcycle&&wheel.z>0)axle.premultiply(fork)
     world.multiplyMatrices(root,axle).multiply(local)
    }else if(piece.part.shape==='moto-fork'){
     world.multiplyMatrices(root,fork).multiply(local)
    }else if(rim){
     axle.makeRotationZ(helmAngle(value.steer))
     world.multiplyMatrices(root,rim).multiply(axle).multiply(local)
    }else{
     world.multiplyMatrices(root,local)
    }
    update(piece,world)
   }
  }
 }
}
