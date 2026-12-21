import {bakeTiles,regionUpload,type Patch} from './bake';
import {glSize} from './geography';
import * as T from 'three';
import type {Ground} from './ground';
import { catchment, period, side } from './rainfall';

export const poolSource=`
uniform sampler2D basins;
uniform sampler2D streetProfile;
uniform float waterTime;
uniform float flooded;
uniform int rings;
uniform vec4 wavelets[WAVE_COUNT];

vec2 drips(vec2 p,float seconds){
 vec2 cell=floor(p);
 vec3 variables=textureLod(uNoise,(cell+.5)/256.,0.).rgb;
 vec2 q=fract(p)-(.23+variables.xy*.54);
 float age=fract(seconds*1.63+variables.z*26.);
 float radial=sqrt(dot(q,q)+.0001);
 float u=radial-.342*age;
 float val=sin(u*65.)*exp(-abs(u)*25.)*(1.-smoothstep(.24,.93,age));
 return val*q/radial;
}
vec2 brokenSurface(vec2 pos){
 vec2 bend=vec2(0.);
 for(int i=0;i<WAVE_COUNT;i++){
  if(i>=rings)break;
  vec4 point=wavelets[i];
  float age=waterTime-point.z;
  vec2 q=pos-point.xy;
  float d2=dot(q,q);
  if(age>1.17||age<0.||d2>1.51)continue;
  float radius=sqrt(d2+.00001);
  float nearEdge=radius-.803*age-.033;
  float ripple=sin(nearEdge*44.)*exp(-abs(nearEdge)*14.);
  #ifndef MOBILE_POOLS
  ripple+=.535*sin(nearEdge*47.+1.47)*exp(-abs(nearEdge+.133)*18.);
  #endif
  bend+=point.w*ripple*(q/radius)*(1.-smoothstep(.16,1.17,age));
 }
 return bend;
}
`;
const weather=`
 // Course boundaries collect more moisture than crowns. Capillary wetting
 // darkens the porous material just beyond the reflective part of a pool.
 vec2 loc=vStreet.xz;
 vec2 basinCoords=loc/${period.toFixed(5)}+.5/${side.toFixed(1)};
 float level=texture2D(basins,basinCoords+grain.rg*.000763).r;
 float road=1.-step(.5,abs(materialIndex-3.));
 float shelter=texture2D(uLumen,vDistrict).b;
 float openAir=(1.-smoothstep(.15,.83,shelter))*smoothstep(.81,.985,vBasis.y);
 float gutter=1.-smoothstep(.19,.97,edge);
 #ifdef MOBILE_POOLS
 float aggregate=haze*.6+.4*grain.b;
 float rippleGain=1.-smoothstep(8.,26.,distanceToLens);
 #else
 float aggregate=texture2D(uNoise,loc*.019+vec2(.129,.371)).b-.5;
 float rippleGain=1.-smoothstep(15.,52.,distanceToLens);
 #endif
 float rim=.645-.027*road-.083*flooded-.053*gutter;
 float sump=level+.047*grain.r+.023*grain.b+.048*pit+.073*aggregate;
 float darkEdge=smoothstep(rim-.218,rim+.06,sump)*openAir;
 float width=.022+.017*(1.-angular);
 float basin=smoothstep(rim-width,rim+width,sump)*openAir;
 float remaining=clamp(basin+darkEdge*.37+uWet*.16*openAir,0.,1.);
 diffuseColor.rgb*=1.-(.357+.012*road)*darkEdge;
 roughnessFactor=mix(roughnessFactor,.226+.06*grain.r,remaining);
 roughnessFactor=mix(roughnessFactor,.112,basin);
 metalnessFactor=mix(metalnessFactor,.056+.058*road,remaining);
 vec2 disturbance=vec2(0.);
 #ifdef MOBILE_POOLS
 vec2 rippled=vec2(0.);
 #else
 vec2 rippled=texture2D(uNoise,.00624*loc+vec2(.00023,.000145)*waterTime).rg-.5;
 #endif
 if(basin>.001&&rippleGain>.0){
  #ifdef MOBILE_POOLS
  rippled=textureLod(uNoise,.00624*loc+vec2(.00023,.000145)*waterTime,0.).rg-.5;
  #endif
  if(rings>0)disturbance=brokenSurface(loc);
  if(uWet>.02&&distanceToLens<17.){
   vec2 droplets=drips(loc*1.67,waterTime);
   #ifndef MOBILE_POOLS
   droplets+=drips(2.34*loc+41.3,waterTime*1.26);
   #endif
   disturbance+=uWet*droplets*.77*(1.-smoothstep(8.,17.,distanceToLens));
  }
  vec2 slopeWater=.0107*rippled+.052*disturbance+.009*grain.rg;
  vec3 waterNormal=normalize(mat3(viewMatrix)*vec3(slopeWater.x,1.,slopeWater.y));
  normal=normalize(mix(normal,waterNormal,basin*.967));
 }
`;
const optical=`
 #ifdef MOBILE_POOLS
 float wash=basin*(1.-smoothstep(15.,37.,distanceToLens));
 #else
 float wash=basin*(1.-smoothstep(27.,64.,distanceToLens));
 #endif
 if(wash>.001){
  vec3 direction=normalize(cameraPosition-vStreet);
  vec2 deflection=(.031*rippled+.129*disturbance+.0167*grain.rg)*rippleGain;
  vec3 glance=reflect(-direction,normalize(vec3(deflection.x,1.,deflection.y)));
  vec3 sky=mix(vec3(.945,.714,.521),vec3(.238,.479,.695),smoothstep(.0,.68,glance.y));
  sky=mix(sky,vec3(.028,.052,.113),uDusk);
  float gold=pow(max(0.,dot(glance,normalize(vec3(.72,.389,.52)))),72.);
  sky+=mix(vec3(1.59,.861,.341),vec3(.084,.117,.198),uDusk)*gold;
  vec3 incoming=sky;
  float opacity=0.;
  // Sample a static silhouette profile rather than rendering the street.
  // Distances are in metres, so the bands stay rooted at the kerb.
  #ifdef MOBILE_POOLS
  // Gather the first visible surface. Only shade once, after marching.
  // Choose increasing strides since distant silhouettes are broader.
  vec3 wallTint=vec3(0.);
  vec2 lampCoord=vec2(0.);
  float storey=0.;
  for(int j=0;j<5;j++){
   float t=float(j);
   float path=.68+.94*t+1.195*t*t;
   vec2 hit=vDistrict+glance.xz*path/${glSize};
   vec4 block=textureLod(streetProfile,hit,0.);
   float rise=block.w*42.5-vStreet.y;
   float wall=smoothstep(-.32,.58,rise-path*max(.001,glance.y));
   float part=wall*smoothstep(.01,.4,rise)*(1.-opacity);
   wallTint+=block.rgb*block.rgb*part;
   lampCoord+=hit*part;
   storey+=path*part;
   opacity+=part;
   if(opacity>.98)break;
  }
  if(opacity>.001){
   float inv=1./opacity;
   float openings=.39+.41*smoothstep(.03,.46,fract((storey*inv*glance.y+.57)*.353));
   vec3 tint=wallTint*inv;
   vec3 stain=tint*(.27+.491*openings)+vec3(.039,.039,.037);
   vec3 evening=tint*vec3(.046,.052,.094);
   if(uDusk>.005)evening+=vec3(.482,.216,.047)*textureLod(uLumen,lampCoord*inv,0.).g*openings;
   incoming=mix(incoming,mix(stain,evening,uDusk),opacity*.883);
  }
  #else
  for(int j=0;j<10;j++){
   float t=float(j);
   float path=.49+.598*t+.258*t*t;
   vec2 hit=vDistrict+(glance.xz*path)/${glSize};
   vec4 block=textureLod(streetProfile,hit,0.);
   float rise=block.w*42.5-vStreet.y;
   float wall=smoothstep(-.26,.43,rise-path*max(.001,glance.y));
   wall*=smoothstep(.01,.4,rise)*(1.-opacity);
   float openings=.39+.41*smoothstep(.03,.46,fract((path*glance.y+.57)*.353));
   vec3 tint=block.rgb*block.rgb;
   vec3 stain=tint*(.27+.491*openings)+vec3(.039,.039,.037);
   vec3 evening=tint*vec3(.046,.052,.094);
   float poolLamp=textureLod(uLumen,hit,0.).g;
   evening+=vec3(.482,.216,.047)*poolLamp*openings;
   incoming=mix(incoming,mix(stain,evening,uDusk),wall*.883);
   opacity+=wall;
   if(opacity>.98)break;
  }
  #endif
  float grazed=pow(1.-clamp(direction.y,.0,1.),3.);
  float coverage=(.096+.751*grazed+.042*road)*(.94+.113*grain.r-.14*pit);
  coverage*=.69+smoothstep(.5,.85,sump)*.31;
  vec3 attenuated=totalDiffuse*.63+totalSpecular*.386+totalEmissiveRadiance;
  vec3 glass=attenuated*(1.-coverage)+incoming*vec3(.913,.971,1.)*coverage;
  outgoingLight=mix(outgoingLight,glass,wash);
 }
 #include <opaque_fragment>
`;

// A topographic swatch of the street, baked from material colours and
// heights. No cameras, frame history, view textures or mirrors are needed.
// Each ground point uses the same fixed local profile, including when you turn.
export function streetscape(ground:Ground,compact:boolean){
 const m=compact?1.5:4;
 const grid=bakeTiles(ground,m);
 const {width,height}=grid;
 const pixels=new Uint8Array(width*height*4);
 const colour=new T.Color();
 const field=new T.DataTexture(pixels,width,height);
 const upload=regionUpload(field);
 field.name='Siluetas del distrito';
 field.minFilter=field.magFilter=T.LinearFilter;
 const entries=ground.pieces.filter(o=>{
  const p=o.part;
  return o.box.max.y>.49&&!p.motion&&p.carrier===undefined&&!p.automobile&&p.surface!=='glass'&&
   (p.foliage||p.brand||p.surface==='light'||Math.max(p.w,p.d,p.h)>1.16);
 }).map(({id,part,box:{min,max}},i)=>{
  const x0=Math.floor(grid.u(min.x)),x1=Math.ceil(grid.u(max.x));
  const z0=Math.floor(grid.v(min.z)),z1=Math.ceil(grid.v(max.z));
  const level=Math.min(255,Math.ceil(max.y*6));
  grid.register(id,i,x0,z0,x1,z1);
  colour.set(part.color).convertLinearToSRGB();
  return {id,x0,x1,z0,z1,level,r:Math.round(colour.r*255),g:Math.round(colour.g*255),b:Math.round(colour.b*255)};
 });
 function bake(patch:Patch,sources:number[]){
  const left=patch.x,top=patch.z,right=left+patch.w,bottom=top+patch.h;
  for(let z=top;z<bottom;z++)pixels.fill(0,4*(z*width+left),4*(z*width+right));
  for(const index of sources){
   const o=entries[index];
   if(ground.pieces[o.id].dead)continue;
   const x0=Math.max(o.x0,left),x1=Math.min(o.x1,right);
   const z0=Math.max(o.z0,top),z1=Math.min(o.z1,bottom);
   for(let z=z0;z<z1;z++){
    for(let x=x0;x<x1;x++){
     const i=4*(z*width+x);
     if(pixels[i+3]>=o.level)continue;
     pixels[i]=o.r;pixels[i+1]=o.g;pixels[i+2]=o.b;pixels[i+3]=o.level;
    }
   }
  }
 }
 function update(renderer?:T.WebGLRenderer){return grid.update(bake,upload.send,renderer,5)}
 return {field,update,prime:upload.prime,dispose:upload.dispose};
}

export function lowTide(ground:Ground,compact:boolean,wet:{value:number}){
 const {field,at}=catchment();
 const texture=new T.DataTexture(field,side,side,T.RedFormat);
 texture.generateMipmaps=true;
 texture.anisotropy=compact?1:4;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;
 texture.minFilter=compact?T.LinearMipmapNearestFilter:T.LinearMipmapLinearFilter;
 texture.name='Depresiones del pavimento';texture.needsUpdate=true;
 const profile=streetscape(ground,compact);
 const entries=Array.from({length:compact?4:10},()=>new T.Vector4());
 const uniforms={
  basins:{value:texture},streetProfile:{value:profile.field},waterTime:{value:0},flooded:{value:0},
  rings:{value:0},wavelets:{value:entries}
 };
 let previous=-2,ring=0,disturbance=-10;
 function update(time:number,renderer?:T.WebGLRenderer){
  const dt=Math.max(.001,Math.min(.15,time-previous));
  previous=time;
  uniforms.waterTime.value=time;
  const amount=uniforms.flooded;
  amount.value=T.MathUtils.damp(amount.value,wet.value,amount.value<wet.value?.78:.071,dt);
  if(time-disturbance>1.17)uniforms.rings.value=ring=0;
  profile.update(renderer);
 }
 function contact(x:number,y:number,z:number,t:number,weight:number){
  if(y<-.085||y>.218)return 0;
  const h=at(x,z)+.083*uniforms.flooded.value;
  const volume=T.MathUtils.smoothstep(h,.544,.698);
  if(volume>.13){
   disturbance=t;
   entries[ring++%entries.length].set(x,z,t,weight*(.44+.56*volume));
   uniforms.rings.value=Math.min(entries.length,ring);
  }
  return volume;
 }
 function bind(material:T.MeshStandardMaterial){
  const paint=material.onBeforeCompile;
  material.customProgramCacheKey=()=>compact?'wet-paving-mobile-04':'wet-paving-profile-04';
  material.onBeforeCompile=(shader,renderer)=>{
   paint.call(material,shader,renderer);
   Object.assign(shader.uniforms,uniforms);
   shader.defines={...shader.defines,WAVE_COUNT:entries.length};
   if(compact)shader.defines.MOBILE_POOLS=1;
   shader.fragmentShader=shader.fragmentShader
    .replace('uniform sampler2D finishNormal;',poolSource+'\nuniform sampler2D finishNormal;')
    .replace('vec2 groundInfo=',weather+'\nvec2 groundInfo=')
    .replace('#include <opaque_fragment>',optical);
  };
  return material;
 }
 return {uniforms,field:profile.field,prime:profile.prime,update,bind,contact,dispose(){profile.dispose();texture.dispose()}};
}
