import { BoxGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Ironwork='pickets'|'louver'|'joints'|'comb';

function repeat(count:number,thickness:number,along:'x'|'y'|'z',pitch=0){
  const blades=[];
  const h=along==='y'?thickness:1;
  for(let i=0;i<count;i++){
    const blade=new BoxGeometry(along==='x'?thickness:1,h,along==='z'?thickness:1);
    const center=(i/(count-1)-.5)*(1-thickness);
    if(pitch)blade.rotateX(pitch);
    blade.translate(along==='x'?center:0,along==='y'?center:0,along==='z'?center:0);
    blades.push(blade);
  }
  const geo=mergeGeometries(blades);
  for(const blade of blades)blade.dispose();
  if(pitch){
    geo.computeBoundingBox();
    const box=geo.boundingBox!;
    geo.scale(1,1/(box.max.y-box.min.y),1/(box.max.z-box.min.z));
    geo.computeBoundingBox();
  }
  return geo;
}

/** Narrow bars inside an authored opening. One instanced shape is cheaper
 * than recalculating individual transforms for every tooth when a sash breaks. */
export function ironwork(name:string):BufferGeometry|undefined{
  switch(name){
    case 'pickets':return repeat(8,.021,'x');
    case 'louver':return repeat(10,.073,'y',-.0125);
    case 'joints':return repeat(8,.00153,'z');
    case 'comb':return repeat(5,.093,'z');
  }
}
