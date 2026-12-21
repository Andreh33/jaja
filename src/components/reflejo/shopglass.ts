import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { Ground } from './ground';

// One view of the opposite pavement, shared by every pane on the same
// frontage. The reflected camera excludes all other mirrors and the water.
// The shader can continue to reproject the last view between captures.
export const reflectionLayer=5;
const glassVertex=`
varying vec3 worldPoint;
varying vec3 face;
varying vec3 dye;
varying vec2 tile;
varying float depth;
varying float tall;
void main(){
 vec4 vertex=instanceMatrix*vec4(position,1.);
 vec4 eye=viewMatrix*vertex;
 worldPoint=vertex.xyz;
 face=normalize(mat3(instanceMatrix)*normal);
 tile=uv;
 depth=-eye.z;
 dye=instanceColor.rgb;
 tall=length(instanceMatrix[1].xyz);
 gl_Position=projectionMatrix*eye;
}
`;
const glassFragment=`
varying vec3 worldPoint;
varying vec3 face;
varying vec3 dye;
varying vec2 tile;
varying float depth;
varying float tall;
uniform float time;
uniform float wet;
uniform float dusk;
uniform mat4 opposite;
uniform vec4 facade;
uniform float strength;
uniform sampler2D street;
uniform sampler2D noiseMap;
float sparkle(vec2 p){
 vec2 cell=floor(p);
 vec3 grain=textureLod(noiseMap,cell/256.,0.).rgb;
 vec2 center=grain.rg*.67+.165;
 center.y+=sin(time*.61+grain.b*35.)*.035;
 vec2 uv=fract(p)-center;
 return (1.-smoothstep(.013,.121,length(uv*vec2(1.42,.97))))*step(.692,grain.b);
}
void main(){
 vec3 n=normalize(face);
 vec3 eye=normalize(cameraPosition-worldPoint);
 float side=abs(dot(eye,n));
 float sheen=pow(1.-side,4.);
 vec3 r=reflect(-eye,n);
 vec2 p=vec2(dot(worldPoint,vec3(n.z,0.,-n.x)),worldPoint.y);
 vec2 edge=min(tile,1.-tile);
 float seal=1.-smoothstep(.002,.021,min(edge.x,edge.y));
 vec2 cloudy=texture2D(noiseMap,p*vec2(.007,.0019)).rg;
 float running=0.;
 if(wet>.01&&depth<14.)running=wet*(sparkle(p*vec2(18.,12.))+sparkle(p*vec2(27.,22.)+vec2(.28,time*.251)));
 vec2 wave=(cloudy-.5)*.003+running*.0071;
 vec3 ambient=mix(vec3(.171,.164,.143),vec3(.497,.631,.776),smoothstep(-.048,.116,r.y+wave.x));
 ambient=mix(ambient,vec3(.35,.571,.772),smoothstep(.13,.41,r.y));
 float beam=pow(max(0.,dot(r,normalize(vec3(.72,.389,.52)))),182.);
 ambient*=mix(1.,.088,dusk);
 ambient+=vec3(1.,.783,.51)*(.92*beam+.078*step(.381,cloudy.y)*seal)*(1.-dusk);
 float offset=abs(dot(facade.xyz,worldPoint)+facade.w);
 float weight=(1.-smoothstep(.038,.292,offset))*smoothstep(.89,.99,abs(dot(n,facade.xyz)))*strength;
 if(weight>.0001){
  vec4 q=opposite*vec4(worldPoint,1.);
  vec2 st=q.xy/max(q.w,.0001)+wave;
  float mask=smoothstep(.0,.052,.5-max(abs(st.x-.5),abs(st.y-.5)));
  vec3 capture=textureLod(street,clamp(st,.002,.998),0.).rgb;
  ambient=mix(ambient,capture,weight*mask);
 }
 float deposits=smoothstep(.86,1.,cloudy.x+cloudy.y*.164)*.064;
 float opacity=.223+.446*sheen+.071*seal+.22*running+deposits;
 float coverage=smoothstep(.19,1.36,tall);
 vec3 srfc=mix(dye*.442,ambient*vec3(.829,.957,.985),.52+.399*sheen+.244*weight);
 srfc+=vec3(.046,.051,.056)*running;
 float mist=1.-exp(-depth*depth*mix(.000045,.000121,wet));
 srfc=mix(srfc,mix(vec3(.69,.613,.482),vec3(.022,.048,.095),dusk),mist);
 gl_FragColor=vec4(srfc,clamp(opacity*(.866+.214*coverage)*mix(1.,.794,dusk),.118,.743));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`;
export function shopGlass(ground:Ground,compact:boolean,wet:{value:number},dusk:{value:number},grain:T.Texture){
 const opposite={value:new T.Matrix4()};
 const facade={value:new T.Vector4()};
 const strength={value:0},time={value:0};
 const mask=new T.PlaneGeometry();
 const view=new Reflector(mask,{textureWidth:compact?392:760,textureHeight:compact?249:471,clipBias:.00009,multisample:0});
 const street={value:view.getRenderTarget().texture};
 const mat=new T.ShaderMaterial({
  uniforms:{time,wet,dusk,opposite,facade,street,strength,noiseMap:{value:grain}},
  vertexShader:glassVertex,fragmentShader:glassFragment,transparent:true,depthWrite:false,side:T.FrontSide
 });
 const panes=ground.pieces.filter(o=>{
  const p=o.part;
  return p.surface==='glass'&&!p.opaque&&!p.automobile&&p.carrier===undefined&&p.h>=.89&&p.w>=.526&&p.d<=.32&&!p.rx&&!p.rz&&(!p.shape||p.shape==='box');
 }).map(o=>{
  const {x,y,z,ry=0}=o.part;
  return {o,normal:new T.Vector3(Math.sin(ry),0,Math.cos(ry)),point:new T.Vector3(x,y,z)};
 });
 const facing=new T.Vector3(),offset=new T.Vector3(),point=new T.Vector3(),normal=new T.Vector3(),lastPoint=new T.Vector3(),lastAim=new T.Vector3();
 const plus=new T.Vector3(0,0,1);
 const inverse=new T.Matrix4();
 const shell=new T.Group();
 let then=-10,revision=-1,intensity=0;
 function update(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,seconds:number,quality:boolean){
  time.value=seconds;
  camera.getWorldDirection(facing);
  let best=-1;
  let next:typeof panes[number]|undefined;
  const reach=compact?13:18;
  for(const entry of panes){
   if(entry.o.dead)continue;
   offset.subVectors(entry.point,camera.position);
   const length=offset.lengthSq();
   if(length>reach**2||length<.01)continue;
   offset.normalize();
   const front=facing.dot(offset);
   if(front<.37)continue;
   const cosine=Math.abs(offset.dot(entry.normal));
   if(cosine<.083)continue;
   const priority=(front-.37)*(.47+cosine*.53)/(1+.105*length);
   if(priority>best){next=entry;best=priority}
  }
  if(!next){intensity*=.61;strength.value=intensity;return}
  normal.copy(next.normal);
  if(offset.subVectors(camera.position,next.point).dot(normal)<0)normal.negate();
  point.copy(next.point).addScaledVector(normal,next.o.part.d*.5);
  const height=-point.dot(normal);
  const old=facade.value;
  const planeChanged=Math.abs(old.w-height)>.163||old.x*normal.x+old.z*normal.z<.999;
  const cameraMoved=lastPoint.distanceToSquared(camera.position)>.0001||lastAim.dot(facing)<.999842;
  const gap=cameraMoved||ground.revision!==revision?(quality?(compact?.095:.043):.151):.32;
  if(planeChanged||seconds-then>gap){
   view.position.copy(point);
   view.quaternion.setFromUnitVectors(plus,normal);
   view.updateMatrixWorld(true);
   const virtual=view.getReflectionCamera(camera);
   virtual.layers.set(reflectionLayer);
   // No mesh sampled by this pass reads the target it writes into.
   view.onBeforeRender(renderer,scene,camera,mask,view.material as T.Material,shell);
   const matrix=(view.material as T.ShaderMaterial).uniforms.textureMatrix.value as T.Matrix4;
   opposite.value.multiplyMatrices(matrix,inverse.copy(view.matrixWorld).invert());
   facade.value.set(normal.x,normal.y,normal.z,height);
   then=seconds;
   lastPoint.copy(camera.position);lastAim.copy(facing);revision=ground.revision;
  }
  const target=1.-T.MathUtils.smoothstep(camera.position.distanceTo(next.point),reach*.607,reach);
  intensity=planeChanged?.54*target:Math.min(target,intensity+.15);
  strength.value=intensity;
 }
 return {material:mat,update,dispose(){mat.dispose();view.dispose();mask.dispose()}};
}
