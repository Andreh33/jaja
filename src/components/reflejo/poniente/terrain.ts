import {carve,noise} from './relief';
export {wild} from './relief';

export const grid={west:-221.5,north:-169.5,columns:87,rows:331} as const;
const {west,north,columns,rows}=grid;
let heights:Float32Array|undefined;

export function elevationGrid(){
 if(!heights){
  const values=new Float32Array(columns*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++)values[j*columns+i]=carve(west+i,north+j);
  heights=values;
 }
 return heights;
}

// The upper skin is sampled independently of the cave floor. It meets
// the crown of the permanent masonry shell at every perimeter vertex.
export const mantle={west:-208.5,north:-61.5,columns:20,rows:20,base:14.37};
export const overburden=Float32Array.from({length:mantle.columns*mantle.rows},(_,i)=>{
 const u=(i%mantle.columns)/(mantle.columns-1),v=Math.floor(i/mantle.columns)/(mantle.rows-1);
 const edge=Math.max(0,Math.sin(Math.PI*u)*Math.sin(Math.PI*v));
 return mantle.base+edge**.62*(6.9+3.1*v-1.6*u+2.42*noise(u*3.1,v*3.1)+.52*noise(u*11,v*11));
});

function triangle(h:Float32Array,n:number,u:number,v:number){
 const i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,k=j*n+i;
 const b=h[k+1],c=h[k+n];
 return f+g<=1?h[k]*(1-f-g)+b*f+c*g:h[k+n+1]*(f+g-1)+b*(1-g)+c*(1-f);
}

function cover(x:number,z:number){
 const u=x-mantle.west,v=z-mantle.north;
 return u>0&&v>0&&u<mantle.columns-1&&v<mantle.rows-1?triangle(overburden,mantle.columns,u,v):mantle.base;
}

// Same SW–NE diagonal as the index buffer. Bilinear interpolation would
// leave floating soles on convex ridges and sink them in concave gullies.
export function westHeight(x:number,z:number,y=0){
 const u=x-west,v=z-north;
 if(u<=0||v<=0||u>=columns-1||v>=rows-1)return 0;
 const base=triangle(elevationGrid(),columns,u,v);
 if(y<14.08||x< mantle.west||x>mantle.west+19||z<mantle.north||z>mantle.north+19)return base;
 return Math.max(base,cover(x,z));
}

export {westHeight as elevation};

type XYZ={x:number;y:number;z:number};
function crossing(position:number,speed:number){
 if(speed===0)return Infinity;
 return ((speed>0?Math.floor(position)+1:Math.ceil(position)-1)-position)/speed;
}

// Clip the ray, then march only its crossings with X, Z and X+Z grid
// planes. Within each interval the vertical clearance is exactly linear.
function trace(origin:XYZ,dir:XYZ,limit:number,upper:boolean){
 const u=origin.x-west,v=origin.z-north;
 let lo=0,hi=limit;
 function clip(position:number,speed:number,size:number){
  if(speed===0)return position>=0&&position<=size;
  const a=-position/speed,b=(size-position)/speed;
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  return lo<=hi;
 }
 if(!clip(u,dir.x,columns-1)||!clip(v,dir.z,rows-1)||!clip(origin.y,dir.y,52))return Infinity;
 if(upper){
  if(!clip(origin.x-mantle.west,dir.x,19)||!clip(origin.z-mantle.north,dir.z,19)||!clip(origin.y-mantle.base,dir.y,14))return Infinity;
 }
 const sample=upper?cover:westHeight;
 const clearance=(d:number)=>origin.y+d*dir.y-sample(origin.x+d*dir.x,origin.z+d*dir.z);
 let gap=clearance(lo);
 if(gap<=0)return lo;
 const sx=Math.abs(1/dir.x),sz=Math.abs(1/dir.z),sd=Math.abs(1/(dir.x+dir.z));
 let a=lo+crossing(u+lo*dir.x,dir.x),b=lo+crossing(v+lo*dir.z,dir.z);
 let c=lo+crossing(u+v+lo*(dir.x+dir.z),dir.x+dir.z);
 while(lo<hi){
  const next=Math.min(hi,a,b,c);
  if(!Number.isFinite(next))break;
  const end=clearance(next);
  if(end<=0)return lo+(next-lo)*gap/(gap-end);
  if(next===a)a+=sx;
  if(next===b)b+=sz;
  if(next===c)c+=sd;
  gap=end;lo=next;
 }
 return Infinity;
}

export function westRay(origin:XYZ,dir:XYZ,limit:number){
 const terrain=trace(origin,dir,limit,false);
 const stop=Math.min(limit,terrain);
 if(Math.min(origin.x,origin.x+dir.x*stop)>-189.5||Math.min(origin.z,origin.z+dir.z*stop)>-42.5||
    Math.max(origin.z,origin.z+dir.z*stop)<-61.5)return terrain;
 return Math.min(terrain,trace(origin,dir,stop,true));
}
