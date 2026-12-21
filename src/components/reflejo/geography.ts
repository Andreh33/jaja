// All dimensions in metres. Loading screens, physics, the tide, the atlas,
// baked textures and the model on the desk use the same reference frame.
export const bounds = {west:-222, east:222, north:-176, south:164} as const;
export const extent = {x:bounds.east-bounds.west,z:bounds.south-bounds.north};
export const basin = {x:96,near:118} as const;
export const canal = { x:59, near:39.7, far:54.7, center:47.2, width:4.4 } as const;
export const quay = (x:number,z:number)=>Math.abs(x)<canal.x && z>canal.near && z<canal.far;
export const bay = (x:number,z:number)=>Math.abs(x)<basin.x && z>basin.near && z<1000;
export const waterAt=(x:number,z:number)=>quay(x,z)||bay(x,z);
export const glOrigin='vec2('+(-bounds.west).toFixed(1)+','+(-bounds.north).toFixed(1)+')';
export const glSize='vec2('+extent.x.toFixed(1)+','+extent.z.toFixed(1)+')';

export type Rect = readonly [west:number,north:number,east:number,south:number];
export const coastline:Rect[]=[
 [bounds.west,bounds.north,bounds.east,canal.near],
 [bounds.west,canal.near,-canal.x,canal.far],
 [canal.x,canal.near,bounds.east,canal.far],
 [bounds.west,canal.far,bounds.east,basin.near],
 [bounds.west,basin.near,-basin.x,bounds.south],
 [basin.x,basin.near,bounds.east,bounds.south]
];
// Subtract real apertures from the earth in plan. A single cut can cross
// several strips. The output has no overlapping faces, including at the lip.
export function carve(strips:readonly Rect[],holes:readonly Rect[]):Rect[]{
 let slabs=[...strips];
 for(const [x0,z0,x1,z1] of holes){
  const next:Rect[]=[];
  for(const slab of slabs){
   const [w,n,e,s]=slab;
   const a=Math.max(x0,w),b=Math.max(z0,n),c=Math.min(x1,e),d=Math.min(z1,s);
   if(a>=c||b>=d){next.push(slab);continue}
   if(n<b)next.push([w,n,e,b]);
   if(s>d)next.push([w,d,e,s]);
   if(a>w)next.push([w,b,a,d]);
   if(e>c)next.push([c,b,e,d]);
  }
  slabs=next;
 }
 return slabs;
}


// Square in front of the council and two satellite entrances. Y is always
// altitude above the quay, never height relative to the closest platform.
export const basement:Rect=[-76,-151,76,-73];
export const portals:Rect[]=[
 [-23,-91,-13,-85],[13,-91,23,-85],
 [-68,-91,-58,-85],[58,-91,68,-85],
];
export const foundation=carve([basement],portals);
export const headland=carve(coastline,[basement]);
export const festivalLevel=-5.4;
export const tunnelLevel=-10.8;
export const bedrock=-12.2;
export const belowCity=(x:number,z:number)=>z<=-73&&z>=-151&&
 (Math.abs(x)<=76||Math.abs(x)<=135&&(Math.abs(z+120.88)<=3.4||Math.abs(z+140.41)<=3.4));
export function mouth(x:number,z:number){
 if(z< -91||z> -85)return false;
 const a=Math.abs(x);
 return a>=13&&a<=23||a>=58&&a<=68;
}
export function underground(x:number,z:number,y:number){
 return belowCity(x,z)&&(y<-.26||mouth(x,z));
}
