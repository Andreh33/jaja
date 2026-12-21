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
  if(lamp.surface!=='light'||y<.56||y>18||lamp.carrier!==undefined||anchor.part.carrier!==undefined||anchor.part.automobile)return;
  // Track heads, ceiling strips and pendant lamps have different distribution.
  const ceiling=h<.085&&Math.max(w,d)>.097;
  const single=anchor.part===lamp;
  const garland=Math.max(w,d,h)<.093;
  const line=Math.max(w,d)>1.05&&h<.12;
  const small=Math.max(w,d,h)<.25;
  const output=garland?.092:line?.73:single?.885:ceiling?.637:small?.179:.357;
  const power=output*clamp(1.09-Math.max(0,y-5.8)*.081,.26,1);
  const reach=garland?3.07:ceiling?6.54:single?7.53:5.1;
  const axis=down.clone().applyEuler(new T.Euler(rx,ry,rz));
  if(!ceiling)axis.multiplyScalar(.31);
  const position=new T.Vector3(x,y,z).addScaledVector(axis,ceiling?.14:.41);
  const tint=garland?0xffab5a:line?0xffefd3:ceiling?0xffd69a:single?0xffbc6c:0xffc782;
  const kelvin=new T.Color(tint);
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
 const sources=bulbs(ground);
 const sampling=1;
 const w=Math.ceil((bounds.east-bounds.west)*sampling);
 const h=Math.ceil((bounds.south-bounds.north)*sampling);
 const levels=11;
 const data=new Uint8Array(w*h*levels*4);
 const volume=new T.Data3DTexture(data,w,h,levels);
 volume.minFilter=volume.magFilter=T.LinearFilter;
 volume.unpackAlignment=1;
 volume.name='Luz indirecta de escaparates';
 volume.needsUpdate=true;
 const lit=new Uint8Array(sources.length);
 const metric=new T.Vector3(1/(w/sampling),1/(h/sampling),1/levels);
 const offset=new T.Vector3(-bounds.west,-bounds.north,.5);
 const uniforms={irradianceField:{value:volume},fieldBias:{value:offset},fieldFactor:{value:metric}};
 let revision=-1,bakeTime=-1;
 function bake(){
  data.fill(0);
  for(let i=0;i<sources.length;i++){
   const {position,axis,power,reach,kelvin,anchor}=sources[i];
   lit[i]=anchor.dead?0:1;
   if(!lit[i])continue;
   const cx=(position.x-bounds.west)*sampling-.5;
   const cz=(position.z-bounds.north)*sampling-.5;
   const cy=position.y;
   const x0=Math.max(0,Math.floor(cx-reach*sampling)),x1=Math.min(w,Math.ceil(cx+reach*sampling)+1);
   const z0=Math.max(0,Math.floor(cz-reach*sampling)),z1=Math.min(h,Math.ceil(cz+reach*sampling)+1);
   const y0=Math.max(0,Math.floor(cy-reach)),y1=Math.min(levels,Math.ceil(cy+reach)+1);
   const reach2=reach*reach;
   for(let y=y0;y<y1;y++){
    const dy=y-cy;
    for(let z=z0;z<z1;z++){
     const dz=(z-cz)/sampling;
     const row=(y*h+z)*w;
     for(let x=x0;x<x1;x++){
      const dx=(x-cx)/sampling;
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
  volume.needsUpdate=true;
 }
 function update(seconds:number){
  if(ground.revision===revision||seconds-bakeTime<.18)return;
  const old=revision;
  revision=ground.revision;
  if(old>=0&&!sources.some((s,i)=>lit[i]===Number(s.anchor.dead)))return;
  bakeTime=seconds;bake();
 }
 return {uniforms,update,dispose(){volume.dispose()}};
}
