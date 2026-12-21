import * as T from 'three';
import type {Ground, Piece} from './ground';

// Small cylindrical visibility map centred on the lamp. The sweep itself
// never invalidates it. A moving jib only affects the dynamic layer.
const azimuth=1024, elevations=48, reach=256;
const descent=.256;
const step=Math.PI*2/azimuth;
export function beaconShadows(ground:Ground,origin:T.Vector3){
 const field=new Uint8Array(azimuth*elevations).fill(255);
 const map=new T.DataTexture(field,azimuth,elevations,T.RedFormat);
 map.magFilter=map.minFilter=T.LinearFilter;
 map.wrapS=T.RepeatWrapping;
 map.name='Sombra proyectada por el faro';
 const base=field.slice();
 const statics:Piece[]=[],moving:Piece[]=[];
 for(const p of ground.pieces){
  const {part:o,box}=p;
  if(o.surface==='glass'||(o.solid===false&&!o.crane)||Math.max(o.w,o.d,o.h)<.29)continue;
  const r=Math.hypot(o.x-origin.x,o.z-origin.z);
  if(r<6.4||box.max.y<origin.y-2.4-(r+Math.hypot(o.w,o.d))*descent)continue;
  if(o.motion)moving.push(p);else statics.push(p);
 }
 const cos=new Float64Array(azimuth),sin=cos.slice();
 for(let i=0;i<azimuth;i++){cos[i]=Math.cos(step*(i+.5));sin[i]=Math.sin(step*(i+.5))}
 function record(p:Piece,target:Uint8Array){
  if(p.dead)return;
  const {min,max}=p.box;
  const x0=min.x-origin.x,x1=max.x-origin.x,z0=min.z-origin.z,z1=max.z-origin.z;
  const x=(x0+x1)*.5,z=(z0+z1)*.5;
  const angle=Math.atan2(z,x);
  const r=Math.hypot(x1-x,z1-z);
  const width=Math.asin(Math.min(1,r/Math.hypot(x,z)))+.49*step;
  const upper=Math.ceil((angle+width)/step);
  for(let i=Math.floor((angle-width)/step);i<=upper;i++){
   const k=i&(azimuth-1);
   const xl=x0/cos[k],xh=x1/cos[k],zl=z0/sin[k],zh=z1/sin[k];
   const front=Math.max(Math.min(xl,xh),Math.min(zl,zh),.01);
   const back=Math.min(Math.max(xl,xh),Math.max(zl,zh),reach);
   if(front>back)continue;
   const lo=Math.max(0,Math.floor((origin.y-max.y)/back*elevations/descent));
   const hi=Math.min(elevations,Math.ceil((origin.y-min.y)/front*elevations/descent));
   const depth=Math.round(front/reach*255);
   for(let j=lo;j<hi;j++){
    const slot=k+j*azimuth;
    if(depth<target[slot])target[slot]=depth;
   }
  }
 }
 let last=-1,revision=-1;
 function update(time:number){
  const dirty=revision!==ground.revision;
  if(!dirty&&time-last<.086)return;
  if(dirty){
   base.fill(255);
   for(const p of statics)record(p,base);
   revision=ground.revision;
  }
  field.set(base);
  for(const p of moving)record(p,field);
  map.needsUpdate=true;
  last=time;
 }
 return {map,update,dispose(){map.dispose()}};
}

export const penumbra=`
 uniform sampler2D angularField;
 uniform vec3 lampOrigin;
 uniform vec4 lampDirection;
 float castLight(vec3 delta,float dist){
  float angle=atan(delta.z,delta.x)*.159154943;
  float slope=-delta.y/max(dist,.001)/.256;
  if(slope<0.||slope>=1.)return 1.;
  float wall=textureLod(angularField,vec2(angle,slope),0.).r*256.;
  return 1.-smoothstep(wall+1.6,wall+4.4,dist);
 }`;
export const grazing=`
 if(uDusk>.001&&vStreet.y>-.11){
  vec3 delta=vStreet-lampOrigin;
  float len=length(delta.xz);
  float dy=abs(delta.y+len*.117);
  float radius=1.04+len*.054;
  if(dy<radius&&len>2.9){
   vec3 path=normalize(delta);
   float cosine=max(dot(delta.xz,lampDirection.xy),dot(delta.xz,lampDirection.zw));
   float r2=max(.0,len*len-cosine*cosine*1.013689)+dy*dy;
   float spread=r2/(radius*radius);
   if(spread<1.){
    float facing=max(.0,dot(-path,vBasis));
    float spec=pow(max(.0,dot(reflect(path,vBasis),normalize(cameraPosition-vStreet))),32.);
    float flux=exp(-5.4*spread)*castLight(delta,len)*uDusk;
    float power=flux*(49./(12.+len))*(1.-smoothstep(149.,247.,len));
    totalEmissiveRadiance+=(diffuseColor.rgb*facing*2.7+spec*.67)*vec3(1.,.693,.37)*power;
   }
  }
 }`;
