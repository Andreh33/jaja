import * as T from 'three'
import {penumbra} from '../beam-field'
import type {lighthouseBeam} from '../beacon'

export type Climate={
 wet:{value:number}
 sunset:{value:number}
 beacon:ReturnType<typeof lighthouseBeam>['uniforms']
}

const vary=`
varying vec3 vShaft;
varying vec3 vView;
varying vec3 vStone;
varying vec3 vLit;
varying vec4 vGrain;
varying vec2 vCell;
varying vec3 vRay;
`

const vertex=`
#include <common>
#include <fog_pars_vertex>
#include <lights_pars_begin>
#include <shadowmap_pars_vertex>

attribute vec4 grain;
attribute vec4 load;
attribute vec3 pivot;

${vary}

void main(){
  // True metric extents. Orient the patch around the centre of its cloud
  // then recover world position for each corner for the light-space pass.
  vec4 centre=modelViewMatrix*vec4(pivot,1.);
  vec4 mvPosition=centre;
  float radius=grain.x;
  vec2 rel=position.xy*2.;
  float mote=step(.5,load.a);
  float nearClip=1.-mote;
  float range=-centre.z;
  float visibility=smoothstep(.115,.391+radius*nearClip*.391,range);
  float bound=max(.17,range*.56);
  float size=min(radius,bound);
  vec2 offset=rel*size*vec2(1.,mix(.77,1.,mote));
  mvPosition.xy+=offset;
  gl_Position=projectionMatrix*mvPosition;
  if(visibility<=0.)gl_Position=vec4(3.,3.,3.,1.);
  vec4 worldPosition=vec4(pivot+vec3(offset,0.)*mat3(viewMatrix),1.);
  vec3 transformedNormal=vec3(0.,0.,1.);
  #include <shadowmap_vertex>
  #include <fog_vertex>
  vShaft=worldPosition.xyz;
  vView=mvPosition.xyz;
  vCell=rel;
  vGrain=vec4(grain.y*visibility,grain.zw,load.a);
  // Point lights are interpolated over the volume envelope. Keep the
  // sun separate: a tracer crossing the edge of shade changes per pixel.
  vec3 irradiance=ambientLightColor*.29+vec3(.017);
  #if NUM_HEMI_LIGHTS > 0
    irradiance+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.754)*.171;
  #endif
  #if NUM_DIR_LIGHTS > 1
    irradiance+=directionalLights[1].color*.116;
  #endif
  #if NUM_POINT_LIGHTS > 0
    IncidentLight lamp;
    #pragma unroll_loop_start
    for(int i=0;i<NUM_POINT_LIGHTS;i++){
      getPointLightInfo(pointLights[i],mvPosition.xyz,lamp);
      irradiance+=min(lamp.color*.347,vec3(2.7));
    }
    #pragma unroll_loop_end
  #endif
  vLit=irradiance;
  vStone=load.rgb;
  vRay=vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    vRay=directionalLights[0].direction;
  #endif
}
`

const fragment=`
#include <common>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform sampler2D flecks;
uniform float dusk;
${vary}
#ifdef LIGHTHOUSE
${penumbra}
#endif

float streetExposure(){
  float sky=1.;
  // The actual street shadow map, including the occlusion of the moving
  // fragment itself. PCF is already filtered by the hardware sampler.
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow light=directionalLightShadows[0];
    vec4 projected=vDirectionalShadowCoord[0];
    #if defined(SHADOWMAP_TYPE_PCF)
      vec3 uvz=projected.xyz/projected.w;
      if(all(greaterThan(uvz,vec3(0.)))&&all(lessThan(uvz,vec3(1.)))){
        uvz.z+=light.shadowBias;
        sky=mix(1.,texture(directionalShadowMap[0],uvz),light.shadowIntensity);
      }
    #else
      sky=getShadow(directionalShadowMap[0],light.shadowMapSize,light.shadowIntensity,light.shadowBias,light.shadowRadius,projected);
    #endif
  #endif
  return sky;
}

// Angle between camera and incident light. Forward scatter makes a
// backlit stone plume swell in brightness without a camera-space bloom.
float phaseFunction(float cosine){
  float g=.437;
  float h=max(.25,1.+g*g-2.*g*cosine);
  return (1.-g*g)*inversesqrt(h*h*h);
}

void main(){
  float d=dot(vCell,vCell);
  if(d>=1.)discard;
  float speck=step(.5,vGrain.w);
  float column=1.-d;
  float tau=vGrain.x;
  float band=1.;
  float slope=1.;
  if(speck<.5){
    float age=vGrain.y;
    float seed=vGrain.z;
    vec2 shift=vec2(.127,-.173)*age+seed;
    vec2 uv=vCell*.117+shift;
    vec3 warp=texture(flecks,uv*.681+.33*seed).rgb-.5;
    vec2 motion=warp.xy*.047+vec2(.023,.017)*age;
    vec3 shape=texture(flecks,uv+motion).rgb;
    vec3 detail=texture(flecks,(uv-motion*.76)*3.115).rgb;
    float suspended=shape.r*.467+detail.b*.31+warp.z*.238;
    float edge=d+warp.x*.42+detail.y*.176;
    float mass=max(0.,1.-edge)*(.817+suspended*.882);
    tau*=mass*smoothstep(-.17,.392,suspended);
    float polar=dot(vCell,vRay.xy);
    slope=.754+.217*polar+.292*(detail.g-.5);
    band=.83+.34*shape.b;
  }else{
    tau*=min(1.,column*2.7);
  }
  if(tau<.005)discard;
  vec3 energy=vLit;
  #if NUM_DIR_LIGHTS > 0
    float tr=streetExposure();
    float phase=phaseFunction(dot(normalize(vView),vRay));
    energy+=directionalLights[0].color*tr*(.114+.154*phase)*slope;
  #endif
  #ifdef LIGHTHOUSE
    if(dusk>.003){
      vec3 delta=vShaft-lampOrigin;
      float r=length(delta.xz);
      float dy=abs(delta.y+r*.117);
      float width=1.04+r*.054;
      if(dy<width&&r>2.9){
        float axis=max(dot(delta.xz,lampDirection.xy),dot(delta.xz,lampDirection.zw));
        float radial=(max(.0,r*r-axis*axis*1.013689)+dy*dy)/(width*width);
        float flux=exp(-5.4*radial)*castLight(delta,r)*dusk;
        float falloff=(49./(12.+r))*(1.-smoothstep(149.,247.,r));
        energy+=vec3(1.,.693,.37)*flux*falloff*3.92;
      }
    }
  #endif
  vec3 tint=vStone*energy*band*(1.+speck*.71);
  gl_FragColor=vec4(tint,1.-exp(-tau));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`

export function particles(climate?:Climate){
 // Static, tileable turbulence table shared by every particle. Only a
 // single 64² RGB data source; independent frequencies evolve in the shader.
 const side=64
 const buf=new Uint8Array(side*side*4)
 let seed=846
 for(let i=0;i<buf.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  buf[i]=seed>>>24
 }
 const flecks=new T.DataTexture(buf,side,side,T.RGBAFormat)
 flecks.wrapS=flecks.wrapT=T.RepeatWrapping
 flecks.magFilter=T.LinearFilter
 flecks.minFilter=T.LinearMipmapLinearFilter
 flecks.generateMipmaps=true
 flecks.needsUpdate=true
 const mat=new T.ShaderMaterial({
  uniforms:{
   ...T.UniformsUtils.merge([T.UniformsLib.lights,T.UniformsLib.fog]),
   flecks:{value:flecks},dusk:climate?.sunset??{value:0},...climate?.beacon
  },
  defines:climate?{LIGHTHOUSE:1}:{},
  lights:true,fog:true,transparent:true,depthWrite:false,
  vertexShader:vertex,fragmentShader:fragment
 })
 return {mat,dispose(){mat.dispose();flecks.dispose()}}
}
