import type {VehiclePose} from '../network/types';
import type {VehicleSpec} from './assembly';

// Six local contact zones, 4 bits per zone. The paint condition follows
// the actual panel, independent of world heading or shared geometry.
// +X is the driver's side. Front pair, doors, then rear pair.
export const maxPanels=0xffffff;
export function dent(previous:number,car:VehiclePose,spec:VehicleSpec,point:{x:number;z:number},amount:number){
 if(!(amount>0)||!Number.isFinite(point.x+point.z+amount)||spec.motorcycle||spec.length>8)return previous;
 const c=Math.cos(car.yaw),s=Math.sin(car.yaw),dx=point.x-car.x,dz=point.z-car.z;
 const x=2*(dx*c-dz*s)/spec.width,z=2*(dx*s+dz*c)/spec.length;
 const index=z>.52?0:z<-.52?4:2;
 function add(side:number,scale:number){
  const shift=4*(index+side);
  const old=(previous>>shift)&15;
  const next=Math.min(15,old+Math.round(22*amount*scale));
  previous+=((next-old)<<shift);
 }
 const weight=Math.min(1,Math.max(-1,x*1.72));
 add(0,1-Math.max(0,weight));add(1,1+Math.min(0,weight));
 return previous;
}
export function unpackPanels(code:number,target:{set(x:number,y:number,z:number,w:number):unknown},side:{set(x:number,y:number):unknown}){
 target.set((code&15)/15,((code>>4)&15)/15,((code>>16)&15)/15,((code>>20)&15)/15);
 side.set(((code>>8)&15)/15,((code>>12)&15)/15);
}
