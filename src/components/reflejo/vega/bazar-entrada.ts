import type { Part } from '../city';
import { edge,type Shell } from './data';

export const bazarId=7148,parkingId=7150;
export const entradaSala=-3.72;
// Frontage 10 has two separate uses. Keep its drive and cut a second
// pedestrian opening under the arch without moving the jambs of the drive.
export const portalSala=[entradaSala-1.76,entradaSala+1.76,3.18] as const;
export const salaYaw=Math.atan2(16.79,5.82);
const c=Math.cos(salaYaw),s=Math.sin(salaYaw);
export const salaX=3280.71+entradaSala*c,salaZ=-384.095-entradaSala*s;
export function salaLocal(x:number,z:number){
  return {x:(x-salaX)*c-(z-salaZ)*s,z:(x-salaX)*s+(z-salaZ)*c};
}
export function salaWorld(x:number,z:number){
  return {x:salaX+x*c+z*s,z:salaZ-x*s+z*c};
}
type Cut=[number,number,number];
const aisle:Cut=[-2.871,2.871,2.738];
const drive:Cut=[1.525,7.531,3.126];
// Keep the existing primary entrances in the two shells. The new openings
// are independent, including when a fracture reuses portions of the wall.
export function bazarOpening(id:number,face:number):Cut|undefined{
  if(id===bazarId && face===2)return aisle;
  if(id===parkingId && face===10)return drive;
}
export function bazarFront(id?:number,face?:number){
  return id===bazarId || id===parkingId && face===10 || id===7146 && face===4;
}
export const oranges=[
  [3297.936,-406.552],[3293.487,-402.52],[3287.36,-392.47],
  [3284.434,-383.428],[3282.244,-376.662],[3280.61,-371.52],
  [3278.69,-365.78],[3277.08,-360.74],
];
export function bazarSolids():Part[]{
  return oranges.map(([x,z])=>({x,z,y:1.393,w:.304,d:.304,h:2.786,shape:'cylinder',surface:'wood',color:'#755237',fixed:true}));
}

export function aisleFixtures(row:Shell):Part[]{
  const parking=row[4]===parkingId,face=parking?10:2;
  const bounds=bazarOpening(row[4],face);
  if(!bounds)return [];
  const p=edge(row,face,face+1),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const d=parking?11.8:10.344,w=parking?.128:.403,h=parking?3.16:1.885;
  return [-1,1].map(side=>{
    const u=bounds[side<0?0:1]+side*w/2,v=-d*.5-(parking?0:1.163);
    return {x:p.x+c*u+s*v,z:p.z-s*u+c*v,ry:p.yaw,w,d,h,y:.075+h/2,
      surface:parking?'stone':'steel',fixed:true,color:'#b9b2a1'};
  });
}
