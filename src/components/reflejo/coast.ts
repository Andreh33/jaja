import {headland,basin,carve,coastline} from './geography';
import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import {mobileSun} from './visibility';
import {reflectionLayer} from './shopglass';
import {skyFragment} from './horizon/sky';
import { horizon } from './horizon';
import { bounds,clamp, sea } from './ground';

const skyVertex=`
 varying vec3 vRay;
 void main(){
  vRay=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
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
 varying vec4 vUv;
 varying vec3 vP;
 uniform sampler2D tDiffuse;
 uniform float seconds;
 uniform float dusk;
 uniform float mirrored;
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
 vec3 N=normalize(vec3(norm.x*.067,1.,norm.y*.078));
 float fresnel=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 vec3 sky=mix(vec3(.56,.76,.82),vec3(.065,.092,.204),dusk);
 float amber=smoothstep(.04,.39,dusk)*(1.-smoothstep(.59,.955,dusk))*(1.-storm*.79);
 sky=mix(sky,vec3(1.13,.331,.115),amber*.81);
 vec3 sea=mix(vec3(.029,.123,.136),vec3(.004,.028,.052),dusk);
 vec2 uv=clamp(vUv.xy/max(vUv.w,.001)+norm*vec2(.004,.015),.001,.999);
 vec3 glass=mirrored>.5?texture2D(tDiffuse,uv).rgb:sky;
 float side=max(abs(p.y-47.2)-7.5,abs(p.x)-59.);
 float rim=(1.-smoothstep(.025,.11,abs(side+.164+.093*waves.x)))*step(side,0.);
 vec3 water=mix(sea,glass,.147+.556*fresnel)+rim*vec3(.21,.32,.28);
 float dotSpec=max(0.,dot(lightDir,reflect(-eye,N)));
 vec3 glitter=mix(vec3(1.78,1.02,.504),vec3(.118,.181,.274),dusk);
 glitter=mix(glitter,vec3(1.89,.566,.144),amber);
 water+=(1.-.86*storm)*(.198*pow(dotSpec,42.)+2.92*pow(dotSpec,264.))*glitter;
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
  uniforms:{lightDir:{value:lightDir},seconds,clouds,dusk,thunderhead},vertexShader:skyVertex,fragmentShader:skyFragment,
  side:T.BackSide,depthWrite:false,
 }));
 sky.renderOrder=990;
 scene.add(sky);
 // The prefiltered probe uses the very same sky and glancing sun as the
 // playable waterfront. Occlude the lower hemisphere with the colour of
 // the paving to avoid a band of glowing sky beneath horizontal objects.
 const probe=new T.Scene();
 const baker=new T.PMREMGenerator(renderer);
 const dome=sky.clone();dome.material=sky.material.clone();
 dome.material.toneMapped=false;
 const lower=new T.Mesh(new T.PlaneGeometry(593,593),new T.MeshBasicMaterial({color:'#81654e',toneMapped:false}));
 lower.position.y=-1.42;lower.rotation.x=-Math.PI*.5;
 probe.add(dome,lower);
 const reflection=baker.fromScene(probe,0,.1,500,{size:mobile?96:192});
 dome.material.dispose();probe.clear();lower.geometry.dispose();lower.material.dispose();baker.dispose();
 scene.environment=reflection.texture;
 const fog=new T.FogExp2('#f6dfc7',.0084);
 scene.fog=fog;
 const hemi=new T.HemisphereLight('#fff8f1','#c4b8aa',1.45);
 const sun=new T.DirectionalLight('#ffdbaf',3.24);
 const rim=new T.DirectionalLight('#b7e5ff',.91);
 rim.position.set(-5,7,-6);
 sun.castShadow=true;
 // Reduce area and depth resolution together to keep the size of one
 // shadow texel at street level. The desktop footprint stays untouched.
 const half=mobile?27.75:37;
 const size=Math.min(renderer.capabilities.maxTextureSize,mobile?1152:3072);
 sun.shadow.autoUpdate=!mobile;
 sun.shadow.mapSize.set(size,size);
 sun.shadow.normalBias=.015;
 sun.shadow.bias=-.000086;
 Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:.25,far:207});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.radius=1.71;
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
 const reflect=water.onBeforeRender;
 const gaze=new T.Vector3();
 let mirror=true,mirrorTime=-Infinity;
 const lastWaterEye=new T.Vector3(),lastWaterGaze=new T.Vector3();
 water.onBeforeRender=function(...args){
  const cam=args[2];
  cam.getWorldDirection(gaze);
  const z=cam.position.z;
  const x=cam.position.x;
  const distance=Math.hypot(Math.max(0,Math.abs(x)-59),Math.max(0,Math.abs(z-47.2)-7.5));
  const inside=Math.abs(x)<=59 && Math.abs(z-47.2)<7.5;
  const reach=(mobile?23:39)+Math.max(0,cam.position.y-4);
  const shore=(z>basin.near-reach&&Math.abs(x)<basin.x+reach)||(x-bounds.west<reach&&gaze.x<.26)||(bounds.east-x<reach&&gaze.x>-.26)||
   (z-bounds.north<reach&&gaze.z<.26)||(bounds.south-z<reach&&gaze.z>-.26);
  const active=x<393&&mirror&&cam.position.y>sea&&(shore||(distance<reach&&(inside||(47.2-z)*gaze.z>-2)));
  uniforms.mirrored.value=active?1:0;
  if(active){
    // Reflector stores world-to-texture coordinates. Reuse that projection
    // between refreshes while the wave field still animates at frame rate.
    const now=seconds.value;
    if(mobile&&now>=mirrorTime&&now-mirrorTime<.081&&
       lastWaterEye.distanceToSquared(cam.position)<.22&&lastWaterGaze.dot(gaze)>.997)return;
    lastWaterEye.copy(cam.position);lastWaterGaze.copy(gaze);mirrorTime=now;
    water.getReflectionCamera(cam).layers.disable(2);
    reflect.apply(this,args);
  }
 };
 const soil=new T.MeshStandardMaterial({color:'#d1af8a',roughness:.88});
 const bed=new T.BoxGeometry(1,1,1);
 const land=new T.InstancedMesh(bed,soil,headland.length);
 headland.forEach(([x0,z0,x1,z1],i)=>{
  land.setMatrixAt(i,new T.Matrix4().makeScale(x1-x0,2.4,z1-z0).setPosition((x0+x1)/2,-1.2,(z0+z1)/2));
 });
 for(const node of [hemi,sun,rim,sky,land])node.layers.enable(reflectionLayer);
 land.receiveShadow=true;scene.add(land);

 const background=horizon(scene,mobile,renderer,lightDir);
 // Snap within the light basis. Rounding world x/z moves the silhouette
 // by an arbitrary fraction of a texel at each step.
 const lightU=new T.Vector3(lightDir.z,0,-lightDir.x).normalize();
 const lightV=new T.Vector3().crossVectors(lightDir,lightU);
 const anchor=new T.Vector3();
 const unit=2*half/size;
 const footprint={anchor:sun.target.position,right:lightU,up:lightV,half,fine:true};
 let shadowTime=-Infinity;
 const evening=new T.Color('#ffce98'),moon=new T.Color('#a7d6ff');
 const landDay=new T.Color('#f4d2aa'),landDark=new T.Color('#21304c');
 const tunnelColour=new T.Color('#15272a');
 const tintDay=new T.Color('#b6dafe'),tintNight=new T.Color('#7098da');
 const ember=new T.Color('#ff9a54'),glow=new T.Color('#ffab67'),slate=new T.Color('#8397ad');
 const stormLight=new T.Color('#c7daf2'),violet=new T.Color('#bbafcf');
 const wetFog=new T.Color();
 return {
  splash,atlas:background.atlas,waterLens:(cam:T.Camera)=>water.getReflectionCamera(cam),
  quality(expensive:boolean){mirror=footprint.fine=expensive;mirrorTime=-Infinity},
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
   scene.environmentIntensity=(.338-.267*u)*(1.-.36*wet);
   sun.intensity=(4.62-3.68*u)*(1-.61*wet);
   sun.color.copy(evening).lerp(moon,u).lerp(ember,amber).lerp(stormLight,wet*.57);
   rim.intensity=.19-.076*u+.393*pulse;
   hemi.color.copy(tintDay).lerp(tintNight,u).lerp(violet,amber*.69).lerp(stormLight,pulse*.55);
   hemi.intensity=.769-.364*u+.274*pulse;
   const interior=cam.position.z< -72&&cam.position.z> -152&&Math.abs(cam.position.x)<77?T.MathUtils.smoothstep(-cam.position.y,.1,3.7):0;
   const haze=cam.position.x>350?(mobile?.00583:.00536):.00672;
   fog.density=T.MathUtils.lerp(T.MathUtils.lerp(haze,.0117,wet),.0126,interior);
   wetFog.copy(slate).lerp(landDark,u);
   fog.color.copy(landDay).lerp(landDark,u).lerp(glow,amber*.83).lerp(wetFog,wet*.72)
    .lerp(stormLight,.14*pulse).lerp(tunnelColour,interior);
   background.update(dt,time,cam,u,wet);
   uniforms.seconds.value=time;uniforms.dusk.value=u;uniforms.storm.value=wet;
   cam.getWorldDirection(gaze);
   anchor.copy(focus).addScaledVector(gaze,5.25);
   if(mobile)mobileSun.set(cam,footprint);
   // Keep the map and its view matrix in lockstep. Fast camera cuts and
   // large changes of focus always get a fresh depth pass immediately.
   if(!mobile||!sun.shadow.map||time<shadowTime||time-shadowTime>=(mirror ? .049 : .089)||
      anchor.distanceToSquared(sun.target.position)>2.25){
    const u0=anchor.dot(lightU),v0=anchor.dot(lightV);
    sun.target.position.copy(anchor).addScaledVector(lightU,Math.round(u0/unit)*unit-u0).addScaledVector(lightV,Math.round(v0/unit)*unit-v0);
    sun.position.copy(sun.target.position).addScaledVector(lightDir,94);
    if(mobile){sun.shadow.needsUpdate=true;shadowTime=time}
   }
  },
  dispose(){
   for(const node of [water,sky,hemi,rim,sun,sun.target,land])node.removeFromParent();
   reflection.dispose();scene.environment=null;scene.fog=null;sun.shadow.dispose();
   sky.geometry.dispose();sky.material.dispose();water.geometry.dispose();water.dispose();
   soil.dispose();bed.dispose();land.dispose();background.dispose();
  }
 };
}
