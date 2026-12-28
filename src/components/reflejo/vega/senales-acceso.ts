import { edge, type Shell } from './data';
import type { Bay } from './fracture';
import type { Batch } from './geometry';

// These signs concern vehicles approaching one mouth of a shared street.
// Neither a no-entry sign nor a cul-de-sac bars a pedestrian from crossing.
// Locate each bracket on its actual wall so damage to that bay removes it.
type Mark = 'entry' | 'deadEnd' | 'stop';
type Site = [face:number, vertexX:number, along:number, direction:1|-1, mark:Mark];
const sites: Record<number,Site> = {
  17080: [2,283156,-5.95,-1,'entry'], // Luis Braille from José Manuel Carrasco
  15474: [3,265127,2.25,1,'entry'],   // Pintor Rosales from Nueva
  9198: [2,349694,4.65,1,'deadEnd'],  // parking side of Bravo Murillo
  8665: [7,349881,0,1,'entry'],       // Ibáñez Marín, looking west
  9854: [1,355984,-11.63,1,'stop'],   // Huerta de los Frailes at Ramón y Cajal
};

export function accessSign(b:Batch,row:Shell,lost?:readonly Bay[]) {
  const site = sites[row[4]];
  if (!site) return;
  const [i,vertexX,at,dir,mark] = site;
  const y=2.44;
  if (row[6][i*2]!==vertexX || row[0]<290 ||
      lost?.some(c=>c.face===i && Math.abs(c.along-at)<c.w*.5+.09 && Math.abs(c.y-y)<c.h*.5+.19)) return;
  const f=edge(row,i,(i+1)%row[5][0]), c=Math.cos(f.yaw), s=Math.sin(f.yaw);
  const ox=f.x+c*at, oz=f.z-s*at;
  const metal=0x797e80, white=0xf5f3e7, red=0xc72929, blue=0x175fa1;
  // Two short zinc straps keep the footway clear of additional poles.
  for (const h of [y-.11,y+.11]) {
    const x=ox-.04*dir*c, z=oz+.04*dir*s;
    b.wall(x,z,x+s*.59,z+c*.59,h-.022,h+.022,metal,16);
  }
  const x=ox+.54*s, z=oz+.54*c;
  const nx=c*dir, nz=-s*dir;
  function point(u:number,v:number,depth:number,colour:number) {
    b.point(x+nz*u+nx*depth,y+v,z-nx*u+nz*depth,colour,u,v,16);
  }
  function bar(u:number,v:number,w:number,h:number,colour:number,depth=.009) {
    const j=b.pts.length/3;
    point(u-w/2,v-h/2,depth,colour);
    point(u+w/2,v-h/2,depth,colour);
    point(u+w/2,v+h/2,depth,colour);
    point(u-w/2,v+h/2,depth,colour);
    b.ids.push(j,j+1,j+2,j,j+2,j+3);
  }
  // Front, narrow rolled edge and plain reverse. Build on the existing
  // street batch without textures, another material or an extra draw.
  const n=mark==='entry'?24:mark==='stop'?8:4;
  const radius=mark==='entry'?.305:mark==='stop'?.351:.413;
  const colour=mark==='deadEnd'?blue:red, first=b.pts.length/3;
  for (let k=0;k<n;k++) {
    const a=2*Math.PI*(k+.5)/n,u=radius*Math.cos(a),v=radius*Math.sin(a);
    point(u,v,-.033,metal);
    point(u,v,0,white);
    point(u*.913,v*.913,0,white);
    point(u*.913,v*.913,0,colour);
    const j=first+4*k, m=first+4*((k+1)%n);
    b.ids.push(j,m,m+1,j,m+1,j+1,j+1,m+1,m+2,j+1,m+2,j+2);
    if (k>0 && k+1<n) b.ids.push(first,m,j,first+3,j+3,m+3);
  }
  if (mark==='entry') {
    bar(0,0,.395,.092,white);
    // The small plate over Luis Braille is visible but the exception
    // cannot be read with confidence. Do not invent its wording.
    if (row[4]===17080) {
      bar(0,.304,.041,.09,metal,-.025);
      bar(0,.387,.435,.145,white,0);
    }
  } else if (mark==='deadEnd') {
    bar(0,-.045,.078,.289,white);
    bar(0,.119,.282,.112,white);
    bar(0,.119,.25,.085,red,.015);
  } else {
    // Stencil the four block letters in face coordinates.
    for (const [u,v,w,h] of [
      [-15,6,8,2],[-15,0,8,2],[-15,-6,8,2],[-18,3,2,4],[-12,-3,2,4],
      [-5,6,8,2],[-5,-1,2,12],
      [5,6,8,2],[5,-6,8,2],[2,0,2,10],[8,0,2,10],
      [15,6,8,2],[15,0,8,2],[12,3,2,4],[12,-4,2,6],[18,3,2,4],
    ]) bar(u*.011,v*.011,w*.011,h*.011,white);
  }
}
