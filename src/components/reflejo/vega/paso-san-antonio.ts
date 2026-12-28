import type { Part } from '../city';
import type { Shell } from './data';
import type { Bay } from './fracture';
import type { Batch } from './geometry';

// San Antonio 19, Montijo. The cadastral outline includes the canopy at
// the east corner. The zebra leads under it into the square, with a small
// freestanding pier at the tip. Retain the roof, street door on face 5 and
// all original bay addresses. Jamb positions estimated from the two views.
export const sanAntonio = (row: Shell) =>
  row[4] === 9670 && row[6][28] === 372264 && row[6][30] === 373199;

type Cut = [number,number,number];
const corner = {x:3731.99,z:-591.95};
export const lintel = 2.92, porchFloor = .094;
function edge(x:number,z:number) {
  const dx = x - corner.x, dz = z - corner.z, length = Math.hypot(dx,dz);
  return {
    length,
    at: (m:number) => ({x:corner.x + dx*m/length, z:corner.z + dz*m/length}),
  };
}
const road = edge(3722.64,-597.29), plaza = edge(3707.78,-578.77);
const post = 2.0, inner = road.length - 2.35, exit = 10.4;
const front: Cut = [post - road.length/2, inner - road.length/2, lintel];
const rear: Cut = [plaza.length/2 - exit, plaza.length/2 - post, lintel];
export const porchCut = (face:number) => face === 14 ? front : face === 15 ? rear : undefined;

const shop = {a:road.at(inner), b:plaza.at(exit), u:front[1], v:rear[0]};
const pier = {a:road.at(post), b:plaza.at(post), u:front[0], v:rear[1]};
const slabCorners = [shop.a,shop.b,pier.b,pier.a];
export function underPorch(x:number,z:number) {
  for (let i=0; i<4; i++) {
    const a=slabCorners[i], b=slabCorners[(i+1)%4];
    if ((b.x-a.x)*(z-a.z) > (b.z-a.z)*(x-a.x)) return false;
  }
  return true;
}

// The two returns share their jambs' support. Rebuild the same pieces for
// collisions and rendering after a hit, repair or reload of a damaged tile.
function standing(side:typeof shop, lost?:readonly Bay[]) {
  return !lost?.some(c => c.level === 0 && (c.face === 14 || c.face === 15) &&
    Math.abs(c.along - (c.face === 14 ? side.u : side.v)) <= c.w*.5);
}
export function porchFixtures(lost?:readonly Bay[]) {
  const parts: Part[] = [];
  for (const side of [shop,pier]) {
    if (!standing(side,lost)) continue;
    const {a,b} = side;
    parts.push({
      x:(a.x+b.x)*.5, z:(a.z+b.z)*.5, y:lintel*.5, h:lintel,
      w:Math.hypot(b.x-a.x,b.z-a.z)+.036, d:.158, ry:Math.atan2(a.z-b.z,b.x-a.x),
      surface:'stone', color:'#e4ddcb', fixed:true, group:'vega-casa',
    });
  }
  return parts;
}

// Bake the floor and soffit into the same masked tile as the two lintels.
// The ordinary interior is streamed from the other end of this long block.
export function porch(b:Batch, lost?:readonly Bay[], noRoof=false) {
  const wall = standing(shop,lost), pillar = standing(pier,lost);
  if (noRoof && !wall && !pillar) return;
  function slab(y:number, colour:number, pattern:number) {
    const i = b.pts.length / 3;
    for (const p of slabCorners)
      b.point(p.x,y,p.z,colour,p.x/1.75,p.z/1.75,pattern,.86);
    b.ids.push(i,i+1,i+2,i,i+2,i+3);
  }
  slab(porchFloor,0xcac0ad,1);
  if (!noRoof) slab(lintel,0xeee9df,0);
  if (pillar) b.wall(pier.b.x,pier.b.z,pier.a.x,pier.a.z,0,lintel,0xece7dd);
  if (!wall) return;
  const {a,b:d} = shop;
  b.wall(a.x,a.z,d.x,d.z,0,lintel,0xe4ddcb);
  // Green metal grille and shutter on the public side of the recessed wall.
  const dx = d.x-a.x, dz = d.z-a.z, length = Math.hypot(dx,dz);
  function strip(l:number,r:number,y:number,top:number,depth:number,colour:number) {
    const x = (u:number) => a.x + (u*dx + depth*dz)/length;
    const z = (u:number) => a.z + (u*dz - depth*dx)/length;
    b.wall(x(l),z(l),x(r),z(r),y,top,colour,5,.64,.92);
  }
  for (const [l,r,y] of [[1.05,3.98,.97],[5.35,6.94,.09]]) {
    strip(l,r,y,2.38,.014,0x506850);
    strip(l+.06,r-.06,y+.06,2.32,.024,y<.5 ? 0x384343 : 0xb7b9a8);
    for (let u=l+.19;u<r-.04;u+=.19) strip(u,u+.023,y,2.38,.042,0x315e3d);
    for (let v=y+.24;v<2.34;v+=.24) strip(l,r,v,v+.025,.051,0x426e4b);
  }
}
