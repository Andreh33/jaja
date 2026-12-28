import type { Part } from '../city';
import { cajalLevel, cajalMouth } from './montijo-cajal';

// Plaza de España, ETRS89 29N 706669.19 / 4309308.32. IGN MDT05 gives
// 194 m at the kiosk, the broader grade is applied by the terrain pass.
// Local kerb heights are visual estimates. PNOA MA, Catastro INSPIRE and
// Zarateman (2024), Plaza de España 01/02/04/05, Ayuntamiento 1/2/6.
// Axis of the bandstand, in metres relative to the plaza's unrotated origin.
export type PlanPoint = [number, number];
export const angle = 0.191;
export const bandstandApothem = 4.122;
const c = Math.cos(angle), s = Math.sin(angle);
export const localPoint = (u: number, v: number): PlanPoint => [u*c+v*s, v*c-u*s];
export const gardens = [
  [7.31,15.731,.154,11.13],[-11.82,16.524,.043,8.7],
  [22.282,-11.621,1.514,8.33],[-18.866,-8.633,1.893,6.31]
];
export const paving = {
  halfWidth:20.12, halfDepth:13.99, kerb:.37, dropLength:1.04,
  walk:.072, cobbles:.052, coping:.104, porch:.098,
};
// North bay opposite Ibercaja (M79, Feb 2025). Two treads and a
// shallow landing. Leave the nearby central ramp free of furniture.
export const northBay={u:-4.41,half:1.695,run:.393,landing:1.87,lower:.17,upper:.288};
export function northLevel(u:number,v:number) {
  const d=-v-paving.halfDepth;
  const {half,landing,run,lower,upper}=northBay;
  if(Math.abs(u-northBay.u)>half||d < -landing||d>run*2)return 0;
  if(d<0)return upper+(upper-paving.walk)*d/landing;
  return d<=run?upper:lower;
}
// Perimeter with its own pedestrian paving between shopfronts. The inner
// edge of the porch is flush with the colonnade, below both side openings.
export const perimeter: PlanPoint[] = [
  [-31.37,-9.23],[-24.03,-14.8],[-19.04,-19.57],[-10.94,-22.43],
  [-.19,-25.03],[10.49,-28.29],[23.24,-32.17],[30.57,-27.67],
  [32.29,-7.52],...cajalMouth,[34.48,18.21],[27.8,20.11],[23.68,21.29],
  [14.68,25.78],[4.93,25.59],[-26.28,24.99],[-27.67,15.38],[-30.52,1.06],
];
export const arcade: PlanPoint[] = [
  [-32.2,1.42],[-30.1,1],[-28.72,-.15],[-25.51,15.1],[-28.1,15.5],[-29.13,15.66],
];
export const outerRing = [...perimeter.slice(0,-2),...arcade.slice(1,5).reverse()];
const inside = (p: PlanPoint[], x:number, z:number) => {
  let yes=false;
  for(let i=0,j=p.length-1;i<p.length;j=i++) {
    const [a,b]=p[j], [u,v]=p[i];
    if((b>z)!==(v>z) && x<(a-u)*(z-v)/(b-v)+u) yes=!yes;
  }
  return yes;
};

export function sueloMontijo(x: number, z: number) {
  if(x>28 && x<66 && z> -18 && z<2) {
    const access=cajalLevel(x,z);
    if(access)return access;
  }
  if(x < -32.2 || x > 34.48 || z < -32.17 || z > 25.78)return 0;
  if(x < -25 && inside(arcade,x,z))return paving.porch;
  const px=x*c-z*s,pz=z*c+x*s;
  if (pz < -12 && px < 0) {
    const t=northLevel(px,pz);
    if(t) return t;
  }
  const u=Math.abs(px), v=Math.abs(pz);
  const a=u-paving.halfWidth, b=v-paving.halfDepth;
  if(a<=0 && b<=0)return paving.walk;
  const edge=Math.max(a,b);
  if(edge<=paving.kerb+paving.dropLength) {
    const along=a>b?v:u;
    if(along<1.6) return paving.walk-(paving.walk-paving.cobbles)*edge/(paving.kerb+paving.dropLength);
    if(edge<=paving.kerb)return paving.coping;
  }
  return inside(outerRing,x,z)?paving.cobbles:0;
}

export function murosMontijo(x: number, z: number): Part[] {
  const walls: Part[]=[];
  const solid=(u:number,v:number,ry:number,w:number,d:number,h:number)=>{
    walls.push({x:x+u,z:z+v,y:h/2,w,d,h,ry,color:'#c3b7a4',surface:'stone',fixed:true});
  };
  for (const [u,v,yaw,w] of gardens)solid(u,v,yaw,w,.678,.894);
  // The municipal door sits one shallow stone tread above the porch.
  const yaw=Math.atan2(14.32,-2.85);
  solid(-29.095-.82*Math.cos(yaw)-1.13*Math.sin(yaw),8.22+.82*Math.sin(yaw)-1.13*Math.cos(yaw),yaw,1.91,.36,.199);
  for (let i=0;i<8;i++){
    const yaw=angle+i*Math.PI/4;
    const opening=i===2||i===6;
    for(const offset of opening?[-1.26,1.26]:[0]) {
      const u=Math.cos(yaw)*offset+Math.sin(yaw)*4.055;
      const v=Math.cos(yaw)*4.055-Math.sin(yaw)*offset;
      solid(u,v,yaw,opening?.88:3.37,.072,1.746);
    }
  }
  return walls;
}
