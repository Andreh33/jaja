import type { Yard } from './puebla';
import type { Pair } from './parques-plano';
import { surface } from './parques-relieve';

// Align long faces to the shader's world-space height grid, even when the
// street or the whole group is rotated. Return local positions for batching.
export function pavingFace(ring:Pair[], origin:Pair, yaw:number, step=5) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const points:Pair[]=ring.map(([x,z])=>[x*c+z*s,z*c-x*s]);
  return surface(points,origin,step).rotateY(-yaw);
}

export function inlay(f:Yard, ring:Pair[], origin:Pair, yaw:number,
  y:number, color:number, coat:number, step=5) {
  const geo=pavingFace(ring,origin,yaw,step);
  const p=geo.attributes.position,first=f.pos.length/3;
  f.ink.setHex(color);
  for(let i=0;i<p.count;i++){
    f.pos.push(p.getX(i),y,p.getZ(i));
    f.normal.push(0,1,0);
    f.tone.push(f.ink.r,f.ink.g,f.ink.b);
    f.material.push(coat);
  }
  for(const id of geo.index!.array)f.ids.push(first+id);
  geo.dispose();
}
