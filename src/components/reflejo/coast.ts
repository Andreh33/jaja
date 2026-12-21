import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { horizon } from './horizon';
import { bounds,canal, clamp, sea } from './ground';

const skyVertex=`
 varying vec3 vRay;
 void main(){
  vRay=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
import {skyFragment} from './horizon/sky';

const waterVertex=`
 uniform mat4 textureMatrix;
 varying vec4 vUv;
 varying vec3 vP;
 void main(){
  vP=(modelMatrix*vec4(position,1.)).xyz;
  vUv=textureMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
 }`;
const waterFragment=`
 varying vec4 vUv;
 varying vec3 vP;
 uniform sampler2D tDiffuse;
 uniform float seconds;
 uniform float dusk;
 uniform float mirrored;
 void main(){
 vec2 p=vP.xz;
 vec3 eye=normalize(cameraPosition-vP);
 float t=seconds;
 vec2 waves=vec2(sin(p.x*.9+t)+.5*sin(p.x*3.7+p.y*1.35+t*1.9),cos(p.y*2.4-t*.83)+.43*sin(p.x*1.6-p.y*4.+t));
 vec2 norm=waves+.31*vec2(sin(p.y*8.3+t*2.1-p.x*3.),sin(p.x*6.4+t*2.2+p.y*4.8));
 vec3 N=normalize(vec3(norm.x*.067,1.,norm.y*.078));
 float fresnel=pow(1.-clamp(dot(N,eye),0.,1.),3.);
 vec3 sky=mix(vec3(.56,.76,.82),vec3(.065,.092,.204),dusk);
 vec3 sea=mix(vec3(.012,.205,.226),vec3(.004,.028,.052),dusk);
 vec2 uv=clamp(vUv.xy/max(vUv.w,.001)+norm*vec2(.004,.015),.001,.999);
 vec3 glass=mix(sky,texture2D(tDiffuse,uv).rgb,mirrored);
 float side=max(abs(p.y-47.2)-7.5,abs(p.x)-59.);
 float rim=(1.-smoothstep(.025,.11,abs(side+.164+.093*waves.x)))*step(side,0.);
 vec3 water=mix(sea,glass,.28+.61*fresnel)+rim*vec3(.21,.32,.28);
 float dotSpec=max(0.,dot(normalize(vec3(.65,.49,.59)),reflect(-eye,N)));
 water+=pow(dotSpec,133.)*vec3(2.,1.24,.57);
 water=mix(water,sky,smoothstep(83.,255.,length(cameraPosition-vP)));
 gl_FragColor=vec4(water,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;

export function coast(scene:T.Scene,renderer:T.WebGLRenderer,mobile:boolean){
 const lightDir=new T.Vector3(.72,.389,.52).normalize();
 const seconds={value:0},clouds={value:0},dusk={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(390,42,18),new T.ShaderMaterial({
  uniforms:{lightDir:{value:lightDir},seconds,clouds,dusk},vertexShader:skyVertex,fragmentShader:skyFragment,
  side:T.BackSide,depthWrite:false,
 }));
 sky.renderOrder=-50;
 scene.add(sky);
 const env=new RoomEnvironment();
 const baker=new T.PMREMGenerator(renderer);
 const reflection=baker.fromScene(env,.02);
 env.dispose();baker.dispose();
 scene.environment=reflection.texture;
 const fog=new T.FogExp2('#f6dfc7',.0084);
 scene.fog=fog;
 const hemi=new T.HemisphereLight('#fff8f1','#c4b8aa',1.45);
 const sun=new T.DirectionalLight('#ffdbaf',3.24);
 const rim=new T.DirectionalLight('#b7e5ff',.91);
 rim.position.set(-5,7,-6);
 sun.castShadow=true;
 const size=mobile?1024:2048;
 sun.shadow.mapSize.set(size,size);
 sun.shadow.normalBias=.026;
 sun.shadow.bias=-.00017;
 Object.assign(sun.shadow.camera,{left:-37,right:37,top:37,bottom:-37,near:.25,far:207});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.radius=1.5;
 scene.add(hemi,sun,sun.target,rim);
 const water=new Reflector(new T.PlaneGeometry(890,890),{
  textureWidth:mobile?384:768,textureHeight:mobile?256:512,clipBias:.001,multisample:0,
  shader:{name:'La dársena',uniforms:{textureMatrix:{value:null},tDiffuse:{value:null},color:{value:null},seconds,dusk,mirrored:{value:0}},vertexShader:waterVertex,fragmentShader:waterFragment}
 });
 water.position.y=sea;
 water.rotation.x=-Math.PI*.5;
 scene.add(water);
 const uniforms=(water.material as T.ShaderMaterial).uniforms;
 const reflect=water.onBeforeRender;
 const gaze=new T.Vector3();
 let mirror=true;
 water.onBeforeRender=function(...args){
  const cam=args[2];
  cam.getWorldDirection(gaze);
  const z=cam.position.z;
  const x=cam.position.x;
  const distance=Math.hypot(Math.max(0,Math.abs(x)-59),Math.max(0,Math.abs(z-47.2)-7.5));
  const inside=Math.abs(x)<=59 && Math.abs(z-47.2)<7.5;
  const reach=(mobile?23:39)+Math.max(0,cam.position.y-4);
  const shore=(x-bounds.west<reach&&gaze.x<.26)||(bounds.east-x<reach&&gaze.x>-.26)||
   (z-bounds.north<reach&&gaze.z<.26)||(bounds.south-z<reach&&gaze.z>-.26);
  const active=mirror&&cam.position.y>sea&&(shore||(distance<reach&&(inside||(47.2-z)*gaze.z>-2)));
  uniforms.mirrored.value=active?1:0;
  if(active){
    water.getReflectionCamera(cam).layers.disable(2);
    reflect.apply(this,args);
  }
 };
 const soil=new T.MeshStandardMaterial({color:'#d1af8a',roughness:.88});
 const bed=new T.BoxGeometry(1,1,1);
 const land=new T.InstancedMesh(bed,soil,4);
 function strip(i:number,x0:number,z0:number,x1:number,z1:number){
  land.setMatrixAt(i,new T.Matrix4().makeScale(x1-x0,2.4,z1-z0).setPosition((x0+x1)/2,-1.2,(z0+z1)/2));
 }
 strip(0,-118,-70.8,118,canal.near);strip(1,-118,canal.far,118,118);
 strip(2,-118,canal.near,-59,canal.far);strip(3,59,canal.near,118,canal.far);
 land.receiveShadow=true;scene.add(land);

 const background=horizon(scene,mobile,renderer,lightDir);
 const evening=new T.Color('#ffdbaf'),moon=new T.Color('#a7d6ff');
 const landDay=new T.Color('#f6dfc7'),landDark=new T.Color('#21304c');
 const tintDay=new T.Color('#d1e4ff'),tintNight=new T.Color('#7098da');
 return {
  atlas:background.atlas,
  quality(expensive:boolean){mirror=expensive},
  update(dt:number,time:number,cam:T.Camera,focus:T.Vector3,night:boolean,wet:number){
   seconds.value=time;clouds.value=wet;
   dusk.value=time<.03&&night?1:clamp(dusk.value+dt*(night?.6:-.6),0,1);
   const u=dusk.value;
   sky.position.copy(cam.position);
   scene.environmentIntensity=.145-.049*u;
   sun.intensity=(4.1-3.13*u)*(1-.55*wet);sun.color.copy(evening).lerp(moon,u);
   rim.intensity=.27-.09*u;
   hemi.color.copy(tintDay).lerp(tintNight,u);hemi.intensity=.74-.36*u;
   fog.density=.0084+.0043*wet;
   fog.color.copy(landDay).lerp(landDark,u);
   background.update(dt,time,cam,u,wet);
   uniforms.seconds.value=time;uniforms.dusk.value=u;
   sun.target.position.set(Math.round(focus.x*2)*.5,Math.round(focus.y),Math.round(focus.z*2)*.5);
   sun.position.copy(sun.target.position).addScaledVector(lightDir,94);
  },
  dispose(){
   for(const node of [water,sky,hemi,rim,sun,sun.target,land])node.removeFromParent();
   reflection.dispose();scene.environment=null;scene.fog=null;sun.shadow.dispose();
   sky.geometry.dispose();sky.material.dispose();water.geometry.dispose();water.dispose();
   soil.dispose();bed.dispose();land.dispose();background.dispose();
  }
 };
}
