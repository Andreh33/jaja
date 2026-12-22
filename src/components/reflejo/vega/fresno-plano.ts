import type { Part } from '../city';

export type Pair=[number,number];
// Discontinuous at the projections of the four existing house doors.
// The last passage is shared with the doorway opposite in El Fresno.
export const frontage:Pair[][]=[
  [[3209.45,779.79],[3212.88,780.46],[3216.11,781.13],[3219.05,782.17]],
  [[3224.42,785.24],[3227.15,786.92]],
  [[3229.94,788.63],[3232.774,790.625],[3235.52,793.222],[3237.93,795.925]],
  [[3240.48,798.943],[3242.29,801.34],[3244.21,802.58],[3247.27,802.72],
    [3250.59,802.388],[3253.91,802.056],[3257.23,801.724],[3260.55,801.392],[3263.87,801.06]],
  [[3267.84,800.663],[3270.84,800.363],[3273.92,800.055]],
];
export const leaves:Pair[][]=[
  [[3263.87,801.06],[3263.694,799.305]],
  [[3267.84,800.663],[3267.664,798.908]],
];

export function fresnoSolids():Part[]{
  const parts:Part[]=[];
  function wall([x,z]:Pair,[u,v]:Pair,d:number,h:number){
    parts.push({x:(x+u)*.5,z:(z+v)*.5,ry:Math.atan2(z-v,u-x),
      w:Math.hypot(u-x,v-z),d,h,y:h/2,surface:'stone',color:'#dac5ab',fixed:true});
  }
  for(const run of frontage)for(let k=0;k<run.length;k++){
    const [x,z]=run[k];
    if(k)wall(run[k-1],run[k],.282,2.38);
    const [u,v]=run[k? k-1:1],t=.222/Math.hypot(u-x,v-z);
    wall([x-(u-x)*t,z-(v-z)*t],[x+(u-x)*t,z+(v-z)*t],.453,2.81);
  }
  for(const [a,b] of leaves)wall(a,b,.085,2.201);
  return parts;
}
