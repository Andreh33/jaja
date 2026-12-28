import {headland,basin,carve,coastline} from './geography';
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {mobileSun} from './visibility';
import {reflectionLayer,reflectionLimit} from './shopglass';
import {skyFragment} from './horizon/sky';
import { horizon } from './horizon';
import { valleyHaze } from './horizon/air';
import { reflectedSky } from './horizon/reflected';
import { bounds,clamp, sea } from './ground';
import type { GraphicsLevel } from './graphics';

// Keep the shadow projection and the visibility footprint together.
// Between depth passes neither the light matrix nor its origin may drift.
export function sunShadows(sun:T.DirectionalLight,lightDir:T.Vector3,mobile:boolean,maxTextureSize:number){
 const half=mobile?27.75:37;
 const {shadow}=sun;
 sun.castShadow=true;
 shadow.autoUpdate=false;
 shadow.bias=-.000086;
 Object.assign(shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:.25,far:207});
 shadow.camera.updateProjectionMatrix();
 const right=new T.Vector3(lightDir.z,0,-lightDir.x).normalize();
 const up=new T.Vector3().crossVectors(lightDir,right);
 const anchor=new T.Vector3(),gaze=new T.Vector3();
 const footprint={anchor:sun.target.position,right,up,half,fine:true};
 let highResolution=false,film=false,last=-Infinity,interval=0,unit=0,current:GraphicsLevel|undefined;
 function graphics(level:GraphicsLevel,world:GraphicsLevel='balanced',detail=false,cinema=false){
  // The mobile visibility pass also reads this footprint. Its draw distance
  // belongs to the world setting, independently of shadow resolution.
  footprint.fine=world!=='performance';
  const ultra=level==='ultra',fast=level==='performance';
  const next=ultra&&cinema;
  if(level===current&&highResolution===detail&&film===next)return;
  film=next;
  highResolution=detail;
  current=level;
  // An 8K output does not need an 8K square shadow allocation. Keep the
  // same 74 m footprint and spend an extra 12.5% per axis on silhouettes.
  const high=film?(mobile?2304:4608):detail?(mobile?2048:4096):mobile?1152:3072;
  const size=Math.min(maxTextureSize,ultra?high:fast?(mobile?768:1280):(mobile?1024:2048));
  interval=mobile?(ultra?1/20:fast?1/11:1/15):ultra?0:fast?1/15:1/30;
  unit=2*half/size;
  // mapSize is used on first allocation only. Resize the same live target
  // so Three releases the previous framebuffer, keeping its depth sampler.
  shadow.mapSize.set(size,size);
  shadow.map?.setSize(size,size);
  // Express the offset in shadow texels, not a constant percentage of
  // the camera range. At low sun elevations the outer PCF taps used to
  // fall behind the receiver itself, printing stripes across flat streets.
  const scale=Math.sqrt(size/Math.min(maxTextureSize,high));
  shadow.radius=(film?1.07:1.23)*scale;
  shadow.normalBias=unit*(.68+.46*shadow.radius);
  shadow.bias=-unit*.54/(shadow.camera.far-shadow.camera.near);
  shadow.needsUpdate=true;
  last=-Infinity;
 }
 graphics('ultra');
 function update(camera:T.Camera,focus:T.Vector3,time:number){
  if(mobile)mobileSun.set(camera,footprint);
  camera.getWorldDirection(gaze);
  anchor.copy(focus).addScaledVector(gaze,5.25);
  // Always refresh on cuts. Expire even for a stationary camera: traffic,
  // crowds and other dynamic casters can move independently of the player.
  if(shadow.map&&time>=last&&time-last+.001<interval&&anchor.distanceToSquared(sun.target.position)<=2.25)return;
  const x=anchor.dot(right),y=anchor.dot(up);
  sun.target.position.copy(anchor).addScaledVector(right,Math.round(x/unit)*unit-x)
   .addScaledVector(up,Math.round(y/unit)*unit-y);
  if(film||!mobile){
   // Stabilise the depth origin as well as both texture axes while driving.
   const z=anchor.dot(lightDir);
   sun.target.position.addScaledVector(lightDir,Math.round(z/unit)*unit-z);
  }
  sun.position.copy(sun.target.position).addScaledVector(lightDir,94);
  shadow.needsUpdate=true;
  last=time;
 }
 return {graphics,update};
}

// Wave normals, ripples and the analytic sky keep animating on the main
// pass even when planar captures are disabled or reused for a few frames.
export function waterReflections(water:Reflector,mobile:boolean,seconds:T.IUniform<number>,limit=Infinity){
 const reflect=water.onBeforeRender;
 const uniforms=(water.material as T.ShaderMaterial).uniforms;
 const mirror=uniforms.mirrored;
 const film=uniforms.cinema={value:0};
 const gaze=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3();
 let last=-Infinity,interval=0,current:GraphicsLevel|undefined;
 let enhanced=false;
 function graphics(level:GraphicsLevel,detail=false,cinema=false){
  const high=level==='ultra'&&(detail||cinema);
  const next=Number(level==='ultra'&&cinema);
  if(current===level&&enhanced===high&&film.value===next)return;
  film.value=next;
  enhanced=high;
  current=level;
  last=-Infinity;
  mirror.value=0;
  const target=water.getRenderTarget();
  if(level==='performance'){
   target.setSize(1,1);
   return;
  }
  const width=Math.min(limit,film.value?(mobile?768:1920):(enhanced?1152:level==='ultra'?768:576)*(mobile?.5:1));
  target.setSize(width,Math.max(1,Math.round(width*2/3)));
  interval=mobile?(level==='ultra'?.081:.1):level==='ultra'?0:1/30;
 }
 graphics('ultra');
 water.onBeforeRender=function(...args){
  if(current==='performance')return;
  const cam=args[2];
  cam.getWorldDirection(gaze);
  const {x,y,z}=cam.position;
  const distance=Math.hypot(Math.max(0,Math.abs(x)-59),Math.max(0,Math.abs(z-47.2)-7.5));
  const inside=Math.abs(x)<=59&&Math.abs(z-47.2)<7.5;
  const reach=(mobile?23:39)+Math.max(0,y-4);
  const shore=(z>basin.near-reach&&Math.abs(x)<basin.x+reach)||(x-bounds.west<reach&&gaze.x<.26)||(bounds.east-x<reach&&gaze.x>-.26)||
   (z-bounds.north<reach&&gaze.z<.26)||(bounds.south-z<reach&&gaze.z>-.26);
  const active=x<393&&y>sea&&(shore||(distance<reach&&(inside||(47.2-z)*gaze.z>-2)));
  mirror.value=active?1:0;
  if(!active){last=-Infinity;return}
  const now=seconds.value;
  if(now>=last&&now-last+.001<interval&&eye.distanceToSquared(cam.position)<.22&&aim.dot(gaze)>.997)return;
  eye.copy(cam.position);aim.copy(gaze);last=now;
  water.getReflectionCamera(cam).layers.disable(2);
  reflect.apply(this,args);
 };
 return graphics;
}

const skyVertex=`
 varying vec3 vRay;
 void main(){
  vRay=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  // Keep the 390 m dome in the reflection probe, but draw the sky at
  // infinity so it never paints over the real skyline or the railway.
  gl_Position.z=gl_Position.w;
 }`;

// Keep the planar projection used by Reflector. Cut away solid land before
// rasterisation on tile-based GPUs instead of running waves under the city.
function seaSurface(){
 const positions:number[]=[],indices:number[]=[];
 for(const [w,n,e,s] of carve([[-445,-445,445,445]],coastline)){
  const i=positions.length/3;
  // The local plane faces +Z. Rotation around X maps local Y to world -Z.
  positions.push(w,-s,0,e,-s,0,e,-n,0,w,-n,0);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 mesh.setIndex(indices);
 return mesh;
}
const waterVertex=`
 uniform mat4 textureMatrix;
 varying vec4 vUv;
 varying vec3 vP;
 void main(){
  vP=(modelMatrix*vec4(position,1.)).xyz;
  vUv=textureMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
 }`;
const waterFragment=(mobile:boolean)=>`
 ${reflectedSky}
 varying vec4 vUv;
 varying vec3 vP;
 uniform sampler2D tDiffuse;
 uniform float seconds;
 uniform float dusk;
 uniform float mirrored;
 uniform float cinema;
 uniform vec3 lightDir;
 uniform float storm;
 uniform vec4 wake[12];
 uniform int wakeCount;
 void main(){
 vec2 p=vP.xz;
 ${mobile?'':'if(p.y< -70.&&abs(p.x)<77.&&p.y> -152.)discard;'}
 vec3 eye=normalize(cameraPosition-vP);
 float t=seconds;
 vec2 waves=vec2(sin(p.x*.9+t)+.5*sin(p.x*3.7+p.y*1.35+t*1.9),cos(p.y*2.4-t*.83)+.43*sin(p.x*1.6-p.y*4.+t));
 vec2 norm=waves+.31*vec2(sin(p.y*8.3+t*2.1-p.x*3.),sin(p.x*6.4+t*2.2+p.y*4.8));
 float nearBand=1.-smoothstep(8.,75.,length(cameraPosition-vP));
 vec2 small=vec2(sin(dot(p,vec2(13.13,-8.51))+t*1.14+norm.x),cos(dot(p,vec2(10.3,17.4))-t*1.72+norm.y));
 norm+=.134*small*nearBand;
 norm*=.57+.39*nearBand+.66*storm;
 float foam=0.;
 if(nearBand>.0){
  for(int i=0;i<12;i++){
   if(i>=wakeCount)break;
   vec2 offset=p-wake[i].xy;
   float age=max(0.,seconds-wake[i].z);
   float square=dot(offset,offset);
   if(square>12.||age>1.92)continue;
   float r=sqrt(square+.00001);
   float front=r-age*1.52;
   float wave=sin(21.*front+.36*small.x)*exp(-9.*abs(front));
   float trough=.39*sin(24.*front+1.7)*exp(-11.*abs(front+.227));
   float gain=wake[i].w*(1.-smoothstep(.0,1.92,age));
   norm+=gain*(wave+trough)*4.1*(offset/r);
   float edge=front+.041*small.y;
   foam+=gain*exp(-28.*abs(edge))*(.62+.37*small.x)*(.77+.21*small.y);
  }
 }
 // Fine capillary waves break up the reflection near the camera. Filter
 // them out before they are thinner than a pixel at grazing angles.
 if(cinema>.5){
  vec2 phase=vec2(dot(p,vec2(29.1,-15.7)),dot(p,vec2(17.6,32.4)));
  vec2 visible=1.-smoothstep(vec2(.6),vec2(2.8),fwidth(phase));
  norm+=nearBand*(.066+.034*storm)*visible*sin(phase+small*.72+t*vec2(2.7,-3.3));
 }
 vec3 N=normalize(vec3(norm.x*.067,1.,norm.y*.078));
 float fresnel=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 vec3 sky=skyRadiance(reflect(-eye,N),dusk,storm,.44);
 float amber=smoothstep(.04,.39,dusk)*(1.-smoothstep(.59,.955,dusk))*(1.-storm*.79);
 vec3 sea=mix(vec3(.029,.123,.136),vec3(.004,.028,.052),dusk);
 vec2 uv=vUv.xy/max(vUv.w,.001)+norm*vec2(.004,.015);
 vec3 glass=mirrored>.5?texture2D(tDiffuse,clamp(uv,.001,.999)).rgb:sky;
 float reflected=.147+.556*fresnel;
 if(cinema>.5){
  // Fade into the sky instead of dragging the last column of the capture
  // over the water. Glancing angles carry a clearer reflection.
  float border=.5-max(abs(uv.x-.5),abs(uv.y-.5));
  glass=mix(sky,glass,smoothstep(.0,.018,border));
  float grazing=1.-clamp(dot(N,eye),0.,1.);
  reflected=.117+.747*pow(grazing,5.)+.071*fresnel;
 }
 float side=max(abs(p.y-47.2)-7.5,abs(p.x)-59.);
 float rim=(1.-smoothstep(.025,.11,abs(side+.164+.093*waves.x)))*step(side,0.);
 vec3 water=mix(sea,glass,reflected)+rim*vec3(.21,.32,.28);
 float dotSpec=max(0.,dot(lightDir,reflect(-eye,N)));
 vec3 glitter=mix(vec3(1.78,1.02,.504),vec3(.118,.181,.274),dusk);
 glitter=mix(glitter,vec3(1.89,.566,.144),amber);
 water+=(1.-storm)*(1.-storm)*(.198*pow(dotSpec,42.)+2.92*pow(dotSpec,264.))*glitter;
 water+=vec3(.44,.55,.57)*min(foam*nearBand,1.)*(1.-.88*dusk);
 water*=1.-.22*storm;
 water=mix(water,sky,smoothstep(83.,255.,length(cameraPosition-vP)));
 gl_FragColor=vec4(water,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;

export function coast(scene:T.Scene,renderer:T.WebGLRenderer,mobile:boolean){
 const lightDir=new T.Vector3(.72,.389,.52).normalize();
 const seconds={value:0},clouds={value:0},dusk={value:0},thunderhead={value:new T.Vector4(0,0,1,0)};
 const sky=new T.Mesh(new T.SphereGeometry(390,42,18),new T.ShaderMaterial({
  defines:mobile?{SKY_COMPACT:1}:{},
  uniforms:{lightDir:{value:lightDir},seconds,clouds,dusk,thunderhead},vertexShader:skyVertex,fragmentShader:skyFragment,
  side:T.BackSide,depthWrite:false,
 }));
 sky.renderOrder=990;
 scene.add(sky);
 // The prefiltered probe uses the very same sky and glancing sun as the
 // playable waterfront. Occlude the lower hemisphere with the colour of
 // the paving to avoid a band of glowing sky beneath horizontal objects.
 function bakeSky(){
  const probe=new T.Scene();
  const baker=new T.PMREMGenerator(renderer);
  const dome=sky.clone();dome.material=sky.material.clone();
  dome.material.toneMapped=false;
  const lower=new T.Mesh(new T.PlaneGeometry(593,593),new T.MeshBasicMaterial({color:'#81654e',toneMapped:false}));
  lower.position.y=-1.42;lower.rotation.x=-Math.PI*.5;
  probe.add(dome,lower);
  try{
   const reflection=baker.fromScene(probe,0,.1,500,{size:mobile?96:192});
   scene.environment=reflection.texture;
   return reflection;
  }finally{
   dome.material.dispose();probe.clear();lower.geometry.dispose();lower.material.dispose();baker.dispose();
  }
 }
 let reflection:ReturnType<typeof bakeSky>|null=bakeSky();
 function releaseSky(){
  scene.environment=null;
  reflection?.dispose();
  reflection=null;
 }
 const fog=new T.FogExp2('#f6dfc7',.0084);
 scene.fog=fog;
 const hemi=new T.HemisphereLight('#fff8f1','#c4b8aa',1.45);
 const sun=new T.DirectionalLight('#ffdbaf',3.24);
 const rim=new T.DirectionalLight('#b7e5ff',.91);
 rim.position.set(-5,7,-6);
 const limit=reflectionLimit(renderer);
 const shadows=sunShadows(sun,lightDir,mobile,limit);
 scene.add(hemi,sun,sun.target,rim);
 const water=new Reflector(mobile?seaSurface():new T.PlaneGeometry(890,890),{
  textureWidth:mobile?384:768,textureHeight:mobile?256:512,clipBias:.001,multisample:0,
  shader:{name:'La dársena',uniforms:{textureMatrix:{value:null},tDiffuse:{value:null},color:{value:null},seconds,dusk,lightDir:{value:lightDir},storm:clouds,mirrored:{value:0}},vertexShader:waterVertex,fragmentShader:waterFragment(mobile)}
 });
 water.position.y=sea;
 water.rotation.x=-Math.PI*.5;
 scene.add(water);
 const uniforms=(water.material as T.ShaderMaterial).uniforms;
 const ripples=Array.from({length:12},()=>new T.Vector4());
 uniforms.wake={value:ripples};
 uniforms.wakeCount={value:0};
 let index=0,disturbance=-10;
 function splash(x:number,z:number,weight:number){
  disturbance=seconds.value;
  ripples[index++%12].set(x,z,disturbance,weight);
  uniforms.wakeCount.value=Math.min(index,12);
 }
 const reflections=waterReflections(water,mobile,seconds,limit);
 const soil=new T.MeshStandardMaterial({color:'#d1af8a',roughness:.88});
 const bed=new T.BoxGeometry(1,1,1);
 const land=new T.InstancedMesh(bed,soil,headland.length);
 headland.forEach(([x0,z0,x1,z1],i)=>{
  land.setMatrixAt(i,new T.Matrix4().makeScale(x1-x0,2.4,z1-z0).setPosition((x0+x1)/2,-1.2,(z0+z1)/2));
 });
 for(const node of [hemi,sun,rim,sky,land])node.layers.enable(reflectionLayer);
 land.receiveShadow=true;scene.add(land);

 const background=horizon(scene,mobile,renderer,lightDir);
 const evening=new T.Color('#ffd7ae'),moon=new T.Color('#a7d6ff');
 const landDay=new T.Color('#eed9ba'),landDark=new T.Color('#21304c');
 const tunnelColour=new T.Color('#15272a');
 const tintDay=new T.Color('#b4d7ff'),tintNight=new T.Color('#7098da');
 const ember=new T.Color('#ff9a54'),glow=new T.Color('#ffab67'),slate=new T.Color('#8397ad');
 const stormLight=new T.Color('#c7daf2'),violet=new T.Color('#bbafcf');
 const wetFog=new T.Color();
 const highSky=new T.Color('#c0d0d5'),softEvening=new T.Color('#f5b27c');
 const earthLight=new T.Color('#c4b8aa'),groundShade=new T.Color('#666682'),rainShade=new T.Color('#879aa6');
 const broadHaze=new T.Color();
 let visibility=0;
 return {
  splash,atlas:background.atlas,waterLens:(cam:T.Camera)=>water.getReflectionCamera(cam),
  // Release the probe with the renderer that allocated it. After WebGL
  // restores, its old framebuffer, depth buffer and texture are invalid.
  releaseTargets(){
   releaseSky();
   sun.shadow.map?.dispose();
   water.getRenderTarget().dispose();
  },
  restore(){
   reflection=bakeSky();
   sun.shadow.needsUpdate=true;
  },
  graphics(shadowLevel:GraphicsLevel,reflectionLevel:GraphicsLevel,world?:GraphicsLevel,detail=false,cinema=false){
   shadows.graphics(shadowLevel,world,detail,cinema);
   reflections(reflectionLevel,detail,cinema);
  },
  update(dt:number,time:number,cam:T.Camera,focus:T.Vector3,night:boolean,wet:number,transition?:number){
   seconds.value=time;clouds.value=wet;
   if(time-disturbance>1.93)uniforms.wakeCount.value=index=0;
   dusk.value=transition??(time<.03&&night?1:clamp(dusk.value+dt*(night?.132:-.132),0,1));
   const u=dusk.value;
   const smooth=T.MathUtils.smoothstep;
   const amber=smooth(u,.04,.39)*(1-smooth(u,.59,.955))*(1-wet*.79);
   // A distant discharge diffuses through the cloud before fading out.
   // One broad pulse per cell, never a series of full-screen flashes.
   const cell=Math.floor(time/19),angle=cell*2.39996+.87;
   const age=time-cell*19-7.4-3.1*Math.sin(cell*13.71);
   const pulse=smooth(wet,.65,.99)*smooth(age,0,.138)*(1-smooth(age,.138,.75));
   thunderhead.value.set(Math.sin(angle),.254,Math.cos(angle),pulse);
   sky.position.copy(cam.position);
   scene.environmentIntensity=(.344-.277*u)*(1.-.38*wet);
   // The ambient bounce from the ground cools after sunset. Avoid flat,
   // chalky highlights on plaster and wet, highly reflective façades.
   hemi.groundColor.copy(earthLight).lerp(groundShade,u).lerp(rainShade,wet*.72);
   rim.color.setRGB(.47,.78,1.).lerp(violet,u*.64).lerp(stormLight,wet);
   sun.intensity=(4.81-3.87*u)*(1-.61*wet);
   sun.color.copy(evening).lerp(moon,u).lerp(ember,amber).lerp(stormLight,wet*.57);
   rim.intensity=.264-.092*u+.12*amber+.393*pulse;
   hemi.color.copy(tintDay).lerp(tintNight,u).lerp(violet,amber*.69).lerp(stormLight,pulse*.55);
   hemi.intensity=.769-.364*u+.274*pulse;
   const interior=cam.position.z< -72&&cam.position.z> -152&&Math.abs(cam.position.x)<77?T.MathUtils.smoothstep(-cam.position.y,.1,3.7):0;
   const valley=smooth(cam.position.x,350,920);
   const reach=scene.userData.vegaHorizon??0;
   const goal=valleyHaze(reach,mobile,cam.position.y);
   visibility=visibility?T.MathUtils.damp(visibility,goal,3.8,dt):goal;
   const haze=T.MathUtils.lerp(.00672,visibility,valley);
   fog.density=T.MathUtils.lerp(T.MathUtils.lerp(haze,.0117,wet),.0126,interior);
   wetFog.copy(slate).lerp(landDark,u);
   broadHaze.copy(highSky).lerp(softEvening,amber);
   fog.color.copy(landDay).lerp(broadHaze,valley*.42).lerp(landDark,u).lerp(glow,amber*.83).lerp(wetFog,wet*.72)
    .lerp(stormLight,.14*pulse).lerp(tunnelColour,interior);
   background.update(dt,time,cam,u,wet);
   uniforms.seconds.value=time;uniforms.dusk.value=u;uniforms.storm.value=wet;
   shadows.update(cam,focus,time);
  },
  dispose(){
   for(const node of [water,sky,hemi,rim,sun,sun.target,land])node.removeFromParent();
   releaseSky();scene.fog=null;sun.shadow.dispose();
   sky.geometry.dispose();sky.material.dispose();water.geometry.dispose();water.dispose();
   soil.dispose();bed.dispose();land.dispose();background.dispose();
  }
 };
}
