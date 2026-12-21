import * as T from 'three';
import type {Ground} from './ground';
import {bounds,extent} from './geography';

export type Patch={x:number;z:number;w:number;h:number};
type Send=(where:Patch,renderer?:T.WebGLRenderer)=>void;

// Independent consumers share the world's journal. No per-frame map scan.
// Group changes in adjacent districts into small texture uploads, keeping
// CPU work bounded even when a whole row of shops collapses.
export function bakeTiles(ground:Ground,resolution:number){
 const width=Math.ceil(extent.x*resolution),height=Math.ceil(extent.z*resolution);
 const size=Math.round(resolution*12);
 const nx=Math.ceil(width/size),nz=Math.ceil(height/size);
 const ids:Array<number[]|undefined>=new Array(ground.pieces.length);
 const lots=Array.from({length:nx*nz},(_,idx)=>{
  const x=(idx%nx)*size,z=Math.floor(idx/nx)*size;
  return {x,z,w:Math.min(size,width-x),h:Math.min(size,height-z),sources:[] as number[]};
 });
 const dirty=new Set<number>();
 let revision=-1;
 function register(owner:number,index:number,w:number,n:number,e:number,s:number){
  const u=Math.max(0,Math.floor(w/size)),v=Math.max(0,Math.floor(n/size));
  const l=Math.min(nx,Math.ceil(e/size)),r=Math.min(nz,Math.ceil(s/size));
  const bucket=ids[owner]??(ids[owner]=[]);
  for(let j=v;j<r;j++)for(let i=u;i<l;i++){
   const k=i+j*nx;
   lots[k].sources.push(index);
   bucket.push(k);
  }
 }
 function hit(id:number){
  const affected=ids[id];
  if(affected)for(const k of affected)dirty.add(k);
 }
 function update(draw:(box:Patch,sources:number[])=>void,send:Send,renderer?:T.WebGLRenderer,limit=6){
  if(ground.revision!==revision){
   if(!ground.since(revision,hit)){
    dirty.clear();
    for(let i=0;i<lots.length;i++)if(lots[i].sources.length)dirty.add(i);
    limit=Infinity;
   }
   revision=ground.revision;
  }
  if(!dirty.size)return 0;
  let n=0;
  for(const k of dirty){
   const b=lots[k];
   dirty.delete(k);draw(b,b.sources);
   if(limit!==Infinity)send(b,renderer);
   if(++n>=limit)break;
  }
  if(limit===Infinity)send({x:0,z:0,w:width,h:height});
  return n;
 }
 return {width,height,register,update,get pending(){return dirty.size},
  u:(x:number)=>(x-bounds.west)*resolution,v:(z:number)=>(z-bounds.north)*resolution};
}

// A CPU-only shadow of the texture gives WebGL an explicit source.
// GL_UNPACK_ROW_LENGTH and UNPACK_SKIP_PIXELS read the exact dirty region.
// No readback from the framebuffer or copy of the remaining rows.
export function regionUpload(target:T.DataTexture|T.Data3DTexture){
 const volume=target instanceof T.Data3DTexture;
 const src=volume?new T.Data3DTexture():new T.DataTexture();
 src.image=target.image;
 src.format=target.format;
 src.type=target.type;
 const patch=new T.Box3(),origin=new T.Vector3();
 const depth=volume?target.image.depth:1;
 return {
  // First transfer primes the GPU's unpack state during the loading view.
  // Some drivers synchronously query all five pixel-store settings here.
  // Uploading one unchanged texel per slice also validates allocation.
  prime(renderer:T.WebGLRenderer){
   if(!target.version)return;
   patch.min.set(0,0,0);patch.max.set(1,1,1);
   origin.set(0,0,0);
   renderer.copyTextureToTexture(src,target,patch,origin);
  },
  send({x,z,w,h}:Patch,renderer?:T.WebGLRenderer){
   if(!renderer||!target.version){
    target.needsUpdate=true;
    return;
   }
   patch.min.set(x,z,0);patch.max.set(x+w,z+h,depth);
   origin.set(x,z,0);
   renderer.copyTextureToTexture(src,target,patch,origin);
  },
  dispose(){src.dispose();target.dispose()}
 };
}
