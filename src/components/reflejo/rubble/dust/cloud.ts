import * as T from 'three'

const varying=`
 varying vec2 uvCell;
 varying vec3 massColor;
 varying vec3 eyeRay;
 varying vec3 localSun;
 varying vec3 ambient;
 varying vec4 current;
 varying vec3 air;
`

const vertex=`
#include <common>
#include <fog_pars_vertex>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>
attribute vec4 parcel;
attribute vec4 optics;
attribute vec4 flow;
${varying}
void main(){
 vec3 centre=parcel.xyz;
 float radius=parcel.w;
 vec2 p=position.xy*2.;
 vec4 mvPosition=modelViewMatrix*vec4(centre,1.);
 float depth=-mvPosition.z;
 float aspect=flow.x;
 // A ground current looks broad from the pavement but almost round
 // from a roof. Fine dust remains three-dimensional as the air rises.
 float above=abs(viewMatrix[1].z);
 float stretch=mix(aspect,1.,above*above);
 vec2 corner=p*vec2(radius,stretch*radius);
 mvPosition.xy+=corner;
 vec4 worldPosition=vec4(centre+vec3(corner,0.)*mat3(viewMatrix),1.);
 vec3 transformedNormal=vec3(0.,0.,1.);
 gl_Position=projectionMatrix*mvPosition;
 #include <shadowmap_vertex>
 #include <fog_vertex>
 uvCell=p;
 massColor=optics.rgb;
 eyeRay=mvPosition.xyz;
 air=vec3(worldPosition.y-flow.w,radius,aspect);
 current=vec4(flow.z,flow.y,optics.w*smoothstep(.22,.64+radius*.42,depth),0.);
 localSun=vec3(0.);
 vec3 light=vec3(.024)+ambientLightColor*.275;
 #if NUM_HEMI_LIGHTS>0
   light+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.57)*.203;
 #endif
 #if NUM_DIR_LIGHTS>0
   localSun=directionalLights[0].direction;
 #endif
 #if NUM_DIR_LIGHTS>1
   light+=directionalLights[1].color*.11;
 #endif
 #if NUM_POINT_LIGHTS>0
   IncidentLight lamp;
   #pragma unroll_loop_start
   for(int i=0;i<NUM_POINT_LIGHTS;i++){
    getPointLightInfo(pointLights[i],mvPosition.xyz,lamp);
    light+=min(lamp.color*.262,vec3(2.4));
   }
   #pragma unroll_loop_end
 #endif
 ambient=light;
}
`

const fragment=`
#include <common>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform sampler2D silt;
uniform float wet;
uniform float sunset;
${varying}

float streetShade(){
 float shade=1.;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  DirectionalLightShadow light=directionalLightShadows[0];
  vec4 projected=vDirectionalShadowCoord[0];
  #if defined(SHADOWMAP_TYPE_PCF)
   vec3 uvz=projected.xyz/projected.w;
   if(all(greaterThan(uvz,vec3(0.)))&&all(lessThan(uvz,vec3(1.)))){
    uvz.z+=light.shadowBias;
    shade=mix(1.,texture(directionalShadowMap[0],uvz),light.shadowIntensity);
   }
  #else
   shade=getShadow(directionalShadowMap[0],light.shadowMapSize,light.shadowIntensity,light.shadowBias,light.shadowRadius,projected);
  #endif
 #endif
 return shade;
}

void main(){
 vec2 q=uvCell;
 float radial=dot(q,q);
 if(radial>1.||current.z<.002)discard;
 float age=current.y,seed=current.x;
 bool fleck=air.z>1.;
 float density;
 float slope=1.;
 float mottling=0.;
 if(fleck){
  density=max(0.,1.-radial);
 }else{
  // Advect two independent scales into one another. The broad domain
  // carries the lobe while the finer field combs its light-facing curls.
  vec2 bias=vec2(seed,seed*.73);
  vec2 uv=q*.196+bias+vec2(.047,-.081)*age;
  vec3 warp=texture2D(silt,uv*.61+bias.yx).rgb-.5;
  vec2 rolling=warp.xy*.12+vec2(-.036,.051)*age;
  rolling+=vec2(-q.y,q.x)*warp.z*(.14+.213*age);
  vec3 shape=texture2D(silt,uv+rolling).rgb-.5;
  vec3 veins=texture2D(silt,(uv-rolling*.48)*3.312).rgb-.5;
  mottling=shape.r*.8+veins.b*.43+warp.z*.64;
  float column=.74-radial+warp.r*.38+shape.g*.48+veins.r*.27;
  if(column<.006)discard;
  float front=smoothstep(.005,.28,column);
  float veil=smoothstep(-.276,.311,mottling+column*.23);
  float cohesion=clamp(.45+column*.846+mottling*.608,0.,1.24);
  density=front*veil*cohesion*smoothstep(0.,.227,1.-radial);
  // A soft contact gradient leaves the crests brighter than the sheet
  // under the moving rubble. It also clips the plume at a real floor.
  density*=smoothstep(-.03,min(.17,air.y*.168),air.x);
  float polar=dot(q+warp.yx*.41,localSun.xy);
  slope=clamp(.766+.324*polar+.337*veins.g+.233*shape.g,.344,1.389);
 }
 float tau=current.z*density;
 if(tau<.002)discard;
 float direct=streetShade();
 vec3 light=ambient;
 #if NUM_DIR_LIGHTS>0
  float a=dot(normalize(eyeRay),localSun);
  float g=.44;
  float f=max(.23,1.+g*g-2.*g*a);
  float phase=(1.-g*g)*inversesqrt(f*f*f);
  light+=directionalLights[0].color*direct*(.131+.169*phase)*slope;
 #endif
 float c=smoothstep(.014,.61,air.x/max(.13,air.y));
 // Multiple scatter is brighter at the thin rim; extinction dominates
 // the thicker, low-lying layer behind it.
 float scatter=(.59+.394*c)*(1.003-.087*wet)*(1.03+.126*mottling);
 vec3 tint=massColor*light*scatter*(fleck?1.41:1.);
 tint+=massColor*sunset*vec3(.042,.046,.069);
 gl_FragColor=vec4(tint,1.-exp(-tau));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}
`

/** Small periodic octave field, generated once. Sampling never needs a
 * clock-dependent texture upload or a screen-sized transparency buffer. */
function turbulence(){
 let seed=3601
 const n=96
 const levels=[.231,.327,.4,.7]
 const value=new Float32Array(n*n*4)
 for(let i=0;i<value.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  value[i]=seed/4294967296
 }
 const pixels=new Uint8Array(value.length)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)for(let k=0;k<4;k++){
  let intensity=0
  const i=4*(y*n+x)+k
  for(let m=1,octave=0;m<=8;m*=2,octave++){
   const u=x/m,v=y/m
   const r=Math.floor(u),s=Math.floor(v)
   const f=u-r,g=v-s
   const a=4*(s*n+r)+k,b=4*(s*n+(r+1)%(n/m))+k
   const c=4*(((s+1)%(n/m))*n+r)+k,d=c+b-a
   const sample=(value[a]*(1-f)+value[b]*f)*(1-g)+(value[c]*(1-f)+value[d]*f)*g
   intensity+=(sample-.5)*levels[octave]
  }
  pixels[i]=Math.round(T.MathUtils.clamp(.5+intensity,0,1)*255)
 }
 const texture=new T.DataTexture(pixels,n,n,T.RGBAFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true
 texture.needsUpdate=true
 return texture
}

export function plumeMaterial(light:{wet:T.IUniform<number>;sunset:T.IUniform<number>}){
 const silt=turbulence()
 const material=new T.ShaderMaterial({
  uniforms:{...T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog]),
   silt:{value:silt},wet:light.wet,sunset:light.sunset},
  lights:true,depthWrite:false,transparent:true,fog:true,
  vertexShader:vertex,fragmentShader:fragment
 })
 return {material,dispose(){silt.dispose();material.dispose()}}
}
