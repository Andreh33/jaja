import type {Part} from './city';
import {clamp} from './ground';

// Pooling follows a low-frequency depression in the paving and small cuts in
// the aggregate. Generate a periodic height field once and use exactly that
// same field under the player's shoe and on the GPU. Units are metres.
export const period=27.91;
export const side=512;
function octave(frequency:number,seed:number){
 const points=new Float32Array(frequency*frequency);
 for(let i=0;i<points.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  points[i]=seed/4294967296-.5;
 }
 return function sample(x:number,z:number){
  const u=x*frequency,v=z*frequency;
  const x0=Math.floor(u),z0=Math.floor(v);
  const x1=(x0+1)%frequency,z1=(z0+1)%frequency;
  const a=u-x0,b=v-z0;
  const fx=a*a*(3-2*a),fz=b*b*(3-2*b);
  return ((1-fx)*points[z0*frequency+x0]+fx*points[z0*frequency+x1])*(1-fz)+
   ((1-fx)*points[z1*frequency+x0]+fx*points[z1*frequency+x1])*fz;
 };
}
export function catchment(){
 const a=octave(9,634),b=octave(18,7028),c=octave(43,42068),d=octave(98,408),e=octave(197,771);
 const warp=octave(15,762);
 const field=new Uint8Array(side*side);
 for(let row=0,i=0;row<side;row++){
  const z=row/side;
  for(let col=0;col<side;col++){
   const x=col/side;
   const shift=warp(x,z)*.019;
   const u=(x+shift+1)%1,v=(z-shift*.64+1)%1;
   const height=.494+.592*a(u,v)+.337*b(u,v)+.229*c(u,v)+.139*d(x,z)+.081*e(x,z);
   field[i++]=clamp(Math.round(255*height),0,255);
  }
 }
 function at(x:number,z:number){
  const u=(x/period-Math.floor(x/period))*side,v=(z/period-Math.floor(z/period))*side;
  const l=Math.floor(u),t=Math.floor(v),r=(l+1)%side,b=(t+1)%side;
  const fx=u-l,fz=v-t;
  return (((1-fx)*field[t*side+l]+fx*field[t*side+r])*(1-fz)+((1-fx)*field[b*side+l]+fx*field[b*side+r])*fz)/255;
 }
 return {field,at};
}

export function acceptsRain(p:Part,host:Part=p){
 if(!host.fixed||host.solid!==false||host.motion||p.foliage||p.brand||p.text||p.motion)return false;
 const top=p.y+p.h*.5;
 if(p.y<-.181||p.y>.198||top<.001||top>.247&&p.shape!=='wedge')return false;
 // Raised ironwork, tactile dots and drain grilles should emerge above
 // the water. Inlaid wedges and crossings share the surrounding slab.
 if(p.shape==='wedge'&&p.rx)return true;
 if(p.rx||p.rz)return false;
 return !p.shape||p.shape==='box'||p.shape==='weatheredPaver'||p.shape==='disc'||p.shape==='wornPaint';
}
