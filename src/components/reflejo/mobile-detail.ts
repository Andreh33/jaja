import {BufferAttribute,type InstancedMesh,type PerspectiveCamera} from 'three';
import type {Part} from './city';

export type Detail={mesh:InstancedMesh;full:number;far:number;x:number;y:number;z:number};

// Keep the authored vertices, their colours and the exact near index list.
// The second range collapses little edges around the nearest sample to
// each cell centre. Both passes can then select a range without changing
// any instance slots, shader bindings, collision hulls or material groups.
export function mobileDetail(mesh:InstancedMesh,part:Part):Detail|undefined{
 const geo=mesh.geometry,source=geo.index;
 if(!source||source.count<3*360||source.count*mesh.count<3*3800||
    part.canvas||part.foliage||part.surface==='glass'||part.text||
    geo.drawRange.count!==Infinity||geo.groups.length)return;
 const p=geo.getAttribute('position');
 // Painted castings can have a bright enamel tank, chrome trim and a
 // black frame within one cell. Preserve the boundaries between pigments.
 const pigment=geo.userData.hull?geo.getAttribute('color'):undefined;
 const scale=(pigment?30:24)/Math.max(part.w,part.h,part.d);
 const cells=(length:number)=>Math.max(pigment?10:7,Math.round(length*scale));
 const x=cells(part.w),y=cells(part.h),z=cells(part.d);
 const volume=(x+1)*(y+1)*(z+1);
 const representative=new Uint32Array(volume*(pigment?8:1));
 const cell=new Uint32Array(p.count),score=new Float32Array(p.count);
 for(let i=0;i<p.count;i++){
  const u=(p.getX(i)+.5)*x,v=(p.getY(i)+.5)*y,w=(p.getZ(i)+.5)*z;
  const a=Math.round(u),b=Math.round(v),c=Math.round(w);
  if(a<0||b<0||c<0||a>x||b>y||c>z)return;
  const tint=pigment?(pigment.getX(i)>.21?1:0)+(pigment.getY(i)>.21?2:0)+(pigment.getZ(i)>.21?4:0):0;
  const key=a+(x+1)*(b+(y+1)*c)+volume*tint;
  cell[i]=key;
  score[i]=(a-u)**2+(b-v)**2+(c-w)**2;
  if(!representative[key]||score[i]<score[representative[key]-1])representative[key]=i+1;
 }
 const reduced:number[]=[];
 const index=source.array;
 for(let i=0;i<index.length;i+=3){
  const a=representative[cell[index[i]]]-1;
  const b=representative[cell[index[i+1]]]-1;
  const c=representative[cell[index[i+2]]]-1;
  if(a!==b&&a!==c&&b!==c)reduced.push(a,b,c);
 }
 if(reduced.length<36||reduced.length>index.length*.79)return;
 const ArrayType=index instanceof Uint32Array?Uint32Array:Uint16Array;
 const joined=new ArrayType(index.length+reduced.length);
 joined.set(index);joined.set(reduced,index.length);
 geo.setIndex(new BufferAttribute(joined,1));
 geo.setDrawRange(0,index.length);
 return {mesh,full:index.length,far:reduced.length,x:1/(x*x),y:1/(y*y),z:1/(z*z)};
}

// Only change the whole draw when even the largest projected cell is
// small. The focal length follows aim/zoom, including narrow camera cuts.
export function selectDetail(lots:Detail[],camera:PerspectiveCamera,pixels=1080){
 const eye=camera.position;
 // Use the scene's actual drawing height, independent of CSS and HUD DPI.
 // Bound the change so a temporary low resolution never strips close trim.
 const lens=Math.max(1,camera.projectionMatrix.elements[5])*Math.min(1.25,Math.max(.7,pixels/1080));
 for(const {mesh,full,far,x,y,z} of lots){
  if(!mesh.count)continue;
  const geo=mesh.geometry,coarse=geo.drawRange.start!==0;
  // About two pixels per cell on a 1080p screen, with a 20% dead band.
  const distance=(lens*(coarse?213:266))**2;
  const near=coarse?17**2:21**2;
  const m=mesh.instanceMatrix.array;
  let useFar=true;
  for(let j=0;j<mesh.count*16;j+=16){
   const d=(m[j+12]-eye.x)**2+(m[j+13]-eye.y)**2+(m[j+14]-eye.z)**2;
   const cell=Math.max(
    (m[j]**2+m[j+1]**2+m[j+2]**2)*x,
    (m[j+4]**2+m[j+5]**2+m[j+6]**2)*y,
    (m[j+8]**2+m[j+9]**2+m[j+10]**2)*z,
   );
   if(d<Math.max(near,cell*distance)){useFar=false;break}
  }
  if(coarse!==useFar)geo.setDrawRange(useFar?full:0,useFar?far:full);
 }
}
