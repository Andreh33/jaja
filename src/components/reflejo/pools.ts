import {bakeTiles,regionUpload,type Patch} from './bake';
import {glSize} from './geography';
import * as T from 'three';
import type {Ground} from './ground';
import {wetContact} from './weather-contact';
import type {Target} from './vehicles/force-impact';
import { catchment, period, side } from './rainfall';
import { reflectedSky } from './horizon/reflected';

export const poolSource=`
${reflectedSky}
uniform sampler2D basins;
uniform sampler2D streetProfile;
uniform float waterTime;
uniform float flooded;
uniform int rings;
uniform vec4 wavelets[WAVE_COUNT];
uniform int tyreCount;
#ifdef MOBILE_POOLS
 #define TYRE_LIMIT 2
#else
 #define TYRE_LIMIT 4
#endif
uniform vec4 tyreAxis[TYRE_LIMIT];
uniform vec4 tyreMotion[TYRE_LIMIT];

// Two tracks, each with a bow wave at the tyre and a travelling ridge
// spreading out through the water behind it. Evaluated only on standing
// water in the existing pavement pass. The age keeps advancing at a stop.
vec3 tyreWash(vec2 p){
 vec3 sum=vec3(0.);
 for(int i=0;i<TYRE_LIMIT;i++){
  if(i>=tyreCount)break;
  vec4 axle=tyreAxis[i];
  vec4 wheel=tyreMotion[i];
  vec2 q=p-axle.xy;
  vec2 side=vec2(axle.w,-axle.z);
  float across=dot(q,side);
  float lane=abs(across)-wheel.x;
  float aft=-dot(q,axle.zw);
  if(aft<-.18||abs(lane)>1.24)continue;
  float age=waterTime-wheel.z+max(0.,aft)/wheel.y;
  if(age>.94)continue;
  float edge=abs(lane)-.119-age*1.07;
  float crest=exp(-abs(edge)*11.);
  float gain=smoothstep(-.18,.12,aft)*(1.-smoothstep(.06,.94,age))*wheel.w;
  float ridge=crest*sin(edge*31.+.85);
  #ifndef MOBILE_POOLS
  ridge+=.41*sin(edge*37.)*exp(-abs(edge+.164)*9.);
  #endif
  sum.xy+=gain*(side*sign(across*lane)*ridge+axle.zw*.38*crest);
  sum.z+=crest*gain;
 }
 return sum;
}

// A shallow film over rough stone still transmits the colour and texture
// beneath it. The reflected skyline and the sun in the specular lobe can
// otherwise both paint the same bright spot, especially near the horizon.
vec3 puddleLight(vec3 lit,vec3 specular,vec3 sky,float cosine,float road,float grit){
 float grazing=1.-clamp(cosine,0.,1.);
 float square=grazing*grazing;
 float fresnel=(.023+.011*road+.81*square*square*grazing)*(1.+.12*grit);
 vec3 substrate=max(vec3(0.),lit-specular)+specular/(1.7+1.3*specular);
 vec3 incoming=sky*vec3(.92,.97,1.);
 float peak=max(incoming.r,max(incoming.g,incoming.b));
 return mix(substrate,incoming/(1.+.39*peak),fresnel);
}

vec2 drips(vec2 p,float seconds){
 vec2 cell=floor(p);
 vec3 variables=textureLod(uNoise,(cell+.5)/256.,0.).rgb;
 // Leave the whole ring inside its cell. Ease the initial impact and
 // taper its trailing crest before it can clip the neighbouring cell.
 vec2 q=fract(p)-(.321+variables.xy*.358);
 float age=fract(seconds*1.63+variables.z*26.);
 float radial=sqrt(dot(q,q)+.0001);
 float u=radial-.342*age;
 float fade=smoothstep(.0,.052,age)*(1.-smoothstep(.24,.93,age))*(1.-smoothstep(.262,.32,radial));
 float val=sin(u*65.)*exp(-abs(u)*25.)*fade;
 return val*q/radial;
}
// Filter by the actual ground covered by a pixel. At a grazing angle
// even a nearby drop can be smaller than a single pixel along the ray.
vec2 rainRipples(vec2 pos,float footprint){
 if(footprint>=.031)return vec2(0.);
 vec2 slope=drips(pos*1.67,waterTime)*(1.-smoothstep(.009,.031,footprint));
 #ifndef MOBILE_POOLS
 slope+=.64*drips(pos*2.34+41.,waterTime*1.26)*(1.-smoothstep(.006,.021,footprint));
 #endif
 return slope;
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
 vec2 poolRate=fwidth(loc);
 float poolPixel=max(poolRate.x,poolRate.y);
 vec2 basinCoords=loc/${period.toFixed(5)}+.5/${side.toFixed(1)};
 float level=texture2D(basins,basinCoords+grain.rg*.000763).r;
 float road=1.-step(.5,abs(materialIndex-3.));
 float shelter=texture2D(uLumen,vDistrict).b;
 float openAir=flooded*(1.-smoothstep(.15,.83,shelter))*smoothstep(.81,.985,vBasis.y);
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
 float width=.019+.017*(1.-angular)+min(.055,.48*fwidth(sump));
 float basin=smoothstep(rim-width,rim+width,sump)*openAir;
 float remaining=clamp(basin+darkEdge*.37+uWet*.16*openAir,0.,1.);
 diffuseColor.rgb*=1.-(.357+.012*road)*darkEdge;
 roughnessFactor=mix(roughnessFactor,.226+.06*grain.r,remaining);
 roughnessFactor=mix(roughnessFactor,.17+.048*grain.r,basin);
 metalnessFactor=mix(metalnessFactor,.056+.058*road,remaining);
 vec2 disturbance=vec2(0.);
 float churn=0.;
 #ifdef MOBILE_POOLS
 vec2 rippled=vec2(0.);
 #else
 vec2 rippled=texture2D(uNoise,.00624*loc+vec2(.00023,.000145)*waterTime).rg-.5;
 #endif
 if(basin>.001&&rippleGain>.0){
  #ifdef MOBILE_POOLS
  rippled=textureLod(uNoise,.00624*loc+vec2(.00023,.000145)*waterTime,0.).rg-.5;
  #endif
  if(rings>0&&poolPixel<.08)disturbance=brokenSurface(loc)*(1.-smoothstep(.024,.08,poolPixel));
  if(tyreCount>0&&distanceToLens<26.){
   vec3 surf=tyreWash(loc)*(1.-smoothstep(15.,26.,distanceToLens))*(1.-smoothstep(.038,.113,poolPixel));
   disturbance+=surf.xy*1.53;
   churn=surf.z;
  }
  if(uWet>.02&&distanceToLens<17.){
   vec2 droplets=rainRipples(loc,poolPixel);
   disturbance+=uWet*droplets*.77*(1.-smoothstep(8.,17.,distanceToLens));
  }
  vec2 slopeWater=.0107*rippled+.052*disturbance+.009*grain.rg;
  vec3 waterNormal=normalize(mat3(viewMatrix)*vec3(slopeWater.x,1.,slopeWater.y));
  normal=normalize(mix(normal,waterNormal,basin*.82));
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
  vec3 waterAxis=normalize(vec3(deflection.x,1.,deflection.y));
  vec3 glance=reflect(-direction,waterAxis);
  vec3 sky=skyRadiance(glance,uDusk,uWet,.31);
  sky+=1.59*solarLobe(glance,uDusk,uWet,72.);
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
  vec3 glass=puddleLight(outgoingLight,totalSpecular,incoming,dot(direction,waterAxis),road,grain.r-pit);
  outgoingLight=mix(outgoingLight,glass,wash*(.69+.31*smoothstep(.5,.85,sump)));
  outgoingLight+=vec3(.39,.48,.52)*wash*churn*(1.-uDusk*.76);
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

// Sample actual chassis transforms so autonomous, local and remote cars have
// the same response. Visual commuters have their own stream of positions.
function wheelTracks(ground:Ground,compact:boolean){
 const vehicles=ground.pieces.filter(o=>o.part.automobile);
 const limit=compact?2:4;
 const vectors=()=>Array.from({length:limit},()=>new T.Vector4());
 const tyreAxis={value:vectors()},tyreMotion={value:vectors()};
 const tyreCount={value:0,traffic:undefined as Iterable<Target>|undefined};
 const history=new Map<number,{x:number;z:number;time:number;axis:T.Vector4;motion:T.Vector4}>();
 const scores=new Float32Array(limit);
 let cleanup=0;
 function sample(id:number,x:number,y:number,z:number,yaw:number,w:number,d:number,time:number,eye:T.Vector3){
  const dist=(x-eye.x)**2+(z-eye.z)**2;
  if(dist>34*34||!wetContact(ground,x,y,z,true))return;
  const old=history.get(id);
  if(!old){
   history.set(id,{x,z,time,axis:new T.Vector4(),motion:new T.Vector4(0,0,-10,0)});
   return;
  }
  const dt=time-old.time;
  const dx=x-old.x,dz=z-old.z;
  if(dt<=0||dt>.28||dx*dx+dz*dz>(.35+65*dt)**2){
   // Teleports, loading a save and a resumed tab are not wheel contact.
   old.motion.z=-10;
  }else if(dx*dx+dz*dz>.16*dt*dt){
   const sn=Math.sin(yaw),cs=Math.cos(yaw),along=(dx*sn+dz*cs)/dt;
   const dir=along<0?-1:1;
   const speed=Math.min(34,Math.abs(along));
   const axle=d*.303*dir;
   old.axis.set(x-sn*axle,z-cs*axle,sn*dir,cs*dir);
   old.motion.set(w*(d>7?.406:.43),Math.max(speed,1),time,T.MathUtils.smoothstep(speed,.35,8.5));
  }
  old.x=x;old.z=z;old.time=time;
  if(time-old.motion.z>.94||old.motion.w<.001||dist>=scores[limit-1])return;
  let i=limit-1;
  while(i>0&&dist<scores[i-1]){
   scores[i]=scores[i-1];
   tyreAxis.value[i].copy(tyreAxis.value[i-1]);
   tyreMotion.value[i].copy(tyreMotion.value[i-1]);
   i--;
  }
  scores[i]=dist;
  tyreAxis.value[i].copy(old.axis);
  tyreMotion.value[i].copy(old.motion);
  tyreCount.value=Math.min(limit,tyreCount.value+1);
 }
 function update(time:number,eye?:T.Vector3){
  tyreCount.value=0;
  const traffic=tyreCount.traffic;
  tyreCount.traffic=undefined;
  if(!eye)return;
  scores.fill(Infinity);
  for(const o of vehicles){
   if(o.dead)continue;
   const e=o.matrix.elements,p=o.part;
   const slot=p.traffic,service=slot!==undefined;
   const bike=p.automobile==='motorcycle';
   const y=service?p.h*.5+(slot<5?.269:.17):bike?p.h*.5:.68;
   sample(o.id,e[12],e[13]-y,e[14],Math.atan2(e[8],e[10]),service?p.w:bike?0:1.84,
    service||bike?p.d:p.automobile==='kuga'?4.67:4.29,time,eye);
  }
  if(traffic)for(const t of traffic)sample(-1-t.id,t.x,t.y,t.z,t.yaw,t.w,t.d,time,eye);
  if(time>cleanup||time<cleanup-2){
   cleanup=time+2;
   for(const [id,p] of history)if(time-p.time>1||time<p.time)history.delete(id);
  }
 }
 return {update,uniforms:{tyreAxis,tyreMotion,tyreCount}};
}

export function lowTide(ground:Ground,compact:boolean,wet:{value:number}){
 const {field,at}=catchment();
 const texture=new T.DataTexture(field,side,side,T.RedFormat);
 texture.generateMipmaps=true;
 texture.anisotropy=compact?1:4;
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;
 texture.minFilter=T.LinearMipmapLinearFilter;
 texture.name='Depresiones del pavimento';texture.needsUpdate=true;
 const profile=streetscape(ground,compact);
 const entries=Array.from({length:compact?4:10},()=>new T.Vector4());
 const tracks=wheelTracks(ground,compact);
 // Height data records where water can stand. The same retained rain
 // controls the film in both street shaders and the footsteps on the CPU.
 let retained=wet.value;
 const film=()=>T.MathUtils.smoothstep(retained,.06,.86);
 const uniforms={
  ...tracks.uniforms,
  basins:{value:texture},streetProfile:{value:profile.field},waterTime:{value:0},flooded:{value:film()},
  rings:{value:0},wavelets:{value:entries}
 };
 let previous=-2,ring=0,disturbance=-10;
 function update(time:number,renderer?:T.WebGLRenderer,eye?:T.Vector3){
  const dt=Math.max(.001,Math.min(.15,time-previous));
  previous=time;
  uniforms.waterTime.value=time;
  tracks.update(time,eye);
  retained=T.MathUtils.damp(retained,wet.value,retained<wet.value?.78:.071,dt);
  uniforms.flooded.value=film();
  if(time-disturbance>1.17)uniforms.rings.value=ring=0;
  profile.update(renderer);
 }
 function contact(x:number,y:number,z:number,t:number,weight:number){
  const water=uniforms.flooded.value;
  if(water===0||!wetContact(ground,x,y,z))return 0;
  const h=at(x,z)+.083*water;
  const volume=water*T.MathUtils.smoothstep(h,.544,.698);
  if(volume>.13){
   disturbance=t;
   entries[ring++%entries.length].set(x,z,t,weight*(.44+.56*volume));
   uniforms.rings.value=Math.min(entries.length,ring);
  }
  return volume;
 }
 function bind(material:T.MeshStandardMaterial){
  const paint=material.onBeforeCompile;
  material.customProgramCacheKey=()=>compact?'wet-paving-mobile-07':'wet-paving-profile-07';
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
