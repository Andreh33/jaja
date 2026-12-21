import * as T from 'three';
import {ease,mix} from './routes';

// Periodic fields for warped bedding, fine aggregate and mineral stains.
// The surface uses different projections and scales on each cliff face.
export function limestone(){
 const size=256;
 const values=new Float32Array(size*size);
 const data=new Uint8Array(size*size*4);
 let state=59147;
 for(let i=0;i<values.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  values[i]=state/2147483648-1;
 }
 function value(x:number,z:number,n:number){
  const u=x*n,v=z*n,i=Math.floor(u),j=Math.floor(v),m=n-1;
  const a=ease(0,1,u-i),b=ease(0,1,v-j);
  const x0=i&m,x1=(i+1)&m,z0=(j&m)*size,z1=((j+1)&m)*size;
  return mix(mix(values[x0+z0],values[x1+z0],a),mix(values[x0+z1],values[x1+z1],a),b);
 }
 const pack=(v:number)=>Math.min(255,Math.max(0,Math.round((v+1)*127.5)));
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=i/size,z=j/size,k=j*size+i;
  const a=value(x,z,4),b=value(z,x,8),c=value(x,z,16),d=value(x,z,32);
  const grain=values[k],e=value(z,x,64),f=value(x,z,128);
  const u=x+.074*b+.023*c+.008*e,v=z+.052*a+.021*d+.006*f;
  const vein=Math.abs(value(u,v,8)+d*.17+f*.08);
  const seam=1-ease(.004,.069,vein);
  data[k*4]=pack(.56*a+.47*b+.34*c+.21*d+.12*grain);
  data[k*4+1]=pack(.53*e+.53*f+.4*grain+.36*d);
  data[k*4+2]=pack(.71*value(u,v,16)+.31*e+.18*grain-.65*seam);
  data[k*4+3]=pack(.6*value(v,u,4)+.48*c+.33*d+.12*f);
 }
 const t=new T.DataTexture(data,size,size);
 t.name='Vetas y áridos de Poniente';
 t.wrapS=t.wrapT=T.RepeatWrapping;
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
 t.anisotropy=4;t.needsUpdate=true;
 return t;
}
