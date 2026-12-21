import {westHeight} from './poniente/terrain';
import {bakeTiles,regionUpload,type Patch} from './bake';
import * as T from 'three';
import type {Part} from './city';
import {bounds,clamp,type Ground,type Piece} from './ground';

type Source={
 anchor:Piece;lamp:Part;position:T.Vector3;
 axis:T.Vector3;power:number;reach:number;kelvin:T.Color;
};

export function bulbs(ground:Ground){
 const active:Source[]=[];
 const down=new T.Vector3(0,-1,0);
 function add(anchor:Piece,lamp:Part){
  const {x,y,z,rx=0,ry=0,rz=0,w,h,d}=lamp;
  if(lamp.surface!=='light'||lamp.carrier!==undefined||anchor.part.carrier!==undefined||anchor.part.automobile)return;
  const localY=x < -135.2?y-westHeight(x,z,y):y;
  if((localY<.56&&localY>-.58)||localY>18)return;
  // Track heads, ceiling strips and pendant lamps have different distribution.
  const ceiling=h<.085&&Math.max(w,d)>.097;
  const single=anchor.part===lamp;
  const garland=Math.max(w,d,h)<.093;
  const line=Math.max(w,d)>1.05&&h<.12;
  const small=Math.max(w,d,h)<.25;
  const output=garland?.092:line?.73:single?.885:ceiling?.637:small?.179:.357;
  const power=output*clamp(1.09-Math.max(0,localY-5.8)*.081,.26,1);
  const reach=garland?3.07:ceiling?6.54:single?7.53:5.1;
  const axis=down.clone().applyEuler(new T.Euler(rx,ry,rz));
  if(!ceiling)axis.multiplyScalar(.31);
  const position=new T.Vector3(x,y,z).addScaledVector(axis,ceiling?.14:.41);
  const tint=garland?0xffab5a:line?0xffefd3:ceiling?0xffd69a:single?0xffbc6c:0xffc782;
  const kelvin=y<-.58?new T.Color(lamp.color).lerp(new T.Color(0xffe6c6),.156):new T.Color(tint);
  active.push({anchor,lamp,position,axis,power,reach,kelvin});
 }
 for(const o of ground.pieces){
  add(o,o.part);
  for(const p of o.part.extra??[])add(o,p);
 }
 return active;
}

// Radiance volume in metres, reconstructed by trilinear filtering. Low
// spatial frequencies only. Nearby fixtures still have specular highlights
// from real lights. Removing a physical mount removes all its bulbs together.
export function radiance(ground:Ground){
 const grid=bakeTiles(ground,1);
 const {width:w,height:h}=grid;
 const zero=12;
 const levels=zero+11;
 const data=new Uint8Array(w*h*levels*4);
 const volume=new T.Data3DTexture(data,w,h,levels);
 volume.minFilter=volume.magFilter=T.LinearFilter;
 volume.unpackAlignment=1;
 volume.name='Luz indirecta por manzana';
 const upload=regionUpload(volume);
 const metric=new T.Vector3(1/w,1/h,1/levels);
 const offset=new T.Vector3(-bounds.west,-bounds.north,zero+.5);
 const uniforms={irradianceField:{value:volume},fieldBias:{value:offset},fieldFactor:{value:metric}};
 const sources=bulbs(ground).filter(source=>source.position.y<=18).map(({position,axis,power,reach,kelvin,anchor},index)=>{
  const cx=grid.u(position.x)-.5,cz=grid.v(position.z)-.5,cy=position.y+zero;
  const x0=Math.floor(cx-reach),x1=Math.ceil(cx+reach)+1;
  const z0=Math.floor(cz-reach),z1=Math.ceil(cz+reach)+1;
  const sub=position.y<-.12;
  const y0=Math.max(sub?0:zero,Math.floor(cy-reach));
  const y1=Math.min(sub?zero:levels,Math.ceil(cy+reach)+1);
  grid.register(anchor.id,index,x0,z0,x1,z1);
  return {cx,cz,cy,x0,x1,z0,z1,y0,y1,axis,power,reach2:reach*reach,kelvin,anchor};
 });
 function bake(patch:Patch,indices:number[]){
  const left=patch.x,top=patch.z,right=left+patch.w,bottom=top+patch.h;
  for(let y=0;y<levels;y++)for(let z=top;z<bottom;z++){
   const row=(y*h+z)*w;
   data.fill(0,4*(row+left),4*(row+right));
  }
  for(const index of indices){
   const src=sources[index];
   const {cx,cy,cz,axis,power,reach2,kelvin,anchor,y0,y1}=src;
   if(anchor.dead)continue;
   const x0=Math.max(src.x0,left),x1=Math.min(src.x1,right);
   const z0=Math.max(src.z0,top),z1=Math.min(src.z1,bottom);
   for(let y=y0;y<y1;y++){
    const dy=y-cy;
    for(let z=z0;z<z1;z++){
     const dz=z-cz;
     const row=(y*h+z)*w;
     for(let x=x0;x<x1;x++){
      const dx=x-cx;
      const d2=dy*dy+dz*dz+dx*dx;
      if(d2>=reach2)continue;
      const dist=Math.sqrt(d2+.114);
      const beam=(axis.x*dx+axis.y*dy+axis.z*dz)/dist;
      const cone=axis.y<-.46?.154+.83*Math.max(0,beam)**3:.716+.55*beam;
      const fade=1-d2/reach2;
      const light=power*(224*cone+26)*fade*fade/(1+d2*.307);
      const slot=(row+x)*4;
      data[slot]=Math.min(255,data[slot]+light*kelvin.r+.5);
      data[slot+1]=Math.min(255,data[slot+1]+light*kelvin.g+.5);
      data[slot+2]=Math.min(255,data[slot+2]+light*kelvin.b+.5);
      data[slot+3]=Math.min(255,data[slot+3]+light*.43+.5);
     }
    }
   }
  }
 }
 function update(renderer?:T.WebGLRenderer){return grid.update(bake,upload.send,renderer,4)}
 return {uniforms,update,prime:upload.prime,dispose:upload.dispose};
}
