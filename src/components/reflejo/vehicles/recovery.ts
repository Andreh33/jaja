import type { Body, Ground } from '../ground';
import type { VehiclePose } from '../network/types';
import { onMap, VERTICAL_LIMIT } from '../network/wire';
import type { Valley } from '../vega/data';
import type { VehicleSpec } from './assembly';
import { vehiclePhysics } from './physics';

export type DeliveryPoint=Pick<VehiclePose,'x'|'y'|'z'|'yaw'>;
export type CarService='deliver'|'lock'|'plate'|'wash';
const {cos,sin,abs,hypot}=Math;

// The slot is optional. Exact slots never spill into a neighbour's garage.
// Roadside service looks ahead of the player and checks the four wheel
// positions, nearby traffic, body clearance and the access side.
export function handover(ground:Ground,body:Body,spec:VehicleSpec,others:Iterable<{x:number;z:number;bus?:boolean}>,slot?:DeliveryPoint){
  const traffic=Array.from(others);
  const physics=vehiclePhysics(ground,spec);
  function trySpot(x:number,z:number,yaw:number,y?:number){
    if(!onMap(x,z)||!Number.isFinite(yaw)||hypot(body.x-x,body.z-z)<2.78)return;
    const floor=ground.surfaceHeight(x,z,ground.floor(x,z,y??body.y));
    if(y===undefined)y=floor;
    if(!Number.isFinite(y)||abs(y)>VERTICAL_LIMIT||abs(y-floor)>.31||ground.inWater(x,z,y))return;
    if(traffic.some(p=>hypot(p.x-x,p.z-z)<(p.bus?8.2:4.85)))return;
    if(!physics.free(x,z,yaw,y))return;
    const s=sin(yaw),c=cos(yaw);
    let access=false;
    for(const side of [1,-1]){
      const ax=x+c*1.72*side,az=z-s*1.72*side;
      if(ground.safe({x:ax,y,z:az},true)&&abs(ground.footHeight(ax,az,y)-y)<.44)access=true;
      for(const end of [-1,1]){
        const wx=x+c*side*spec.track*.5+s*end*spec.wheelbase*.5;
        const wz=z-s*side*spec.track*.5+c*end*spec.wheelbase*.5;
        if(ground.inWater(wx,wz,y)||ground.extension?.blocked(wx,wz,y))return;
      }
    }
    if(access)return {x,y,z,yaw};
  }
  if(slot)return trySpot(slot.x,slot.z,slot.yaw,slot.y);
  for(const distance of [4.6,7.6,11.8,16]){
    for(let i=0;i<12;i++){
      const angle=Math.PI*i/6;
      for(const turn of [0,Math.PI/2]){
        const p=trySpot(body.x+distance*cos(angle),body.z-distance*sin(angle),angle+turn);
        if(p)return p;
      }
    }
  }
}

// Use the same centimetre lines and tile centres as the village road mesh.
// Scan only the nine surrounding cells when the wheel contact moves.
export function offRoad(data:Valley|undefined,ground:Ground,x:number,z:number,y:number){
  if(x<=350)return ground.floorSound(x,z,y)==='earth';
  if(!data||ground.inWater(x,z,y)||y<-.4)return false;
  const i=Math.floor(x/80),j=Math.floor(z/80),a=x*100,b=z*100;
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
    const block=data.tiles[u*1000+v+500];
    if(!block)continue;
    for(const [x0,z0,x1,z1,width] of block[1]){
      const dx=x1-x0,dz=z1-z0;
      const t=Math.max(0,Math.min(1,((a-x0)*dx+(b-z0)*dz)/(dx*dx+dz*dz||1)));
      if((a-x0-t*dx)**2+(b-z0-t*dz)**2<=(width*.5+145)**2)return false;
    }
  }
  return !data.plazas.some(p=>hypot(x-p.at[0],z-p.at[1])<42);
}
